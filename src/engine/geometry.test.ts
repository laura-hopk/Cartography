import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrganicBlobPoints,
  computeEffectivePressure,
  computeFitViewport,
  createRng,
  hitTestSelectableElement,
  resamplePath,
  screenToWorld,
  stabilizePoint,
  worldToScreen,
  zoomAroundPoint,
} from './geometry';
import { MapElement } from '../types/map';

test('deterministic PRNG produces identical sequences for identical seeds', () => {
  const a = createRng(9912);
  const b = createRng(9912);
  for (let i = 0; i < 10; i++) {
    assert.equal(a(), b());
  }
});

test('screenToWorld and worldToScreen are exact inverses', () => {
  const vp = { x: 140, y: -85, scale: 1.75 };
  const world = screenToWorld(612, 420, vp);
  const back = worldToScreen(world.x, world.y, vp);
  assert.ok(Math.abs(back.x - 612) < 1e-6);
  assert.ok(Math.abs(back.y - 420) < 1e-6);
});

test('zoomAroundPoint keeps focal world coordinate fixed under pointer', () => {
  const vp = { x: 100, y: 50, scale: 1.0 };
  const focalX = 480;
  const focalY = 320;
  const before = screenToWorld(focalX, focalY, vp);
  const zoomed = zoomAroundPoint(vp, focalX, focalY, 2.4);
  const after = screenToWorld(focalX, focalY, zoomed);
  assert.ok(Math.abs(before.x - after.x) < 1e-6);
  assert.ok(Math.abs(before.y - after.y) < 1e-6);
  assert.equal(zoomed.scale, 2.4);
});

test('computeFitViewport centers document inside container', () => {
  const vp = computeFitViewport(1200, 800, 2400, 1600, 40);
  assert.ok(vp.scale > 0 && vp.scale < 1);
  const centerScreen = worldToScreen(1200, 800, vp);
  assert.ok(Math.abs(centerScreen.x - 600) < 1e-6);
  assert.ok(Math.abs(centerScreen.y - 400) < 1e-6);
});

test('computeEffectivePressure honors real pen pressure and simulates velocity fallback for mouse', () => {
  const penPressure = computeEffectivePressure(0.84, 'pen', null, 100, 100, 1000);
  assert.equal(penPressure, 0.84);

  const prev = { x: 0, y: 0, pressure: 0.7, timestamp: 1000 };
  const slowMouse = computeEffectivePressure(0.5, 'mouse', prev, 4, 0, 1040);
  const fastMouse = computeEffectivePressure(0.5, 'mouse', prev, 120, 0, 1040);
  assert.ok(slowMouse > fastMouse, 'slower stroke should yield heavier simulated pressure');
});

test('stabilizePoint damps jitter proportionally to stabilization', () => {
  const prev = { x: 100, y: 100, pressure: 0.6 };
  const raw = { x: 200, y: 100, pressure: 0.6 };
  const soft = stabilizePoint(prev, raw, 0);
  const strong = stabilizePoint(prev, raw, 0.9);
  assert.equal(soft.x, 200);
  assert.ok(strong.x > 100 && strong.x < 140);
});

test('resamplePath generates evenly spaced samples along stroke', () => {
  const pts = [
    { x: 0, y: 0, pressure: 0.2 },
    { x: 100, y: 0, pressure: 1.0 },
  ];
  const resampled = resamplePath(pts, 25);
  assert.equal(resampled.length, 5);
  assert.equal(resampled[0].x, 0);
  assert.equal(resampled[4].x, 100);
  assert.ok(Math.abs(resampled[2].pressure - 0.6) < 1e-6);
});

test('buildOrganicBlobPoints produces requested segment count and deterministic points', () => {
  const pts1 = buildOrganicBlobPoints(500, 500, 80, 0.6, createRng(77), 16);
  const pts2 = buildOrganicBlobPoints(500, 500, 80, 0.6, createRng(77), 16);
  assert.equal(pts1.length, 16);
  assert.deepEqual(pts1, pts2);
});

test('hitTestSelectableElement selects topmost stamp or label', () => {
  const elements: MapElement[] = [
    {
      id: 'stamp_1',
      type: 'stamp',
      stampId: 'citadel',
      x: 400,
      y: 400,
      scale: 1,
      rotation: 0,
      flipX: false,
      color: '#000',
      opacity: 1,
    },
    {
      id: 'label_1',
      type: 'label',
      text: 'VALDRIS',
      x: 410,
      y: 400,
      fontSize: 32,
      rotation: 0,
      curve: 0,
      style: 'realm',
      color: '#000',
      opacity: 1,
      letterSpacing: 3,
    },
  ];
  const hit = hitTestSelectableElement(elements, 412, 402);
  assert.equal(hit?.id, 'label_1');
  const miss = hitTestSelectableElement(elements, 100, 100);
  assert.equal(miss, null);
});
