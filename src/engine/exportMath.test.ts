import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSinglePagePdf,
  calculatePrintDimensions,
  parseProjectJson,
  sanitizeFilename,
  serializeProjectJson,
} from './exportMath';
import { createStarterMapDocument } from '../data/themes';
import { ExportOptions } from '../types/map';

const baseOpts: ExportOptions = {
  presetId: 'a4-landscape',
  dpi: 300,
  customWidthMm: 300,
  customHeightMm: 210,
  format: 'png',
  includeBleedAndCropMarks: false,
  includeFrame: true,
  transparentOcean: false,
  jpegQuality: 0.94,
};

test('calculatePrintDimensions computes exact 300 DPI A4 and A3 print pixels', () => {
  const a4 = calculatePrintDimensions(baseOpts);
  assert.equal(a4.trimWidthPx, 3508);
  assert.equal(a4.trimHeightPx, 2480);
  assert.equal(a4.bleedPx, 0);

  const a3 = calculatePrintDimensions({ ...baseOpts, presetId: 'a3-landscape' });
  assert.equal(a3.trimWidthPx, 4961);
  assert.equal(a3.trimHeightPx, 3508);
});

test('bleed option adds 3mm bleed around all edges', () => {
  const withBleed = calculatePrintDimensions({
    ...baseOpts,
    includeBleedAndCropMarks: true,
  });
  assert.equal(withBleed.bleedPx, 35); // 3mm / 25.4 * 300 = 35.43 -> 35
  assert.equal(withBleed.totalWidthPx, withBleed.trimWidthPx + 70);
  assert.equal(withBleed.totalHeightPx, withBleed.trimHeightPx + 70);
});

test('buildSinglePagePdf emits valid PDF 1.4 binary with MediaBox and embedded JPEG stream', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBytes = buildSinglePagePdf(fakeJpeg, 3508, 2480, 297, 210);
  const text = new TextDecoder('latin1').decode(pdfBytes);

  assert.ok(text.startsWith('%PDF-1.4\n'), 'PDF should start with %PDF-1.4 header');
  assert.ok(text.includes('/MediaBox [0 0 841.89 595.28]'), 'A4 landscape MediaBox in points');
  assert.ok(text.includes('/Filter /DCTDecode /Length 8'), 'JPEG stream length embedded');
  assert.ok(text.trimEnd().endsWith('%%EOF'), 'PDF must end with %%EOF');
});

test('project JSON serialization round-trips starter map cleanly', () => {
  const starter = createStarterMapDocument();
  const serialized = serializeProjectJson(starter);
  const restored = parseProjectJson(serialized);
  assert.ok(restored);
  assert.equal(restored.title, starter.title);
  assert.equal(restored.layers.length, starter.layers.length);
  assert.equal(sanitizeFilename('The Sundered Isles of Valdris!'), 'the-sundered-isles-of-valdris');
});
