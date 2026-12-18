export type ToolId =
  | 'landmass'
  | 'coast-eraser'
  | 'river'
  | 'mountain'
  | 'biome'
  | 'path'
  | 'fog'
  | 'stamp'
  | 'label'
  | 'select'
  | 'pan';

export type BrushCategory =
  | 'landmass'
  | 'waterways'
  | 'topography'
  | 'biomes'
  | 'routes'
  | 'atmosphere';

export type BrushKind =
  | 'land-fractal'
  | 'land-smooth'
  | 'land-archipelago'
  | 'land-caldera'
  | 'land-erase'
  | 'river-taper'
  | 'river-creek'
  | 'river-estuary'
  | 'lake-basin'
  | 'mountain-alpine'
  | 'mountain-ridge'
  | 'mountain-hills'
  | 'mountain-crags'
  | 'mountain-volcano'
  | 'biome-oak'
  | 'biome-pine'
  | 'biome-marsh'
  | 'biome-dunes'
  | 'biome-wash'
  | 'route-road'
  | 'route-sea'
  | 'route-border'
  | 'route-wall'
  | 'fog-shroud'
  | 'fog-mist'
  | 'fog-clouds'
  | 'fog-clear';

export interface BrushPreset {
  id: string;
  name: string;
  category: BrushCategory;
  toolId: ToolId;
  kind: BrushKind;
  defaultSize: number;
  minSize: number;
  maxSize: number;
  defaultOpacity: number;
  defaultRoughness: number; // 0..1 fractal/jitter amount
  defaultSpacing: number; // 0.2..2.0 multiplier
  defaultColor?: string; // optional override; otherwise uses theme palette
  pressureSize: boolean;
  pressureOpacity: boolean;
  tiltShading: boolean;
  description: string;
}

export interface StylusPoint {
  x: number;
  y: number;
  pressure: number; // 0.05..1.0
  tiltX?: number;
  tiltY?: number;
  timestamp?: number;
}

export interface StrokeElement {
  id: string;
  type: 'stroke';
  brushId: string;
  brushKind: BrushKind;
  points: StylusPoint[];
  size: number;
  opacity: number;
  color: string;
  roughness: number;
  spacing: number;
  pressureSize: boolean;
  pressureOpacity: boolean;
  tiltShading: boolean;
  seed: number;
}

export type StampPackId =
  | 'settlements'
  | 'landmarks'
  | 'terrain'
  | 'nautical'
  | 'lore';

export interface StampDefinition {
  id: string;
  name: string;
  pack: StampPackId;
  tags: string[];
  defaultScale: number;
  defaultTint?: string;
}

export interface StampElement {
  id: string;
  type: 'stamp';
  stampId: string;
  x: number;
  y: number;
  scale: number; // 0.3..3.5
  rotation: number; // degrees -180..180
  flipX: boolean;
  color: string;
  opacity: number;
}

export type LabelStyle = 'realm' | 'city' | 'ocean' | 'region' | 'banner';

export interface LabelElement {
  id: string;
  type: 'label';
  text: string;
  x: number;
  y: number;
  fontSize: number;
  rotation: number;
  curve: number; // -1..1 gentle arc
  style: LabelStyle;
  color: string;
  opacity: number;
  letterSpacing: number;
}

export type MapElement = StrokeElement | StampElement | LabelElement;

export type LayerBlendMode = 'source-over' | 'multiply' | 'overlay' | 'darken';

export type LayerRole =
  | 'landmass'
  | 'water'
  | 'terrain'
  | 'routes'
  | 'stamps'
  | 'labels'
  | 'fog'
  | 'custom';

export interface MapLayer {
  id: string;
  name: string;
  role: LayerRole;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode: LayerBlendMode;
  elements: MapElement[];
}

export type MapThemeId =
  | 'parchment'
  | 'nautical'
  | 'sepia'
  | 'obsidian'
  | 'cinder'
  | 'frostmarch'
  | 'emerald'
  | 'levant'
  | 'blueprint'
  | 'crimson';

export type GridOverlayType = 'none' | 'hex' | 'square';

export interface MapStyleSettings {
  themeId: MapThemeId;
  showRipples: boolean;
  showRhumbLines: boolean;
  gridType: GridOverlayType;
  gridSize: number;
  gridOpacity: number;
  showFrame: boolean;
  showVignette: boolean;
  showCartouche: boolean;
  cartoucheSubtitle: string;
  paperGrain: number; // 0..1
}

export interface MapDocument {
  id: string;
  title: string;
  width: number; // logical world width (e.g. 2400)
  height: number; // logical world height (e.g. 1680)
  style: MapStyleSettings;
  layers: MapLayer[];
  updatedAt: number;
}

export interface ViewportTransform {
  x: number; // screen pan offset X
  y: number; // screen pan offset Y
  scale: number; // zoom factor
}

export interface BrushSettingsState {
  brushId: string;
  size: number;
  opacity: number;
  color: string;
  roughness: number;
  spacing: number;
  stabilization: number; // 0..1
  pressureSize: boolean;
  pressureOpacity: boolean;
  tiltShading: boolean;
  useThemeColor: boolean;
}

export interface StampSettingsState {
  stampId: string;
  scale: number;
  rotation: number;
  flipX: boolean;
  color: string;
  useThemeColor: boolean;
  opacity: number;
  scatterMode: boolean;
}

export interface LabelSettingsState {
  text: string;
  style: LabelStyle;
  fontSize: number;
  rotation: number;
  curve: number;
  color: string;
  useThemeColor: boolean;
  letterSpacing: number;
}

export type PrintPresetId =
  | 'a4-landscape'
  | 'a3-landscape'
  | 'letter-landscape'
  | 'poster-18x24'
  | 'uhd-4k'
  | 'custom';

export type ExportFormat = 'png' | 'jpeg' | 'pdf' | 'json';

export interface ExportOptions {
  presetId: PrintPresetId;
  dpi: 150 | 300 | 600;
  customWidthMm: number;
  customHeightMm: number;
  format: ExportFormat;
  includeBleedAndCropMarks: boolean;
  includeFrame: boolean;
  transparentOcean: boolean;
  jpegQuality: number;
}
