import { MapElement, StampElement, LabelElement, StylusPoint, ViewportTransform } from '../types/map';

/**
 * Deterministic fast PRNG (Mulberry32) so procedural mountains, coastlines, and forests
 * render identically across frames and at high-resolution print export.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Convert viewport CSS pixel coordinates into logical map world coordinates.
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  viewport: ViewportTransform
): { x: number; y: number } {
  return {
    x: (screenX - viewport.x) / viewport.scale,
    y: (screenY - viewport.y) / viewport.scale,
  };
}

/**
 * Convert logical map world coordinates into viewport CSS pixels.
 */
export function worldToScreen(
  worldX: number,
  worldY: number,
  viewport: ViewportTransform
): { x: number; y: number } {
  return {
    x: worldX * viewport.scale + viewport.x,
    y: worldY * viewport.scale + viewport.y,
  };
}

/**
 * Compute new viewport transform zooming smoothly around a focal screen point (cursor or pinch midpoint).
 */
export function zoomAroundPoint(
  viewport: ViewportTransform,
  focalScreenX: number,
  focalScreenY: number,
  nextScale: number,
  minScale = 0.15,
  maxScale = 6.0
): ViewportTransform {
  const clampedScale = clamp(nextScale, minScale, maxScale);
  const worldBefore = screenToWorld(focalScreenX, focalScreenY, viewport);
  return {
    scale: clampedScale,
    x: focalScreenX - worldBefore.x * clampedScale,
    y: focalScreenY - worldBefore.y * clampedScale,
  };
}

/**
 * Compute centered "Fit to Screen" transform with comfortable padding.
 */
export function computeFitViewport(
  containerWidth: number,
  containerHeight: number,
  worldWidth: number,
  worldHeight: number,
  padding = 48
): ViewportTransform {
  const availW = Math.max(100, containerWidth - padding * 2);
  const availH = Math.max(100, containerHeight - padding * 2);
  const scale = clamp(Math.min(availW / worldWidth, availH / worldHeight), 0.15, 4);
  return {
    scale,
    x: (containerWidth - worldWidth * scale) / 2,
    y: (containerHeight - worldHeight * scale) / 2,
  };
}

/**
 * Stylus & mouse pressure resolver:
 * Real pen events provide pressure in (0..1]. Mouse or basic capacitive touch often reports 0.5 or 0.
 * When pressure is synthetic, gently modulate pressure inversely with pointer speed for natural tapering.
 */
export function computeEffectivePressure(
  rawPressure: number,
  pointerType: string,
  prevPoint: StylusPoint | null,
  currX: number,
  currY: number,
  currTime: number
): number {
  if (pointerType === 'pen' && rawPressure > 0 && rawPressure !== 0.5) {
    return clamp(rawPressure, 0.08, 1.0);
  }
  if (!prevPoint || prevPoint.timestamp === undefined) {
    return 0.65;
  }
  const dt = Math.max(4, currTime - prevPoint.timestamp);
  const velocity = Math.hypot(currX - prevPoint.x, currY - prevPoint.y) / dt; // px per ms
  // Faster movement -> slightly lighter pressure, slower movement -> richer pressure
  const simulated = clamp(0.82 - velocity * 0.28, 0.25, 0.92);
  // Smooth blend with previous pressure
  return prevPoint.pressure * 0.65 + simulated * 0.35;
}

/**
 * Exponential moving average stroke stabilizer for silky tablet pen curves.
 */
export function stabilizePoint(
  prev: StylusPoint | null,
  next: StylusPoint,
  stabilization: number
): StylusPoint {
  if (!prev || stabilization <= 0.01) {
    return next;
  }
  const alpha = clamp(1 - stabilization * 0.78, 0.15, 1);
  return {
    x: prev.x + (next.x - prev.x) * alpha,
    y: prev.y + (next.y - prev.y) * alpha,
    pressure: prev.pressure + (next.pressure - prev.pressure) * 0.5,
    tiltX: next.tiltX,
    tiltY: next.tiltY,
    timestamp: next.timestamp,
  };
}

/**
 * Resample a stroke path at uniform world-space intervals for even procedural mountain/forest/coastline stamps.
 */
export function resamplePath(points: StylusPoint[], step: number): StylusPoint[] {
  if (points.length === 0) return [];
  if (points.length === 1) return [points[0]];

  const safeStep = Math.max(2, step);
  const result: StylusPoint[] = [points[0]];
  let carry = 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const segLen = dist(a, b);
    if (segLen < 0.001) continue;

    let traveled = safeStep - carry;
    while (traveled <= segLen) {
      const t = traveled / segLen;
      result.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        pressure: a.pressure + (b.pressure - a.pressure) * t,
        tiltX: (a.tiltX ?? 0) + ((b.tiltX ?? 0) - (a.tiltX ?? 0)) * t,
        tiltY: (a.tiltY ?? 0) + ((b.tiltY ?? 0) - (a.tiltY ?? 0)) * t,
      });
      traveled += safeStep;
    }
    carry = segLen - (traveled - safeStep);
  }

  return result;
}

/**
 * Generate an organic jagged polygon around (cx, cy) for fractal coastlines and islands.
 */
export function buildOrganicBlobPoints(
  cx: number,
  cy: number,
  radius: number,
  roughness: number,
  rng: () => number,
  segments = 16
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  const phase1 = rng() * Math.PI * 2;
  const phase2 = rng() * Math.PI * 2;
  const amp = clamp(roughness, 0, 1) * 0.42;

  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const harmonic =
      Math.sin(angle * 3 + phase1) * 0.5 +
      Math.cos(angle * 5 + phase2) * 0.3 +
      (rng() - 0.5) * 0.65;
    const r = radius * (1 + harmonic * amp);
    pts.push({
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
    });
  }
  return pts;
}

/**
 * Hit-test selectable map elements (stamps & labels) from topmost to bottommost.
 */
export function hitTestSelectableElement(
  elements: MapElement[],
  worldX: number,
  worldY: number
): MapElement | null {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.type === 'stamp') {
      const hitRadius = Math.max(24, 38 * (el as StampElement).scale);
      if (Math.hypot(worldX - el.x, worldY - el.y) <= hitRadius) {
        return el;
      }
    } else if (el.type === 'label') {
      const lbl = el as LabelElement;
      const halfW = Math.max(44, lbl.text.length * lbl.fontSize * 0.36);
      const halfH = Math.max(20, lbl.fontSize * 0.72);
      // Transform point into label local space
      const rad = (-lbl.rotation * Math.PI) / 180;
      const dx = worldX - lbl.x;
      const dy = worldY - lbl.y;
      const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
      const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(localX) <= halfW && Math.abs(localY) <= halfH) {
        return el;
      }
    }
  }
  return null;
}
