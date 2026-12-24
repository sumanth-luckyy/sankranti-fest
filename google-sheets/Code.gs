/**
 * Google Apps Script Web App — Idempotent Sankranti Fest Registration Sync
 *
 * SETUP:
 * 1. Create a new Google Sheet named "Sankranti Fest 2027 Registrations".
 * 2. Open Extensions → Apps Script, paste this code into Code.gs, and save.
 * 3. Go to Project Settings → Script Properties and add:
 *      SYNC_SECRET = <strong random secret matching Firebase Functions secret>
 *      SHEET_NAME  = Registrations
 * 4. Click Deploy → New deployment → Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone (requests are verified strictly by SYNC_SECRET!)
 * 5. Copy the Web App URL into Firebase Functions secret GOOGLE_SHEETS_WEBHOOK_URL.
 *    NEVER place this URL or SYNC_SECRET inside frontend React code.
 */

const HEADERS = [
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

function sanitizeCell_(value) {
  const str = String(value == null ? '' : value);
  // Prevent Google Sheets from treating phone numbers (+91...) or untrusted input as formulas
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function getOrCreateSheet_() {
  const props = PropertiesService.getScriptProperties();
  const sheetName = props.getProperty('SHEET_NAME') || 'Registrations';
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  // Initialize formatted header row A–J if sheet is empty
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange
      .setFontWeight('bold')
      .setFontColor('#ffffff')
      .setBackground('#042f8a')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 10, 175);
    // Format Phone Number column (F) as plain text so leading + or 0 is preserved
    sheet.getRange('F:F').setNumberFormat('@');
  }
  return { sheet, ss, sheetName };
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // Prevent concurrent writes from creating duplicate rows
    lock.waitLock(15000);

    const expectedSecret = PropertiesService.getScriptProperties().getProperty('SYNC_SECRET');
    if (!expectedSecret) {
      return jsonResponse_({ ok: false, error: 'SYNC_SECRET script property is not configured.' });
    }

    const body = JSON.parse(e.postData.contents || '{}');
    if (body.secret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: 'Unauthorized request.' });
    }

    const reg = body.registration || {};
    const regId = String(reg.registrationId || '').trim().toUpperCase();
    if (!regId) {
      return jsonResponse_({ ok: false, error: 'Missing registrationId.' });
    }

    const { sheet, ss, sheetName } = getOrCreateSheet_();
    const rowValues = [
      regId,                                                                        // A: Registration ID
      sanitizeCell_(reg.fullName || ''),                                            // B: Full Name
      sanitizeCell_(reg.rollNumber || ''),                                          // C: Roll Number
      sanitizeCell_(reg.department || ''),                                          // D: Department
      sanitizeCell_(reg.academicYear || ''),                                        // E: Academic Year
      sanitizeCell_(reg.phone || ''),                                               // F: Phone Number
      sanitizeCell_(reg.email || ''),                                               // G: Email Address
      sanitizeCell_(reg.eventName || ''),                                           // H: Event
      sanitizeCell_(reg.registrationDate || ''),                                    // I: Registration Date
      sanitizeCell_(String(reg.status || 'confirmed').replace(/_/g, ' ').toUpperCase()), // J: Verification Status
    ];

    // Idempotent upsert: search Column A for an existing Registration ID
    const lastRow = sheet.getLastRow();
    let existingRowIndex = -1;
    if (lastRow >= 2) {
      const idColumn = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < idColumn.length; i++) {
        if (String(idColumn[i][0]).trim().toUpperCase() === regId) {
          existingRowIndex = i + 2;
          break;
        }
      }
    }

    if (existingRowIndex !== -1) {
      // Update existing row in-place — NEVER append a duplicate!
      sheet.getRange(existingRowIndex, 1, 1, rowValues.length).setValues([rowValues]);
      return jsonResponse_({
        ok: true,
        action: 'updated',
        registrationId: regId,
        row: existingRowIndex,
        sheetName: sheetName,
        spreadsheetTitle: ss.getName(),
      });
    }

    sheet.appendRow(rowValues);
    const insertedRow = sheet.getLastRow();
    return jsonResponse_({
      ok: true,
      action: 'inserted',
      registrationId: regId,
      row: insertedRow,
      sheetName: sheetName,
      spreadsheetTitle: ss.getName(),
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function doGet() {
  try {
    const props = PropertiesService.getScriptProperties();
    const sheetName = props.getProperty('SHEET_NAME') || 'Registrations';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const hasSecret = Boolean(props.getProperty('SYNC_SECRET'));
    return jsonResponse_({
      ok: hasSecret,
      service: 'Sankranti Fest Google Sheets Sync Endpoint',
      spreadsheetTitle: ss ? ss.getName() : '',
      sheetName: sheetName,
      error: hasSecret ? null : 'SYNC_SECRET script property is not configured.',
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
