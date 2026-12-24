import {
  getSheetsConfig,
  readAuthoritativeRegistration,
  syncRegistrationToSheetsBackend,
  updateServerSyncStatus,
  validateRegistrationPayload,
  verifyFirebaseAdmin,
  verifyPublicPassExists,
} from './_sheets.js';

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const config = getSheetsConfig();
  if (!config.configured) {
    return res.status(503).json({
      ok: false,
      confirmed: false,
      configured: false,
      mode: 'none',
      error:
        'Google Sheets backend is not configured on Vercel. Add either Service Account variables (GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY) or Apps Script variables (GOOGLE_SHEETS_WEBHOOK_URL, GOOGLE_SHEETS_SYNC_SECRET).',
      missingEnvVars: config.missingEnvVars,
    });
  }

  const body = parseBody(req);
  const hasAuthHeader = Boolean(req.headers?.authorization);

  // Path A: Admin-triggered sync / retry / manual sync (supports batch up to 50)
  if (hasAuthHeader) {
    const adminCheck = await verifyFirebaseAdmin(req);
    if (!adminCheck.ok) {
      return res.status(adminCheck.status).json({ ok: false, error: adminCheck.error });
    }

    const inputList = Array.isArray(body.registrations)
      ? body.registrations.slice(0, 50)
      : body.registration
      ? [body.registration]
      : [];

    if (inputList.length === 0) {
      return res.status(400).json({ ok: false, error: 'No registration records provided to sync.' });
    }

    const results = [];
    for (const item of inputList) {
      const regId = String(item?.registrationId || item?.id || '').trim().toUpperCase();
      // Prefer authoritative Firestore record if server has Firebase Admin credentials
      const authoritative = regId ? await readAuthoritativeRegistration(regId) : null;
      const source = authoritative || item;
      const attempts = (Number(source?.sheetsSyncAttempts ?? item?.sheetsSyncAttempts) || 0) + 1;

      const validated = validateRegistrationPayload(source);
      if (!validated.valid) {
        await updateServerSyncStatus(regId, { status: 'failed', attempts, error: validated.error });
        results.push({
          registrationId: regId,
          status: 'failed',
          confirmed: false,
          error: validated.error,
        });
        continue;
      }

      try {
        const writeRes = await syncRegistrationToSheetsBackend(config, validated.registration);
        const serverUpdated = await updateServerSyncStatus(validated.registration.registrationId, {
          status: 'synced',
          attempts,
          error: null,
        });
        results.push({
          registrationId: validated.registration.registrationId,
          status: 'synced',
          confirmed: Boolean(writeRes.confirmed),
          action: writeRes.action,
          row: writeRes.row || null,
          serverUpdated,
        });
      } catch (err) {
        const errMsg = String(err?.message || err).slice(0, 300);
        const serverUpdated = await updateServerSyncStatus(validated.registration.registrationId, {
          status: 'failed',
          attempts,
          error: errMsg,
        });
        results.push({
          registrationId: validated.registration.registrationId,
          status: 'failed',
          confirmed: false,
          error: errMsg,
          serverUpdated,
        });
      }
    }

    const synced = results.filter((r) => r.status === 'synced' && r.confirmed).length;
    const failed = results.length - synced;

    return res.status(200).json({
      ok: failed === 0,
      confirmed: synced > 0 && failed === 0,
      mode: config.mode,
      processed: results.length,
      synced,
      failed,
      results,
    });
  }

  // Path B: Automatic post-registration sync (public caller verified against Firestore publicPasses/{id})
  const candidate = body.registration || {};
  const validated = validateRegistrationPayload(candidate);
  if (!validated.valid) {
    return res.status(400).json({ ok: false, confirmed: false, error: validated.error });
  }

  const regId = validated.registration.registrationId;
  const passCheck = await verifyPublicPassExists(regId);
  if (!passCheck.ok) {
    return res.status(403).json({
      ok: false,
      confirmed: false,
      error: passCheck.reason || 'Registration could not be verified in Firestore.',
    });
  }

  // Prefer authoritative Firestore document when server has Admin credentials
  const authoritative = await readAuthoritativeRegistration(regId);
  const recordToSync = authoritative
    ? validateRegistrationPayload(authoritative)
    : validated;

  if (!recordToSync.valid) {
    return res.status(400).json({ ok: false, confirmed: false, error: recordToSync.error });
  }

  const attempts = (Number(authoritative?.sheetsSyncAttempts) || 0) + 1;

  try {
    const writeRes = await syncRegistrationToSheetsBackend(config, recordToSync.registration);
    const serverUpdated = await updateServerSyncStatus(regId, {
      status: 'synced',
      attempts,
      error: null,
    });
    return res.status(200).json({
      ok: true,
      confirmed: Boolean(writeRes.confirmed),
      registrationId: regId,
      action: writeRes.action,
      row: writeRes.row || null,
      mode: writeRes.mode,
      serverUpdated,
    });
  } catch (err) {
    const errMsg = String(err?.message || err).slice(0, 300);
    await updateServerSyncStatus(regId, {
      status: 'failed',
      attempts,
      error: errMsg,
    });
    return res.status(502).json({
      ok: false,
      confirmed: false,
      registrationId: regId,
      mode: config.mode,
      error: errMsg,
    });
  }
}
