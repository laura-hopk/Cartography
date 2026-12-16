import React from 'react';
import { Brush, Compass, Layers, Palette, X } from 'lucide-react';
import {
  BrushPreset,
  BrushSettingsState,
  LabelSettingsState,
  MapLayer,
  MapStyleSettings,
  StampDefinition,
  StampSettingsState,
  ToolId,
} from '../types/map';
import { BrushesPanel } from './BrushesPanel';
import { StampsPanel } from './StampsPanel';
import { LayersPanel } from './LayersPanel';
import { StylePanel } from './StylePanel';

export type DrawerTabId = 'brushes' | 'stamps' | 'layers' | 'style';

interface StudioDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab: DrawerTabId;
  onSelectTab: (tab: DrawerTabId) => void;
  activeTool: ToolId;
  brushSettings: BrushSettingsState;
  onSelectBrushPreset: (preset: BrushPreset) => void;
  onUpdateBrushSettings: (patch: Partial<BrushSettingsState>) => void;
  labelSettings: LabelSettingsState;
  onUpdateLabelSettings: (patch: Partial<LabelSettingsState>) => void;
  stampSettings: StampSettingsState;
  onSelectStamp: (stamp: StampDefinition) => void;
  onUpdateStampSettings: (patch: Partial<StampSettingsState>) => void;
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
  mapStyle: MapStyleSettings;
  onUpdateMapStyle: (patch: Partial<MapStyleSettings>) => void;
}

const TABS: {
  id: DrawerTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'brushes', label: 'Brushes', icon: Brush },
  { id: 'stamps', label: 'Stamps', icon: Compass },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'style', label: 'Style', icon: Palette },
];

export const StudioDrawer: React.FC<StudioDrawerProps> = ({
  open,
  onClose,
  activeTab,
  onSelectTab,
  activeTool,
  brushSettings,
  onSelectBrushPreset,
  onUpdateBrushSettings,
  labelSettings,
  onUpdateLabelSettings,
  stampSettings,
  onSelectStamp,
  onUpdateStampSettings,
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
  mapStyle,
  onUpdateMapStyle,
}) => {
  if (!open) return null;

  return (
    <>
      {/* Mobile / Portrait Tablet backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/45 z-20 lg:hidden"
      />

      <aside
        aria-label="Studio inspector"
        className="fixed right-0 top-14 bottom-0 w-[320px] max-w-[86vw] lg:static lg:w-[324px] shrink-0 bg-[#18181B] border-l border-white/10 flex flex-col z-30 shadow-2xl lg:shadow-none select-none"
      >
        {/* Drawer Segmented Tabs */}
        <div className="flex items-center border-b border-white/10 px-2 pt-2 pb-2 gap-1 shrink-0">
          <div className="grid grid-cols-4 gap-1 flex-1" role="tablist" aria-label="Studio inspector tabs">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(tab.id)}
                  className={`h-10 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#26262C] text-[#F2D194] border border-[#C8923A]/40'
                      : 'text-[#9C988F] hover:text-white hover:bg-white/6 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector drawer"
            className="lg:hidden h-10 w-10 rounded-lg flex items-center justify-center text-[#9C988F] hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Active Panel Content */}
        <div className="flex-1 overflow-y-auto studio-scroll">
          {activeTab === 'brushes' && (
            <BrushesPanel
              activeTool={activeTool}
              brushSettings={brushSettings}
              onSelectBrushPreset={onSelectBrushPreset}
              onUpdateBrushSettings={onUpdateBrushSettings}
              labelSettings={labelSettings}
              onUpdateLabelSettings={onUpdateLabelSettings}
            />
          )}
          {activeTab === 'stamps' && (
            <StampsPanel
              stampSettings={stampSettings}
              onSelectStamp={onSelectStamp}
              onUpdateStampSettings={onUpdateStampSettings}
            />
          )}
          {activeTab === 'layers' && (
            <LayersPanel
              layers={layers}
              activeLayerId={activeLayerId}
              onSelectLayer={onSelectLayer}
              onAddLayer={onAddLayer}
              onDuplicateLayer={onDuplicateLayer}
              onDeleteLayer={onDeleteLayer}
              onClearLayer={onClearLayer}
              onMoveLayer={onMoveLayer}
              onMergeDown={onMergeDown}
              onUpdateLayer={onUpdateLayer}
            />
          )}
          {activeTab === 'style' && (
            <StylePanel style={mapStyle} onUpdateStyle={onUpdateMapStyle} />
          )}
        </div>
      </aside>
    </>
  );
};
