import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  Lock,
  Merge,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { LayerBlendMode, MapLayer } from '../types/map';
import { BLEND_MODES } from '../engine/documentStore';

interface LayersPanelProps {
  layers: MapLayer[];
  activeLayerId: string;
  onSelectLayer: (layerId: string) => void;
  onAddLayer: () => void;
  onDuplicateLayer: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onClearLayer: (layerId: string) => void;
  onMoveLayer: (layerId: string, direction: 'up' | 'down') => void;
  onMergeDown: (layerId: string) => void;
  onUpdateLayer: (
    layerId: string,
    patch: Partial<Pick<MapLayer, 'name' | 'visible' | 'locked' | 'opacity' | 'blendMode'>>
  ) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  activeLayerId,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onClearLayer,
  onMoveLayer,
  onMergeDown,
  onUpdateLayer,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  // Render topmost layer first in the UI (reverse of render order)
  const displayLayers = [...layers].reverse();
  const activeLayer = layers.find((l) => l.id === activeLayerId);
  const activeIndex = layers.findIndex((l) => l.id === activeLayerId);

  const commitRename = (layerId: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onUpdateLayer(layerId, { name: trimmed });
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header Actions */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#A8A49B] tabular-nums">
          {layers.length} {layers.length === 1 ? 'Layer' : 'Layers'}
        </span>
        <button
          type="button"
          onClick={onAddLayer}
          className="h-9 px-3 rounded-lg bg-[#C8923A] hover:bg-[#D6A049] text-[#14120F] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Layer</span>
        </button>
      </div>

      {/* Active Layer Inspector */}
      {activeLayer && (
        <div className="p-3 rounded-xl bg-[#212126] border border-white/8 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#F4F2ED] truncate">
              {activeLayer.name}
            </span>
            <select
              aria-label="Layer blend mode"
              value={activeLayer.blendMode}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, {
                  blendMode: e.target.value as LayerBlendMode,
                })
              }
              className="h-8 px-2 rounded-lg bg-[#18181C] border border-white/10 text-xs text-[#E5E2DC] focus:outline-none focus:border-[#C8923A]"
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="layer-opacity-range" className="text-[#A8A49B]">
                Opacity
              </label>
              <span className="font-mono tabular-nums text-[#D4D0C8]">
                {Math.round(activeLayer.opacity * 100)}%
              </span>
            </div>
            <input
              id="layer-opacity-range"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={activeLayer.opacity}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, {
                  opacity: Number(e.target.value),
                })
              }
              className="w-full"
            />
          </div>

          {/* Quick Layer Stack Actions */}
          <div className="grid grid-cols-5 gap-1 pt-1">
            <button
              type="button"
              onClick={() => onMoveLayer(activeLayer.id, 'up')}
              disabled={activeIndex >= layers.length - 1}
              aria-label="Move layer up"
              title="Move layer up"
              className="h-9 rounded-lg flex items-center justify-center bg-[#18181C] text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onMoveLayer(activeLayer.id, 'down')}
              disabled={activeIndex <= 0}
              aria-label="Move layer down"
              title="Move layer down"
              className="h-9 rounded-lg flex items-center justify-center bg-[#18181C] text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicateLayer(activeLayer.id)}
              aria-label="Duplicate layer"
              title="Duplicate layer"
              className="h-9 rounded-lg flex items-center justify-center bg-[#18181C] text-[#D4D0C8] hover:bg-white/10"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onMergeDown(activeLayer.id)}
              disabled={activeIndex <= 0 || activeLayer.locked}
              aria-label="Merge layer down"
              title="Merge down"
              className="h-9 rounded-lg flex items-center justify-center bg-[#18181C] text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
            >
              <Merge className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onClearLayer(activeLayer.id)}
              disabled={activeLayer.locked || activeLayer.elements.length === 0}
              aria-label="Clear layer contents"
              title="Clear layer"
              className="h-9 rounded-lg flex items-center justify-center bg-[#18181C] text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Layer Stack List */}
      <div className="flex flex-col gap-1.5" role="list" aria-label="Map layers">
        {displayLayers.map((layer) => {
          const isSelected = layer.id === activeLayerId;
          const isEditing = editingId === layer.id;

          return (
            <div
              key={layer.id}
              role="listitem"
              className={`rounded-xl border transition-colors px-2.5 py-2 flex items-center gap-2 ${
                isSelected
                  ? 'bg-[#C8923A]/15 border-[#C8923A]/70'
                  : 'bg-[#212126] border-white/6 hover:bg-white/6'
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, { visible: !layer.visible })
                }
                aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.name}`}
                aria-pressed={layer.visible}
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  layer.visible
                    ? 'text-[#E5E2DC] hover:bg-white/10'
                    : 'text-[#6A6760] hover:bg-white/8'
                }`}
              >
                {layer.visible ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <EyeOff className="w-4 h-4" />
                )}
              </button>

              <div className="flex-1 min-w-0">
                {isEditing ? (
                  <input
                    type="text"
                    value={draftName}
                    autoFocus
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => commitRename(layer.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(layer.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    aria-label="Rename layer"
                    className="w-full h-8 px-2 rounded bg-[#141417] border border-[#C8923A] text-xs text-white focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectLayer(layer.id)}
                    onDoubleClick={() => {
                      setEditingId(layer.id);
                      setDraftName(layer.name);
                    }}
                    className="w-full text-left py-1 focus-visible:outline-2 focus-visible:outline-[#C8923A] rounded"
                  >
                    <div className="text-xs font-medium text-[#F4F2ED] truncate">
                      {layer.name}
                    </div>
                    <div className="text-[11px] text-[#8D8980] tabular-nums">
                      {layer.elements.length}{' '}
                      {layer.elements.length === 1 ? 'item' : 'items'} ·{' '}
                      {Math.round(layer.opacity * 100)}%
                    </div>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, { locked: !layer.locked })
                }
                aria-label={`${layer.locked ? 'Unlock' : 'Lock'} ${layer.name}`}
                aria-pressed={layer.locked}
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  layer.locked
                    ? 'text-[#C8923A] bg-[#C8923A]/15'
                    : 'text-[#8D8980] hover:text-white hover:bg-white/10'
                }`}
              >
                {layer.locked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>

              {layers.length > 1 && !layer.locked && (
                <button
                  type="button"
                  onClick={() => onDeleteLayer(layer.id)}
                  aria-label={`Delete ${layer.name}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-[#8D8980] hover:text-[#E57368] hover:bg-[#E57368]/15 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-[#7E7A72] leading-relaxed">
        Double-tap any layer name to rename. Top layers render above lower layers.
      </p>
    </div>
  );
};
