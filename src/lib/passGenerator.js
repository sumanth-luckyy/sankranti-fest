import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

/**
 * Builds the public QR verification URL pointing to /verify/{registrationId}.
 * Contains ZERO personal information — strictly the unique opaque Registration ID.
 */
export function buildPassVerificationUrl(registrationId) {
  const safeToken = String(registrationId || '').trim().toUpperCase();
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sankranti-fest.web.app';
  return `${origin}/verify/${encodeURIComponent(safeToken)}`;
}

/**
 * Generates a high-resolution QR code data URL encoding the public verification URL.
 * Works when scanned with ANY normal mobile camera app OR the Admin QR Scanner.
 */
export async function generatePassQRDataUrl(registrationId) {
  const safeToken = String(registrationId || '').trim().toUpperCase();
  if (!safeToken || safeToken.length < 6) {
    throw new Error('Cannot generate QR code: missing or invalid Registration ID.');
  }

  const verifyUrl = buildPassVerificationUrl(safeToken);
  const dataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 480,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#041f5e',
      light: '#fffdf7',
    },
  });

  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('QR code image generation returned invalid output.');
  }
  return dataUrl;
}

/**
 * Extracts a clean display date string from Firestore Timestamp, ISO string, or Date.
 */
export function formatRegistrationDate(reg) {
  const candidates = [reg?.createdAt, reg?.createdAtISO];
  for (const ts of candidates) {
    if (!ts) continue;
    let date = null;
    if (typeof ts === 'string' || typeof ts === 'number') {
      date = new Date(ts);
    } else if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (typeof ts.seconds === 'number') {
      date = new Date(ts.seconds * 1000);
    }
    if (date && !Number.isNaN(date.getTime())) {
      return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }
  return '—';
}

function truncateText(value, maxLen) {
  const s = String(value || '—').trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

/**
 * Generates and downloads a crisp, festival-themed vector PDF Digital Registration Pass.
 * - Verifies all required data & QR output before declaring success.
 * - Never downloads a blank/empty PDF (validates blob byte size).
 * - Uses safe ObjectURL anchor download with mobile fallback.
 */
export async function downloadPassPDF(registration, settings) {
  if (!registration?.registrationId) {
    throw new Error('Registration ID is missing. Cannot generate PDF pass.');
  }

  const qrDataUrl = await generatePassQRDataUrl(registration.registrationId);

  // Landscape commemorative ticket size (220mm × 118mm)
  const W = 220;
  const H = 118;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [W, H],
    compress: true,
  });

  // Royal-cerulean blue backdrop with warm sunset accent wash (stepped vector bands)
  const bands = 28;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const r = Math.round(4 + (16 - 4) * t);
    const g = Math.round(31 + (70 - 31) * t);
    const b = Math.round(94 + (160 - 94) * t);
    doc.setFillColor(r, g, b);
    doc.rect((W / bands) * i, 0, W / bands + 0.6, H, 'F');
  }

  // Top tricolor festival stripe (crimson → amber → purple)
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 0, W / 3, 4.5, 'F');
  doc.setFillColor(250, 204, 21);
  doc.rect(W / 3, 0, W / 3, 4.5, 'F');
  doc.setFillColor(126, 34, 206);
  doc.rect((W / 3) * 2, 0, W / 3 + 0.5, 4.5, 'F');

  // Subtle decorative diamond kite motif on right top corner
  doc.setFillColor(249, 115, 22);
  doc.triangle(194, 11, 207, 21, 194, 34, 'F');
  doc.setFillColor(220, 38, 38);
  doc.triangle(194, 11, 181, 21, 194, 34, 'F');
  doc.setFillColor(250, 204, 21);
  doc.triangle(194, 21, 207, 21, 194, 34, 'F');
  doc.setFillColor(126, 34, 206);
  doc.triangle(194, 21, 181, 21, 194, 34, 'F');
  doc.setDrawColor(255, 247, 237);
  doc.setLineWidth(0.35);
  doc.line(194, 11, 194, 34);
  doc.line(181, 21, 207, 21);

  // Inner cream ticket body (left side)
  doc.setFillColor(255, 253, 247);
  doc.roundedRect(9, 11, 144, 96, 4.5, 4.5, 'F');

  // Festival title & college subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(234, 88, 12);
  doc.text('OFFICIAL DIGITAL REGISTRATION PASS', 16, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(4, 31, 94);
  doc.text(
    truncateText(`${settings?.festivalName || 'Sankranti Fest'} ${settings?.edition || '2027'}`, 28),
    16,
    29
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(truncateText(settings?.collegeName || 'Rama Chandra College of Engineering', 52), 16, 35);

  // Divider line
  doc.setDrawColor(251, 191, 36);
  doc.setLineWidth(0.6);
  doc.line(16, 39.5, 146, 39.5);

  // Row 1: Participant Full Name + Registration ID
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('PARTICIPANT FULL NAME', 16, 46.5);
  doc.text('REGISTRATION ID', 98, 46.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(15, 23, 42);
  doc.text(truncateText(registration.fullName, 26), 16, 53);

  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(194, 65, 12);
  doc.text(String(registration.registrationId), 98, 53);

  // Row 2: Roll Number | Department | Academic Year
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('ROLL NUMBER', 16, 63);
  doc.text('DEPARTMENT', 60, 63);
  doc.text('ACADEMIC YEAR', 112, 63);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(truncateText(registration.rollNumber, 16), 16, 69);
  doc.text(truncateText(registration.department, 20), 60, 69);
  doc.text(truncateText(registration.academicYear, 14), 112, 69);

  // Row 3: Selected Event + Registered Date
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text('SELECTED EVENT', 16, 79);
  doc.text('VENUE', 98, 79);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(4, 31, 94);
  doc.text(truncateText(registration.eventName, 30), 16, 85);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(truncateText(settings?.venue || 'College Grounds', 24), 98, 85);

  // Bottom Status pill + Date
  const rawStatus = String(registration.status || 'confirmed').toLowerCase();
  const isPreview = Boolean(registration.isPreview);
  const statusLabel = isPreview ? 'PREVIEW ONLY' : rawStatus.replace('_', ' ').toUpperCase();
  if (isPreview) {
    doc.setFillColor(254, 243, 199);
    doc.setTextColor(180, 83, 9);
  } else if (rawStatus === 'checked_in' || rawStatus === 'confirmed') {
    doc.setFillColor(220, 252, 231);
    doc.setTextColor(21, 128, 61);
  } else if (rawStatus === 'cancelled') {
    doc.setFillColor(254, 226, 226);
    doc.setTextColor(185, 28, 28);
  } else {
    doc.setFillColor(254, 243, 199);
    doc.setTextColor(180, 83, 9);
  }
  doc.roundedRect(16, 92, 34, 8, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text(statusLabel, 33, 97.2, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Issued: ${formatRegistrationDate(registration)}`, 55, 97.2);

  // Perforated vertical divider
  doc.setDrawColor(255, 255, 255);
  doc.setLineDashPattern([1.6, 1.6], 0);
  doc.setLineWidth(0.5);
  doc.line(159, 11, 159, 107);
  doc.setLineDashPattern([], 0);

  // Right QR Panel
  doc.setFillColor(255, 253, 247);
  doc.roundedRect(164, 37, 48, 62, 4.5, 4.5, 'F');
  doc.addImage(qrDataUrl, 'PNG', 167, 40.5, 42, 42, undefined, 'FAST');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(4, 31, 94);
  doc.text('SCAN FOR CHECK-IN', 188, 88, { align: 'center' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(194, 65, 12);
  doc.text(String(registration.registrationId), 188, 93.2, { align: 'center' });

  // Footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.9);
  doc.setTextColor(226, 232, 240);
  doc.text(
    'Carry a valid college ID card along with this pass. QR encodes unique Registration ID only (zero personal data).',
    9,
    112.5
  );

  // Validate generated PDF blob is non-empty before triggering download
  const pdfBlob = doc.output('blob');
  if (!pdfBlob || pdfBlob.size < 2000) {
    throw new Error('Generated PDF appears empty or corrupted. Please try again.');
  }

  const filename = `${registration.registrationId}-Sankranti-Pass.pdf`;
  const blobUrl = URL.createObjectURL(pdfBlob);

  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Revoke after browser has started downloading
    setTimeout(() => URL.revokeObjectURL(blobUrl), 6000);
  } catch {
    // Fallback for restricted mobile browsers
    window.open(blobUrl, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
  }

  return { filename, bytes: pdfBlob.size };
}
