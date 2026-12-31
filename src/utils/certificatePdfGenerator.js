import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

function loadImageAsDataUrl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function getPublicVerificationUrl(certificateNumber) {
  const origin =
    typeof window !== 'undefined' && window.location.hostname.includes('learndepthacademy.com')
      ? 'https://learndepthacademy.com'
      : typeof window !== 'undefined'
        ? window.location.origin
        : 'https://learndepthacademy.com';
  return `${origin}/verify-certificate/${encodeURIComponent(certificateNumber)}`;
}

export async function generateCertificatePdfBlob(certificate, template = null) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = 297;
  const height = 210;
  const verifyUrl = getPublicVerificationUrl(certificate.certificate_number);

  // Background
  doc.setFillColor(250, 251, 249);
  doc.rect(0, 0, width, height, 'F');

  // Deep Emerald Outer Frame
  doc.setDrawColor(0, 78, 53);
  doc.setLineWidth(3);
  doc.rect(10, 10, width - 20, height - 20);

  // Subtle Lime Inner Frame
  doc.setDrawColor(213, 238, 105);
  doc.setLineWidth(0.8);
  doc.rect(14.5, 14.5, width - 29, height - 29);

  // Top emerald header band accent
  doc.setFillColor(0, 78, 53);
  doc.rect(10, 10, width - 20, 6, 'F');

  // Logo
  const logoData = await loadImageAsDataUrl('/images/logold.png');
  if (logoData) {
    doc.addImage(logoData, 'PNG', 26, 24, 42, 14);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(0, 78, 53);
    doc.text('LEARNDEPTH ACADEMY', 26, 33);
  }

  // Heading
  const heading = template?.heading || 'Certificate of Completion';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(4, 104, 72);
  doc.text('LEARNDEPTH ACADEMY', width / 2, 34, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(15, 31, 24);
  doc.text(heading, width / 2, 52, { align: 'center' });

  // Lime divider
  doc.setDrawColor(213, 238, 105);
  doc.setLineWidth(1.5);
  doc.line(width / 2 - 40, 58, width / 2 + 40, 58);

  // Presented to
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(91, 107, 99);
  doc.text('This certificate is proudly presented to', width / 2, 72, { align: 'center' });

  // Student Name
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(0, 78, 53);
  doc.text(String(certificate.recipient_name || 'Student'), width / 2, 88, {
    align: 'center',
    maxWidth: 230,
  });

  // Description
  const desc =
    template?.description ||
    certificate.description ||
    'has successfully fulfilled all curriculum and assessment requirements for';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(75, 85, 99);
  doc.text(desc, width / 2, 102, { align: 'center', maxWidth: 220 });

  // Course Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(15, 31, 24);
  doc.text(String(certificate.certificate_title || 'Course'), width / 2, 117, {
    align: 'center',
    maxWidth: 230,
  });

  // Dates & Metadata
  const issuedStr = certificate.issued_date
    ? new Date(certificate.issued_date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';
  const completedStr = certificate.completion_date
    ? new Date(certificate.completion_date).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : issuedStr;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(91, 107, 99);
  doc.text(
    `Completed on ${completedStr}  ·  Issued on ${issuedStr}`,
    width / 2,
    132,
    { align: 'center' }
  );

  // Bottom Left: Issuer Block
  doc.setDrawColor(203, 213, 207);
  doc.setLineWidth(0.5);
  doc.line(28, 166, 98, 166);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 31, 24);
  doc.text(template?.issuer_name || certificate.issuer_name || 'LearnDepth Academy', 63, 173, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(91, 107, 99);
  doc.text(template?.issuer_designation || 'Authorized Signatory', 63, 179, {
    align: 'center',
  });

  // Bottom Center: Certificate ID & Verification Link
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(0, 78, 53);
  doc.text(`Certificate ID: ${certificate.certificate_number}`, width / 2, 168, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(91, 107, 99);
  doc.text(`Verify at: ${verifyUrl}`, width / 2, 175, { align: 'center', maxWidth: 110 });

  // Bottom Right: Scannable QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#003d29', light: '#fafbf9' },
    });
    doc.addImage(qrDataUrl, 'PNG', width - 58, 148, 30, 30);
    doc.setFontSize(7.5);
    doc.text('Scan to verify', width - 43, 182, { align: 'center' });
  } catch {
    // Ignore QR failure if canvas unavailable
  }

  return doc.output('blob');
}

export function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
