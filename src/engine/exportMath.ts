import { ExportOptions, MapDocument, PrintPresetId } from '../types/map';

export interface PrintPresetSpec {
  id: PrintPresetId;
  name: string;
  subtitle: string;
  widthMm: number;
  heightMm: number;
  fixedPixels?: { width: number; height: number };
}

export const PRINT_PRESETS: PrintPresetSpec[] = [
  {
    id: 'a4-landscape',
    name: 'A4 Print',
    subtitle: '297 × 210 mm',
    widthMm: 297,
    heightMm: 210,
  },
  {
    id: 'a3-landscape',
    name: 'A3 Poster',
    subtitle: '420 × 297 mm',
    widthMm: 420,
    heightMm: 297,
  },
  {
    id: 'letter-landscape',
    name: 'US Letter',
    subtitle: '11 × 8.5 in',
    widthMm: 279.4,
    heightMm: 215.9,
  },
  {
    id: 'poster-18x24',
    name: 'Tabletop Poster',
    subtitle: '24 × 18 in',
    widthMm: 609.6,
    heightMm: 457.2,
  },
  {
    id: 'uhd-4k',
    name: '4K Digital',
    subtitle: '3840 × 2160 px',
    widthMm: 325.12,
    heightMm: 182.88,
    fixedPixels: { width: 3840, height: 2160 },
  },
  {
    id: 'custom',
    name: 'Custom Size',
    subtitle: 'Millimeters',
    widthMm: 300,
    heightMm: 210,
  },
];

export const MM_PER_INCH = 25.4;
export const PRINT_BLEED_MM = 3;
export const MAX_BROWSER_CANVAS_EDGE = 7680; // Safe cross-tablet canvas allocation ceiling

export interface PrintDimensions {
  trimWidthPx: number;
  trimHeightPx: number;
  bleedPx: number;
  totalWidthPx: number;
  totalHeightPx: number;
  widthMm: number;
  heightMm: number;
  effectiveDpi: number;
  clamped: boolean;
  estimatedMbPng: number;
  estimatedMbJpeg: number;
}

export function calculatePrintDimensions(options: ExportOptions): PrintDimensions {
  const preset =
    PRINT_PRESETS.find((p) => p.id === options.presetId) ?? PRINT_PRESETS[0];

  const widthMm =
    options.presetId === 'custom'
      ? Math.max(50, Math.min(1200, options.customWidthMm || 300))
      : preset.widthMm;
  const heightMm =
    options.presetId === 'custom'
      ? Math.max(50, Math.min(1200, options.customHeightMm || 210))
      : preset.heightMm;

  let trimWidthPx = preset.fixedPixels
    ? preset.fixedPixels.width
    : Math.round((widthMm / MM_PER_INCH) * options.dpi);
  let trimHeightPx = preset.fixedPixels
    ? preset.fixedPixels.height
    : Math.round((heightMm / MM_PER_INCH) * options.dpi);

  let bleedPx = options.includeBleedAndCropMarks
    ? Math.round((PRINT_BLEED_MM / MM_PER_INCH) * options.dpi)
    : 0;

  let totalWidthPx = trimWidthPx + bleedPx * 2;
  let totalHeightPx = trimHeightPx + bleedPx * 2;
  let clamped = false;
  let effectiveDpi: number = options.dpi;

  const maxEdge = Math.max(totalWidthPx, totalHeightPx);
  if (maxEdge > MAX_BROWSER_CANVAS_EDGE) {
    const ratio = MAX_BROWSER_CANVAS_EDGE / maxEdge;
    trimWidthPx = Math.round(trimWidthPx * ratio);
    trimHeightPx = Math.round(trimHeightPx * ratio);
    bleedPx = Math.round(bleedPx * ratio);
    totalWidthPx = trimWidthPx + bleedPx * 2;
    totalHeightPx = trimHeightPx + bleedPx * 2;
    effectiveDpi = Math.round(options.dpi * ratio);
    clamped = true;
  }

  const pixels = totalWidthPx * totalHeightPx;
  const estimatedMbPng = Math.max(0.3, Number(((pixels * 0.95) / (1024 * 1024)).toFixed(1)));
  const estimatedMbJpeg = Math.max(0.1, Number(((pixels * 0.24) / (1024 * 1024)).toFixed(1)));

  return {
    trimWidthPx,
    trimHeightPx,
    bleedPx,
    totalWidthPx,
    totalHeightPx,
    widthMm,
    heightMm,
    effectiveDpi,
    clamped,
    estimatedMbPng,
    estimatedMbJpeg,
  };
}

/**
 * Draw crisp print-shop corner crop marks around the trim box inside the bleed margin.
 */
export function drawPrintCropMarks(
  ctx: CanvasRenderingContext2D,
  totalWidth: number,
  totalHeight: number,
  bleedPx: number
): void {
  if (bleedPx <= 4) return;
  const markLen = Math.max(10, Math.round(bleedPx * 0.72));
  const gap = Math.max(3, Math.round(bleedPx * 0.2));

  ctx.save();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = Math.max(1, Math.round(bleedPx * 0.04));

  const x1 = bleedPx;
  const x2 = totalWidth - bleedPx;
  const y1 = bleedPx;
  const y2 = totalHeight - bleedPx;

  ctx.beginPath();
  // Top-left
  ctx.moveTo(x1 - gap - markLen, y1);
  ctx.lineTo(x1 - gap, y1);
  ctx.moveTo(x1, y1 - gap - markLen);
  ctx.lineTo(x1, y1 - gap);
  // Top-right
  ctx.moveTo(x2 + gap, y1);
  ctx.lineTo(x2 + gap + markLen, y1);
  ctx.moveTo(x2, y1 - gap - markLen);
  ctx.lineTo(x2, y1 - gap);
  // Bottom-left
  ctx.moveTo(x1 - gap - markLen, y2);
  ctx.lineTo(x1 - gap, y2);
  ctx.moveTo(x1, y2 + gap);
  ctx.lineTo(x1, y2 + gap + markLen);
  // Bottom-right
  ctx.moveTo(x2 + gap, y2);
  ctx.lineTo(x2 + gap + markLen, y2);
  ctx.moveTo(x2, y2 + gap);
  ctx.lineTo(x2, y2 + gap + markLen);
  ctx.stroke();
  ctx.restore();
}

/**
 * Build a genuine, standards-compliant single-page PDF 1.4 binary containing an embedded
 * high-resolution DCTDecode (JPEG) image sized precisely to physical print dimensions in mm.
 */
export function buildSinglePagePdf(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  pageWidthMm: number,
  pageHeightMm: number
): Uint8Array {
  const ptWidth = ((pageWidthMm / MM_PER_INCH) * 72).toFixed(2);
  const ptHeight = ((pageHeightMm / MM_PER_INCH) * 72).toFixed(2);

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0 is free
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    bytePos += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets.push(bytePos);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(bytePos);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(bytePos);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptWidth} ${ptHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (raw JPEG DCT stream)
  offsets.push(bytePos);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page content stream placing image across full MediaBox
  const contentStream = `q\n${ptWidth} 0 0 ${ptHeight} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(bytePos);
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // Cross-reference table
  const xrefPos = bytePos;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const c of chunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  return out;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function sanitizeFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'fantasy-map';
}

export function serializeProjectJson(doc: MapDocument): string {
  return JSON.stringify(
    {
      format: 'cartograph-studio-project',
      version: 1,
      document: doc,
    },
    null,
    2
  );
}

export function parseProjectJson(raw: string): MapDocument | null {
  try {
    const parsed = JSON.parse(raw);
    const candidate = parsed?.document ?? parsed;
    if (
      candidate &&
      typeof candidate.title === 'string' &&
      typeof candidate.width === 'number' &&
      typeof candidate.height === 'number' &&
      Array.isArray(candidate.layers) &&
      candidate.layers.length > 0 &&
      candidate.style
    ) {
      return candidate as MapDocument;
    }
    return null;
  } catch {
    return null;
  }
}
