import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, FileCode2, FileImage, FileText, Printer, X } from 'lucide-react';
import { ExportFormat, ExportOptions, MapDocument, PrintPresetId } from '../types/map';
import {
  PRINT_BLEED_MM,
  PRINT_PRESETS,
  buildSinglePagePdf,
  calculatePrintDimensions,
  dataUrlToBytes,
  drawPrintCropMarks,
  sanitizeFilename,
  serializeProjectJson,
} from '../engine/exportMath';
import { renderMapDocument } from '../engine/renderer';
import { MAP_THEMES } from '../data/themes';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  doc: MapDocument;
}

const DPI_CHOICES: (150 | 300 | 600)[] = [150, 300, 600];

const FORMAT_CHOICES: {
  id: ExportFormat;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'png', label: 'PNG Lossless', desc: 'Crisp poster & VTT', icon: FileImage },
  { id: 'pdf', label: 'Print PDF', desc: 'Exact mm page size', icon: Printer },
  { id: 'jpeg', label: 'JPEG High', desc: 'Compact print share', icon: FileText },
  { id: 'json', label: 'Project Backup', desc: 'Editable layers file', icon: FileCode2 },
];

export const ExportModal: React.FC<ExportModalProps> = ({ open, onClose, doc }) => {
  const [options, setOptions] = useState<ExportOptions>({
    presetId: 'a4-landscape',
    dpi: 300,
    customWidthMm: 360,
    customHeightMm: 250,
    format: 'png',
    includeBleedAndCropMarks: false,
    includeFrame: doc.style.showFrame,
    transparentOcean: false,
    jpegQuality: 0.94,
  });
  const [exporting, setExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const dims = useMemo(() => calculatePrintDimensions(options), [options]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleExport = async () => {
    setExporting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const baseName = sanitizeFilename(doc.title);

      if (options.format === 'json') {
        const json = serializeProjectJson(doc);
        const blob = new Blob([json], { type: 'application/json' });
        triggerDownload(blob, `${baseName}.cartograph.json`);
        setStatusMessage(`Saved layered project ${baseName}.cartograph.json`);
        setExporting(false);
        return;
      }

      // Allow UI button state to paint before synchronous high-res offscreen render
      await new Promise((r) => window.setTimeout(r, 30));

      const offscreen = document.createElement('canvas');
      offscreen.width = dims.totalWidthPx;
      offscreen.height = dims.totalHeightPx;
      const ctx = offscreen.getContext('2d');
      if (!ctx) {
        throw new Error('Could not allocate high-resolution export canvas.');
      }

      const theme = MAP_THEMES[doc.style.themeId] ?? MAP_THEMES.parchment;
      const useTransparent = options.format === 'png' && options.transparentOcean;

      if (!useTransparent) {
        ctx.fillStyle = options.includeBleedAndCropMarks ? '#FFFFFF' : theme.oceanDeep;
        ctx.fillRect(0, 0, dims.totalWidthPx, dims.totalHeightPx);
      }

      // Compute uniform aspect-preserving fit inside trim box (with bleed overflow fill if enabled)
      const scaleX = dims.trimWidthPx / doc.width;
      const scaleY = dims.trimHeightPx / doc.height;
      const coverScale = Math.max(scaleX, scaleY);
      const drawW = doc.width * coverScale;
      const drawH = doc.height * coverScale;
      const offsetX = dims.bleedPx + (dims.trimWidthPx - drawW) / 2;
      const offsetY = dims.bleedPx + (dims.trimHeightPx - drawH) / 2;

      ctx.save();
      if (options.includeBleedAndCropMarks) {
        // Clip map into trim + bleed area leaving clean corner margin for crop marks
        ctx.beginPath();
        ctx.rect(
          Math.round(dims.bleedPx * 0.35),
          Math.round(dims.bleedPx * 0.35),
          dims.totalWidthPx - Math.round(dims.bleedPx * 0.7),
          dims.totalHeightPx - Math.round(dims.bleedPx * 0.7)
        );
        ctx.clip();
      }
      ctx.translate(offsetX, offsetY);
      ctx.scale(coverScale, coverScale);
      renderMapDocument(ctx, doc, {
        includeFrameOverride: options.includeFrame,
        transparentOcean: useTransparent,
        exportScale: coverScale,
      });
      ctx.restore();

      if (options.includeBleedAndCropMarks) {
        drawPrintCropMarks(ctx, dims.totalWidthPx, dims.totalHeightPx, dims.bleedPx);
      }

      if (options.format === 'png') {
        const blob = await new Promise<Blob | null>((resolve) =>
          offscreen.toBlob((b) => resolve(b), 'image/png')
        );
        if (!blob) throw new Error('Failed to encode PNG file.');
        triggerDownload(blob, `${baseName}-${dims.effectiveDpi}dpi.png`);
        setStatusMessage(
          `Exported ${dims.totalWidthPx} × ${dims.totalHeightPx} px PNG at ${dims.effectiveDpi} DPI.`
        );
      } else if (options.format === 'jpeg') {
        const blob = await new Promise<Blob | null>((resolve) =>
          offscreen.toBlob((b) => resolve(b), 'image/jpeg', options.jpegQuality)
        );
        if (!blob) throw new Error('Failed to encode JPEG file.');
        triggerDownload(blob, `${baseName}-${dims.effectiveDpi}dpi.jpg`);
        setStatusMessage(
          `Exported ${dims.totalWidthPx} × ${dims.totalHeightPx} px JPEG at ${dims.effectiveDpi} DPI.`
        );
      } else if (options.format === 'pdf') {
        const jpegDataUrl = offscreen.toDataURL('image/jpeg', 0.94);
        const jpegBytes = dataUrlToBytes(jpegDataUrl);
        const totalWidthMm =
          dims.widthMm + (options.includeBleedAndCropMarks ? PRINT_BLEED_MM * 2 : 0);
        const totalHeightMm =
          dims.heightMm + (options.includeBleedAndCropMarks ? PRINT_BLEED_MM * 2 : 0);
        const pdfBytes = buildSinglePagePdf(
          jpegBytes,
          dims.totalWidthPx,
          dims.totalHeightPx,
          totalWidthMm,
          totalHeightMm
        );
        const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], {
          type: 'application/pdf',
        });
        triggerDownload(pdfBlob, `${baseName}-print-${dims.effectiveDpi}dpi.pdf`);
        setStatusMessage(
          `Exported print-ready PDF (${Math.round(totalWidthMm)} × ${Math.round(totalHeightMm)} mm at ${dims.effectiveDpi} DPI).`
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Export failed. Try lowering DPI.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl bg-[#1A1A1E] border border-white/12 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="export-modal-title"
              className="text-xl font-semibold text-[#F4F2ED]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              High-Resolution Print & Export
            </h2>
            <p className="text-xs text-[#9C988F] mt-0.5">
              Vector coastlines, stamps, and calligraphy render natively at full print DPI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#A8A49B] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto studio-scroll space-y-6">
          {/* Format Selection */}
          <div>
            <h3 className="text-xs font-semibold text-[#A8A49B] mb-2.5">
              File Format
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FORMAT_CHOICES.map((fmt) => {
                const Icon = fmt.icon;
                const active = options.format === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setOptions((prev) => ({ ...prev, format: fmt.id }))}
                    aria-pressed={active}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[#C8923A]/18 border-[#C8923A] text-[#F4F2ED]'
                        : 'bg-[#222228] border-white/8 text-[#C8C4BC] hover:bg-white/8'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-2 text-[#C8923A]" />
                    <div className="text-xs font-semibold">{fmt.label}</div>
                    <div className="text-[11px] text-[#8D8980] mt-0.5">{fmt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {options.format !== 'json' && (
            <>
              {/* Paper Size Presets */}
              <div>
                <h3 className="text-xs font-semibold text-[#A8A49B] mb-2.5">
                  Paper & Poster Size
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRINT_PRESETS.map((preset) => {
                    const active = options.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            presetId: preset.id as PrintPresetId,
                          }))
                        }
                        aria-pressed={active}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          active
                            ? 'bg-[#C8923A]/18 border-[#C8923A] text-[#F4F2ED]'
                            : 'bg-[#222228] border-white/8 text-[#C8C4BC] hover:bg-white/8'
                        }`}
                      >
                        <div className="text-xs font-semibold">{preset.name}</div>
                        <div className="text-[11px] font-mono tabular-nums text-[#8D8980] mt-0.5">
                          {preset.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {options.presetId === 'custom' && (
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label
                        htmlFor="custom-width-mm"
                        className="block text-xs text-[#A8A49B] mb-1"
                      >
                        Width (mm)
                      </label>
                      <input
                        id="custom-width-mm"
                        type="number"
                        min={50}
                        max={1200}
                        value={options.customWidthMm}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            customWidthMm: Number(e.target.value),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg bg-[#232329] border border-white/12 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-height-mm"
                        className="block text-xs text-[#A8A49B] mb-1"
                      >
                        Height (mm)
                      </label>
                      <input
                        id="custom-height-mm"
                        type="number"
                        min={50}
                        max={1200}
                        value={options.customHeightMm}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            customHeightMm: Number(e.target.value),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg bg-[#232329] border border-white/12 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Resolution DPI & Print Shop Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-semibold text-[#A8A49B] mb-2">
                    Print Resolution
                  </h3>
                  <div className="grid grid-cols-3 gap-1.5">
                    {DPI_CHOICES.map((dpi) => (
                      <button
                        key={dpi}
                        type="button"
                        onClick={() => setOptions((prev) => ({ ...prev, dpi }))}
                        aria-pressed={options.dpi === dpi}
                        className={`h-10 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                          options.dpi === dpi
                            ? 'bg-[#C8923A] border-[#C8923A] text-[#14120F] font-semibold'
                            : 'bg-[#222228] border-white/8 text-[#C8C4BC] hover:bg-white/8'
                        }`}
                      >
                        {dpi} DPI
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#A8A49B] mb-2">
                    Print Finishing
                  </h3>
                  <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#222228] text-xs text-[#D4D0C8]">
                    <span>3mm Bleed & Crop Marks</span>
                    <input
                      type="checkbox"
                      checked={options.includeBleedAndCropMarks}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          includeBleedAndCropMarks: e.target.checked,
                        }))
                      }
                      className="w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#222228] text-xs text-[#D4D0C8]">
                    <span>Include Ornate Border</span>
                    <input
                      type="checkbox"
                      checked={options.includeFrame}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          includeFrame: e.target.checked,
                        }))
                      }
                      className="w-4 h-4"
                    />
                  </label>
                  {options.format === 'png' && (
                    <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#222228] text-xs text-[#D4D0C8]">
                      <span>Transparent Ocean (VTT)</span>
                      <input
                        type="checkbox"
                        checked={options.transparentOcean}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            transparentOcean: e.target.checked,
                          }))
                        }
                        className="w-4 h-4"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Calculated Output Summary */}
              <div
                data-testid="export-dimensions-summary"
                className="p-4 rounded-xl bg-[#141418] border border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-[#8D8980]">Output Dimensions</div>
                  <div className="text-base font-mono tabular-nums font-medium text-[#F4F2ED] mt-0.5">
                    {dims.totalWidthPx} × {dims.totalHeightPx} px
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#8D8980]">Print Spec</div>
                  <div className="text-xs font-mono tabular-nums text-[#D4D0C8] mt-1">
                    {Math.round(dims.widthMm)} × {Math.round(dims.heightMm)} mm ·{' '}
                    {dims.effectiveDpi} DPI · ~
                    {options.format === 'png'
                      ? dims.estimatedMbPng
                      : dims.estimatedMbJpeg}{' '}
                    MB
                  </div>
                </div>
              </div>
            </>
          )}

          {statusMessage && (
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/30 text-xs text-red-200"
            >
              {errorMessage}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#16161A] flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl text-xs font-medium text-[#C8C4BC] hover:text-white hover:bg-white/8 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="h-11 px-6 rounded-xl bg-[#C8923A] hover:bg-[#D6A049] disabled:opacity-50 text-[#14120F] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>
              {exporting
                ? 'Rendering Print File...'
                : options.format === 'json'
                  ? 'Save Project File'
                  : `Download ${options.format.toUpperCase()}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
