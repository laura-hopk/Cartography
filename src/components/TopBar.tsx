import React from 'react';
import {
  ArrowLeft,
  Download,
  Layers,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Redo2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoomPercent: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  palmRejection: boolean;
  onTogglePalmRejection: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  activeLayerName: string;
  onGoHome: () => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoomPercent,
  onZoomIn,
  onZoomOut,
  onFitView,
  palmRejection,
  onTogglePalmRejection,
  drawerOpen,
  onToggleDrawer,
  activeLayerName,
  onGoHome,
  onOpenExport,
}) => {
  return (
    <header className="shrink-0 bg-[#18181B] border-b border-white/10 px-3 sm:px-4 pt-[calc(env(safe-area-inset-top,0px)+20px)] [@media(pointer:coarse)]:pt-[calc(env(safe-area-inset-top,0px)+28px)] pb-3 flex items-center justify-between gap-3 z-30 select-none">
      {/* Left: Back to Projects + Brand Mark & Map Title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Back to all projects"
          title="Back to all projects"
          className="h-10 px-2.5 sm:px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium text-[#D4D0C8] hover:text-white bg-[#202025] hover:bg-white/10 border border-white/10 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A]"
        >
          <ArrowLeft className="w-4 h-4 shrink-0 text-[#C8923A]" />
          <span className="hidden sm:inline whitespace-nowrap">Projects</span>
        </button>

        <div className="hidden lg:flex items-center gap-2 ml-1 shrink-0">
          <BrandMark size={26} />
          <span
            className="text-lg font-semibold tracking-wide text-[#F4F2ED] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Cartograph
          </span>
        </div>

        <span aria-hidden="true" className="text-white/20 hidden lg:inline">
          /
        </span>

        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Map title"
          className="hidden md:block bg-transparent hover:bg-white/5 focus:bg-[#232328] text-sm font-medium text-[#F4F2ED] px-2.5 py-1.5 rounded-lg border border-transparent focus:border-[#C8923A]/60 focus:outline-none truncate max-w-[180px] xl:max-w-[260px] transition-colors"
          placeholder="Untitled Realm"
        />
      </div>

      {/* Center: Quick History, Zoom & Stylus Palm Rejection */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <div className="hidden sm:flex items-center gap-0.5 bg-[#202025] rounded-lg p-0.5 border border-white/8">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="h-9 w-9 rounded-md flex items-center justify-center text-[#D4D0C8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Shift+Z)"
            className="h-9 w-9 rounded-md flex items-center justify-center text-[#D4D0C8] hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden md:flex items-center gap-0.5 bg-[#202025] rounded-lg p-0.5 border border-white/8">
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
            className="h-9 w-9 rounded-md flex items-center justify-center text-[#D4D0C8] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onFitView}
            aria-label="Reset zoom to fit map"
            title="Fit map to screen"
            className="h-9 px-2.5 rounded-md text-xs font-mono tabular-nums text-[#E5E2DC] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
            className="h-9 w-9 rounded-md flex items-center justify-center text-[#D4D0C8] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onFitView}
            aria-label="Fit canvas"
            title="Fit map to screen"
            className="h-9 w-9 rounded-md flex items-center justify-center text-[#D4D0C8] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#C8923A]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onTogglePalmRejection}
          aria-pressed={palmRejection}
          aria-label="Toggle stylus-only palm rejection mode"
          title={
            palmRejection
              ? 'Stylus-Only Mode ON: Touch pans canvas, stylus draws'
              : 'Stylus & Touch Draw: Enable to ignore palm/finger touches'
          }
          className={`h-10 px-3 rounded-lg flex items-center gap-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A] ${
            palmRejection
              ? 'bg-[#C8923A]/20 border-[#C8923A]/60 text-[#F2D194]'
              : 'bg-[#202025] border-white/10 text-[#A8A49B] hover:text-white hover:bg-white/8'
          }`}
        >
          <PenTool className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">
            {palmRejection ? 'Stylus Only' : 'Touch + Pen'}
          </span>
        </button>
      </div>

      {/* Right: Active Layer cue + Drawer Toggle + Primary Print Export */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#A8A49B] mr-1 max-w-[160px]">
          <Layers className="w-3.5 h-3.5 shrink-0 text-[#C8923A]" />
          <span className="truncate">{activeLayerName}</span>
        </div>

        <button
          type="button"
          onClick={onToggleDrawer}
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? 'Hide studio inspector' : 'Show studio inspector'}
          title={drawerOpen ? 'Hide inspector panel' : 'Open brushes, stamps & layers'}
          className="h-10 w-10 rounded-lg flex items-center justify-center bg-[#202025] border border-white/10 text-[#D4D0C8] hover:text-white hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#C8923A]"
        >
          {drawerOpen ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="h-10 px-4 rounded-lg bg-[#C8923A] hover:bg-[#D6A049] active:scale-[0.98] text-[#14120F] text-xs font-semibold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8923A]"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
