/**
 * Zero-dependency A4-landscape (842 x 595 pt) PDF 1.4 generator for Learn Wise
 * kid certificates. Produces a genuine .pdf binary so 1-tap download and
 * WhatsApp/OS file sharing work cleanly without a browser print dialog.
 */

export type CertificatePdfInput = {
  appName: string;
  certificateNo: string;
  title: string;
  childName: string;
  categoryLabel: string;
  wordCount: number | null;
  issuedAt: Date | string;
};

function asciiSafe(input: string): string {
  // Standard PDF Type1 Helvetica supports WinAnsi/ASCII; strip emoji & non-latin1 safely.
  return input
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function pdfEscape(input: string): string {
  return asciiSafe(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatDateIn(value: Date | string): string {
  try {
    return new Date(value).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(value);
  }
}

/** Approximate centered X coordinate for Helvetica text on 842pt-wide page. */
function centerX(text: string, fontSize: number, bold = false): number {
  const factor = bold ? 0.56 : 0.52;
  const width = asciiSafe(text).length * fontSize * factor;
  return Math.max(54, Math.round((842 - width) / 2));
}

export function buildCertificatePdfBuffer(c: CertificatePdfInput): Buffer {
  const appName = asciiSafe(c.appName || "LEARN WISE").toUpperCase();
  const childName = asciiSafe(c.childName || "Super Star");
  const topic = asciiSafe(c.categoryLabel || c.title || "Vocabulary");
  const subtitle = c.wordCount
    ? `for learning all ${c.wordCount} words in`
    : "for completing";
  const dateText = formatDateIn(c.issuedAt);
  const certNo = asciiSafe(c.certificateNo);

  const ops: string[] = [];

  // Soft pastel background
  ops.push("0.98 0.96 1.00 rg 0 0 842 595 re f");

  // Rainbow outer border stripes
  const rainbow: Array<[number, number, number]> = [
    [1.0, 0.32, 0.32],
    [1.0, 0.60, 0.0],
    [1.0, 0.84, 0.0],
    [0.30, 0.69, 0.31],
    [0.13, 0.59, 0.95],
    [0.49, 0.30, 1.0],
    [0.88, 0.25, 0.98],
  ];
  const segW = 794 / rainbow.length;
  rainbow.forEach(([r, g, b], i) => {
    const x = 24 + i * segW;
    ops.push(`${r} ${g} ${b} rg ${x.toFixed(1)} 24 ${(segW + 1).toFixed(1)} 547 re f`);
  });

  // Inner cream/white card
  ops.push("1.00 0.98 0.94 rg 36 36 770 523 re f");
  // Subtle purple inner frame line
  ops.push("0.70 0.62 0.86 RG 2 w 48 48 746 499 re S");

  // Top brand
  ops.push("0.49 0.30 1.00 rg");
  ops.push(`BT /F2 24 Tf ${centerX(appName, 24, true)} 495 Td (${pdfEscape(appName)}) Tj ET`);

  // Ribbon banner
  ops.push("0.93 0.25 0.48 rg 171 432 500 44 re f");
  const ribbonText = "CERTIFICATE OF ACHIEVEMENT";
  ops.push("1 1 1 rg");
  ops.push(`BT /F2 20 Tf ${centerX(ribbonText, 20, true)} 447 Td (${pdfEscape(ribbonText)}) Tj ET`);

  // Presented to
  const lead = "This certificate is proudly presented to";
  ops.push("0.36 0.25 0.22 rg");
  ops.push(`BT /F1 16 Tf ${centerX(lead, 16, false)} 392 Td (${pdfEscape(lead)}) Tj ET`);

  // Child name (large bold purple)
  ops.push("0.19 0.11 0.57 rg");
  ops.push(`BT /F2 42 Tf ${centerX(childName, 42, true)} 334 Td (${pdfEscape(childName)}) Tj ET`);

  // Gold accent bar under name
  ops.push("1.00 0.65 0.00 rg 221 318 400 5 re f");

  // Subtitle
  ops.push("0.22 0.28 0.31 rg");
  ops.push(`BT /F1 16 Tf ${centerX(subtitle, 16, false)} 284 Td (${pdfEscape(subtitle)}) Tj ET`);

  // Green topic pill
  ops.push("0.91 0.96 0.91 rg 211 218 420 50 re f");
  ops.push("0.40 0.73 0.42 RG 2 w 211 218 420 50 re S");
  ops.push("0.18 0.49 0.20 rg");
  ops.push(`BT /F2 26 Tf ${centerX(topic, 26, true)} 234 Td (${pdfEscape(topic)}) Tj ET`);

  // Cheer line
  const cheer = "Super job! Keep shining!";
  ops.push("0.96 0.49 0.00 rg");
  ops.push(`BT /F2 17 Tf ${centerX(cheer, 17, true)} 182 Td (${pdfEscape(cheer)}) Tj ET`);

  // Footer boxes: Date (left), Team (center), Cert No (right)
  ops.push("1 1 1 rg 76 78 210 66 re f");
  ops.push("0.88 0.84 1.00 RG 1.5 w 76 78 210 66 re S");
  ops.push("0.19 0.11 0.57 rg");
  ops.push(`BT /F2 14 Tf 92 118 Td (${pdfEscape(dateText)}) Tj ET`);
  ops.push("0.43 0.43 0.50 rg");
  ops.push("BT /F1 11 Tf 92 96 Td (Date of completion) Tj ET");

  // Center signature
  ops.push("0.70 0.62 0.86 RG 1.5 w 336 116 m 506 116 l S");
  const team = `${appName} Team`;
  ops.push("0.19 0.11 0.57 rg");
  ops.push(`BT /F2 14 Tf ${centerX(team, 14, true)} 98 Td (${pdfEscape(team)}) Tj ET`);
  const academy = "Kids Learning Academy";
  ops.push("0.43 0.43 0.50 rg");
  ops.push(`BT /F1 11 Tf ${centerX(academy, 11, false)} 82 Td (${pdfEscape(academy)}) Tj ET`);

  // Right Cert No
  ops.push("1 1 1 rg 556 78 210 66 re f");
  ops.push("0.88 0.84 1.00 RG 1.5 w 556 78 210 66 re S");
  ops.push("0.19 0.11 0.57 rg");
  ops.push(`BT /F2 14 Tf 572 118 Td (${pdfEscape(certNo)}) Tj ET`);
  ops.push("0.43 0.43 0.50 rg");
  ops.push("BT /F1 11 Tf 572 96 Td (Certificate No.) Tj ET");

  const stream = ops.join("\n");
  const streamLen = Buffer.byteLength(stream, "utf8");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
