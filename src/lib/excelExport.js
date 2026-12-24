import * as XLSX from 'xlsx';

function parseDateValue(ts) {
  if (!ts) return null;
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts.toDate === 'function') {
    const d = ts.toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (ts.seconds) {
    const d = new Date(ts.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function formatTimestamp(ts) {
  const d = parseDateValue(ts);
  if (!d) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Filters registration rows by inclusive YYYY-MM-DD start and end dates.
 */
export function filterRegistrationsByDateRange(rows, fromDate, toDate) {
  if (!fromDate && !toDate) return rows;
  const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : -Infinity;
  const toMs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : Infinity;

  return rows.filter((r) => {
    const d = parseDateValue(r.createdAt || r.createdAtISO);
    if (!d) return false;
    const ms = d.getTime();
    return ms >= fromMs && ms <= toMs;
  });
}

/**
 * Exports registration records to a properly formatted XLSX spreadsheet matching
 * the Google Sheets A–J column schema plus reporting metadata.
 */
export function exportRegistrationsToExcel(rows, filenamePrefix = 'sankranti-registrations') {
  const data = rows.map((r) => ({
    'Registration ID': r.registrationId || r.id || '',
    'Full Name': r.fullName || '',
    'Roll Number': r.rollNumber || '',
    Department: r.department || '',
    'Academic Year': r.academicYear || '',
    'Phone Number': r.phone || '',
    Email: r.email || '',
    'Selected Event': r.eventName || '',
    'Registration Date': formatTimestamp(r.createdAt || r.createdAtISO),
    'Registration Status': String(r.status || 'confirmed').replace('_', ' ').toUpperCase(),
    'Pass Generated': r.passGenerated ? 'YES' : 'NO',
    'Sheets Sync Status': String(r.sheetsSyncStatus || 'pending').toUpperCase(),
    'Checked In At': formatTimestamp(r.checkedInAt),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  worksheet['!cols'] = [
    { wch: 16 },
    { wch: 24 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 28 },
    { wch: 26 },
    { wch: 22 },
    { wch: 18 },
    { wch: 15 },
    { wch: 18 },
    { wch: 22 },
  ];

  // Auto-filter enabled on header row
  if (data.length > 0) {
    worksheet['!autofilter'] = { ref: `A1:M${data.length + 1}` };
  }

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Registrations');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `${filenamePrefix}-${dateTag}.xlsx`);
}
