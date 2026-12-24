const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const crypto = require('crypto');

admin.initializeApp();
const db = admin.firestore();

// Stored strictly in Firebase Secret Manager — NEVER exposed in frontend code
const GOOGLE_SHEETS_WEBHOOK_URL = defineSecret('GOOGLE_SHEETS_WEBHOOK_URL');
const GOOGLE_SHEETS_SYNC_SECRET = defineSecret('GOOGLE_SHEETS_SYNC_SECRET');

function formatDateIST(ts) {
  if (!ts) return new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function assertSuperAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const snap = await db.collection('admins').doc(request.auth.uid).get();
  if (!snap.exists || snap.data()?.active === false) {
    throw new HttpsError('permission-denied', 'Admin privileges required.');
  }
  const role = snap.data()?.role;
  // Backward compatible: existing owner doc without role field is Super Admin
  if (role && role !== 'super_admin') {
    throw new HttpsError('permission-denied', 'Only Super Admins can manage admin accounts.');
  }
  return { uid: request.auth.uid, data: snap.data() };
}

async function pushRecordToSheets(registrationId, data) {
  const webhookUrl = GOOGLE_SHEETS_WEBHOOK_URL.value();
  const syncSecret = GOOGLE_SHEETS_SYNC_SECRET.value();

  if (!webhookUrl || !syncSecret) {
    throw new Error('Google Sheets webhook secrets are not configured on Cloud Functions.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        secret: syncSecret,
        registration: {
          registrationId: data.registrationId || registrationId,
          fullName: data.fullName || '',
          rollNumber: data.rollNumber || '',
          department: data.department || '',
          academicYear: data.academicYear || '',
          phone: data.phone || '',
          email: data.email || '',
          eventName: data.eventName || '',
          registrationDate: formatDateIST(data.createdAt),
          status: String(data.status || 'confirmed').replace(/_/g, ' ').toUpperCase(),
        },
      }),
    });

    const contentType = String(response.headers.get('content-type') || '');
    const rawText = await response.text();
    let result = {};
    try {
      result = rawText ? JSON.parse(rawText) : {};
    } catch {
      if (contentType.includes('text/html') || rawText.trim().startsWith('<')) {
        throw new Error(
          'Apps Script returned HTML instead of JSON. Ensure Web App access is set to "Anyone" and URL ends with /exec.'
        );
      }
      throw new Error(`Apps Script returned invalid response (HTTP ${response.status}).`);
    }
    if (!response.ok || result.ok !== true) {
      throw new Error(result.error || `Webhook responded with HTTP ${response.status}`);
    }
    if (result.action !== 'inserted' && result.action !== 'updated') {
      throw new Error('Google Sheets webhook did not confirm row write.');
    }
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

async function syncSingleDocument(registrationId, data) {
  const ref = db.collection('registrations').doc(registrationId);
  const attempts = (Number(data.sheetsSyncAttempts) || 0) + 1;

  try {
    await pushRecordToSheets(registrationId, data);
    await ref.update({
      sheetsSyncStatus: 'synced',
      sheetsSyncAttempts: attempts,
      sheetsSyncError: null,
      sheetsSyncedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { registrationId, status: 'synced' };
  } catch (err) {
    const errMsg = String(err && err.message ? err.message : err).slice(0, 300);
    await ref.update({
      sheetsSyncStatus: 'failed',
      sheetsSyncAttempts: attempts,
      sheetsSyncError: errMsg,
    });
    return { registrationId, status: 'failed', error: errMsg };
  }
}

// 0. Trusted server-side public registration (Admin SDK transaction — no client rules needed!)
// Validates all fields, prevents duplicates by Roll Number or Email, generates secure ID,
// writes private registrations/{id} + non-PII publicPasses/{id} + duplicate locks atomically.
exports.registerParticipantPublic = onCall(async (request) => {
  const input = request.data || {};
  const fullName = String(input.fullName || '').trim();
  const rollNumber = String(input.rollNumber || '').trim().toUpperCase();
  const department = String(input.department || '').trim();
  const academicYear = String(input.academicYear || '').trim();
  const phone = String(input.phone || '').replace(/[^\d+]/g, '');
  const email = String(input.email || '').trim().toLowerCase();
  const eventId = 'kite-flying';
  const eventName = 'Kite Flying';

  if (fullName.length < 2 || fullName.length > 100) {
    throw new HttpsError('invalid-argument', 'Please enter a valid full name.');
  }
  if (!/^[A-Z0-9\-/]{3,30}$/.test(rollNumber)) {
    throw new HttpsError('invalid-argument', 'Please enter a valid roll number.');
  }
  if (department.length < 2 || department.length > 50) {
    throw new HttpsError('invalid-argument', 'Please select your department.');
  }
  if (academicYear.length < 2 || academicYear.length > 30) {
    throw new HttpsError('invalid-argument', 'Please select your academic year.');
  }
  if (!/^[+]?[0-9]{10,13}$/.test(phone)) {
    throw new HttpsError('invalid-argument', 'Please enter a valid 10-digit mobile number.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    throw new HttpsError('invalid-argument', 'Please enter a valid email address.');
  }

  const cleanRollKey = rollNumber.toLowerCase().replace(/[^a-z0-9]/g, '_');
  const cleanEmailKey = email.replace(/[^a-z0-9]/g, '_');
  const rollKeyRef = db.collection('registrationLocks').doc(`roll_${eventId}__${cleanRollKey}`);
  const emailKeyRef = db.collection('registrationLocks').doc(`email_${eventId}__${cleanEmailKey}`);

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  const registrationId = `SKT27-${code}`;

  const regRef = db.collection('registrations').doc(registrationId);
  const publicPassRef = db.collection('publicPasses').doc(registrationId);

  const created = await db.runTransaction(async (tx) => {
    const rollSnap = await tx.get(rollKeyRef);
    if (rollSnap.exists) {
      throw new HttpsError('already-exists', `Roll number ${rollNumber} is already registered for "${eventName}".`);
    }
    const emailSnap = await tx.get(emailKeyRef);
    if (emailSnap.exists) {
      throw new HttpsError('already-exists', `Email ${email} is already registered for "${eventName}".`);
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    const record = {
      registrationId,
      fullName,
      rollNumber,
      department,
      academicYear,
      phone,
      email,
      eventId,
      eventName,
      status: 'confirmed',
      passGenerated: false,
      passGeneratedAt: null,
      sheetsSyncStatus: 'pending',
      sheetsSyncAttempts: 0,
      sheetsSyncError: null,
      sheetsSyncedAt: null,
      createdAt: now,
      updatedAt: now,
      checkedInAt: null,
    };

    tx.set(regRef, record);
    tx.set(publicPassRef, {
      registrationId,
      eventName,
      status: 'confirmed',
      updatedAt: now,
    });
    tx.set(rollKeyRef, { registrationId, eventId, createdAt: now });
    tx.set(emailKeyRef, { registrationId, eventId, createdAt: now });

    return {
      ...record,
      createdAt: null,
      updatedAt: null,
      createdAtISO: new Date().toISOString(),
    };
  });

  return created;
});

// 1. Public non-PII QR verification callable (NO login required, ZERO personal info returned)
exports.verifyRegistrationPublic = onCall(async (request) => {
  const rawId = String(request.data?.registrationId || '').trim().toUpperCase();
  if (!/^SKT27-[A-Z0-9]{6}$/.test(rawId)) {
    return { found: false };
  }
  const snap = await db.collection('registrations').doc(rawId).get();
  if (!snap.exists) {
    return { found: false };
  }
  const d = snap.data();
  return {
    found: true,
    registrationId: d.registrationId || rawId,
    eventName: d.eventName || 'Kite Flying',
    status: d.status || 'confirmed',
  };
});

// 2. Automatic Google Sheets sync on registration create
exports.syncRegistrationToSheets = onDocumentCreated(
  {
    document: 'registrations/{registrationId}',
    secrets: [GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_SYNC_SECRET],
    retry: true,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    await syncSingleDocument(event.params.registrationId, snap.data());
  }
);

// 3. Keep Google Sheets status & publicPasses mirror in sync when admin updates status
exports.syncRegistrationStatusToSheets = onDocumentUpdated(
  {
    document: 'registrations/{registrationId}',
    secrets: [GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_SYNC_SECRET],
  },
  async (event) => {
    const before = event.data?.before?.data();
    const after = event.data?.after?.data();
    if (!before || !after) return;
    if (before.status === after.status) return;

    await db.collection('publicPasses').doc(event.params.registrationId).set(
      {
        registrationId: event.params.registrationId,
        eventName: after.eventName || 'Kite Flying',
        status: after.status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await syncSingleDocument(event.params.registrationId, after);
  }
);

// 4. Admin-only Google Sheets retry callable
exports.retrySheetsSync = onCall(
  { secrets: [GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_SYNC_SECRET] },
  async (request) => {
    if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required.');
    const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
    if (!adminDoc.exists || adminDoc.data()?.active === false) {
      throw new HttpsError('permission-denied', 'Admin privileges required.');
    }

    const requestedIds = Array.isArray(request.data?.registrationIds)
      ? request.data.registrationIds.filter((id) => typeof id === 'string' && id.trim())
      : [];

    let targets = [];
    if (requestedIds.length > 0) {
      const snaps = await Promise.all(
        requestedIds.slice(0, 50).map((id) => db.collection('registrations').doc(id).get())
      );
      targets = snaps.filter((s) => s.exists).map((s) => ({ id: s.id, data: s.data() }));
    } else {
      const snap = await db
        .collection('registrations')
        .where('sheetsSyncStatus', 'in', ['failed', 'pending'])
        .limit(50)
        .get();
      targets = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
    }

    const results = [];
    for (const item of targets) {
      results.push(await syncSingleDocument(item.id, item.data));
    }

    return {
      processed: results.length,
      synced: results.filter((r) => r.status === 'synced').length,
      failed: results.filter((r) => r.status === 'failed').length,
      results,
    };
  }
);

// 5. Super Admin RBAC: Create a new Admin account securely via Admin SDK
// NEVER stores passwords in Firestore! Generates a password-reset link for the new admin.
exports.createAdminUser = onCall(async (request) => {
  const caller = await assertSuperAdmin(request);

  const name = String(request.data?.name || '').trim();
  const email = String(request.data?.email || '').trim().toLowerCase();
  const role = request.data?.role === 'super_admin' ? 'super_admin' : 'admin';
  const permissions = request.data?.permissions && typeof request.data.permissions === 'object'
    ? request.data.permissions
    : {
        overview: true,
        registrations: true,
        scanner: true,
        sheets: false,
        exports: false,
        festivalSettings: false,
        contactSettings: false,
      };

  if (name.length < 2) {
    throw new HttpsError('invalid-argument', 'Admin name is required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'Valid email address is required.');
  }

  let userRecord;
  try {
    userRecord = await admin.auth().getUserByEmail(email);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      const randomPassword = crypto.randomBytes(24).toString('base64url');
      userRecord = await admin.auth().createUser({
        email,
        displayName: name,
        password: randomPassword,
        emailVerified: true,
      });
    } else {
      throw new HttpsError('internal', err.message || 'Could not resolve user account.');
    }
  }

  // Never store passwords in Firestore!
  await db.collection('admins').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      name,
      email,
      role,
      active: true,
      protected: false,
      permissions: role === 'super_admin'
        ? {
            overview: true,
            registrations: true,
            scanner: true,
            sheets: true,
            exports: true,
            festivalSettings: true,
            contactSettings: true,
          }
        : permissions,
      createdBy: caller.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  // Generate one-time password setup link for the new admin
  let passwordSetupLink = null;
  try {
    passwordSetupLink = await admin.auth().generatePasswordResetLink(email);
  } catch {
    passwordSetupLink = null;
  }

  return { ok: true, uid: userRecord.uid, email, role, passwordSetupLink };
});

// 6. Super Admin RBAC: Update Admin role/active/permissions
exports.updateAdminUser = onCall(async (request) => {
  const caller = await assertSuperAdmin(request);
  const uid = String(request.data?.uid || '').trim();
  if (!uid) throw new HttpsError('invalid-argument', 'Missing target admin UID.');

  const targetRef = db.collection('admins').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', 'Admin record not found.');

  const targetData = targetSnap.data();
  const isOwnerProtected = targetData.protected === true || !('role' in targetData);

  if (isOwnerProtected && (request.data?.active === false || request.data?.role === 'admin')) {
    throw new HttpsError('failed-precondition', 'The primary Super Admin cannot be deactivated or demoted.');
  }
  if (uid === caller.uid && request.data?.active === false) {
    throw new HttpsError('failed-precondition', 'You cannot deactivate your own account.');
  }

  const updatePayload = { updatedAt: admin.firestore.FieldValue.serverTimestamp() };
  if (typeof request.data?.name === 'string' && request.data.name.trim()) {
    updatePayload.name = request.data.name.trim();
  }
  if (typeof request.data?.active === 'boolean') updatePayload.active = request.data.active;
  if (request.data?.role === 'super_admin' || request.data?.role === 'admin') {
    updatePayload.role = request.data.role;
  }
  if (request.data?.permissions && typeof request.data.permissions === 'object') {
    updatePayload.permissions = request.data.permissions;
  }

  await targetRef.update(updatePayload);
  return { ok: true, uid };
});

// 7. Super Admin RBAC: Remove Admin access (preserves primary owner!)
exports.removeAdminUser = onCall(async (request) => {
  const caller = await assertSuperAdmin(request);
  const uid = String(request.data?.uid || '').trim();
  if (!uid) throw new HttpsError('invalid-argument', 'Missing target admin UID.');

  const targetRef = db.collection('admins').doc(uid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) throw new HttpsError('not-found', 'Admin record not found.');

  const targetData = targetSnap.data();
  if (targetData.protected === true || !('role' in targetData)) {
    throw new HttpsError('failed-precondition', 'The primary Super Admin is protected from removal.');
  }
  if (uid === caller.uid) {
    throw new HttpsError('failed-precondition', 'You cannot remove your own admin access.');
  }

  await targetRef.delete();
  return { ok: true, uid };
});
