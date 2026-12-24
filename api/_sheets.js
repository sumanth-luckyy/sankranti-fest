import crypto from 'node:crypto';

export const REQUIRED_HEADERS = [
  'Registration ID',
  'Full Name',
  'Roll Number',
  'Department',
  'Academic Year',
  'Phone Number',
  'Email Address',
  'Event',
  'Registration Date',
  'Verification Status',
];

const DEFAULT_SHEET_NAME = 'Registrations';
const ALLOWED_STATUSES = new Set(['CONFIRMED', 'CHECKED IN', 'CHECKED_IN', 'PENDING', 'CANCELLED']);

// Small in-memory caches for warm Vercel serverless invocations
let cachedServiceToken = { key: '', token: '', expiresAt: 0 };
let cachedFirebaseJwks = { certs: null, expiresAt: 0 };

function cleanEnv(value) {
  if (!value) return '';
  let v = String(value).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v.trim();
}

function normalizePrivateKey(raw) {
  return cleanEnv(raw).replace(/\\n/g, '\n');
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(normalized, 'base64');
}

export function getFirebaseProjectId() {
  return cleanEnv(
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    ''
  );
}

/**
 * Determines which Google Sheets backend is configured via server-only env vars.
 * Prefers direct Google Sheets API v4 (Service Account) when fully configured,
 * otherwise falls back to Google Apps Script Web App webhook.
 */
export function getSheetsConfig() {
  const sheetId = cleanEnv(process.env.GOOGLE_SHEET_ID || process.env.GOOGLE_SPREADSHEET_ID);
  const serviceEmail = cleanEnv(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
  const privateKey = normalizePrivateKey(process.env.GOOGLE_PRIVATE_KEY);
  const sheetName = cleanEnv(process.env.GOOGLE_SHEET_NAME) || DEFAULT_SHEET_NAME;

  const webhookUrl = cleanEnv(process.env.GOOGLE_SHEETS_WEBHOOK_URL);
  const syncSecret = cleanEnv(process.env.GOOGLE_SHEETS_SYNC_SECRET);

  if (sheetId && serviceEmail && privateKey) {
    return {
      configured: true,
      mode: 'service_account',
      sheetId,
      serviceEmail,
      privateKey,
      sheetName,
      missingEnvVars: [],
    };
  }

  if (webhookUrl && syncSecret) {
    return {
      configured: true,
      mode: 'apps_script',
      webhookUrl,
      syncSecret,
      sheetName,
      missingEnvVars: [],
    };
  }

  const missingSA = [];
  if (!sheetId) missingSA.push('GOOGLE_SHEET_ID');
  if (!serviceEmail) missingSA.push('GOOGLE_SERVICE_ACCOUNT_EMAIL');
  if (!privateKey) missingSA.push('GOOGLE_PRIVATE_KEY');

  const missingAS = [];
  if (!webhookUrl) missingAS.push('GOOGLE_SHEETS_WEBHOOK_URL');
  if (!syncSecret) missingAS.push('GOOGLE_SHEETS_SYNC_SECRET');

  return {
    configured: false,
    mode: 'none',
    sheetName,
    missingEnvVars: {
      serviceAccount: missingSA,
      appsScript: missingAS,
    },
  };
}

/**
 * Optional Firebase Admin service account config (separate from or same as Sheets SA).
 * When present, the server can read authoritative registrations/{id} docs and update
 * sheetsSyncStatus directly in Firestore.
 */
function getFirebaseAdminConfig() {
  const projectId = getFirebaseProjectId();
  const clientEmail = cleanEnv(process.env.FIREBASE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
  const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || process.env.GOOGLE_PRIVATE_KEY);
  if (!projectId || !clientEmail || !privateKey) return null;
  return { projectId, clientEmail, privateKey };
}

async function getOAuthToken({ clientEmail, privateKey, scope }) {
  const cacheKey = `${clientEmail}:${scope}`;
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    cachedServiceToken.key === cacheKey &&
    cachedServiceToken.token &&
    cachedServiceToken.expiresAt > nowSec + 60
  ) {
    return cachedServiceToken.token;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope,
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Google OAuth token failed (HTTP ${res.status})`);
  }

  cachedServiceToken = {
    key: cacheKey,
    token: data.access_token,
    expiresAt: nowSec + (Number(data.expires_in) || 3600),
  };
  return data.access_token;
}

export function formatDateIST(value) {
  if (!value) {
    return new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  const date =
    typeof value === 'object' && value.seconds
      ? new Date(value.seconds * 1000)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeStatusLabel(status) {
  const raw = String(status || 'confirmed').trim().toUpperCase().replace(/_/g, ' ');
  if (ALLOWED_STATUSES.has(raw) || ALLOWED_STATUSES.has(raw.replace(/ /g, '_'))) {
    return raw;
  }
  return 'CONFIRMED';
}

/**
 * Validates and normalizes a registration payload before writing to Google Sheets.
 */
export function validateRegistrationPayload(input) {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Invalid registration payload.' };
  }

  const registrationId = String(input.registrationId || input.id || '').trim().toUpperCase();
  const fullName = String(input.fullName || '').trim();
  const rollNumber = String(input.rollNumber || '').trim().toUpperCase();
  const department = String(input.department || '').trim();
  const academicYear = String(input.academicYear || '').trim();
  const phone = String(input.phone || '').replace(/[^\d+]/g, '');
  const email = String(input.email || '').trim().toLowerCase();
  const eventName = String(input.eventName || input.event || 'Kite Flying').trim();
  const registrationDate = input.registrationDate
    ? String(input.registrationDate).trim()
    : formatDateIST(input.createdAtISO || input.createdAt);
  const status = normalizeStatusLabel(input.status || input.verificationStatus);

  if (!/^SKT27-[A-Z0-9]{6}$/.test(registrationId)) {
    return { valid: false, error: `Invalid Registration ID format: ${registrationId || '(empty)'}` };
  }
  if (fullName.length < 2 || fullName.length > 100) {
    return { valid: false, error: 'Full Name must be 2–100 characters.' };
  }
  if (!/^[A-Z0-9\-/]{3,30}$/.test(rollNumber)) {
    return { valid: false, error: 'Invalid Roll Number format.' };
  }
  if (department.length < 2 || department.length > 50) {
    return { valid: false, error: 'Department must be 2–50 characters.' };
  }
  if (academicYear.length < 2 || academicYear.length > 30) {
    return { valid: false, error: 'Academic Year must be 2–30 characters.' };
  }
  if (!/^[+]?[0-9]{10,13}$/.test(phone)) {
    return { valid: false, error: 'Invalid Phone Number format.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return { valid: false, error: 'Invalid Email Address format.' };
  }
  if (eventName.length < 2 || eventName.length > 80) {
    return { valid: false, error: 'Invalid Event name.' };
  }

  return {
    valid: true,
    registration: {
      registrationId,
      fullName,
      rollNumber,
      department,
      academicYear,
      phone,
      email,
      eventName,
      registrationDate,
      status,
    },
  };
}

function buildRowValues(reg) {
  return [
    reg.registrationId,
    reg.fullName,
    reg.rollNumber,
    reg.department,
    reg.academicYear,
    reg.phone,
    reg.email,
    reg.eventName,
    reg.registrationDate,
    reg.status,
  ];
}

function quoteSheetName(name) {
  return `'${String(name).replace(/'/g, "''")}'`;
}

async function sheetsApiFetch(url, token, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text.slice(0, 200) };
    }
    if (!res.ok) {
      const apiMsg = json?.error?.message || json?.raw || `HTTP ${res.status}`;
      throw new Error(`Google Sheets API error (${res.status}): ${apiMsg}`);
    }
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

async function ensureSheetTabAndHeaders(config, token) {
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}`;
  const meta = await sheetsApiFetch(
    `${baseUrl}?fields=properties.title,sheets.properties(sheetId,title)`,
    token
  );

  const sheets = Array.isArray(meta.sheets) ? meta.sheets : [];
  const exists = sheets.some((s) => s?.properties?.title === config.sheetName);

  if (!exists) {
    await sheetsApiFetch(`${baseUrl}:batchUpdate`, token, {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: config.sheetName,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          },
        ],
      }),
    });
  }

  const headerRange = `${quoteSheetName(config.sheetName)}!A1:J1`;
  const current = await sheetsApiFetch(
    `${baseUrl}/values/${encodeURIComponent(headerRange)}`,
    token
  );
  const existingHeaders = Array.isArray(current.values?.[0]) ? current.values[0] : [];
  const headersMatch =
    existingHeaders.length === REQUIRED_HEADERS.length &&
    REQUIRED_HEADERS.every((h, idx) => existingHeaders[idx] === h);

  if (!headersMatch && existingHeaders.length === 0) {
    await sheetsApiFetch(
      `${baseUrl}/values/${encodeURIComponent(headerRange)}?valueInputOption=RAW`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({ range: headerRange, values: [REQUIRED_HEADERS] }),
      }
    );
  }

  return { spreadsheetTitle: meta?.properties?.title || '' };
}

async function syncViaServiceAccount(config, reg) {
  const token = await getOAuthToken({
    clientEmail: config.serviceEmail,
    privateKey: config.privateKey,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
  });

  const { spreadsheetTitle } = await ensureSheetTabAndHeaders(config, token);
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}`;
  const idRange = `${quoteSheetName(config.sheetName)}!A2:A`;
  const idRes = await sheetsApiFetch(`${baseUrl}/values/${encodeURIComponent(idRange)}`, token);
  const idRows = Array.isArray(idRes.values) ? idRes.values : [];

  let existingRowIndex = -1;
  for (let i = 0; i < idRows.length; i++) {
    const cellVal = String(idRows[i]?.[0] || '').trim().toUpperCase();
    if (cellVal === reg.registrationId) {
      existingRowIndex = i + 2;
      break;
    }
  }

  const rowValues = buildRowValues(reg);

  if (existingRowIndex !== -1) {
    const targetRange = `${quoteSheetName(config.sheetName)}!A${existingRowIndex}:J${existingRowIndex}`;
    const updated = await sheetsApiFetch(
      `${baseUrl}/values/${encodeURIComponent(targetRange)}?valueInputOption=RAW`,
      token,
      {
        method: 'PUT',
        body: JSON.stringify({ range: targetRange, values: [rowValues] }),
      }
    );
    if (!updated.updatedRows || updated.updatedRows < 1) {
      throw new Error('Google Sheets did not confirm updating the existing row.');
    }
    return {
      ok: true,
      confirmed: true,
      action: 'updated',
      row: existingRowIndex,
      mode: 'service_account',
      spreadsheetTitle,
    };
  }

  const appendRange = `${quoteSheetName(config.sheetName)}!A:J`;
  const appended = await sheetsApiFetch(
    `${baseUrl}/values/${encodeURIComponent(appendRange)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({ values: [rowValues] }),
    }
  );
  const updates = appended.updates || {};
  if (!updates.updatedRows || updates.updatedRows < 1) {
    throw new Error('Google Sheets did not confirm appending the new row.');
  }
  const rowMatch = String(updates.updatedRange || '').match(/![A-Z]+(\d+):/);
  return {
    ok: true,
    confirmed: true,
    action: 'inserted',
    row: rowMatch ? Number(rowMatch[1]) : null,
    updatedRange: updates.updatedRange || null,
    mode: 'service_account',
    spreadsheetTitle,
  };
}

async function syncViaAppsScript(config, reg) {
  let parsedUrl;
  try {
    parsedUrl = new URL(config.webhookUrl);
  } catch {
    throw new Error('GOOGLE_SHEETS_WEBHOOK_URL is not a valid URL.');
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('GOOGLE_SHEETS_WEBHOOK_URL must use https://.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(config.webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: config.syncSecret,
        registration: reg,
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
          'Apps Script returned HTML instead of JSON. Ensure Web App deployment access is set to "Anyone" and URL ends with /exec.'
        );
      }
      throw new Error(`Apps Script returned invalid response (HTTP ${response.status}).`);
    }

    if (!response.ok || result.ok !== true) {
      throw new Error(result.error || `Apps Script webhook responded with HTTP ${response.status}.`);
    }
    if (result.action !== 'inserted' && result.action !== 'updated') {
      throw new Error('Apps Script did not confirm whether the row was inserted or updated.');
    }

    return {
      ok: true,
      confirmed: true,
      action: result.action,
      row: result.row || null,
      mode: 'apps_script',
      spreadsheetTitle: result.spreadsheetTitle || '',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function syncRegistrationToSheetsBackend(config, reg) {
  if (!config?.configured) {
    throw new Error('Google Sheets backend environment variables are not configured on Vercel.');
  }
  if (config.mode === 'service_account') {
    return syncViaServiceAccount(config, reg);
  }
  if (config.mode === 'apps_script') {
    return syncViaAppsScript(config, reg);
  }
  throw new Error('Unsupported Google Sheets sync mode.');
}

export async function checkSheetsConnection(config) {
  const checkedAt = new Date().toISOString();
  if (!config?.configured) {
    return {
      configured: false,
      connected: false,
      mode: 'none',
      sheetName: config?.sheetName || DEFAULT_SHEET_NAME,
      missingEnvVars: config?.missingEnvVars || null,
      error: 'Google Sheets backend credentials are not configured in Vercel environment variables.',
      checkedAt,
    };
  }

  try {
    if (config.mode === 'service_account') {
      const token = await getOAuthToken({
        clientEmail: config.serviceEmail,
        privateKey: config.privateKey,
        scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
      });
      const meta = await sheetsApiFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.sheetId)}?fields=properties.title,sheets.properties.title`,
        token
      );
      const sheetTitles = (meta.sheets || []).map((s) => s?.properties?.title).filter(Boolean);
      return {
        configured: true,
        connected: true,
        mode: 'service_account',
        spreadsheetTitle: meta?.properties?.title || 'Connected Spreadsheet',
        sheetName: config.sheetName,
        sheetTabExists: sheetTitles.includes(config.sheetName),
        error: null,
        checkedAt,
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(config.webhookUrl, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
      });
      const rawText = await res.text();
      let json = {};
      try {
        json = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          'Apps Script URL returned HTML instead of JSON. Confirm deployment is a Web App with access set to "Anyone".'
        );
      }
      if (!res.ok || json.ok !== true) {
        throw new Error(json.error || `Apps Script health check failed (HTTP ${res.status}).`);
      }
      return {
        configured: true,
        connected: true,
        mode: 'apps_script',
        spreadsheetTitle: json.spreadsheetTitle || '',
        sheetName: json.sheetName || config.sheetName,
        sheetTabExists: true,
        error: null,
        checkedAt,
      };
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    return {
      configured: true,
      connected: false,
      mode: config.mode,
      sheetName: config.sheetName,
      error: String(err?.message || err).slice(0, 300),
      checkedAt,
    };
  }
}

async function getGoogleSecureTokenJwks() {
  const now = Date.now();
  if (cachedFirebaseJwks.certs && cachedFirebaseJwks.expiresAt > now) {
    return cachedFirebaseJwks.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) throw new Error('Could not fetch Google token verification keys.');
  const json = await res.json();
  cachedFirebaseJwks = {
    certs: Array.isArray(json.keys) ? json.keys : [],
    expiresAt: now + 60 * 60 * 1000,
  };
  return cachedFirebaseJwks.certs;
}

/**
 * Verifies a Firebase Auth ID token using Google's public JWKs and confirms
 * the caller has an active admins/{uid} document in Firestore.
 * Requires zero extra Firebase Admin secrets on Vercel!
 */
export async function verifyFirebaseAdmin(req) {
  const authHeader = String(req.headers?.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token.' };
  }
  const idToken = authHeader.slice(7).trim();
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Malformed authentication token.' };
  }

  const projectId = getFirebaseProjectId();
  if (!projectId) {
    return { ok: false, status: 500, error: 'FIREBASE_PROJECT_ID / VITE_FIREBASE_PROJECT_ID is not set.' };
  }

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'));
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8'));
    const signature = base64UrlDecode(parts[2]);

    if (header.alg !== 'RS256' || !header.kid) {
      return { ok: false, status: 401, error: 'Unsupported token algorithm.' };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
      return { ok: false, status: 401, error: 'Token project mismatch.' };
    }
    if (!payload.sub || typeof payload.sub !== 'string') {
      return { ok: false, status: 401, error: 'Invalid token subject.' };
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      return { ok: false, status: 401, error: 'Authentication token expired.' };
    }

    const keys = await getGoogleSecureTokenJwks();
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      return { ok: false, status: 401, error: 'Signing key not found.' };
    }

    const pubKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const verified = crypto.verify(
      'RSA-SHA256',
      Buffer.from(`${parts[0]}.${parts[1]}`),
      pubKey,
      signature
    );
    if (!verified) {
      return { ok: false, status: 401, error: 'Invalid token signature.' };
    }

    // Check active admin status in Firestore using caller's own Bearer token
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admins/${encodeURIComponent(payload.sub)}`;
    const fsRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!fsRes.ok) {
      return { ok: false, status: 403, error: 'Admin privileges required.' };
    }
    const fsDoc = await fsRes.json();
    const isActive = fsDoc?.fields?.active?.booleanValue === true;
    if (!isActive) {
      return { ok: false, status: 403, error: 'Admin account is inactive.' };
    }

    return { ok: true, uid: payload.sub, email: payload.email || '' };
  } catch (err) {
    return { ok: false, status: 401, error: err?.message || 'Token verification failed.' };
  }
}

/**
 * Checks non-PII publicPasses/{registrationId} in Firestore to ensure a public
 * post-registration sync request corresponds to a real saved registration.
 */
export async function verifyPublicPassExists(registrationId) {
  const projectId = getFirebaseProjectId();
  if (!projectId) return { ok: false, reason: 'Missing Firebase project ID on server.' };
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/publicPasses/${encodeURIComponent(registrationId)}`;
  try {
    const res = await fetch(url);
    if (res.status === 404) return { ok: false, reason: 'Registration pass not found in Firestore.' };
    if (!res.ok) return { ok: false, reason: `Firestore check failed (HTTP ${res.status}).` };
    const doc = await res.json();
    return {
      ok: true,
      status: doc?.fields?.status?.stringValue || 'confirmed',
    };
  } catch (err) {
    return { ok: false, reason: err?.message || 'Could not reach Firestore.' };
  }
}

function readFirestoreField(field) {
  if (!field) return '';
  if (typeof field.stringValue === 'string') return field.stringValue;
  if (typeof field.integerValue !== 'undefined') return Number(field.integerValue);
  if (typeof field.doubleValue !== 'undefined') return Number(field.doubleValue);
  if (typeof field.booleanValue === 'boolean') return field.booleanValue;
  if (typeof field.timestampValue === 'string') return field.timestampValue;
  return '';
}

/**
 * Optional server-side Firestore read of authoritative registration document
 * when Firebase Admin / GCP service account has Firestore permissions.
 */
export async function readAuthoritativeRegistration(registrationId) {
  const adminCfg = getFirebaseAdminConfig();
  if (!adminCfg) return null;
  try {
    const token = await getOAuthToken({
      clientEmail: adminCfg.clientEmail,
      privateKey: adminCfg.privateKey,
      scope: 'https://www.googleapis.com/auth/datastore',
    });
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(adminCfg.projectId)}/databases/(default)/documents/registrations/${encodeURIComponent(registrationId)}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const doc = await res.json();
    const f = doc.fields || {};
    return {
      registrationId: readFirestoreField(f.registrationId) || registrationId,
      fullName: readFirestoreField(f.fullName),
      rollNumber: readFirestoreField(f.rollNumber),
      department: readFirestoreField(f.department),
      academicYear: readFirestoreField(f.academicYear),
      phone: readFirestoreField(f.phone),
      email: readFirestoreField(f.email),
      eventName: readFirestoreField(f.eventName) || 'Kite Flying',
      createdAt: readFirestoreField(f.createdAt),
      status: readFirestoreField(f.status) || 'confirmed',
      sheetsSyncAttempts: Number(readFirestoreField(f.sheetsSyncAttempts)) || 0,
    };
  } catch {
    return null;
  }
}

/**
 * Optional server-side Firestore write of sync metadata when Firebase Admin
 * service account has Firestore permissions.
 */
export async function updateServerSyncStatus(registrationId, { status, attempts, error = null }) {
  const adminCfg = getFirebaseAdminConfig();
  if (!adminCfg) return false;
  try {
    const token = await getOAuthToken({
      clientEmail: adminCfg.clientEmail,
      privateKey: adminCfg.privateKey,
      scope: 'https://www.googleapis.com/auth/datastore',
    });
    const mask = ['sheetsSyncStatus', 'sheetsSyncAttempts', 'sheetsSyncError'];
    const fields = {
      sheetsSyncStatus: { stringValue: status },
      sheetsSyncAttempts: { integerValue: String(Number(attempts) || 1) },
      sheetsSyncError: error ? { stringValue: String(error).slice(0, 300) } : { nullValue: null },
    };
    if (status === 'synced') {
      mask.push('sheetsSyncedAt');
      fields.sheetsSyncedAt = { timestampValue: new Date().toISOString() };
    }
    const params = mask.map((m) => `updateMask.fieldPaths=${encodeURIComponent(m)}`).join('&');
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(adminCfg.projectId)}/databases/(default)/documents/registrations/${encodeURIComponent(registrationId)}?${params}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
