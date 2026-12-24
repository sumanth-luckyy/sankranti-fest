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
        // Kept as inert defaults for backward compatibility with currently deployed firestore.rules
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

    return createdRecord;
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
}

const MAX_OPS_PER_BATCH = 450; // Safely below Firestore's 500-write batch limit

/**
 * Resolves the exact Firestore document references to remove for one registration:
 * - registrations/{docId}
 * - publicPasses/{registrationId} (guarantees QR verification returns NOT FOUND)
 * - owned registrationLocks/* (prevents orphaned duplicate locks without touching other records)
 */
async function collectDeleteRefsForRecord(record) {
  const docId = String(record?.id || record?.registrationId || '').trim();
  const regId = String(record?.registrationId || docId).trim().toUpperCase();
  if (!docId) return { docId: '', regId: '', refs: [] };

  const refs = [
    doc(db, COLLECTIONS.REGISTRATIONS, docId),
    doc(db, COLLECTIONS.PUBLIC_PASSES, regId),
  ];
  if (docId !== regId) {
    refs.push(doc(db, COLLECTIONS.PUBLIC_PASSES, docId));
  }

  const eventId = String(record?.eventId || 'kite-flying').trim();
  const lockCandidates = [];
  if (record?.rollNumber) {
    lockCandidates.push(
      doc(db, 'registrationLocks', `roll_${buildCompositeKey(String(record.rollNumber).toUpperCase(), eventId)}`)
    );
  }
  if (record?.email) {
    lockCandidates.push(
      doc(db, 'registrationLocks', `email_${buildCompositeKey(String(record.email).toLowerCase(), eventId)}`)
    );
  }

  if (lockCandidates.length > 0) {
    const snaps = await Promise.all(
      lockCandidates.map((ref) => getDoc(ref).catch(() => null))
    );
    snaps.forEach((snap, idx) => {
      // Only remove lock documents that actually exist and belong to this registration
      if (snap?.exists() && snap.data()?.registrationId === regId) {
        refs.push(lockCandidates[idx]);
      }
    });
  }

  return { docId, regId, refs };
}

/**
 * Ensures the caller has an active authenticated Admin session with registration access
 * before issuing Firestore deletes (Firestore security rules enforce this strictly server-side too).
 */
async function assertClientAdminForDelete() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    const err = new Error('Authentication required. Please sign in as an admin.');
    err.code = 'unauthenticated';
    throw err;
  }
  const profile = await getAdminProfile(currentUser.uid);
  if (!profile) {
    const err = new Error('Permission denied. Only active Admins can delete registrations.');
    err.code = 'permission-denied';
    throw err;
  }
  const isSuper = profile.role === 'super_admin';
  const hasPerm = !profile.permissions || profile.permissions.registrations === true;
  if (!isSuper && !hasPerm) {
    const err = new Error('Permission denied. Your account does not have registration management permission.');
    err.code = 'permission-denied';
    throw err;
  }
}

/**
 * Permanently deletes a single registration and its verification mirror / owned duplicate locks
 * inside one atomic Firestore writeBatch.
 */
export async function deleteRegistrationRecord(record) {
  await assertClientAdminForDelete();
  const { docId, regId, refs } = await collectDeleteRefsForRecord(record);
  if (!docId || refs.length === 0) {
    throw new Error('Invalid registration record selected for deletion.');
  }

  try {
    const batch = writeBatch(db);
    refs.forEach((ref) => batch.delete(ref));
    await batch.commit();
    return { deletedId: docId, registrationId: regId };
  } catch (err) {
    if (err?.code === 'permission-denied') {
      const permErr = new Error('Permission denied by Firestore security rules. Only authorized Admins can delete registrations.');
      permErr.code = 'permission-denied';
      throw permErr;
    }
    throw err;
  }
}

/**
 * Safely deletes multiple registration records using chunked atomic Firestore batches
 * (<= 450 ops per batch, well within Firestore's 500-op hard limit).
 * Never splits a single registration's doc/pass/locks across batches.
 */
export async function deleteRegistrationRecords(records = []) {
  await assertClientAdminForDelete();

  // Deduplicate by document ID
  const uniqueMap = new Map();
  for (const r of records) {
    const id = String(r?.id || r?.registrationId || '').trim();
    if (id && !uniqueMap.has(id)) {
      uniqueMap.set(id, r);
    }
  }
  const uniqueRecords = Array.from(uniqueMap.values());
  if (uniqueRecords.length === 0) {
    return { deletedIds: [], failedIds: [], deletedCount: 0, failedCount: 0, error: '' };
  }

  // Resolve references per record so each record stays atomic inside one batch
  const entries = await Promise.all(uniqueRecords.map((r) => collectDeleteRefsForRecord(r)));

  const batches = [];
  let currentEntries = [];
  let currentOpCount = 0;

  for (const entry of entries) {
    if (!entry.docId || entry.refs.length === 0) continue;
    if (currentOpCount + entry.refs.length > MAX_OPS_PER_BATCH && currentEntries.length > 0) {
      batches.push(currentEntries);
      currentEntries = [];
      currentOpCount = 0;
    }
    currentEntries.push(entry);
    currentOpCount += entry.refs.length;
  }
  if (currentEntries.length > 0) {
    batches.push(currentEntries);
  }

  const deletedIds = [];
  const failedIds = [];
  let firstError = '';

  for (const group of batches) {
    try {
      const batch = writeBatch(db);
      for (const entry of group) {
        entry.refs.forEach((ref) => batch.delete(ref));
      }
      await batch.commit();
      group.forEach((entry) => deletedIds.push(entry.docId));
    } catch (err) {
      group.forEach((entry) => failedIds.push(entry.docId));
      if (!firstError) {
        firstError =
          err?.code === 'permission-denied'
            ? 'Permission denied by Firestore security rules. Only authorized Admins can delete registrations.'
            : err?.message || 'Failed to delete one or more registration batches.';
      }
    }
  }

  return {
    deletedIds,
    failedIds,
    deletedCount: deletedIds.length,
    failedCount: failedIds.length,
    error: firstError,
  };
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
