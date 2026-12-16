import React from 'react';
import {
  Compass,
  Eraser,
  Hand,
  LandPlot,
  MousePointer2,
  Mountain,
  Redo2,
  Route,
  Trees,
  Type,
  Undo2,
  Waves,
} from 'lucide-react';
import { ToolId } from '../types/map';

interface LeftToolRailProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  brushSize: number;
  minSize: number;
  maxSize: number;
  onBrushSizeChange: (size: number) => void;
  brushOpacity: number;
  onBrushOpacityChange: (opacity: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showSizeSliders: boolean;
}

const TOOLS: {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'landmass', label: 'Continent Brush', shortcut: '1', icon: LandPlot },
  { id: 'coast-eraser', label: 'Carve Sea', shortcut: '2', icon: Eraser },
  { id: 'river', label: 'River Stylus', shortcut: '3', icon: Waves },
  { id: 'mountain', label: 'Mountain Range', shortcut: '4', icon: Mountain },
  { id: 'biome', label: 'Forests & Biomes', shortcut: '5', icon: Trees },
  { id: 'path', label: 'Roads & Borders', shortcut: '6', icon: Route },
  { id: 'stamp', label: 'Stamps & Icons', shortcut: '7', icon: Compass },
  { id: 'label', label: 'Map Labels', shortcut: '8', icon: Type },
  { id: 'select', label: 'Select & Move', shortcut: '9', icon: MousePointer2 },
  { id: 'pan', label: 'Pan Canvas', shortcut: 'Space', icon: Hand },
];

export const LeftToolRail: React.FC<LeftToolRailProps> = ({
  activeTool,
  onSelectTool,
  brushSize,
  minSize,
  maxSize,
  onBrushSizeChange,
  brushOpacity,
  onBrushOpacityChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showSizeSliders,
}) => {
  return (
    <aside
      aria-label="Drawing tools"
      className="w-15 sm:w-16 shrink-0 bg-[#18181B] border-r border-white/10 flex flex-col items-center justify-between py-2.5 z-20 select-none"
    >
      {/* Primary Ergonomic Tool Stack */}
      <div className="flex flex-col items-center gap-1 overflow-y-auto studio-scroll px-1.5 w-full">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              aria-label={tool.label}
              aria-pressed={isActive}
              title={`${tool.label} (${tool.shortcut})`}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A] ${
                isActive
                  ? 'bg-[#C8923A] text-[#14120F] shadow-md shadow-[#C8923A]/20'
                  : 'text-[#B5B1A8] hover:text-white hover:bg-white/8'
              }`}
            >
              <Icon className="w-5 h-5" />
            </button>
          );
        })}
      </div>

      {/* Procreate-inspired Quick Thumb Sliders & Thumb Undo/Redo */}
      <div className="flex flex-col items-center gap-2 pt-2 border-t border-white/10 w-full px-1.5 shrink-0">
        {showSizeSliders && (
          <div className="hidden sm:flex flex-col items-center gap-2 w-full py-1">
            <div className="flex flex-col items-center w-full">
              <span className="text-[10px] font-mono tabular-nums text-[#A8A49B] mb-1">
                {Math.round(brushSize)}px
              </span>
              <input
                type="range"
                min={minSize}
                max={maxSize}
                step={1}
                value={brushSize}
                onChange={(e) => onBrushSizeChange(Number(e.target.value))}
                aria-label="Quick brush size"
                className="w-12 h-2 cursor-pointer"
              />
            </div>
            <div className="flex flex-col items-center w-full">
              <span className="text-[10px] font-mono tabular-nums text-[#A8A49B] mb-1">
                {Math.round(brushOpacity * 100)}%
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.02}
                value={brushOpacity}
                onChange={(e) => onBrushOpacityChange(Number(e.target.value))}
                aria-label="Quick brush opacity"
                className="w-12 h-2 cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Bottom Thumb Undo / Redo for Tablet Left Hand */}
        <div className="flex flex-col items-center gap-1 sm:hidden">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Thumb undo"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Thumb redo"
            className="w-11 h-11 rounded-xl flex items-center justify-center text-[#D4D0C8] hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
