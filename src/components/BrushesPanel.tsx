import React, { useState } from 'react';
import {
  BRUSH_CATEGORIES,
  BRUSH_PRESETS,
  CARTOGRAPHIC_SWATCHES,
  getBrushById,
} from '../data/brushes';
import {
  BrushCategory,
  BrushPreset,
  BrushSettingsState,
  LabelSettingsState,
  LabelStyle,
  ToolId,
} from '../types/map';

interface BrushesPanelProps {
  activeTool: ToolId;
  brushSettings: BrushSettingsState;
  onSelectBrushPreset: (preset: BrushPreset) => void;
  onUpdateBrushSettings: (patch: Partial<BrushSettingsState>) => void;
  labelSettings: LabelSettingsState;
  onUpdateLabelSettings: (patch: Partial<LabelSettingsState>) => void;
}

const LABEL_STYLES: { id: LabelStyle; label: string }[] = [
  { id: 'realm', label: 'Realm' },
  { id: 'city', label: 'City' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'region', label: 'Region' },
  { id: 'banner', label: 'Banner' },
];

export const BrushesPanel: React.FC<BrushesPanelProps> = ({
  activeTool,
  brushSettings,
  onSelectBrushPreset,
  onUpdateBrushSettings,
  labelSettings,
  onUpdateLabelSettings,
}) => {
  const activeBrush = getBrushById(brushSettings.brushId);
  const [selectedCategory, setSelectedCategory] = useState<BrushCategory>(
    activeBrush.category
  );

  // Sync category pill if user switches tool from the left rail
  const categoryToShow: BrushCategory =
    activeTool === 'landmass' || activeTool === 'coast-eraser'
      ? 'landmass'
      : activeTool === 'river'
        ? 'waterways'
        : activeTool === 'mountain'
          ? 'topography'
          : activeTool === 'biome'
            ? 'biomes'
            : activeTool === 'path'
              ? 'routes'
              : activeTool === 'fog'
                ? 'atmosphere'
                : selectedCategory;

  const [manualCategoryOverride, setManualCategoryOverride] =
    useState<BrushCategory | null>(null);
  const effectiveCategory = manualCategoryOverride ?? categoryToShow;

  const filteredBrushes = BRUSH_PRESETS.filter(
    (b) => b.category === effectiveCategory
  );

  // If Label tool is active, show focused cartographic calligraphy controls right at the top
  if (activeTool === 'label') {
    return (
      <div className="flex flex-col gap-5 p-4">
        <div>
          <h3 className="text-xs font-semibold text-[#A8A49B] mb-2">
            Cartographic Label
          </h3>
          <input
            type="text"
            value={labelSettings.text}
            onChange={(e) => onUpdateLabelSettings({ text: e.target.value })}
            aria-label="Label text to place on map"
            placeholder="Enter kingdom, sea, or city name..."
            className="w-full h-11 px-3 rounded-lg bg-[#232329] border border-white/12 text-sm text-[#F4F2ED] focus:outline-none focus:border-[#C8923A]"
          />
          <p className="text-xs text-[#8D8980] mt-1.5">
            Tap anywhere on the canvas to place this label.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-[#A8A49B] mb-2">
            Typography Style
          </h3>
          <div className="grid grid-cols-3 gap-1.5">
            {LABEL_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onUpdateLabelSettings({ style: st.id })}
                className={`h-10 rounded-lg text-xs font-medium border transition-colors ${
                  labelSettings.style === st.id
                    ? 'bg-[#C8923A]/20 border-[#C8923A] text-[#F4D69B]'
                    : 'bg-[#222227] border-white/8 text-[#C8C4BC] hover:bg-white/8'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="label-size-range" className="text-[#C8C4BC]">
                Font Size
              </label>
              <span className="font-mono tabular-nums text-[#A8A49B]">
                {labelSettings.fontSize}px
              </span>
            </div>
            <input
              id="label-size-range"
              type="range"
              min={14}
              max={76}
              value={labelSettings.fontSize}
              onChange={(e) =>
                onUpdateLabelSettings({ fontSize: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="label-curve-range" className="text-[#C8C4BC]">
                Arc Curvature
              </label>
              <span className="font-mono tabular-nums text-[#A8A49B]">
                {Math.round(labelSettings.curve * 100)}%
              </span>
            </div>
            <input
              id="label-curve-range"
              type="range"
              min={-0.6}
              max={0.6}
              step={0.05}
              value={labelSettings.curve}
              onChange={(e) =>
                onUpdateLabelSettings({ curve: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="label-spacing-range" className="text-[#C8C4BC]">
                Letter Spacing
              </label>
              <span className="font-mono tabular-nums text-[#A8A49B]">
                {labelSettings.letterSpacing}px
              </span>
            </div>
            <input
              id="label-spacing-range"
              type="range"
              min={0}
              max={14}
              step={0.5}
              value={labelSettings.letterSpacing}
              onChange={(e) =>
                onUpdateLabelSettings({ letterSpacing: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="label-rotation-range" className="text-[#C8C4BC]">
                Angle
              </label>
              <span className="font-mono tabular-nums text-[#A8A49B]">
                {labelSettings.rotation}°
              </span>
            </div>
            <input
              id="label-rotation-range"
              type="range"
              min={-45}
              max={45}
              value={labelSettings.rotation}
              onChange={(e) =>
                onUpdateLabelSettings({ rotation: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#A8A49B]">Ink Color</span>
            <label className="flex items-center gap-1.5 text-xs text-[#C8C4BC]">
              <input
                type="checkbox"
                checked={labelSettings.useThemeColor}
                onChange={(e) =>
                  onUpdateLabelSettings({ useThemeColor: e.target.checked })
                }
              />
              Match theme
            </label>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {CARTOGRAPHIC_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                aria-label={`Set ink color ${sw.name}`}
                title={sw.name}
                onClick={() =>
                  onUpdateLabelSettings({ color: sw.hex, useThemeColor: false })
                }
                className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                  !labelSettings.useThemeColor && labelSettings.color === sw.hex
                    ? 'border-[#C8923A] ring-2 ring-[#C8923A]/50'
                    : 'border-white/15'
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Primary Brush Size Control (+ Fog Opacity when Fog & Mist is active) */}
      <div className="rounded-xl bg-[#212126] border border-white/8 px-3.5 py-3 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <label
              htmlFor="brush-size-slider"
              className="font-semibold text-[#E5E2DC]"
            >
              Brush Size
            </label>
            <span className="font-mono tabular-nums text-[#F2D194]">
              {Math.round(brushSettings.size)} px
            </span>
          </div>
          <input
            id="brush-size-slider"
            type="range"
            min={activeBrush.minSize}
            max={activeBrush.maxSize}
            step={1}
            value={brushSettings.size}
            onChange={(e) =>
              onUpdateBrushSettings({ size: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        {(effectiveCategory === 'atmosphere' || activeTool === 'fog') && (
          <div className="pt-2.5 border-t border-white/8">
            <div className="flex items-center justify-between text-xs mb-2">
              <label
                htmlFor="fog-opacity-slider"
                className="font-semibold text-[#E5E2DC]"
              >
                Fog Opacity
              </label>
              <span className="font-mono tabular-nums text-[#F2D194]">
                {Math.round(brushSettings.opacity * 100)}%
              </span>
            </div>
            <input
              id="fog-opacity-slider"
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={brushSettings.opacity}
              onChange={(e) =>
                onUpdateBrushSettings({ opacity: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        )}
      </div>

      {/* Category Selector */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Brush categories">
        {BRUSH_CATEGORIES.map((cat) => {
          const active = effectiveCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSelectedCategory(cat.id);
                setManualCategoryOverride(cat.id);
              }}
              className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#C8923A] text-[#14120F]'
                  : 'bg-[#232329] text-[#B5B1A8] hover:text-white hover:bg-white/10'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Custom Brushes List */}
      <div className="flex flex-col gap-1.5">
        {filteredBrushes.map((brush) => {
          const isSelected = brush.id === brushSettings.brushId;
          return (
            <button
              key={brush.id}
              type="button"
              onClick={() => {
                setManualCategoryOverride(null);
                onSelectBrushPreset(brush);
              }}
              className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors ${
                isSelected
                  ? 'bg-[#C8923A]/15 border-[#C8923A]/70 text-[#F4F2ED]'
                  : 'bg-[#212126] border-white/6 text-[#D4D0C8] hover:bg-white/6'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{brush.name}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#8D8980]">
                  {brush.defaultSize}px
                </span>
              </div>
              <p className="text-xs text-[#9C988F] mt-0.5 leading-snug">
                {brush.description}
              </p>
            </button>
          );
        })}
      </div>

      <hr className="border-white/10" />

      {/* Stylus Dynamics & Sliders */}
      <div className="space-y-4">
        <h3 className="text-xs font-semibold text-[#A8A49B]">
          Stylus Dynamics
        </h3>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="brush-roughness-slider" className="text-[#D4D0C8]">
              Coast / Scatter Roughness
            </label>
            <span className="font-mono tabular-nums text-[#A8A49B]">
              {Math.round(brushSettings.roughness * 100)}%
            </span>
          </div>
          <input
            id="brush-roughness-slider"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={brushSettings.roughness}
            onChange={(e) =>
              onUpdateBrushSettings({ roughness: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="brush-stab-slider" className="text-[#D4D0C8]">
              Stylus Stabilization
            </label>
            <span className="font-mono tabular-nums text-[#A8A49B]">
              {Math.round(brushSettings.stabilization * 100)}%
            </span>
          </div>
          <input
            id="brush-stab-slider"
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={brushSettings.stabilization}
            onChange={(e) =>
              onUpdateBrushSettings({ stabilization: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        {/* Stylus Response Toggles */}
        <div className="grid grid-cols-1 gap-2 pt-1">
          <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#212126] text-xs text-[#D4D0C8]">
            <span>Pen Pressure → Size</span>
            <input
              type="checkbox"
              checked={brushSettings.pressureSize}
              onChange={(e) =>
                onUpdateBrushSettings({ pressureSize: e.target.checked })
              }
              className="w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#212126] text-xs text-[#D4D0C8]">
            <span>Stylus Tilt Shading</span>
            <input
              type="checkbox"
              checked={brushSettings.tiltShading}
              onChange={(e) =>
                onUpdateBrushSettings({ tiltShading: e.target.checked })
              }
              className="w-4 h-4"
            />
          </label>
        </div>
      </div>

      <hr className="border-white/10" />

      {/* Ink & Pigment Swatches */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#A8A49B]">
            Ink & Biome Pigment
          </span>
          <label className="flex items-center gap-1.5 text-xs text-[#C8C4BC]">
            <input
              type="checkbox"
              checked={brushSettings.useThemeColor}
              onChange={(e) =>
                onUpdateBrushSettings({ useThemeColor: e.target.checked })
              }
            />
            Theme default
          </label>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {CARTOGRAPHIC_SWATCHES.map((sw) => (
            <button
              key={sw.hex}
              type="button"
              aria-label={`Select color ${sw.name}`}
              title={sw.name}
              onClick={() =>
                onUpdateBrushSettings({ color: sw.hex, useThemeColor: false })
              }
              className={`h-8 rounded-lg border transition-transform active:scale-95 ${
                !brushSettings.useThemeColor && brushSettings.color === sw.hex
                  ? 'border-[#C8923A] ring-2 ring-[#C8923A]/50'
                  : 'border-white/15'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
