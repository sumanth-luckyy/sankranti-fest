import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app, auth, db, isFirebaseConfigured } from './firebase';
import {
  DEFAULT_EVENTS,
  DEFAULT_FESTIVAL_SETTINGS,
  buildKolkataISO,
  formatEventDisplayDate,
} from '../config/festivalDefaults';

export const COLLECTIONS = {
  REGISTRATIONS: 'registrations',
  PUBLIC_PASSES: 'publicPasses',
  EVENTS: 'events',
  SETTINGS: 'settings',
  ADMINS: 'admins',
};

function getCloudFunctions() {
  const region = import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || 'us-central1';
  return getFunctions(app, region);
}

/**
 * Generates an opaque, cryptographically random unique registration ID.
 * Only this ID is placed inside the public verification URL / QR code.
 */
export function generateRegistrationId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < bytes.length; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `SKT27-${code}`;
}

function buildCompositeKey(value, eventId) {
  const cleanVal = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_');
  const cleanEvent = String(eventId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  return `${cleanEvent}__${cleanVal}`;
}

function normalizeSettings(raw = {}) {
  const merged = { ...DEFAULT_FESTIVAL_SETTINGS, ...raw };
  // Compute consistent Asia/Kolkata ISO string whenever eventDate/eventTime exist
  if (merged.eventDate) {
    const iso = buildKolkataISO(merged.eventDate, merged.eventTime);
    if (iso) {
      merged.eventDateISO = iso;
      const { dateLabel, dayLabel } = formatEventDisplayDate(merged.eventDate, merged.eventTime);
      merged.eventDateLabel = dateLabel;
      merged.eventDayLabel = dayLabel;
    }
  }
  // Support legacy aliases transparently
  if (!merged.email && raw.contactEmail) merged.email = raw.contactEmail;
  if (!merged.primaryPhone && raw.contactPhone) merged.primaryPhone = raw.contactPhone;
  if (!merged.secondaryPhone && raw.altPhone) merged.secondaryPhone = raw.altPhone;
  if (!merged.contactPerson && raw.facultyCoordinator) merged.contactPerson = raw.facultyCoordinator;
  if (!merged.instagramUrl && raw.social?.instagram) merged.instagramUrl = raw.social.instagram;
  if (!merged.youtubeUrl && raw.social?.youtube) merged.youtubeUrl = raw.social.youtube;
  if (!merged.otherSocialUrl && raw.social?.twitter) merged.otherSocialUrl = raw.social.twitter;
  return merged;
}

export async function fetchFestivalSettings() {
  if (!isFirebaseConfigured || !db) return DEFAULT_FESTIVAL_SETTINGS;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.SETTINGS, 'festival'));
    if (!snap.exists()) return DEFAULT_FESTIVAL_SETTINGS;
    return normalizeSettings(snap.data());
  } catch (err) {
    console.warn('Could not load festival settings from Firestore; using defaults.', err);
    return DEFAULT_FESTIVAL_SETTINGS;
  }
}

/**
 * Live subscription to settings/festival so countdown & contact edits
 * reflect on the public website immediately with zero redeployment.
 */
export function subscribeFestivalSettings(onChange) {
  if (!isFirebaseConfigured || !db) {
    onChange(DEFAULT_FESTIVAL_SETTINGS);
    return () => {};
  }
  return onSnapshot(
    doc(db, COLLECTIONS.SETTINGS, 'festival'),
    (snap) => {
      onChange(snap.exists() ? normalizeSettings(snap.data()) : DEFAULT_FESTIVAL_SETTINGS);
    },
    () => {
      onChange(DEFAULT_FESTIVAL_SETTINGS);
    }
  );
}

export async function saveFestivalSettings(partialSettings) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  await setDoc(
    doc(db, COLLECTIONS.SETTINGS, 'festival'),
    { ...partialSettings, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function fetchEvents({ includeInactive = false } = {}) {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_EVENTS;
  }
  try {
    const q = query(collection(db, COLLECTIONS.EVENTS), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_EVENTS;
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const kiteOnly = items.filter((e) => e.id === 'kite-flying');
    if (includeInactive) return items;
    return kiteOnly.length > 0 ? kiteOnly : DEFAULT_EVENTS;
  } catch (err) {
    console.warn('Could not load events from Firestore; using defaults.', err);
    return DEFAULT_EVENTS;
  }
}

/**
 * Safely deletes obsolete non-Kite-Flying event definitions from the `events` collection
 * and ensures `kite-flying` exists — NEVER deletes any participant registration records!
 */
export async function enforceSingleKiteFlyingEvent() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const snap = await getDocs(collection(db, COLLECTIONS.EVENTS));
  const batch = writeBatch(db);
  let removed = 0;

  snap.docs.forEach((d) => {
    if (d.id !== 'kite-flying') {
      batch.delete(d.ref);
      removed++;
    }
  });

  const { id, ...kiteData } = DEFAULT_EVENTS[0];
  batch.set(
    doc(db, COLLECTIONS.EVENTS, id),
    { ...kiteData, active: true, updatedAt: serverTimestamp() },
    { merge: true }
  );

  await batch.commit();
  return { removed };
}

export async function upsertEvent(eventData) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const id = eventData.id?.trim() || 'kite-flying';
  const { id: _ignored, ...rest } = eventData;
  await setDoc(
    doc(db, COLLECTIONS.EVENTS, id),
    {
      ...rest,
      active: rest.active !== false,
      order: Number(rest.order) || 1,
      maxSlots: Number(rest.maxSlots) || 500,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return id;
}

export async function removeEvent(eventId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  await deleteDoc(doc(db, COLLECTIONS.EVENTS, eventId));
}

export async function seedDefaultEvents() {
  return enforceSingleKiteFlyingEvent();
}

/**
 * Registers a participant atomically inside a Firestore transaction:
 * 1. Prevents duplicate Roll Number or Email for the same event.
 * 2. Writes private full record to registrations/{registrationId}.
 * 3. Writes non-PII mirror to publicPasses/{registrationId} (ZERO personal data!)
 *    so mobile camera QR verification (/verify/{id}) works securely without login.
 */
export async function registerParticipant(formData, selectedEvent) {
  if (!isFirebaseConfigured || !db) {
    const error = new Error(
      'Registration backend (Firebase Firestore) is not configured yet. Please configure VITE_FIREBASE_* in .env.local.'
    );
    error.code = 'firebase-not-configured';
    throw error;
  }

  const normalizedRoll = formData.rollNumber.trim().toUpperCase();
  const normalizedEmail = formData.email.trim().toLowerCase();
  const cleanName = formData.fullName.trim();
  // Strip spaces, dashes, and parentheses so valid Indian phone numbers always match Firestore rules regex
  const cleanPhone = String(formData.phone || '').replace(/[^\d+]/g, '');
  const eventId = 'kite-flying';
  const eventName = selectedEvent?.name || 'Kite Flying';

  // 1. Preferred path: trusted server-side Cloud Function (Admin SDK validation & atomic write)
  if (app) {
    try {
      const registerFn = httpsCallable(getCloudFunctions(), 'registerParticipantPublic');
      const res = await registerFn({
        fullName: cleanName,
        rollNumber: normalizedRoll,
        department: formData.department,
        academicYear: formData.academicYear,
        phone: cleanPhone,
        email: normalizedEmail,
        eventId,
      });
      if (res?.data?.registrationId) {
        // If Firebase Cloud Functions aren't wired to Sheets yet, also trigger Vercel API idempotently
        if (res.data.sheetsSyncStatus !== 'synced') {
          const syncRes = await triggerAutomaticSheetsSync(res.data);
          if (syncRes.confirmed) {
            return { ...res.data, sheetsSyncStatus: 'synced', sheetsSyncError: null };
          }
        }
        return res.data;
      }
    } catch (fnErr) {
      const code = String(fnErr?.code || '');
      // Real validation or duplicate rejection from backend — surface immediately!
      if (code === 'functions/already-exists' || code === 'functions/invalid-argument') {
        const err = new Error(fnErr.message || 'Registration rejected by server.');
        err.code = code;
        throw err;
      }
      // If Cloud Functions are not deployed yet (Spark plan / not-found / unavailable / CORS),
      // fall through cleanly to the strictly-validated Firestore transaction below.
    }
  }

  // 2. Fallback path: strictly-validated atomic Firestore transaction
  const rollKeyRef = doc(db, 'registrationLocks', `roll_${buildCompositeKey(normalizedRoll, eventId)}`);
  const emailKeyRef = doc(db, 'registrationLocks', `email_${buildCompositeKey(normalizedEmail, eventId)}`);

  const registrationId = generateRegistrationId();
  const regRef = doc(db, COLLECTIONS.REGISTRATIONS, registrationId);
  const publicPassRef = doc(db, COLLECTIONS.PUBLIC_PASSES, registrationId);

  try {
    const createdRecord = await runTransaction(db, async (tx) => {
      const rollSnap = await tx.get(rollKeyRef);
      if (rollSnap.exists()) {
        const dupErr = new Error(`Roll number ${normalizedRoll} is already registered for "${eventName}".`);
        dupErr.code = 'duplicate-registration';
        throw dupErr;
      }

      const emailSnap = await tx.get(emailKeyRef);
      if (emailSnap.exists()) {
        const dupErr = new Error(`Email ${normalizedEmail} is already registered for "${eventName}".`);
        dupErr.code = 'duplicate-registration';
        throw dupErr;
      }

      const payload = {
        registrationId,
        fullName: cleanName,
        rollNumber: normalizedRoll,
        department: formData.department,
        academicYear: formData.academicYear,
        phone: cleanPhone,
        email: normalizedEmail,
        eventId,
        eventName,
        status: 'confirmed',
        passGenerated: false,
        passGeneratedAt: null,
        sheetsSyncStatus: 'pending',
        sheetsSyncAttempts: 0,
        sheetsSyncError: null,
        sheetsSyncedAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        checkedInAt: null,
      };

      tx.set(regRef, payload);
      tx.set(publicPassRef, {
        registrationId,
        eventName,
        status: 'confirmed',
        updatedAt: serverTimestamp(),
      });
      tx.set(rollKeyRef, { registrationId, eventId, createdAt: serverTimestamp() });
      tx.set(emailKeyRef, { registrationId, eventId, createdAt: serverTimestamp() });

      return {
        ...payload,
        createdAtISO: new Date().toISOString(),
      };
    });

    // Trigger secure backend Google Sheets sync AFTER Firestore save succeeds.
    // Never blocks or loses the registration if Sheets is temporarily unavailable.
    const syncRes = await triggerAutomaticSheetsSync(createdRecord);
    return {
      ...createdRecord,
      sheetsSyncStatus: syncRes.confirmed ? 'synced' : syncRes.status,
      sheetsSyncError: syncRes.error || null,
    };
  } catch (err) {
    if (err?.code === 'permission-denied') {
      const permErr = new Error(
        'Firestore security rules denied this registration. Please publish the latest firestore.rules in Firebase Console → Firestore Database → Rules (or deploy Cloud Functions).'
      );
      permErr.code = 'permission-denied';
      throw permErr;
    }
    throw err;
  }
}

function serializeRegistrationForApi(record) {
  const createdAt = record?.createdAt;
  const createdAtISO =
    record?.createdAtISO ||
    (createdAt && typeof createdAt.toDate === 'function'
      ? createdAt.toDate().toISOString()
      : createdAt?.seconds
      ? new Date(createdAt.seconds * 1000).toISOString()
      : typeof createdAt === 'string'
      ? createdAt
      : '');

  return {
    registrationId: record?.registrationId || record?.id || '',
    fullName: record?.fullName || '',
    rollNumber: record?.rollNumber || '',
    department: record?.department || '',
    academicYear: record?.academicYear || '',
    phone: record?.phone || '',
    email: record?.email || '',
    eventName: record?.eventName || 'Kite Flying',
    createdAtISO,
    status: record?.status || 'confirmed',
    sheetsSyncAttempts: Number(record?.sheetsSyncAttempts) || 0,
  };
}

/**
 * Triggers automatic post-registration Google Sheets sync via the secure Vercel API.
 * Returns { confirmed: true, status: 'synced' } ONLY when Google Sheets confirms the write.
 */
async function triggerAutomaticSheetsSync(record) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch('/api/sheets-sync', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registration: serializeRegistrationForApi(record) }),
      });
      const contentType = String(res.headers.get('content-type') || '');
      if (!contentType.includes('application/json')) {
        return { confirmed: false, status: 'pending', error: null };
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok === true && data.confirmed === true) {
        return { confirmed: true, status: 'synced', action: data.action, error: null };
      }
      if (res.status === 503 && data.configured === false) {
        return { confirmed: false, status: 'pending', error: data.error || 'Sheets sync not configured.' };
      }
      return {
        confirmed: false,
        status: 'failed',
        error: data.error || `Sheets sync failed (HTTP ${res.status}).`,
      };
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    return {
      confirmed: false,
      status: 'pending',
      error: err?.name === 'AbortError' ? 'Sync request timed out.' : null,
    };
  }
}

export async function markPassGenerated(registrationId) {
  if (!isFirebaseConfigured || !db || !registrationId) return;
  try {
    await updateDoc(doc(db, COLLECTIONS.REGISTRATIONS, registrationId), {
      passGenerated: true,
      passGeneratedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

/**
 * Public pass verification endpoint used by /verify/:id (NO login required).
 * Reads ONLY non-PII fields from publicPasses/{registrationId} (never leaks phone, email, roll, or name!).
 */
export async function verifyPublicPass(registrationId) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const cleanId = String(registrationId || '').trim().toUpperCase();
  if (!/^SKT27-[A-Z0-9]{6}$/.test(cleanId)) {
    return { found: false };
  }

  // Primary: non-PII single-document lookup (works on Spark AND Blaze plans)
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.PUBLIC_PASSES, cleanId));
    if (snap.exists()) {
      const data = snap.data();
      return {
        found: true,
        registrationId: data.registrationId || cleanId,
        eventName: data.eventName || 'Kite Flying',
        status: data.status || 'confirmed',
      };
    }
  } catch {
    // Fall through to backend function if rules restrict direct read
  }

  // Optional fallback for older pre-mirror records via public Cloud Function
  try {
    const verifyFn = httpsCallable(getCloudFunctions(), 'verifyRegistrationPublic');
    const res = await verifyFn({ registrationId: cleanId });
    return res.data || { found: false };
  } catch {
    return { found: false };
  }
}

/**
 * Checks live Google Sheets connection status from the secure Vercel backend (admin-only).
 */
export async function checkGoogleSheetsStatus() {
  if (!auth?.currentUser) {
    return {
      configured: false,
      connected: false,
      mode: 'none',
      error: 'Admin session required to check Google Sheets status.',
    };
  }
  const idToken = await auth.currentUser.getIdToken();
  const res = await fetch('/api/sheets-status', {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  const contentType = String(res.headers.get('content-type') || '');
  if (!contentType.includes('application/json')) {
    return {
      configured: false,
      connected: false,
      mode: 'none',
      error: 'Backend endpoint /api/sheets-status is unavailable in this environment (expected on Vercel deployment).',
    };
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      configured: Boolean(data.configured),
      connected: false,
      mode: data.mode || 'none',
      error: data.error || `Status check failed (HTTP ${res.status}).`,
    };
  }
  return data;
}

/**
 * Admin-only Google Sheets sync / retry.
 * Primary: secure Vercel backend (/api/sheets-sync) supporting both Service Account API v4
 * and Google Apps Script Web App modes.
 * Never reports success unless Google Sheets confirms the write!
 */
export async function retryGoogleSheetsSync(recordsOrIds = []) {
  if (!isFirebaseConfigured || !app || !db) {
    throw new Error('Firebase is not configured.');
  }
  if (!auth?.currentUser) {
    throw new Error('Please sign in as an admin to sync Google Sheets.');
  }

  const list = Array.isArray(recordsOrIds) ? recordsOrIds : [];
  if (list.length === 0) {
    return { processed: 0, synced: 0, failed: 0, results: [] };
  }

  // Normalize into registration payloads (accepts either full objects or IDs)
  const recordMap = new Map();
  const serialized = [];
  for (const item of list) {
    if (item && typeof item === 'object') {
      const s = serializeRegistrationForApi(item);
      if (s.registrationId) {
        recordMap.set(s.registrationId, item);
        serialized.push(s);
      }
    } else if (typeof item === 'string' && item.trim()) {
      const id = item.trim().toUpperCase();
      try {
        const snap = await getDoc(doc(db, COLLECTIONS.REGISTRATIONS, id));
        if (snap.exists()) {
          const raw = { id: snap.id, ...snap.data() };
          recordMap.set(id, raw);
          serialized.push(serializeRegistrationForApi(raw));
        }
      } catch {
        // Ignore unreadable doc here
      }
    }
  }

  const idToken = await auth.currentUser.getIdToken();
  const chunks = [];
  for (let i = 0; i < serialized.length; i += 50) {
    chunks.push(serialized.slice(i, i + 50));
  }

  let processed = 0;
  let synced = 0;
  let failed = 0;
  const allResults = [];

  try {
    for (const chunk of chunks) {
      const res = await fetch('/api/sheets-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ registrations: chunk }),
      });

      const contentType = String(res.headers.get('content-type') || '');
      if (!contentType.includes('application/json')) {
        throw new Error('VERCEL_API_UNAVAILABLE');
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data.configured === false) {
        const err = new Error(data.error || 'Google Sheets backend is not configured on Vercel.');
        err.code = 'sheets-not-configured';
        err.missingEnvVars = data.missingEnvVars;
        throw err;
      }
      if (!res.ok) {
        throw new Error(data.error || `Sheets sync API failed (HTTP ${res.status}).`);
      }

      const results = Array.isArray(data.results) ? data.results : [];
      for (const r of results) {
        allResults.push(r);
        processed += 1;
        const confirmed = r.status === 'synced' && r.confirmed === true;
        if (confirmed) synced += 1;
        else failed += 1;

        // If server did not update Firestore directly (no Firebase Admin SA), update as signed-in Admin
        if (!r.serverUpdated && r.registrationId) {
          const orig = recordMap.get(r.registrationId);
          const attempts = (Number(orig?.sheetsSyncAttempts) || 0) + 1;
          try {
            await updateDoc(doc(db, COLLECTIONS.REGISTRATIONS, r.registrationId), {
              sheetsSyncStatus: confirmed ? 'synced' : 'failed',
              sheetsSyncAttempts: attempts,
              sheetsSyncError: confirmed ? null : String(r.error || 'Write not confirmed by Google Sheets.').slice(0, 300),
              ...(confirmed ? { sheetsSyncedAt: serverTimestamp() } : {}),
            });
          } catch (fsErr) {
            console.warn('Could not persist sheetsSyncStatus to Firestore:', fsErr);
          }
        }
      }
    }

    return {
      processed,
      synced,
      failed,
      results: allResults,
    };
  } catch (apiErr) {
    if (apiErr?.code === 'sheets-not-configured') {
      throw apiErr;
    }
    // Optional fallback to Firebase Cloud Function ONLY if Vercel endpoint itself is unavailable (e.g., local Vite dev)
    if (apiErr?.message === 'VERCEL_API_UNAVAILABLE') {
      const ids = Array.from(recordMap.keys());
      const fn = httpsCallable(getCloudFunctions(), 'retrySheetsSync');
      const res = await fn({ registrationIds: ids });
      return res.data;
    }
    throw apiErr;
  }
}

/**
 * Returns full RBAC admin profile for the authenticated user.
 * Backward compatible: an existing admins/{uid} doc with { active: true } and no role
 * is treated as 'super_admin' (protects the original project owner from lockout).
 */
export async function getAdminProfile(uid) {
  if (!isFirebaseConfigured || !db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.ADMINS, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (data?.active === false) return null;
    const role = data?.role === 'admin' ? 'admin' : 'super_admin';
    return {
      uid,
      ...data,
      role,
      active: true,
    };
  } catch {
    return null;
  }
}

export async function checkAdminRole(uid) {
  const profile = await getAdminProfile(uid);
  return Boolean(profile);
}

/**
 * Subscribes to the admins roster (allowed strictly for Super Admins by Firestore rules).
 */
export function subscribeAdmins(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onError?.(new Error('Firebase is not configured.'));
    return () => {};
  }
  return onSnapshot(
    collection(db, COLLECTIONS.ADMINS),
    (snap) => {
      onData(snap.docs.map((d) => ({ uid: d.id, ...d.data() })));
    },
    (err) => onError?.(err)
  );
}

export async function createAdminAccount({ name, email, role, permissions }) {
  const fn = httpsCallable(getCloudFunctions(), 'createAdminUser');
  const res = await fn({ name, email, role, permissions });
  return res.data;
}

export async function updateAdminAccount({ uid, role, active, permissions, name }) {
  const fn = httpsCallable(getCloudFunctions(), 'updateAdminUser');
  const res = await fn({ uid, role, active, permissions, name });
  return res.data;
}

export async function removeAdminAccount(uid) {
  const fn = httpsCallable(getCloudFunctions(), 'removeAdminUser');
  const res = await fn({ uid });
  return res.data;
}

export function subscribeRegistrations(onData, onError) {
  if (!isFirebaseConfigured || !db) {
    onError?.(new Error('Firebase is not configured.'));
    return () => {};
  }
  const q = query(collection(db, COLLECTIONS.REGISTRATIONS), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => onError?.(err)
  );
}

export async function updateRegistrationStatus(registrationId, newStatus) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const allowed = ['confirmed', 'checked_in', 'cancelled', 'pending'];
  if (!allowed.includes(newStatus)) {
    throw new Error('Invalid status value.');
  }

  const batch = writeBatch(db);
  const regRef = doc(db, COLLECTIONS.REGISTRATIONS, registrationId);
  const pubRef = doc(db, COLLECTIONS.PUBLIC_PASSES, registrationId);

  const payload = { status: newStatus, updatedAt: serverTimestamp() };
  if (newStatus === 'checked_in') payload.checkedInAt = serverTimestamp();

  batch.update(regRef, payload);
  batch.set(
    pubRef,
    { registrationId, status: newStatus, updatedAt: serverTimestamp() },
    { merge: true }
  );

  await batch.commit();

  // Best-effort real-time sync of updated verification status to Google Sheets
  if (auth?.currentUser) {
    try {
      const snap = await getDoc(regRef);
      if (snap.exists()) {
        await retryGoogleSheetsSync([{ id: snap.id, ...snap.data() }]);
      }
    } catch {
      // Non-fatal: status is saved in Firestore and can be retried from Sheets Sync tab
    }
  }
}

export async function verifyRegistrationById(rawInput) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const raw = String(rawInput || '').trim();
  if (!raw) return null;

  // Extract SKT27-XXXXXX from either plain ID or /verify/SKT27-XXXXXX URL
  const match = raw.match(/SKT27-[A-Z0-9]{6}/i);
  const cleaned = match ? match[0].toUpperCase() : raw.toUpperCase();

  const snap = await getDoc(doc(db, COLLECTIONS.REGISTRATIONS, cleaned));
  if (snap.exists()) {
    return { id: snap.id, ...snap.data() };
  }

  const q = query(collection(db, COLLECTIONS.REGISTRATIONS), where('registrationId', '==', cleaned));
  const qSnap = await getDocs(q);
  if (!qSnap.empty) {
    const first = qSnap.docs[0];
    return { id: first.id, ...first.data() };
  }
  return null;
}
