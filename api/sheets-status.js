import {
  checkSheetsConnection,
  getSheetsConfig,
  verifyFirebaseAdmin,
} from './_sheets.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const adminCheck = await verifyFirebaseAdmin(req);
  if (!adminCheck.ok) {
    return res.status(adminCheck.status).json({ ok: false, error: adminCheck.error });
  }

  const config = getSheetsConfig();
  const status = await checkSheetsConnection(config);
  return res.status(200).json({ ok: status.connected, ...status });
}
