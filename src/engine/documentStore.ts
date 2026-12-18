import {
  LayerBlendMode,
  LayerRole,
  MapDocument,
  MapElement,
  MapLayer,
  MapStyleSettings,
} from '../types/map';

export const MAX_HISTORY_STEPS = 50;

export interface DocumentHistoryState {
  past: MapDocument[];
  present: MapDocument;
  future: MapDocument[];
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function cloneDocument(doc: MapDocument): MapDocument {
  return JSON.parse(JSON.stringify(doc)) as MapDocument;
}

export function createHistoryState(initial: MapDocument): DocumentHistoryState {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function commitDocumentChange(
  history: DocumentHistoryState,
  nextDoc: MapDocument
): DocumentHistoryState {
  const stamped: MapDocument = {
    ...nextDoc,
    updatedAt: Date.now(),
  };
  const past = [...history.past, history.present];
  if (past.length > MAX_HISTORY_STEPS) {
    past.splice(0, past.length - MAX_HISTORY_STEPS);
  }
  return {
    past,
    present: stamped,
    future: [],
  };
}

export function undoHistory(history: DocumentHistoryState): DocumentHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future].slice(0, MAX_HISTORY_STEPS),
  };
}

export function redoHistory(history: DocumentHistoryState): DocumentHistoryState {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, history.present].slice(-MAX_HISTORY_STEPS),
    present: next,
    future: history.future.slice(1),
  };
}

export function addElementToLayer(
  doc: MapDocument,
  layerId: string,
  element: MapElement
): MapDocument {
  const target = doc.layers.find((l) => l.id === layerId);
  if (!target || target.locked) {
    return doc;
  }
  return {
    ...doc,
    layers: doc.layers.map((layer) =>
      layer.id === layerId
        ? { ...layer, elements: [...layer.elements, element] }
        : layer
    ),
  };
}

export function updateElementInDocument(
  doc: MapDocument,
  elementId: string,
  updater: (el: MapElement) => MapElement
): MapDocument {
  return {
    ...doc,
    layers: doc.layers.map((layer) => {
      if (layer.locked) return layer;
      const idx = layer.elements.findIndex((e) => e.id === elementId);
      if (idx === -1) return layer;
      const nextElements = [...layer.elements];
      nextElements[idx] = updater(nextElements[idx]);
      return { ...layer, elements: nextElements };
    }),
  };
}

export function deleteElementFromDocument(
  doc: MapDocument,
  elementId: string
): MapDocument {
  return {
    ...doc,
    layers: doc.layers.map((layer) => {
      if (layer.locked) return layer;
      if (!layer.elements.some((e) => e.id === elementId)) return layer;
      return {
        ...layer,
        elements: layer.elements.filter((e) => e.id !== elementId),
      };
    }),
  };
}

export function addLayer(
  doc: MapDocument,
  name: string,
  role: LayerRole = 'custom',
  insertAboveLayerId?: string
): { doc: MapDocument; newLayerId: string } {
  const newLayer: MapLayer = {
    id: createId('layer'),
    name,
    role,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    elements: [],
  };

  // Layers array is stored bottom-to-top (index 0 = bottommost, last = topmost)
  const layers = [...doc.layers];
  if (insertAboveLayerId) {
    const idx = layers.findIndex((l) => l.id === insertAboveLayerId);
    if (idx !== -1) {
      layers.splice(idx + 1, 0, newLayer);
      return { doc: { ...doc, layers }, newLayerId: newLayer.id };
    }
  }
  layers.push(newLayer);
  return { doc: { ...doc, layers }, newLayerId: newLayer.id };
}

export function duplicateLayer(
  doc: MapDocument,
  layerId: string
): { doc: MapDocument; newLayerId: string | null } {
  const idx = doc.layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return { doc, newLayerId: null };

  const source = doc.layers[idx];
  const copy: MapLayer = {
    ...JSON.parse(JSON.stringify(source)),
    id: createId('layer'),
    name: `${source.name} Copy`,
    locked: false,
    elements: source.elements.map((el) => ({
      ...JSON.parse(JSON.stringify(el)),
      id: createId(el.type),
    })),
  };

  const layers = [...doc.layers];
  layers.splice(idx + 1, 0, copy);
  return { doc: { ...doc, layers }, newLayerId: copy.id };
}

export function deleteLayer(doc: MapDocument, layerId: string): MapDocument {
  if (doc.layers.length <= 1) return doc;
  const target = doc.layers.find((l) => l.id === layerId);
  if (!target || target.locked) return doc;
  return {
    ...doc,
    layers: doc.layers.filter((l) => l.id !== layerId),
  };
}

export function clearLayer(doc: MapDocument, layerId: string): MapDocument {
  const target = doc.layers.find((l) => l.id === layerId);
  if (!target || target.locked) return doc;
  return {
    ...doc,
    layers: doc.layers.map((l) =>
      l.id === layerId ? { ...l, elements: [] } : l
    ),
  };
}

export function moveLayerOrder(
  doc: MapDocument,
  layerId: string,
  direction: 'up' | 'down'
): MapDocument {
  const idx = doc.layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return doc;

  // 'up' means closer to top (higher index), 'down' means closer to bottom (lower index)
  const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
  if (targetIdx < 0 || targetIdx >= doc.layers.length) return doc;

  const layers = [...doc.layers];
  const [removed] = layers.splice(idx, 1);
  layers.splice(targetIdx, 0, removed);
  return { ...doc, layers };
}

export function mergeLayerDown(doc: MapDocument, layerId: string): MapDocument {
  const idx = doc.layers.findIndex((l) => l.id === layerId);
  if (idx <= 0) return doc; // already bottommost

  const upper = doc.layers[idx];
  const lower = doc.layers[idx - 1];
  if (upper.locked || lower.locked) return doc;

  const merged: MapLayer = {
    ...lower,
    elements: [...lower.elements, ...upper.elements],
  };

  const layers = [...doc.layers];
  layers.splice(idx - 1, 2, merged);
  return { ...doc, layers };
}

export function updateLayerProps(
  doc: MapDocument,
  layerId: string,
  patch: Partial<Pick<MapLayer, 'name' | 'visible' | 'locked' | 'opacity' | 'blendMode'>>
): MapDocument {
  return {
    ...doc,
    layers: doc.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
  };
}

export function updateDocumentStyle(
  doc: MapDocument,
  patch: Partial<MapStyleSettings>
): MapDocument {
  return {
    ...doc,
    style: { ...doc.style, ...patch },
  };
}

export function countTotalElements(doc: MapDocument): number {
  return doc.layers.reduce((sum, layer) => sum + layer.elements.length, 0);
}

export function findPreferredLayerForRole(
  doc: MapDocument,
  role: LayerRole,
  fallbackLayerId: string
): string {
  const matched = doc.layers.find((l) => l.role === role && !l.locked && l.visible);
  if (matched) return matched.id;
  const fallback = doc.layers.find((l) => l.id === fallbackLayerId && !l.locked);
  if (fallback) return fallback.id;
  const firstUnlocked = doc.layers.find((l) => !l.locked);
  return firstUnlocked ? firstUnlocked.id : doc.layers[0].id;
}

export function ensureLayerForRole(
  doc: MapDocument,
  role: LayerRole,
  defaultName: string
): { doc: MapDocument; layerId: string; created: boolean } {
  const unlockedVisible = doc.layers.find(
    (l) => l.role === role && !l.locked && l.visible
  );
  if (unlockedVisible) {
    return { doc, layerId: unlockedVisible.id, created: false };
  }
  const existing = doc.layers.find((l) => l.role === role);
  if (existing) {
    return { doc, layerId: existing.id, created: false };
  }
  const added = addLayer(doc, defaultName, role);
  return { doc: added.doc, layerId: added.newLayerId, created: true };
}

export const BLEND_MODES: { value: LayerBlendMode; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
];
