import React from 'react';
import { THEME_LIST } from '../data/themes';
import { GridOverlayType, MapStyleSettings } from '../types/map';

interface StylePanelProps {
  style: MapStyleSettings;
  onUpdateStyle: (patch: Partial<MapStyleSettings>) => void;
}

const GRID_OPTIONS: { id: GridOverlayType; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'hex', label: 'Hex Grid' },
  { id: 'square', label: 'Square' },
];

export const StylePanel: React.FC<StylePanelProps> = ({
  style,
  onUpdateStyle,
}) => {
  const activeTheme =
    THEME_LIST.find((t) => t.id === style.themeId) ?? THEME_LIST[0];

  return (
    <div className="flex flex-col gap-5 p-4">
      {/* Atlas Paper & Ink Themes */}
      <div>
        <div className="flex items-baseline justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-[#A8A49B]">
            Atlas Theme & Paper
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-[#8A867E]">
            {THEME_LIST.length} themes
          </span>
        </div>

        <div
          className="grid grid-cols-2 gap-2"
          data-theme-grid="true"
        >
          {THEME_LIST.map((theme) => {
            const active = style.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onUpdateStyle({ themeId: theme.id })}
                aria-pressed={active}
                title={`${theme.name} — ${theme.description}`}
                className={`w-full text-left p-2 rounded-xl border transition-colors flex flex-col gap-2 focus-visible:outline-2 focus-visible:outline-[#C8923A] ${
                  active
                    ? 'bg-[#C8923A]/15 border-[#C8923A] text-[#F4F2ED]'
                    : 'bg-[#212126] border-white/8 text-[#D4D0C8] hover:bg-white/6'
                }`}
              >
                {/* 4-strip palette preview bar */}
                <div className="w-full h-7 rounded-md overflow-hidden border border-white/15 grid grid-cols-4">
                  <div style={{ backgroundColor: theme.oceanBase }} />
                  <div style={{ backgroundColor: theme.landBase }} />
                  <div style={{ backgroundColor: theme.coastInk }} />
                  <div style={{ backgroundColor: theme.accentSeal }} />
                </div>
                <div className="text-[11px] font-semibold leading-tight truncate">
                  {theme.name}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#9C988F] leading-relaxed mt-2.5">
          {activeTheme.description}
        </p>
      </div>

      <hr className="border-white/10" />

      {/* Tabletop & Nautical Overlays */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-[#A8A49B]">
          Tabletop Grid & Overlays
        </h3>

        <div className="grid grid-cols-3 gap-1.5">
          {GRID_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateStyle({ gridType: opt.id })}
              aria-pressed={style.gridType === opt.id}
              className={`h-9 rounded-lg text-xs font-medium border transition-colors ${
                style.gridType === opt.id
                  ? 'bg-[#C8923A]/20 border-[#C8923A] text-[#F4D69B]'
                  : 'bg-[#212126] border-white/8 text-[#C8C4BC] hover:bg-white/8'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {style.gridType !== 'none' && (
          <div className="space-y-3 pt-1">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="grid-size-range" className="text-[#C8C4BC]">
                  Grid Spacing
                </label>
                <span className="font-mono tabular-nums text-[#A8A49B]">
                  {style.gridSize}px
                </span>
              </div>
              <input
                id="grid-size-range"
                type="range"
                min={48}
                max={200}
                step={8}
                value={style.gridSize}
                onChange={(e) =>
                  onUpdateStyle({ gridSize: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="grid-opacity-range" className="text-[#C8C4BC]">
                  Grid Opacity
                </label>
                <span className="font-mono tabular-nums text-[#A8A49B]">
                  {Math.round(style.gridOpacity * 100)}%
                </span>
              </div>
              <input
                id="grid-opacity-range"
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={style.gridOpacity}
                onChange={(e) =>
                  onUpdateStyle({ gridOpacity: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>
          </div>
        )}
      </div>

      <hr className="border-white/10" />

      {/* Cartographic Finishing Toggles */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[#A8A49B] mb-1">
          Cartographic Details
        </h3>

        {[
          { key: 'showRipples' as const, label: 'Coastal Wave Ripples' },
          { key: 'showRhumbLines' as const, label: 'Nautical Rhumb Lines' },
          { key: 'showFrame' as const, label: 'Ornate Map Border' },
          { key: 'showCartouche' as const, label: 'Title Cartouche Plate' },
          { key: 'showVignette' as const, label: 'Aged Paper Vignette' },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#212126] text-xs text-[#D4D0C8]"
          >
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={style[item.key]}
              onChange={(e) =>
                onUpdateStyle({ [item.key]: e.target.checked })
              }
              className="w-4 h-4"
            />
          </label>
        ))}

        {style.showCartouche && (
          <div className="pt-1">
            <label
              htmlFor="cartouche-subtitle-input"
              className="block text-xs text-[#A8A49B] mb-1.5"
            >
              Cartouche Subtitle
            </label>
            <input
              id="cartouche-subtitle-input"
              type="text"
              value={style.cartoucheSubtitle}
              onChange={(e) =>
                onUpdateStyle({ cartoucheSubtitle: e.target.value })
              }
              placeholder="Charted in the Third Age"
              className="w-full h-10 px-3 rounded-lg bg-[#232329] border border-white/10 text-xs text-[#F4F2ED] focus:outline-none focus:border-[#C8923A]"
            />
          </div>
        )}

        <div className="pt-1">
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="paper-grain-range" className="text-[#C8C4BC]">
              Parchment Grain
            </label>
            <span className="font-mono tabular-nums text-[#A8A49B]">
              {Math.round(style.paperGrain * 100)}%
            </span>
          </div>
          <input
            id="paper-grain-range"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={style.paperGrain}
            onChange={(e) =>
              onUpdateStyle({ paperGrain: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
};
