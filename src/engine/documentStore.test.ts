import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addElementToLayer,
  addLayer,
  clearLayer,
  commitDocumentChange,
  createHistoryState,
  deleteLayer,
  duplicateLayer,
  ensureLayerForRole,
  mergeLayerDown,
  moveLayerOrder,
  redoHistory,
  undoHistory,
  updateLayerProps,
} from './documentStore';
import { createBlankMapDocument } from '../data/themes';
import { BRUSH_PRESETS, getDefaultBrushForTool } from '../data/brushes';
import { StampElement } from '../types/map';

const sampleStamp: StampElement = {
  id: 'smp_test',
  type: 'stamp',
  stampId: 'citadel',
  x: 300,
  y: 300,
  scale: 1,
  rotation: 0,
  flipX: false,
  color: '#2A1F16',
  opacity: 1,
};

test('undo and redo restore previous document states and clear future on new commit', () => {
  const initial = createBlankMapDocument('Realm One');
  let history = createHistoryState(initial);

  const step1 = addElementToLayer(history.present, 'layer_stamps', sampleStamp);
  history = commitDocumentChange(history, step1);
  assert.equal(history.present.layers[4].elements.length, 1);

  history = undoHistory(history);
  assert.equal(history.present.layers[4].elements.length, 0);
  assert.equal(history.future.length, 1);

  history = redoHistory(history);
  assert.equal(history.present.layers[4].elements.length, 1);
  assert.equal(history.future.length, 0);
});

test('locked layers block adding, clearing, and deleting', () => {
  let doc = createBlankMapDocument('Locked Test');
  doc = addElementToLayer(doc, 'layer_stamps', sampleStamp);
  doc = updateLayerProps(doc, 'layer_stamps', { locked: true });

  const afterAdd = addElementToLayer(doc, 'layer_stamps', {
    ...sampleStamp,
    id: 'smp_2',
  });
  assert.equal(afterAdd.layers[4].elements.length, 1);

  const afterClear = clearLayer(doc, 'layer_stamps');
  assert.equal(afterClear.layers[4].elements.length, 1);

  const afterDelete = deleteLayer(doc, 'layer_stamps');
  assert.equal(afterDelete.layers.length, doc.layers.length);
});

test('layer add, duplicate, reorder, merge down, and delete work deterministically', () => {
  let doc = createBlankMapDocument('Layers Test');
  const initialCount = doc.layers.length;

  const added = addLayer(doc, 'Sea Monsters', 'custom', 'layer_stamps');
  doc = added.doc;
  assert.equal(doc.layers.length, initialCount + 1);

  doc = addElementToLayer(doc, added.newLayerId, sampleStamp);
  const dup = duplicateLayer(doc, added.newLayerId);
  doc = dup.doc;
  assert.equal(doc.layers.length, initialCount + 2);
  assert.ok(dup.newLayerId);

  const moved = moveLayerOrder(doc, added.newLayerId, 'down');
  const oldIdx = doc.layers.findIndex((l) => l.id === added.newLayerId);
  const newIdx = moved.layers.findIndex((l) => l.id === added.newLayerId);
  assert.equal(newIdx, oldIdx - 1);

  // Merge duplicate down into original
  const beforeMergeCount = doc.layers.length;
  const merged = mergeLayerDown(doc, dup.newLayerId!);
  assert.equal(merged.layers.length, beforeMergeCount - 1);
  const mergedLayer = merged.layers.find((l) => l.id === added.newLayerId);
  assert.equal(mergedLayer?.elements.length, 2);
});

test('ensureLayerForRole reuses existing fog layer and creates one for legacy maps lacking it', () => {
  const fresh = createBlankMapDocument('Fog Realm');
  const reused = ensureLayerForRole(fresh, 'fog', 'Fog & Mist');
  assert.equal(reused.created, false);
  assert.equal(reused.layerId, 'layer_fog');

  // Simulate legacy map saved before Fog layer existed
  const legacy = {
    ...fresh,
    layers: fresh.layers.filter((l) => l.role !== 'fog'),
  };
  const created = ensureLayerForRole(legacy, 'fog', 'Fog & Mist');
  assert.equal(created.created, true);
  assert.equal(created.doc.layers.length, legacy.layers.length + 1);
  assert.equal(created.doc.layers[created.doc.layers.length - 1].role, 'fog');
});

test('fog tool provides all four fog & mist brushes including reveal/clear fog', () => {
  const fogBrushes = BRUSH_PRESETS.filter((b) => b.toolId === 'fog');
  assert.equal(fogBrushes.length, 4);
  assert.equal(getDefaultBrushForTool('fog')?.id, 'fog-shroud');
  assert.ok(fogBrushes.some((b) => b.kind === 'fog-clear'));
});
