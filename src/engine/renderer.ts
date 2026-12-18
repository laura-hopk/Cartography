import { MAP_THEMES, MapThemePalette } from '../data/themes';
import { drawStampGlyph } from '../data/stamps';
import {
  LabelElement,
  MapDocument,
  MapLayer,
  StampElement,
  StrokeElement,
} from '../types/map';
import {
  buildOrganicBlobPoints,
  createRng,
  resamplePath,
} from './geometry';

let cachedPaperTile: HTMLCanvasElement | null = null;
let cachedLandCanvas: HTMLCanvasElement | null = null;
let cachedLayerCanvas: HTMLCanvasElement | null = null;
let cachedLandResultCanvas: HTMLCanvasElement | null = null;
let cachedLandResultKey: string | null = null;
let cachedFogCanvas: HTMLCanvasElement | null = null;
let cachedFogResultKey: string | null = null;

function getOffscreenCanvas(
  ref: 'land' | 'layer' | 'landResult' | 'fog',
  width: number,
  height: number
): HTMLCanvasElement {
  const existing =
    ref === 'land'
      ? cachedLandCanvas
      : ref === 'layer'
        ? cachedLayerCanvas
        : ref === 'fog'
          ? cachedFogCanvas
          : cachedLandResultCanvas;
  if (existing && existing.width === width && existing.height === height) {
    return existing;
  }
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  if (ref === 'land') cachedLandCanvas = c;
  else if (ref === 'layer') cachedLayerCanvas = c;
  else if (ref === 'fog') cachedFogCanvas = c;
  else cachedLandResultCanvas = c;
  return c;
}

function getPaperGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedPaperTile) {
    const size = 256;
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d');
    if (tctx) {
      const img = tctx.createImageData(size, size);
      const rng = createRng(13379);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rng() > 0.5 ? 255 : 40;
        const alpha = Math.floor(rng() * 18);
        img.data[i] = v;
        img.data[i + 1] = v - 6;
        img.data[i + 2] = v - 16;
        img.data[i + 3] = alpha;
      }
      tctx.putImageData(img, 0, 0);
      // Subtle paper fiber lines
      tctx.strokeStyle = 'rgba(110, 82, 48, 0.045)';
      tctx.lineWidth = 1;
      for (let f = 0; f < 45; f++) {
        const x = rng() * size;
        const y = rng() * size;
        const len = 10 + rng() * 24;
        const ang = rng() * Math.PI * 2;
        tctx.beginPath();
        tctx.moveTo(x, y);
        tctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        tctx.stroke();
      }
    }
    cachedPaperTile = tile;
  }
  return ctx.createPattern(cachedPaperTile, 'repeat');
}

function drawPolygonPath(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[]
): void {
  if (pts.length < 3) return;
  ctx.beginPath();
  const firstMidX = (pts[pts.length - 1].x + pts[0].x) / 2;
  const firstMidY = (pts[pts.length - 1].y + pts[0].y) / 2;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

function renderLandmassStrokesToMask(
  maskCtx: CanvasRenderingContext2D,
  strokes: StrokeElement[],
  scaleFactor: number
): void {
  maskCtx.save();
  maskCtx.scale(scaleFactor, scaleFactor);

  for (const stroke of strokes) {
    const isErase = stroke.brushKind === 'land-erase';
    maskCtx.globalCompositeOperation = isErase ? 'destination-out' : 'source-over';
    maskCtx.fillStyle = '#000000';

    const rng = createRng(stroke.seed);
    const step = Math.max(8, stroke.size * stroke.spacing * 0.48);
    const sampled = resamplePath(stroke.points, step);

    for (const pt of sampled) {
      const pressureMult = stroke.pressureSize ? 0.45 + pt.pressure * 0.65 : 1;
      const baseRadius = (stroke.size * 0.5) * pressureMult;

      if (stroke.brushKind === 'land-archipelago') {
        const count = 2 + Math.floor(rng() * 3);
        for (let k = 0; k < count; k++) {
          const ang = rng() * Math.PI * 2;
          const distOffset = rng() * baseRadius * 0.95;
          const isleR = baseRadius * (0.28 + rng() * 0.44);
          const blob = buildOrganicBlobPoints(
            pt.x + Math.cos(ang) * distOffset,
            pt.y + Math.sin(ang) * distOffset,
            isleR,
            stroke.roughness,
            rng,
            14
          );
          drawPolygonPath(maskCtx, blob);
          maskCtx.fill();
        }
      } else if (stroke.brushKind === 'land-caldera') {
        const outer = buildOrganicBlobPoints(pt.x, pt.y, baseRadius, stroke.roughness, rng, 18);
        drawPolygonPath(maskCtx, outer);
        maskCtx.fill();
        // Carve central lagoon
        maskCtx.save();
        maskCtx.globalCompositeOperation = 'destination-out';
        const inner = buildOrganicBlobPoints(
          pt.x + (rng() - 0.5) * baseRadius * 0.14,
          pt.y + (rng() - 0.5) * baseRadius * 0.14,
          baseRadius * 0.48,
          stroke.roughness * 0.7,
          rng,
          14
        );
        drawPolygonPath(maskCtx, inner);
        maskCtx.fill();
        maskCtx.restore();
      } else {
        const segs = stroke.brushKind === 'land-smooth' ? 14 : 18;
        const blob = buildOrganicBlobPoints(pt.x, pt.y, baseRadius, stroke.roughness, rng, segs);
        drawPolygonPath(maskCtx, blob);
        maskCtx.fill();
      }
    }
  }

  maskCtx.restore();
}

/**
 * Render unified landmass mask with seamless coastal ink border, inner shoreline bevel,
 * and concentric ocean wave ripples — so overlapping continent strokes fuse naturally!
 */
function renderLandmassLayer(
  ctx: CanvasRenderingContext2D,
  strokes: StrokeElement[],
  worldW: number,
  worldH: number,
  theme: MapThemePalette,
  showRipples: boolean,
  exportScale = 1
): void {
  if (strokes.length === 0) return;

  // Cap intermediate mask resolution for silky tablet responsiveness while staying crisp on print export
  const maxMaskDim = exportScale > 1 ? 3200 : 1024;
  const maskScale = Math.min(exportScale, maxMaskDim / Math.max(worldW, worldH));
  const maskW = Math.max(1, Math.round(worldW * maskScale));
  const maskH = Math.max(1, Math.round(worldH * maskScale));

  const cacheKey =
    exportScale === 1
      ? `${theme.id}|${showRipples ? 1 : 0}|${maskW}x${maskH}|${strokes
          .map((s) => `${s.id}:${s.points.length}:${s.size}:${s.seed}`)
          .join(',')}`
      : null;

  if (cacheKey && cachedLandResultKey === cacheKey && cachedLandResultCanvas) {
    ctx.drawImage(cachedLandResultCanvas, 0, 0, worldW, worldH);
    return;
  }

  const maskCanvas = getOffscreenCanvas('land', maskW, maskH);
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return;

  mctx.clearRect(0, 0, maskW, maskH);
  renderLandmassStrokesToMask(mctx, strokes, maskScale);

  // Build tinted/coastal composite onto layer canvas
  const compCanvas = getOffscreenCanvas('layer', maskW, maskH);
  const cctx = compCanvas.getContext('2d');
  if (!cctx) return;
  cctx.clearRect(0, 0, maskW, maskH);

  // 1. Crisp inked shoreline contour (zero shadowBlur stall on tablet Safari!)
  cctx.save();
  const inkThickness = Math.max(1.3, 2.4 * maskScale);
  const offsets = [
    [inkThickness, 0],
    [-inkThickness, 0],
    [0, inkThickness],
    [0, -inkThickness],
    [inkThickness * 0.7, inkThickness * 0.7],
    [-inkThickness * 0.7, -inkThickness * 0.7],
    [inkThickness * 0.7, -inkThickness * 0.7],
    [-inkThickness * 0.7, inkThickness * 0.7],
  ];
  for (const [ox, oy] of offsets) {
    cctx.drawImage(maskCanvas, ox, oy);
  }
  cctx.globalCompositeOperation = 'source-in';
  cctx.fillStyle = theme.coastInk;
  cctx.fillRect(0, 0, maskW, maskH);
  cctx.restore();

  const outCanvas = cacheKey
    ? getOffscreenCanvas('landResult', maskW, maskH)
    : null;
  const targetCtx = outCanvas ? outCanvas.getContext('2d') : ctx;
  if (!targetCtx) return;

  if (outCanvas) {
    targetCtx.clearRect(0, 0, maskW, maskH);
  }

  const drawW = outCanvas ? maskW : worldW;
  const drawH = outCanvas ? maskH : worldH;
  const offsetScale = outCanvas ? 1 : 1 / maskScale;

  if (showRipples) {
    // Fast 4-direction coastal ripple halo
    const rippleDist = Math.max(3, 8 * maskScale);
    targetCtx.save();
    targetCtx.globalAlpha = 0.24;
    const rippleOffsets = [
      [rippleDist, 0],
      [-rippleDist, 0],
      [0, rippleDist],
      [0, -rippleDist],
    ];
    for (const [rx, ry] of rippleOffsets) {
      targetCtx.drawImage(
        compCanvas,
        rx * offsetScale,
        ry * offsetScale,
        drawW,
        drawH
      );
    }
    targetCtx.restore();
  }
  targetCtx.drawImage(compCanvas, 0, 0, drawW, drawH);

  // 2. Fill interior parchment landmass
  cctx.save();
  cctx.globalCompositeOperation = 'source-over';
  cctx.clearRect(0, 0, maskW, maskH);
  cctx.drawImage(maskCanvas, 0, 0);
  cctx.globalCompositeOperation = 'source-in';
  cctx.fillStyle = theme.landBase;
  cctx.fillRect(0, 0, maskW, maskH);
  cctx.restore();

  targetCtx.drawImage(compCanvas, 0, 0, drawW, drawH);

  if (outCanvas && cacheKey) {
    cachedLandResultKey = cacheKey;
    ctx.drawImage(outCanvas, 0, 0, worldW, worldH);
  }
}

function drawSmoothPolyline(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[]
): void {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    ctx.arc(pts[0].x, pts[0].y, 1, 0, Math.PI * 2);
    return;
  }
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

function isDarkCartographicTheme(themeId: string): boolean {
  return themeId === 'obsidian' || themeId === 'cinder' || themeId === 'blueprint';
}

function isFogBrushKind(kind: StrokeElement['brushKind']): boolean {
  return (
    kind === 'fog-shroud' ||
    kind === 'fog-mist' ||
    kind === 'fog-clouds' ||
    kind === 'fog-clear'
  );
}

interface FogColorStyle {
  rgb: [number, number, number];
  shadowRgb: [number, number, number];
  rimStroke: string;
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function resolveFogColors(
  stroke: StrokeElement,
  theme: MapThemePalette
): FogColorStyle {
  const customRgb = stroke.color ? parseHexToRgb(stroke.color) : null;
  if (customRgb) {
    const [r, g, b] = customRgb;
    return {
      rgb: [r, g, b],
      shadowRgb: [
        Math.round(r * 0.72),
        Math.round(g * 0.72),
        Math.round(b * 0.75),
      ],
      rimStroke: `rgba(${Math.round(r * 0.5)}, ${Math.round(g * 0.5)}, ${Math.round(b * 0.52)}, 0.48)`,
    };
  }

  switch (theme.id) {
    case 'obsidian':
      return {
        rgb: [48, 56, 70],
        shadowRgb: [28, 33, 44],
        rimStroke: 'rgba(216, 178, 110, 0.36)',
      };
    case 'cinder':
      return {
        rgb: [68, 60, 56],
        shadowRgb: [40, 34, 32],
        rimStroke: 'rgba(217, 142, 84, 0.34)',
      };
    case 'blueprint':
      return {
        rgb: [42, 78, 116],
        shadowRgb: [24, 48, 76],
        rimStroke: 'rgba(200, 226, 248, 0.42)',
      };
    case 'frostmarch':
    case 'nautical':
      return {
        rgb: [238, 244, 248],
        shadowRgb: [194, 210, 222],
        rimStroke: 'rgba(52, 82, 105, 0.34)',
      };
    case 'emerald':
      return {
        rgb: [236, 242, 232],
        shadowRgb: [196, 212, 194],
        rimStroke: 'rgba(45, 84, 77, 0.32)',
      };
    default:
      return {
        rgb: [247, 241, 228],
        shadowRgb: [212, 198, 174],
        rimStroke: 'rgba(92, 67, 45, 0.36)',
      };
  }
}

function drawFogStampAtPoint(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeElement,
  pt: { x: number; y: number; pressure: number },
  colors: FogColorStyle,
  rng: () => number,
  liveClearPreview = false
): void {
  const pressureSize = stroke.pressureSize ? 0.52 + pt.pressure * 0.62 : 1;
  const pressureAlpha = stroke.pressureOpacity ? 0.55 + pt.pressure * 0.45 : 1;
  const baseR = stroke.size * 0.54 * pressureSize;
  const [r, g, b] = colors.rgb;
  const [sr, sg, sb] = colors.shadowRgb;

  if (stroke.brushKind === 'fog-clear') {
    if (liveClearPreview) {
      // Live overlay preview showing where fog will be parted on pen-up
      ctx.save();
      const grad = ctx.createRadialGradient(pt.x, pt.y, baseR * 0.12, pt.x, pt.y, baseR);
      grad.addColorStop(0, 'rgba(200, 146, 58, 0.16)');
      grad.addColorStop(0.75, 'rgba(200, 146, 58, 0.08)');
      grad.addColorStop(1, 'rgba(200, 146, 58, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const clearStrength = Math.max(0.05, Math.min(1, stroke.opacity));
    const grad = ctx.createRadialGradient(pt.x, pt.y, baseR * 0.18, pt.x, pt.y, baseR);
    grad.addColorStop(0, `rgba(0, 0, 0, ${clearStrength})`);
    grad.addColorStop(0.58, `rgba(0, 0, 0, ${0.85 * clearStrength})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const alpha = Math.min(1, stroke.opacity * pressureAlpha);

  if (stroke.brushKind === 'fog-shroud') {
    // Dense billowing fog-of-war bank with subtle underside shading and wispy fringe
    const undersideGrad = ctx.createRadialGradient(
      pt.x,
      pt.y + baseR * 0.22,
      baseR * 0.1,
      pt.x,
      pt.y + baseR * 0.16,
      baseR * 1.05
    );
    undersideGrad.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${0.32 * alpha})`);
    undersideGrad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
    ctx.fillStyle = undersideGrad;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y + baseR * 0.16, baseR * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Central luminous shroud puff
    const coreGrad = ctx.createRadialGradient(
      pt.x - baseR * 0.08,
      pt.y - baseR * 0.08,
      baseR * 0.1,
      pt.x,
      pt.y,
      baseR
    );
    coreGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.9 * alpha})`);
    coreGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.66 * alpha})`);
    coreGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, baseR, 0, Math.PI * 2);
    ctx.fill();

    // 3 organic billowing satellite puffs for natural cloud edges
    const puffCount = 3;
    for (let k = 0; k < puffCount; k++) {
      const ang = rng() * Math.PI * 2;
      const dist = baseR * (0.28 + rng() * 0.42 * (0.4 + stroke.roughness));
      const pr = baseR * (0.46 + rng() * 0.34);
      const px = pt.x + Math.cos(ang) * dist;
      const py = pt.y + Math.sin(ang) * dist * 0.85;
      const pGrad = ctx.createRadialGradient(px, py, pr * 0.08, px, py, pr);
      pGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.72 * alpha})`);
      pGrad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${0.38 * alpha})`);
      pGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stroke.brushKind === 'fog-mist') {
    // Elongated drifting horizontal sea-mist ribbons
    const wispCount = 2;
    for (let k = 0; k < wispCount; k++) {
      const ox = (rng() - 0.5) * baseR * 0.7 * (0.4 + stroke.roughness);
      const oy = (rng() - 0.5) * baseR * 0.55;
      const tilt = (rng() - 0.5) * 0.32;
      const wr = baseR * (0.72 + rng() * 0.38);

      ctx.save();
      ctx.translate(pt.x + ox, pt.y + oy);
      ctx.rotate(tilt);
      ctx.scale(1.65, 0.62);
      const wGrad = ctx.createRadialGradient(0, 0, wr * 0.06, 0, 0, wr);
      wGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.42 * alpha})`);
      wGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.22 * alpha})`);
      wGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (stroke.brushKind === 'fog-clouds') {
    // Classic engraved cartographic cloud billows with scalloped ink curls
    const lobes = [
      { ox: -baseR * 0.44, oy: baseR * 0.08, lr: baseR * 0.46 },
      { ox: baseR * 0.44, oy: baseR * 0.1, lr: baseR * 0.44 },
      { ox: -baseR * 0.14, oy: -baseR * 0.16, lr: baseR * 0.54 },
      { ox: baseR * 0.2, oy: -baseR * 0.12, lr: baseR * 0.48 },
      { ox: 0, oy: baseR * 0.14, lr: baseR * 0.52 },
    ];
    const jitter = stroke.roughness * baseR * 0.16;

    // Soft outer veil shadow
    const halo = ctx.createRadialGradient(pt.x, pt.y + baseR * 0.12, baseR * 0.2, pt.x, pt.y + baseR * 0.12, baseR * 1.08);
    halo.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, ${0.34 * alpha})`);
    halo.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y + baseR * 0.12, baseR * 1.08, 0, Math.PI * 2);
    ctx.fill();

    // Fill scalloped cloud lobes
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.9 * alpha})`;
    const computedLobes = lobes.map((l) => ({
      x: pt.x + l.ox + (rng() - 0.5) * jitter,
      y: pt.y + l.oy + (rng() - 0.5) * jitter * 0.7,
      r: l.lr * (0.9 + rng() * 0.2),
    }));
    for (const l of computedLobes) {
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Antique hand-inked bottom cloud curls (woodcut engraving feel)
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = colors.rimStroke;
    ctx.lineWidth = Math.max(1.2, baseR * 0.024);
    ctx.lineCap = 'round';
    for (let i = 0; i < computedLobes.length; i++) {
      const l = computedLobes[i];
      if (i === 0 || i === 1 || i === 4) {
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.r * 0.94, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.r * 0.92, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Render fog & mist strokes onto a dedicated offscreen buffer so Reveal / Clear Fog
 * uses destination-out strictly against the fog veil without affecting lower map layers.
 */
function renderFogLayer(
  ctx: CanvasRenderingContext2D,
  strokes: StrokeElement[],
  worldW: number,
  worldH: number,
  theme: MapThemePalette,
  exportScale = 1
): void {
  if (strokes.length === 0) return;

  const maxFogDim = exportScale > 1 ? 3200 : 1200;
  const fogScale = Math.min(exportScale, maxFogDim / Math.max(worldW, worldH));
  const fogW = Math.max(1, Math.round(worldW * fogScale));
  const fogH = Math.max(1, Math.round(worldH * fogScale));

  const cacheKey =
    exportScale === 1
      ? `${theme.id}|${fogW}x${fogH}|${strokes
          .map((s) => `${s.id}:${s.brushKind}:${s.points.length}:${s.size}:${s.opacity}:${s.color}:${s.seed}`)
          .join(',')}`
      : null;

  if (cacheKey && cachedFogResultKey === cacheKey && cachedFogCanvas) {
    ctx.drawImage(cachedFogCanvas, 0, 0, worldW, worldH);
    return;
  }

  const fogCanvas = getOffscreenCanvas('fog', fogW, fogH);
  const fctx = fogCanvas.getContext('2d');
  if (!fctx) return;

  fctx.clearRect(0, 0, fogW, fogH);
  fctx.save();
  fctx.scale(fogScale, fogScale);

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    const rng = createRng(stroke.seed);
    const colors = resolveFogColors(stroke, theme);
    const step = Math.max(12, stroke.size * stroke.spacing * 0.65);
    const sampled = resamplePath(stroke.points, step);

    for (const pt of sampled) {
      drawFogStampAtPoint(fctx, stroke, pt, colors, rng, false);
    }
  }

  fctx.restore();

  if (cacheKey) {
    cachedFogResultKey = cacheKey;
  }
  ctx.drawImage(fogCanvas, 0, 0, worldW, worldH);
}

function renderStandardStroke(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeElement,
  theme: MapThemePalette
): void {
  if (stroke.points.length === 0) return;
  const rng = createRng(stroke.seed);
  const darkTheme = isDarkCartographicTheme(theme.id);
  const resolvedPrimaryInk = darkTheme ? theme.inkPrimary : stroke.color || theme.inkPrimary;
  const resolvedMutedInk = darkTheme ? theme.inkMuted : stroke.color || theme.inkMuted;

  ctx.save();
  ctx.globalAlpha *= stroke.opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (stroke.brushKind) {
    case 'river-taper':
    case 'river-creek':
    case 'river-estuary': {
      const sampled = resamplePath(stroke.points, 6);
      if (sampled.length === 1) {
        const pt = sampled[0];
        const r = Math.max(1.5, stroke.size * 0.35);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r + 1.2, 0, Math.PI * 2);
        ctx.fillStyle = theme.riverBank;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = theme.riverCore;
        ctx.fill();
        break;
      }
      if (sampled.length < 2) break;

      // Subtle bank ink outline first, then water core
      for (const pass of ['bank', 'core'] as const) {
        for (let i = 1; i < sampled.length; i++) {
          const a = sampled[i - 1];
          const b = sampled[i];
          const progress = i / (sampled.length - 1);
          const taper =
            stroke.brushKind === 'river-taper'
              ? 0.25 + progress * 0.95
              : stroke.brushKind === 'river-estuary'
                ? 0.4 + progress * 1.25
                : 0.45 + progress * 0.45;
          const pressure = stroke.pressureSize ? 0.45 + b.pressure * 0.85 : 1;
          const width = Math.max(1.2, stroke.size * taper * pressure);

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = pass === 'bank' ? theme.riverBank : theme.riverCore;
          ctx.lineWidth = pass === 'bank' ? width + 2.4 : width;
          ctx.stroke();
        }
      }
      break;
    }

    case 'lake-basin': {
      const sampled = resamplePath(stroke.points, Math.max(12, stroke.size * 0.42));
      const blobs = sampled.map((pt) => {
        const r =
          stroke.size * 0.55 * (stroke.pressureSize ? 0.5 + pt.pressure * 0.65 : 1);
        return buildOrganicBlobPoints(pt.x, pt.y, r, stroke.roughness, rng, 16);
      });
      // Outer bank pass first, then seamless interior fill pass so overlapping blobs fuse cleanly
      ctx.strokeStyle = theme.riverBank;
      ctx.lineWidth = 3.4;
      for (const blob of blobs) {
        drawPolygonPath(ctx, blob);
        ctx.stroke();
      }
      ctx.fillStyle = theme.riverCore;
      for (const blob of blobs) {
        drawPolygonPath(ctx, blob);
        ctx.fill();
      }
      break;
    }

    case 'mountain-alpine':
    case 'mountain-ridge':
    case 'mountain-hills':
    case 'mountain-crags':
    case 'mountain-volcano': {
      const step = Math.max(14, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);

      // Sort by Y ascending so foreground southern peaks naturally overlap northern peaks!
      const peaks = sampled
        .map((pt) => {
          const pressure = stroke.pressureSize ? 0.48 + pt.pressure * 0.78 : 1;
          const jitterX = (rng() - 0.5) * stroke.size * stroke.roughness * 0.55;
          const jitterY = (rng() - 0.5) * stroke.size * stroke.roughness * 0.38;
          const h = stroke.size * (0.72 + rng() * 0.48) * pressure;
          const w = h * (0.95 + rng() * 0.45);
          const skew = (rng() - 0.5) * w * 0.25 + (stroke.tiltShading ? (pt.tiltX ?? 0) * 0.25 : 0);
          return { x: pt.x + jitterX, y: pt.y + jitterY, w, h, skew, rSeed: rng() };
        })
        .sort((a, b) => a.y - b.y);

      for (const pk of peaks) {
        if (stroke.brushKind === 'mountain-hills') {
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.68, pk.y);
          ctx.quadraticCurveTo(pk.x + pk.skew * 0.3, pk.y - pk.h * 0.62, pk.x + pk.w * 0.68, pk.y);
          ctx.fillStyle = theme.mountainLight;
          ctx.fill();
          ctx.strokeStyle = resolvedPrimaryInk;
          ctx.lineWidth = 1.7;
          ctx.stroke();

          // Gentle hill hachure lines on right slope
          ctx.beginPath();
          ctx.moveTo(pk.x + pk.w * 0.14, pk.y - pk.h * 0.22);
          ctx.lineTo(pk.x + pk.w * 0.32, pk.y - pk.h * 0.06);
          ctx.moveTo(pk.x + pk.w * 0.28, pk.y - pk.h * 0.16);
          ctx.lineTo(pk.x + pk.w * 0.46, pk.y - pk.h * 0.03);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        } else if (stroke.brushKind === 'mountain-crags') {
          // Flat-topped mesa / canyon plateau
          const topW = pk.w * 0.45;
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.65, pk.y);
          ctx.lineTo(pk.x - topW, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + topW, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + pk.w * 0.65, pk.y);
          ctx.closePath();
          ctx.fillStyle = theme.mountainLight;
          ctx.fill();
          // Shaded right cliff wall
          ctx.beginPath();
          ctx.moveTo(pk.x + topW * 0.35, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + topW, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + pk.w * 0.65, pk.y);
          ctx.lineTo(pk.x + topW * 0.5, pk.y);
          ctx.closePath();
          ctx.fillStyle = theme.mountainShadow;
          ctx.fill();
          ctx.strokeStyle = resolvedPrimaryInk;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.65, pk.y);
          ctx.lineTo(pk.x - topW, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + topW, pk.y - pk.h * 0.55);
          ctx.lineTo(pk.x + pk.w * 0.65, pk.y);
          ctx.stroke();
        } else if (stroke.brushKind === 'mountain-volcano') {
          const crater = pk.w * 0.18;
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.62, pk.y);
          ctx.lineTo(pk.x - crater, pk.y - pk.h * 0.85);
          ctx.lineTo(pk.x + crater, pk.y - pk.h * 0.85);
          ctx.lineTo(pk.x + pk.w * 0.62, pk.y);
          ctx.closePath();
          ctx.fillStyle = theme.mountainLight;
          ctx.fill();
          ctx.strokeStyle = resolvedPrimaryInk;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          // Crater glow & smoke
          ctx.strokeStyle = theme.accentSeal;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pk.x - crater * 0.85, pk.y - pk.h * 0.85);
          ctx.lineTo(pk.x + crater * 0.85, pk.y - pk.h * 0.85);
          ctx.stroke();
          ctx.strokeStyle = theme.inkMuted;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(pk.x, pk.y - pk.h * 0.9);
          ctx.bezierCurveTo(
            pk.x - 10,
            pk.y - pk.h * 1.15,
            pk.x + 12,
            pk.y - pk.h * 1.25,
            pk.x + 8,
            pk.y - pk.h * 1.45
          );
          ctx.stroke();
        } else {
          // Alpine & Classic Spine Mountains
          const apexX = pk.x + pk.skew;
          const apexY = pk.y - pk.h;
          const ridgeMidX = pk.x + pk.skew * 0.35 + pk.w * 0.06;
          const ridgeMidY = pk.y - pk.h * 0.42;

          // Lit left facet
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.62, pk.y);
          ctx.lineTo(apexX, apexY);
          ctx.lineTo(ridgeMidX, ridgeMidY);
          ctx.lineTo(pk.x - pk.w * 0.05, pk.y);
          ctx.closePath();
          ctx.fillStyle = theme.mountainLight;
          ctx.fill();

          // Shaded right facet
          ctx.beginPath();
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(pk.x + pk.w * 0.62, pk.y);
          ctx.lineTo(pk.x - pk.w * 0.05, pk.y);
          ctx.lineTo(ridgeMidX, ridgeMidY);
          ctx.closePath();
          ctx.fillStyle = theme.mountainShadow;
          ctx.fill();

          // Snow cap on tall Alpine peaks
          if (stroke.brushKind === 'mountain-alpine' && pk.h > stroke.size * 0.72) {
            ctx.beginPath();
            ctx.moveTo(apexX, apexY);
            ctx.lineTo(apexX - pk.w * 0.19, apexY + pk.h * 0.3);
            ctx.lineTo(apexX - pk.w * 0.04, apexY + pk.h * 0.24);
            ctx.lineTo(apexX + pk.w * 0.14, apexY + pk.h * 0.28);
            ctx.closePath();
            ctx.fillStyle = theme.mountainSnow;
            ctx.fill();
          }

          // Crisp ink outline & central ridge
          ctx.strokeStyle = resolvedPrimaryInk;
          ctx.lineWidth = Math.max(1.25, pk.h * 0.032);
          ctx.beginPath();
          ctx.moveTo(pk.x - pk.w * 0.62, pk.y);
          ctx.lineTo(apexX, apexY);
          ctx.lineTo(pk.x + pk.w * 0.62, pk.y);
          ctx.moveTo(apexX, apexY);
          ctx.lineTo(ridgeMidX, ridgeMidY);
          ctx.lineTo(pk.x - pk.w * 0.05, pk.y);
          ctx.stroke();

          // Ink hachure strokes on shaded side for classic ridge style
          if (stroke.brushKind === 'mountain-ridge') {
            ctx.lineWidth = 1.0;
            for (let hIdx = 1; hIdx <= 3; hIdx++) {
              const t = hIdx / 4;
              const sx = apexX + (ridgeMidX - apexX) * t;
              const sy = apexY + (ridgeMidY - apexY) * t;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + pk.w * 0.18, sy + pk.h * 0.16);
              ctx.stroke();
            }
          }
        }
      }
      break;
    }

    case 'biome-oak': {
      const step = Math.max(10, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);
      const trees = sampled
        .flatMap((pt) => {
          const pressure = stroke.pressureSize ? 0.5 + pt.pressure * 0.7 : 1;
          const spread = stroke.size * 0.55;
          return [0, 1].map(() => ({
            x: pt.x + (rng() - 0.5) * spread,
            y: pt.y + (rng() - 0.5) * spread * 0.75,
            r: stroke.size * (0.26 + rng() * 0.18) * pressure,
          }));
        })
        .sort((a, b) => a.y - b.y);

      for (const tr of trees) {
        // Trunk
        ctx.strokeStyle = theme.inkPrimary;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y + tr.r * 0.6);
        ctx.lineTo(tr.x, tr.y + tr.r * 1.25);
        ctx.stroke();
        // Canopy
        ctx.fillStyle = stroke.color || theme.forestTint;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.inkPrimary;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r, Math.PI * 0.85, Math.PI * 2.15);
        ctx.stroke();
      }
      break;
    }

    case 'biome-pine': {
      const step = Math.max(10, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);
      const pines = sampled
        .flatMap((pt) => {
          const pressure = stroke.pressureSize ? 0.5 + pt.pressure * 0.7 : 1;
          const spread = stroke.size * 0.55;
          return [0, 1].map(() => ({
            x: pt.x + (rng() - 0.5) * spread,
            y: pt.y + (rng() - 0.5) * spread * 0.7,
            h: stroke.size * (0.58 + rng() * 0.34) * pressure,
          }));
        })
        .sort((a, b) => a.y - b.y);

      for (const p of pines) {
        const w = p.h * 0.42;
        ctx.fillStyle = stroke.color || theme.forestTint;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.h);
        ctx.lineTo(p.x - w, p.y - p.h * 0.18);
        ctx.lineTo(p.x + w, p.y - p.h * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = theme.inkPrimary;
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.h * 0.18);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      break;
    }

    case 'biome-marsh': {
      const step = Math.max(14, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);
      ctx.strokeStyle = resolvedMutedInk;
      ctx.lineWidth = 1.4;
      for (const pt of sampled) {
        const x = pt.x + (rng() - 0.5) * stroke.size * 0.45;
        const y = pt.y + (rng() - 0.5) * stroke.size * 0.35;
        const w = stroke.size * 0.42;
        // Horizontal water dash
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.lineTo(x + w, y);
        ctx.moveTo(x - w * 0.55, y + 4);
        ctx.lineTo(x + w * 0.65, y + 4);
        // Reed blades
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x - 6, y - 9);
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 11);
        ctx.moveTo(x + 3, y);
        ctx.lineTo(x + 6, y - 8);
        ctx.stroke();
      }
      break;
    }

    case 'biome-dunes': {
      const step = Math.max(16, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);
      ctx.strokeStyle = resolvedMutedInk;
      ctx.lineWidth = 1.5;
      for (const pt of sampled) {
        const x = pt.x + (rng() - 0.5) * stroke.size * 0.4;
        const y = pt.y + (rng() - 0.5) * stroke.size * 0.35;
        const w = stroke.size * (0.45 + rng() * 0.25);
        const h = w * 0.32;
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.quadraticCurveTo(x - w * 0.2, y - h, x + w * 0.3, y - h * 0.25);
        ctx.quadraticCurveTo(x + w * 0.65, y + h * 0.2, x + w, y - h * 0.1);
        ctx.stroke();
      }
      break;
    }

    case 'biome-wash': {
      const step = Math.max(16, stroke.size * stroke.spacing);
      const sampled = resamplePath(stroke.points, step);
      const hex = (stroke.color || theme.forestTint).replace('#', '');
      const rCol = parseInt(hex.slice(0, 2), 16) || 120;
      const gCol = parseInt(hex.slice(2, 4), 16) || 140;
      const bCol = parseInt(hex.slice(4, 6), 16) || 95;
      for (const pt of sampled) {
        const r = stroke.size * 0.65 * (stroke.pressureSize ? 0.5 + pt.pressure * 0.6 : 1);
        const grad = ctx.createRadialGradient(pt.x, pt.y, r * 0.08, pt.x, pt.y, r);
        grad.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, 0.72)`);
        grad.addColorStop(1, `rgba(${rCol}, ${gCol}, ${bCol}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'route-road': {
      ctx.beginPath();
      drawSmoothPolyline(ctx, stroke.points);
      ctx.strokeStyle = resolvedPrimaryInk;
      ctx.lineWidth = stroke.size;
      ctx.setLineDash([stroke.size * 2.8, stroke.size * 1.8]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'route-sea': {
      ctx.beginPath();
      drawSmoothPolyline(ctx, stroke.points);
      ctx.strokeStyle = darkTheme ? theme.riverBank : stroke.color || theme.riverBank;
      ctx.lineWidth = stroke.size;
      ctx.setLineDash([stroke.size * 1.2, stroke.size * 2.6]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'route-border': {
      // Soft tinted ribbon + dashed center line
      ctx.beginPath();
      drawSmoothPolyline(ctx, stroke.points);
      ctx.strokeStyle = stroke.color || theme.accentSeal;
      ctx.lineWidth = stroke.size * 2.3;
      ctx.globalAlpha *= 0.28;
      ctx.stroke();
      ctx.globalAlpha /= 0.28;

      ctx.beginPath();
      drawSmoothPolyline(ctx, stroke.points);
      ctx.lineWidth = Math.max(1.6, stroke.size * 0.42);
      ctx.setLineDash([stroke.size * 2.2, stroke.size * 1.4]);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'route-wall': {
      ctx.beginPath();
      drawSmoothPolyline(ctx, stroke.points);
      ctx.strokeStyle = resolvedPrimaryInk;
      ctx.lineWidth = stroke.size * 0.6;
      ctx.stroke();

      // Watch bastions spaced along the wall
      const bastions = resamplePath(stroke.points, Math.max(18, stroke.size * 4.2));
      ctx.fillStyle = resolvedPrimaryInk;
      for (const b of bastions) {
        const s = stroke.size * 0.9;
        ctx.fillRect(b.x - s / 2, b.y - s / 2, s, s);
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

/**
 * Ultra-fast (<1ms) live stroke renderer drawn directly on top of the cached map board
 * while the user's stylus or finger is actively moving — completely avoids full-map
 * offscreen mask rebuilds during drawing so ink appears instantly under the pen tip.
 */
export function renderLiveStroke(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeElement,
  themeId: MapDocument['style']['themeId']
): void {
  if (stroke.points.length === 0) return;
  const theme = MAP_THEMES[themeId] ?? MAP_THEMES.parchment;

  const isLandKind =
    stroke.brushKind === 'land-fractal' ||
    stroke.brushKind === 'land-smooth' ||
    stroke.brushKind === 'land-archipelago' ||
    stroke.brushKind === 'land-caldera' ||
    stroke.brushKind === 'land-erase';

  if (isFogBrushKind(stroke.brushKind)) {
    const rng = createRng(stroke.seed);
    const colors = resolveFogColors(stroke, theme);
    const step = Math.max(12, stroke.size * stroke.spacing * 0.65);
    const sampled = resamplePath(stroke.points, step);
    for (const pt of sampled) {
      drawFogStampAtPoint(ctx, stroke, pt, colors, rng, stroke.brushKind === 'fog-clear');
    }
    return;
  }

  if (!isLandKind) {
    renderStandardStroke(ctx, stroke, theme);
    return;
  }

  ctx.save();
  const rng = createRng(stroke.seed);
  const step = Math.max(10, stroke.size * stroke.spacing * 0.55);
  const sampled = resamplePath(stroke.points, step);
  const isErase = stroke.brushKind === 'land-erase';

  const polygons: { x: number; y: number }[][] = [];
  for (const pt of sampled) {
    const pressureMult = stroke.pressureSize ? 0.45 + pt.pressure * 0.65 : 1;
    const baseRadius = stroke.size * 0.5 * pressureMult;

    if (stroke.brushKind === 'land-archipelago') {
      const count = 2 + Math.floor(rng() * 3);
      for (let k = 0; k < count; k++) {
        const ang = rng() * Math.PI * 2;
        const distOffset = rng() * baseRadius * 0.95;
        const isleR = baseRadius * (0.28 + rng() * 0.44);
        polygons.push(
          buildOrganicBlobPoints(
            pt.x + Math.cos(ang) * distOffset,
            pt.y + Math.sin(ang) * distOffset,
            isleR,
            stroke.roughness,
            rng,
            12
          )
        );
      }
    } else {
      const segs = stroke.brushKind === 'land-smooth' ? 12 : 16;
      polygons.push(
        buildOrganicBlobPoints(pt.x, pt.y, baseRadius, stroke.roughness, rng, segs)
      );
    }
  }

  if (isErase) {
    ctx.fillStyle = theme.oceanBase;
    ctx.globalAlpha = 0.85;
    for (const poly of polygons) {
      drawPolygonPath(ctx, poly);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(220, 74, 62, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const last = polygons[polygons.length - 1];
    if (last) {
      drawPolygonPath(ctx, last);
      ctx.stroke();
    }
  } else {
    // Coast ink outline pass first, then landmass fill pass so blobs fuse cleanly in real time
    ctx.strokeStyle = theme.coastInk;
    ctx.lineWidth = 4.6;
    ctx.lineJoin = 'round';
    for (const poly of polygons) {
      drawPolygonPath(ctx, poly);
      ctx.stroke();
    }
    ctx.fillStyle = theme.landBase;
    for (const poly of polygons) {
      drawPolygonPath(ctx, poly);
      ctx.fill();
    }
  }

  ctx.restore();
}

export interface IncrementalStrokeState {
  lastIndex: number;
  carryDist: number;
  rng: () => number;
}

export function createIncrementalStrokeState(seed: number): IncrementalStrokeState {
  return {
    lastIndex: -1,
    carryDist: 0,
    rng: createRng(seed),
  };
}

/**
 * True O(1) constant-time incremental stylus segment renderer.
 * Draws ONLY the newest pointer segment(s) onto the dedicated live-ink overlay canvas
 * without ever re-evaluating earlier points or redrawing the base map.
 */
export function renderIncrementalStrokeSegment(
  ctx: CanvasRenderingContext2D,
  stroke: StrokeElement,
  state: IncrementalStrokeState,
  themeId: MapDocument['style']['themeId']
): void {
  const pts = stroke.points;
  const endIdx = pts.length - 1;
  if (endIdx < 0 || endIdx <= state.lastIndex) return;

  const theme = MAP_THEMES[themeId] ?? MAP_THEMES.parchment;
  const darkTheme = isDarkCartographicTheme(theme.id);
  const resolvedPrimaryInk = darkTheme ? theme.inkPrimary : stroke.color || theme.inkPrimary;
  const resolvedMutedInk = darkTheme ? theme.inkMuted : stroke.color || theme.inkMuted;

  ctx.save();
  ctx.globalAlpha *= stroke.opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Continuous line brushes (rivers & routes) -> draw ONLY new segments immediately!
  if (
    stroke.brushKind === 'river-taper' ||
    stroke.brushKind === 'river-creek' ||
    stroke.brushKind === 'river-estuary'
  ) {
    if (state.lastIndex === -1) {
      const p0 = pts[0];
      const r = Math.max(1.5, stroke.size * 0.32);
      ctx.fillStyle = theme.riverBank;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r + 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.riverCore;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, r, 0, Math.PI * 2);
      ctx.fill();
      state.lastIndex = 0;
    }

    for (let i = Math.max(1, state.lastIndex + 1); i <= endIdx; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const pressure = stroke.pressureSize ? 0.45 + b.pressure * 0.85 : 1;
      const mult = stroke.brushKind === 'river-estuary' ? 0.95 : stroke.brushKind === 'river-creek' ? 0.65 : 0.78;
      const width = Math.max(1.4, stroke.size * mult * pressure);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = theme.riverBank;
      ctx.lineWidth = width + 2.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = theme.riverCore;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    state.lastIndex = endIdx;
    ctx.restore();
    return;
  }

  if (
    stroke.brushKind === 'route-road' ||
    stroke.brushKind === 'route-sea' ||
    stroke.brushKind === 'route-border' ||
    stroke.brushKind === 'route-wall'
  ) {
    if (state.lastIndex === -1) {
      const p0 = pts[0];
      ctx.fillStyle =
        stroke.brushKind === 'route-border'
          ? stroke.color || theme.accentSeal
          : stroke.brushKind === 'route-sea'
            ? darkTheme
              ? theme.riverBank
              : stroke.color || theme.riverBank
            : resolvedPrimaryInk;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, Math.max(1.5, stroke.size * 0.5), 0, Math.PI * 2);
      ctx.fill();
      state.lastIndex = 0;
    }

    const startI = Math.max(1, state.lastIndex + 1);
    if (startI <= endIdx) {
      ctx.beginPath();
      ctx.moveTo(pts[startI - 1].x, pts[startI - 1].y);
      for (let i = startI; i <= endIdx; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }

      if (stroke.brushKind === 'route-road') {
        ctx.strokeStyle = resolvedPrimaryInk;
        ctx.lineWidth = stroke.size;
        ctx.setLineDash([stroke.size * 2.8, stroke.size * 1.8]);
        ctx.stroke();
      } else if (stroke.brushKind === 'route-sea') {
        ctx.strokeStyle = darkTheme ? theme.riverBank : stroke.color || theme.riverBank;
        ctx.lineWidth = stroke.size;
        ctx.setLineDash([stroke.size * 1.2, stroke.size * 2.6]);
        ctx.stroke();
      } else if (stroke.brushKind === 'route-border') {
        ctx.strokeStyle = stroke.color || theme.accentSeal;
        ctx.lineWidth = stroke.size * 2.2;
        ctx.globalAlpha *= 0.28;
        ctx.stroke();
        ctx.globalAlpha /= 0.28;
        ctx.lineWidth = Math.max(1.6, stroke.size * 0.42);
        ctx.setLineDash([stroke.size * 2.2, stroke.size * 1.4]);
        ctx.stroke();
      } else {
        ctx.strokeStyle = resolvedPrimaryInk;
        ctx.lineWidth = stroke.size * 0.65;
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    state.lastIndex = endIdx;
    ctx.restore();
    return;
  }

  // 2. Spaced stamp / organic blob brushes -> walk ONLY new segments using carryDist!
  const step = (() => {
    if (
      stroke.brushKind === 'land-fractal' ||
      stroke.brushKind === 'land-smooth' ||
      stroke.brushKind === 'land-archipelago' ||
      stroke.brushKind === 'land-caldera' ||
      stroke.brushKind === 'land-erase'
    ) {
      return Math.max(10, stroke.size * stroke.spacing * 0.55);
    }
    if (stroke.brushKind === 'lake-basin') return Math.max(12, stroke.size * 0.42);
    if (stroke.brushKind === 'biome-oak' || stroke.brushKind === 'biome-pine') {
      return Math.max(10, stroke.size * stroke.spacing);
    }
    if (stroke.brushKind === 'biome-dunes' || stroke.brushKind === 'biome-wash') {
      return Math.max(16, stroke.size * stroke.spacing);
    }
    if (isFogBrushKind(stroke.brushKind)) {
      return Math.max(12, stroke.size * stroke.spacing * 0.65);
    }
    return Math.max(14, stroke.size * stroke.spacing);
  })();

  const newSamples: typeof pts = [];
  if (state.lastIndex === -1) {
    newSamples.push(pts[0]);
    state.lastIndex = 0;
    state.carryDist = 0;
  }

  for (let i = Math.max(1, state.lastIndex + 1); i <= endIdx; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (segLen < 0.001) continue;

    let traveled = step - state.carryDist;
    while (traveled <= segLen) {
      const t = traveled / segLen;
      newSamples.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        pressure: a.pressure + (b.pressure - a.pressure) * t,
        tiltX: (a.tiltX ?? 0) + ((b.tiltX ?? 0) - (a.tiltX ?? 0)) * t,
        tiltY: (a.tiltY ?? 0) + ((b.tiltY ?? 0) - (a.tiltY ?? 0)) * t,
      });
      traveled += step;
    }
    state.carryDist = segLen - (traveled - step);
  }
  state.lastIndex = endIdx;

  if (newSamples.length === 0) {
    ctx.restore();
    return;
  }

  const rng = state.rng;
  const isLandKind =
    stroke.brushKind === 'land-fractal' ||
    stroke.brushKind === 'land-smooth' ||
    stroke.brushKind === 'land-archipelago' ||
    stroke.brushKind === 'land-caldera' ||
    stroke.brushKind === 'land-erase';

  if (isLandKind) {
    const isErase = stroke.brushKind === 'land-erase';
    for (const pt of newSamples) {
      const pressureMult = stroke.pressureSize ? 0.45 + pt.pressure * 0.65 : 1;
      const baseRadius = stroke.size * 0.5 * pressureMult;

      const drawBlob = (cx: number, cy: number, r: number, segs: number) => {
        const poly = buildOrganicBlobPoints(cx, cy, r, stroke.roughness, rng, segs);
        drawPolygonPath(ctx, poly);
        if (isErase) {
          ctx.fillStyle = theme.oceanBase;
          ctx.fill();
        } else {
          ctx.fillStyle = theme.landBase;
          ctx.fill();
          ctx.strokeStyle = theme.coastInk;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      };

      if (stroke.brushKind === 'land-archipelago') {
        const count = 2 + Math.floor(rng() * 3);
        for (let k = 0; k < count; k++) {
          const ang = rng() * Math.PI * 2;
          const distOffset = rng() * baseRadius * 0.95;
          const isleR = baseRadius * (0.28 + rng() * 0.44);
          drawBlob(
            pt.x + Math.cos(ang) * distOffset,
            pt.y + Math.sin(ang) * distOffset,
            isleR,
            12
          );
        }
      } else {
        drawBlob(pt.x, pt.y, baseRadius, stroke.brushKind === 'land-smooth' ? 12 : 14);
      }
    }
    ctx.restore();
    return;
  }

  if (isFogBrushKind(stroke.brushKind)) {
    const colors = resolveFogColors(stroke, theme);
    const isClear = stroke.brushKind === 'fog-clear';
    for (const pt of newSamples) {
      drawFogStampAtPoint(ctx, stroke, pt, colors, rng, isClear);
    }
    ctx.restore();
    return;
  }

  // Fast incremental preview for lakes, mountains, trees, marsh, dunes, wash
  const miniStroke: StrokeElement = {
    ...stroke,
    points: newSamples,
    seed: Math.floor(rng() * 1000000),
  };
  if (stroke.brushKind === 'lake-basin') {
    for (const pt of newSamples) {
      const r = stroke.size * 0.55 * (stroke.pressureSize ? 0.5 + pt.pressure * 0.65 : 1);
      const blob = buildOrganicBlobPoints(pt.x, pt.y, r, stroke.roughness, rng, 14);
      drawPolygonPath(ctx, blob);
      ctx.fillStyle = theme.riverCore;
      ctx.fill();
      ctx.strokeStyle = theme.riverBank;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  } else {
    // Delegate tiny 1-2 point batch directly to renderStandardStroke
    void resolvedMutedInk;
    renderStandardStroke(ctx, miniStroke, theme);
  }

  ctx.restore();
}

function renderStampElement(
  ctx: CanvasRenderingContext2D,
  stamp: StampElement,
  theme: MapThemePalette
): void {
  ctx.save();
  ctx.translate(stamp.x, stamp.y);
  ctx.rotate((stamp.rotation * Math.PI) / 180);
  ctx.scale(stamp.flipX ? -stamp.scale : stamp.scale, stamp.scale);
  ctx.globalAlpha *= stamp.opacity;

  const isDarkTheme = isDarkCartographicTheme(theme.id);
  const ink = isDarkTheme ? theme.inkPrimary : stamp.color || theme.inkPrimary;
  drawStampGlyph(ctx, stamp.stampId, ink, theme.landBase, theme.accentSeal);
  ctx.restore();
}

function renderLabelElement(
  ctx: CanvasRenderingContext2D,
  label: LabelElement,
  theme: MapThemePalette
): void {
  if (!label.text.trim()) return;
  ctx.save();
  ctx.translate(label.x, label.y);
  ctx.rotate((label.rotation * Math.PI) / 180);
  ctx.globalAlpha *= label.opacity;

  const isItalic = label.style === 'ocean';
  const weight = label.style === 'realm' ? '700' : label.style === 'city' ? '600' : '600';
  const textToDraw =
    label.style === 'realm' ? label.text.toUpperCase() : label.text;

  ctx.font = `${isItalic ? 'italic ' : ''}${weight} ${label.fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const isDarkTheme = isDarkCartographicTheme(theme.id);
  const inkColor = isDarkTheme
    ? isItalic
      ? theme.riverBank
      : theme.inkPrimary
    : label.color || (isItalic ? theme.riverBank : theme.inkPrimary);
  const haloColor = isDarkTheme
    ? 'rgba(16, 20, 28, 0.85)'
    : 'rgba(245, 238, 222, 0.82)';

  // Optional banner ribbon
  if (label.style === 'banner') {
    const metrics = ctx.measureText(textToDraw);
    const padX = 22;
    const padY = 10;
    const w = metrics.width + textToDraw.length * label.letterSpacing + padX * 2;
    const h = label.fontSize + padY * 2;
    ctx.fillStyle = theme.landBase;
    ctx.strokeStyle = theme.frameStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Draw character-by-character to support clean cartographic tracking & gentle arc curving
  const chars = Array.from(textToDraw);
  const charWidths = chars.map((ch) => ctx.measureText(ch).width + label.letterSpacing);
  const totalWidth = charWidths.reduce((sum, w) => sum + w, 0) - label.letterSpacing;

  let cursor = -totalWidth / 2;
  const arcStrength = label.curve * 0.45;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cw = charWidths[i];
    const centerX = cursor + cw / 2;
    const norm = totalWidth > 0 ? centerX / (totalWidth / 2) : 0; // -1..1
    const yOffset = arcStrength * norm * norm * label.fontSize * 1.4;
    const slopeAngle = arcStrength * 2 * norm * (label.fontSize * 1.4) / Math.max(100, totalWidth / 2);

    ctx.save();
    ctx.translate(centerX, yOffset);
    ctx.rotate(slopeAngle);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, label.fontSize * 0.14);
    ctx.strokeStyle = haloColor;
    ctx.strokeText(ch, 0, 0);
    ctx.fillStyle = inkColor;
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    cursor += cw;
  }

  ctx.restore();
}

function renderBackgroundAndOverlays(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  theme: MapThemePalette,
  transparentOcean: boolean
): void {
  const { width, height, style } = doc;

  if (!transparentOcean) {
    // Rich ocean gradient
    const oceanGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.15,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    oceanGrad.addColorStop(0, theme.oceanBase);
    oceanGrad.addColorStop(1, theme.oceanDeep);
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Nautical rhumb lines (16-wind radiating compass network)
  if (style.showRhumbLines && !transparentOcean) {
    ctx.save();
    ctx.strokeStyle = theme.gridStroke;
    ctx.lineWidth = 1;
    const origins = [
      { x: width * 0.87, y: height * 0.82 },
      { x: width * 0.15, y: height * 0.2 },
    ];
    for (const o of origins) {
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y);
        ctx.lineTo(o.x + Math.cos(ang) * width * 1.4, o.y + Math.sin(ang) * width * 1.4);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(o.x, o.y, 180, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function renderGridOverlay(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  theme: MapThemePalette
): void {
  const { width, height, style } = doc;
  if (style.gridType === 'none') return;

  ctx.save();
  ctx.strokeStyle = theme.gridStroke;
  ctx.globalAlpha = style.gridOpacity;
  ctx.lineWidth = 1.2;

  const size = Math.max(36, style.gridSize);
  if (style.gridType === 'square') {
    ctx.beginPath();
    for (let x = size; x < width; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = size; y < height; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  } else if (style.gridType === 'hex') {
    // Pointy-top hex grid for tabletop RPG exploration
    const r = size * 0.58;
    const dx = Math.sqrt(3) * r;
    const dy = 1.5 * r;
    ctx.beginPath();
    for (let row = 0; row * dy < height + r; row++) {
      for (let col = 0; col * dx < width + dx; col++) {
        const cx = col * dx + (row % 2 === 1 ? dx / 2 : 0);
        const cy = row * dy;
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 180) * (60 * i - 30);
          const vx = cx + r * Math.cos(ang);
          const vy = cy + r * Math.sin(ang);
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function renderFinishingEffects(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  theme: MapThemePalette,
  includeFrameOverride?: boolean,
  transparentOcean = false
): void {
  const { width, height, style } = doc;

  // Procedural parchment grain texture
  if (style.paperGrain > 0.02 && !transparentOcean) {
    const pattern = getPaperGrainPattern(ctx);
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = style.paperGrain;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // Aged map vignette
  if (style.showVignette && !transparentOcean) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.35,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, theme.vignetteColor);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  const shouldDrawFrame = includeFrameOverride ?? style.showFrame;
  if (shouldDrawFrame) {
    ctx.save();
    const outer = 34;
    const inner = 48;
    ctx.strokeStyle = theme.frameStroke;

    // Outer heavy line + inner hairline
    ctx.lineWidth = 4;
    ctx.strokeRect(outer, outer, width - outer * 2, height - outer * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

    // Alternating degree tick segments along border frame
    const segLen = 96;
    ctx.fillStyle = theme.frameStroke;
    for (let x = inner; x < width - inner; x += segLen * 2) {
      const w = Math.min(segLen, width - inner - x);
      ctx.fillRect(x, outer + 3, w, 6);
      ctx.fillRect(x, height - outer - 9, w, 6);
    }
    for (let y = inner; y < height - inner; y += segLen * 2) {
      const h = Math.min(segLen, height - inner - y);
      ctx.fillRect(outer + 3, y, 6, h);
      ctx.fillRect(width - outer - 9, y, 6, h);
    }

    // Ornate corner rosettes
    const corners = [
      [inner, inner],
      [width - inner, inner],
      [inner, height - inner],
      [width - inner, height - inner],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = theme.landBase;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.accentSeal;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Title Cartouche plate in top-left corner inside frame
  if (style.showCartouche && doc.title.trim()) {
    ctx.save();
    const plateX = 88;
    const plateY = 82;
    ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
    const titleMetrics = ctx.measureText(doc.title.toUpperCase());
    const plateW = Math.max(360, Math.min(720, titleMetrics.width + 92));
    const plateH = style.cartoucheSubtitle.trim() ? 104 : 74;

    ctx.fillStyle = theme.landBase;
    ctx.globalAlpha = 0.94;
    ctx.beginPath();
    ctx.roundRect(plateX, plateY, plateW, plateH, 6);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = theme.frameStroke;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(plateX, plateY, plateW, plateH);
    ctx.lineWidth = 1;
    ctx.strokeRect(plateX + 7, plateY + 7, plateW - 14, plateH - 14);

    ctx.fillStyle = theme.inkPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      doc.title.toUpperCase(),
      plateX + plateW / 2,
      plateY + (style.cartoucheSubtitle.trim() ? 42 : plateH / 2)
    );

    if (style.cartoucheSubtitle.trim()) {
      ctx.font = 'italic 500 20px "Cormorant Garamond", Georgia, serif';
      ctx.fillStyle = theme.inkMuted;
      ctx.fillText(
        style.cartoucheSubtitle,
        plateX + plateW / 2,
        plateY + 76
      );
    }
    ctx.restore();
  }
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  layer: MapLayer,
  doc: MapDocument,
  theme: MapThemePalette,
  exportScale: number,
  activeStroke?: StrokeElement | null
): void {
  if (!layer.visible) return;
  const elements = activeStroke ? [...layer.elements, activeStroke] : layer.elements;
  if (elements.length === 0) return;

  ctx.save();
  ctx.globalAlpha = layer.opacity;
  ctx.globalCompositeOperation = layer.blendMode;

  const landStrokes: StrokeElement[] = [];
  const fogStrokes: StrokeElement[] = [];
  const otherElements: typeof elements = [];

  for (const el of elements) {
    if (
      el.type === 'stroke' &&
      (el.brushKind === 'land-fractal' ||
        el.brushKind === 'land-smooth' ||
        el.brushKind === 'land-archipelago' ||
        el.brushKind === 'land-caldera' ||
        el.brushKind === 'land-erase')
    ) {
      landStrokes.push(el);
    } else if (el.type === 'stroke' && isFogBrushKind(el.brushKind)) {
      fogStrokes.push(el);
    } else {
      otherElements.push(el);
    }
  }

  if (landStrokes.length > 0) {
    renderLandmassLayer(
      ctx,
      landStrokes,
      doc.width,
      doc.height,
      theme,
      doc.style.showRipples,
      exportScale
    );
  }

  for (const el of otherElements) {
    if (el.type === 'stroke') {
      renderStandardStroke(ctx, el, theme);
    } else if (el.type === 'stamp') {
      renderStampElement(ctx, el, theme);
    } else if (el.type === 'label') {
      renderLabelElement(ctx, el, theme);
    }
  }

  if (fogStrokes.length > 0) {
    renderFogLayer(ctx, fogStrokes, doc.width, doc.height, theme, exportScale);
  }

  ctx.restore();
}

export interface RenderOptions {
  activeStroke?: StrokeElement | null;
  activeStrokeLayerId?: string | null;
  selectedElementId?: string | null;
  includeFrameOverride?: boolean;
  transparentOcean?: boolean;
  exportScale?: number;
}

/**
 * Render the entire fantasy map document in world coordinates [0..doc.width, 0..doc.height].
 * Used both for live interactive canvas rendering AND high-resolution 300/600 DPI exports.
 */
export function renderMapDocument(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  options: RenderOptions = {}
): void {
  const theme = MAP_THEMES[doc.style.themeId] ?? MAP_THEMES.parchment;
  const exportScale = options.exportScale ?? 1;
  const transparentOcean = options.transparentOcean ?? false;

  ctx.save();
  // Clip strictly to the document map board
  ctx.beginPath();
  ctx.rect(0, 0, doc.width, doc.height);
  ctx.clip();

  renderBackgroundAndOverlays(ctx, doc, theme, transparentOcean);

  for (const layer of doc.layers) {
    const liveStroke =
      options.activeStroke && options.activeStrokeLayerId === layer.id
        ? options.activeStroke
        : null;
    renderLayer(ctx, layer, doc, theme, exportScale, liveStroke);
  }

  renderGridOverlay(ctx, doc, theme);
  renderFinishingEffects(ctx, doc, theme, options.includeFrameOverride, transparentOcean);

  // Selection bounding box (viewport only, never on exports)
  if (options.selectedElementId && exportScale === 1) {
    for (const layer of doc.layers) {
      const sel = layer.elements.find((e) => e.id === options.selectedElementId);
      if (sel && (sel.type === 'stamp' || sel.type === 'label')) {
        ctx.save();
        ctx.translate(sel.x, sel.y);
        ctx.rotate((sel.rotation * Math.PI) / 180);
        const halfW =
          sel.type === 'stamp'
            ? 36 * sel.scale
            : Math.max(54, sel.text.length * sel.fontSize * 0.36);
        const halfH =
          sel.type === 'stamp' ? 36 * sel.scale : Math.max(24, sel.fontSize * 0.72);
        ctx.strokeStyle = '#C8923A';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(-halfW, -halfH, halfW * 2, halfH * 2);
        ctx.setLineDash([]);
        // Corner handles
        ctx.fillStyle = '#C8923A';
        const pts = [
          [-halfW, -halfH],
          [halfW, -halfH],
          [halfW, halfH],
          [-halfW, halfH],
        ];
        for (const [px, py] of pts) {
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  ctx.restore();
}
