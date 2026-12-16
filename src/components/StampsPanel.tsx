import React, { useMemo, useState } from 'react';
import { Search, FlipHorizontal } from 'lucide-react';
import { STAMP_LIBRARY, STAMP_PACKS } from '../data/stamps';
import { CARTOGRAPHIC_SWATCHES } from '../data/brushes';
import { StampDefinition, StampPackId, StampSettingsState } from '../types/map';
import { StampThumbnail } from './StampThumbnail';

interface StampsPanelProps {
  stampSettings: StampSettingsState;
  onSelectStamp: (stamp: StampDefinition) => void;
  onUpdateStampSettings: (patch: Partial<StampSettingsState>) => void;
}

export const StampsPanel: React.FC<StampsPanelProps> = ({
  stampSettings,
  onSelectStamp,
  onUpdateStampSettings,
}) => {
  const [activePack, setActivePack] = useState<StampPackId | 'all'>('settlements');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStamps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STAMP_LIBRARY.filter((st) => {
      const packMatch = activePack === 'all' || st.pack === activePack;
      if (!packMatch) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activePack, searchQuery]);

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Search Stamps */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8D8980] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search stamps and icons"
          placeholder="Search 38 vector stamps..."
          className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#232329] border border-white/10 text-xs text-[#F4F2ED] placeholder:text-[#7E7A72] focus:outline-none focus:border-[#C8923A]"
        />
      </div>

      {/* Pack Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Stamp icon packs">
        <button
          type="button"
          role="tab"
          aria-selected={activePack === 'all'}
          onClick={() => setActivePack('all')}
          className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            activePack === 'all'
              ? 'bg-[#C8923A] text-[#14120F]'
              : 'bg-[#232329] text-[#B5B1A8] hover:text-white hover:bg-white/10'
          }`}
        >
          All ({STAMP_LIBRARY.length})
        </button>
        {STAMP_PACKS.map((pack) => {
          const active = activePack === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActivePack(pack.id)}
              className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#C8923A] text-[#14120F]'
                  : 'bg-[#232329] text-[#B5B1A8] hover:text-white hover:bg-white/10'
              }`}
            >
              {pack.label}
            </button>
          );
        })}
      </div>

      {/* Stamp Grid */}
      {filteredStamps.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#8D8980]">
          No stamps match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {filteredStamps.map((st) => {
            const selected = stampSettings.stampId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStamp(st)}
                aria-pressed={selected}
                aria-label={`Select stamp ${st.name}`}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all min-h-[88px] ${
                  selected
                    ? 'bg-[#C8923A]/18 border-[#C8923A] text-[#F4F2ED]'
                    : 'bg-[#212126] border-white/8 text-[#C8C4BC] hover:bg-white/8'
                }`}
              >
                <StampThumbnail
                  stampId={st.id}
                  size={48}
                  inkColor={selected ? '#F7E7C4' : '#DDD8CE'}
                  paperColor="#27272E"
                  accentColor="#C8923A"
                />
                <span className="text-[11px] font-medium text-center leading-tight mt-1 line-clamp-2">
                  {st.name}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <hr className="border-white/10" />

      {/* Placement Controls */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#A8A49B]">
            Stamp Transform
          </h3>
          <button
            type="button"
            onClick={() =>
              onUpdateStampSettings({ flipX: !stampSettings.flipX })
            }
            aria-pressed={stampSettings.flipX}
            className={`h-8 px-2.5 rounded-lg text-xs flex items-center gap-1.5 border transition-colors ${
              stampSettings.flipX
                ? 'bg-[#C8923A]/20 border-[#C8923A] text-[#F4D69B]'
                : 'bg-[#222227] border-white/10 text-[#C8C4BC] hover:bg-white/8'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span>Flip</span>
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="stamp-scale-range" className="text-[#D4D0C8]">
              Scale
            </label>
            <span className="font-mono tabular-nums text-[#A8A49B]">
              {Math.round(stampSettings.scale * 100)}%
            </span>
          </div>
          <input
            id="stamp-scale-range"
            type="range"
            min={0.4}
            max={3.0}
            step={0.05}
            value={stampSettings.scale}
            onChange={(e) =>
              onUpdateStampSettings({ scale: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="stamp-rot-range" className="text-[#D4D0C8]">
              Rotation
            </label>
            <span className="font-mono tabular-nums text-[#A8A49B]">
              {stampSettings.rotation}°
            </span>
          </div>
          <input
            id="stamp-rot-range"
            type="range"
            min={-180}
            max={180}
            step={5}
            value={stampSettings.rotation}
            onChange={(e) =>
              onUpdateStampSettings({ rotation: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <label className="flex items-center justify-between h-10 px-3 rounded-lg bg-[#212126] text-xs text-[#D4D0C8]">
          <span>Randomize Size & Angle</span>
          <input
            type="checkbox"
            checked={stampSettings.scatterMode}
            onChange={(e) =>
              onUpdateStampSettings({ scatterMode: e.target.checked })
            }
            className="w-4 h-4"
          />
        </label>

        {/* Ink tint swatches */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#A8A49B]">Stamp Ink</span>
            <label className="flex items-center gap-1.5 text-xs text-[#C8C4BC]">
              <input
                type="checkbox"
                checked={stampSettings.useThemeColor}
                onChange={(e) =>
                  onUpdateStampSettings({ useThemeColor: e.target.checked })
                }
              />
              Theme ink
            </label>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {CARTOGRAPHIC_SWATCHES.slice(0, 6).map((sw) => (
              <button
                key={sw.hex}
                type="button"
                aria-label={`Set stamp ink ${sw.name}`}
                title={sw.name}
                onClick={() =>
                  onUpdateStampSettings({ color: sw.hex, useThemeColor: false })
                }
                className={`h-8 rounded-lg border ${
                  !stampSettings.useThemeColor && stampSettings.color === sw.hex
                    ? 'border-[#C8923A] ring-2 ring-[#C8923A]/50'
                    : 'border-white/15'
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
