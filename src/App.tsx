/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BrushPreset,
  BrushSettingsState,
  LabelElement,
  LabelSettingsState,
  LayerRole,
  MapDocument,
  MapStyleSettings,
  StampDefinition,
  StampElement,
  StampSettingsState,
  StrokeElement,
  ToolId,
  ViewportTransform,
} from './types/map';
import { getBrushById, getDefaultBrushForTool } from './data/brushes';
import { createStarterMapDocument } from './data/themes';
import {
  addElementToLayer,
  addLayer,
  clearLayer,
  commitDocumentChange,
  countTotalElements,
  createHistoryState,
  deleteElementFromDocument,
  deleteLayer,
  duplicateLayer,
  ensureLayerForRole,
  findPreferredLayerForRole,
  mergeLayerDown,
  moveLayerOrder,
  redoHistory,
  undoHistory,
  updateDocumentStyle,
  updateElementInDocument,
  updateLayerProps,
} from './engine/documentStore';
import { computeFitViewport, zoomAroundPoint } from './engine/geometry';
import { serializeProjectJson } from './engine/exportMath';
import {
  deleteProjectFromLibrary,
  duplicateProjectInLibrary,
  loadProjectLibraryFromStorage,
  renameProjectInLibrary,
  saveProjectLibraryToStorage,
  upsertProjectInLibrary,
} from './engine/projectLibrary';
import { TopBar } from './components/TopBar';
import { LeftToolRail } from './components/LeftToolRail';
import { CanvasStage } from './components/CanvasStage';
import { DrawerTabId, StudioDrawer } from './components/StudioDrawer';
import { ExportModal } from './components/ExportModal';
import { ProjectModal } from './components/ProjectModal';
import { HomeGallery } from './components/HomeGallery';

type AppView = 'home' | 'editor';

function getInitialView(): AppView {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'editor';
    }
  }
  return 'home';
}

function roleForTool(tool: ToolId): LayerRole | null {
  switch (tool) {
    case 'landmass':
    case 'coast-eraser':
      return 'landmass';
    case 'river':
      return 'water';
    case 'mountain':
    case 'biome':
      return 'terrain';
    case 'path':
      return 'routes';
    case 'fog':
      return 'fog';
    case 'stamp':
      return 'stamps';
    case 'label':
      return 'labels';
    default:
      return null;
  }
}

export default function App() {
  const [projects, setProjects] = useState<MapDocument[]>(() =>
    loadProjectLibraryFromStorage()
  );
  const [view, setView] = useState<AppView>(getInitialView);

  const [history, setHistory] = useState(() => {
    const initial = projects[0] ?? createStarterMapDocument();
    return createHistoryState(initial);
  });
  const doc = history.present;

  const [activeTool, setActiveTool] = useState<ToolId>('landmass');
  const [activeLayerId, setActiveLayerId] = useState<string>(
    () => doc.layers[0]?.id ?? 'layer_landmass'
  );
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [drawerTab, setDrawerTab] = useState<DrawerTabId>('brushes');
  const [palmRejection, setPalmRejection] = useState<boolean>(false);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [viewport, setViewport] = useState<ViewportTransform>({
    x: 40,
    y: 40,
    scale: 0.42,
  });
  const containerSizeRef = useRef({ width: 1000, height: 700 });
  const didInitialFitRef = useRef(false);

  const [brushSettings, setBrushSettings] = useState<BrushSettingsState>(() => {
    const initialBrush = getBrushById('land-fractal');
    return {
      brushId: initialBrush.id,
      size: initialBrush.defaultSize,
      opacity: initialBrush.defaultOpacity,
      color: '#2A1F16',
      roughness: initialBrush.defaultRoughness,
      spacing: initialBrush.defaultSpacing,
      stabilization: 0,
      pressureSize: initialBrush.pressureSize,
      pressureOpacity: initialBrush.pressureOpacity,
      tiltShading: initialBrush.tiltShading,
      useThemeColor: true,
    };
  });

  const [stampSettings, setStampSettings] = useState<StampSettingsState>({
    stampId: 'citadel',
    scale: 1.15,
    rotation: 0,
    flipX: false,
    color: '#2A1F16',
    useThemeColor: true,
    opacity: 1,
    scatterMode: false,
  });

  const [labelSettings, setLabelSettings] = useState<LabelSettingsState>({
    text: 'Ironhold',
    style: 'city',
    fontSize: 26,
    rotation: 0,
    curve: 0,
    color: '#2A1F16',
    useThemeColor: true,
    letterSpacing: 2,
  });

  // Persist project library whenever projects list updates (debounced so rapid pen strokes never stall)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveProjectLibraryToStorage(projects);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [projects]);

  // Sync active editor document back into project library (debounced)
  const docRef = useRef(doc);
  docRef.current = doc;

  useEffect(() => {
    if (view !== 'editor') return;
    const timer = window.setTimeout(() => {
      setProjects((prev) => upsertProjectInLibrary(prev, doc));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [doc, view]);

  // Ephemeral notice auto-dismiss
  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const fitMapToScreen = useCallback(
    (targetDoc: MapDocument = doc) => {
      const { width, height } = containerSizeRef.current;
      const padding = width < 640 ? 20 : 44;
      setViewport(
        computeFitViewport(width, height, targetDoc.width, targetDoc.height, padding)
      );
    },
    [doc]
  );

  const handleContainerResize = useCallback(
    (width: number, height: number) => {
      containerSizeRef.current = { width, height };
      if (!didInitialFitRef.current && width > 100 && height > 100) {
        didInitialFitRef.current = true;
        const padding = width < 640 ? 20 : 44;
        setViewport(computeFitViewport(width, height, doc.width, doc.height, padding));
      }
    },
    [doc.width, doc.height]
  );

  const commitChange = useCallback((updater: (prev: MapDocument) => MapDocument) => {
    setHistory((prev) => {
      const nextDoc = { ...updater(prev.present), updatedAt: Date.now() };
      return commitDocumentChange(prev, nextDoc);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => undoHistory(prev));
    setSelectedElementId(null);
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => redoHistory(prev));
    setSelectedElementId(null);
  }, []);

  // Project Gallery Handlers
  const openDocumentInStudio = useCallback((targetDoc: MapDocument) => {
    didInitialFitRef.current = false;
    setHistory(createHistoryState(targetDoc));
    setActiveLayerId(targetDoc.layers[0]?.id ?? 'layer_landmass');
    setSelectedElementId(null);
    setView('editor');
  }, []);

  const handleOpenProject = useCallback(
    (projectId: string) => {
      const found = projects.find((p) => p.id === projectId);
      if (!found) return;
      openDocumentInStudio(found);
    },
    [projects, openDocumentInStudio]
  );

  const handleCreateOrImportProject = useCallback(
    (nextDoc: MapDocument) => {
      setProjects((prev) => upsertProjectInLibrary(prev, nextDoc));
      openDocumentInStudio(nextDoc);
      showNotice(`Created "${nextDoc.title}"`);
    },
    [openDocumentInStudio, showNotice]
  );

  const handleGoHome = useCallback(() => {
    const latest = docRef.current;
    setProjects((prev) => {
      const updated = upsertProjectInLibrary(prev, latest);
      saveProjectLibraryToStorage(updated);
      return updated;
    });
    didInitialFitRef.current = false;
    setSelectedElementId(null);
    setView('home');
  }, []);

  const handleRenameProject = useCallback(
    (projectId: string, nextTitle: string) => {
      setProjects((prev) => renameProjectInLibrary(prev, projectId, nextTitle));
      showNotice(`Renamed map to "${nextTitle}"`);
    },
    [showNotice]
  );

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => {
        const res = duplicateProjectInLibrary(prev, projectId);
        if (res.copy) {
          showNotice(`Duplicated "${res.copy.title}"`);
        }
        return res.projects;
      });
    },
    [showNotice]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => deleteProjectFromLibrary(prev, projectId));
      showNotice('Deleted map project.');
    },
    [showNotice]
  );

  const handleExportProjectJson = useCallback(
    (project: MapDocument) => {
      const json = serializeProjectJson(project);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName =
        project.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || 'fantasy-map';
      link.href = url;
      link.download = `${safeName}.cartograph`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice(`Saved backup for "${project.title}"`);
    },
    [showNotice]
  );

  // Select tool from left rail -> align brush preset, smart default layer, and contextual drawer tab
  const handleSelectTool = useCallback(
    (tool: ToolId) => {
      setActiveTool(tool);
      if (tool !== 'select') {
        setSelectedElementId(null);
      }
      const preset = getDefaultBrushForTool(tool);
      if (preset) {
        setBrushSettings((prev) => ({
          ...prev,
          brushId: preset.id,
          size: preset.defaultSize,
          opacity: preset.defaultOpacity,
          roughness: preset.defaultRoughness,
          spacing: preset.defaultSpacing,
          pressureSize: preset.pressureSize,
          pressureOpacity: preset.pressureOpacity,
          tiltShading: preset.tiltShading,
          useThemeColor: !preset.defaultColor,
          color: preset.defaultColor ?? prev.color,
        }));
      }
      const preferredRole = roleForTool(tool);
      if (preferredRole === 'fog') {
        const ensured = ensureLayerForRole(doc, 'fog', 'Fog & Mist');
        if (ensured.created) {
          setHistory((prev) => ({
            ...prev,
            present: { ...ensured.doc, updatedAt: Date.now() },
          }));
        }
        setActiveLayerId(ensured.layerId);
      } else if (preferredRole) {
        setActiveLayerId((curr) =>
          findPreferredLayerForRole(doc, preferredRole, curr)
        );
      }
      if (tool === 'stamp') {
        setDrawerTab('stamps');
      } else if (
        tool === 'landmass' ||
        tool === 'coast-eraser' ||
        tool === 'river' ||
        tool === 'mountain' ||
        tool === 'biome' ||
        tool === 'path' ||
        tool === 'fog' ||
        tool === 'label'
      ) {
        setDrawerTab('brushes');
      }
    },
    [doc]
  );

  const handleSelectBrushPreset = useCallback(
    (preset: BrushPreset) => {
      setActiveTool(preset.toolId);
      setBrushSettings((prev) => ({
        ...prev,
        brushId: preset.id,
        size: preset.defaultSize,
        opacity: preset.defaultOpacity,
        roughness: preset.defaultRoughness,
        spacing: preset.defaultSpacing,
        pressureSize: preset.pressureSize,
        pressureOpacity: preset.pressureOpacity,
        tiltShading: preset.tiltShading,
        useThemeColor: !preset.defaultColor,
        color: preset.defaultColor ?? prev.color,
      }));
      const preferredRole = roleForTool(preset.toolId);
      if (preferredRole === 'fog') {
        const ensured = ensureLayerForRole(doc, 'fog', 'Fog & Mist');
        if (ensured.created) {
          setHistory((prev) => ({
            ...prev,
            present: { ...ensured.doc, updatedAt: Date.now() },
          }));
        }
        setActiveLayerId(ensured.layerId);
      } else if (preferredRole) {
        setActiveLayerId((curr) =>
          findPreferredLayerForRole(doc, preferredRole, curr)
        );
      }
    },
    [doc]
  );

  const handleSelectStamp = useCallback(
    (stamp: StampDefinition) => {
      setActiveTool('stamp');
      setStampSettings((prev) => ({
        ...prev,
        stampId: stamp.id,
        scale: stamp.defaultScale,
      }));
      setActiveLayerId((curr) => findPreferredLayerForRole(doc, 'stamps', curr));
    },
    [doc]
  );

  // Keyboard shortcuts for fast studio workflow
  useEffect(() => {
    if (view !== 'editor') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId) {
        e.preventDefault();
        commitChange((d) => deleteElementFromDocument(d, selectedElementId));
        setSelectedElementId(null);
        return;
      }
      if (e.key === '[') {
        setBrushSettings((prev) => ({
          ...prev,
          size: Math.max(4, prev.size - 8),
        }));
      } else if (e.key === ']') {
        setBrushSettings((prev) => ({
          ...prev,
          size: Math.min(340, prev.size + 8),
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, handleUndo, handleRedo, selectedElementId, commitChange]);

  const handleCommitStroke = useCallback(
    (stroke: StrokeElement, layerId: string) => {
      commitChange((d) => addElementToLayer(d, layerId, stroke));
    },
    [commitChange]
  );

  const handlePlaceStamp = useCallback(
    (stamp: StampElement, layerId: string) => {
      commitChange((d) => addElementToLayer(d, layerId, stamp));
    },
    [commitChange]
  );

  const handlePlaceLabel = useCallback(
    (label: LabelElement, layerId: string) => {
      commitChange((d) => addElementToLayer(d, layerId, label));
    },
    [commitChange]
  );

  const handleUpdateElement = useCallback(
    (
      elementId: string,
      updater: (el: StampElement | LabelElement) => StampElement | LabelElement,
      shouldCommit = true
    ) => {
      if (shouldCommit) {
        commitChange((d) =>
          updateElementInDocument(d, elementId, (el) =>
            el.type === 'stamp' || el.type === 'label' ? updater(el) : el
          )
        );
      } else {
        setHistory((prev) => ({
          ...prev,
          present: updateElementInDocument(prev.present, elementId, (el) =>
            el.type === 'stamp' || el.type === 'label' ? updater(el) : el
          ),
        }));
      }
    },
    [commitChange]
  );

  const handleDeleteElement = useCallback(
    (elementId: string) => {
      commitChange((d) => deleteElementFromDocument(d, elementId));
    },
    [commitChange]
  );

  const activeBrush = getBrushById(brushSettings.brushId);
  const activeLayer =
    doc.layers.find((l) => l.id === activeLayerId) ?? doc.layers[0];
  const isDrawingBrushTool =
    activeTool === 'landmass' ||
    activeTool === 'coast-eraser' ||
    activeTool === 'river' ||
    activeTool === 'mountain' ||
    activeTool === 'biome' ||
    activeTool === 'path' ||
    activeTool === 'fog';

  const zoomPercent = Math.round(viewport.scale * 100);
  const totalElements = countTotalElements(doc);

  if (view === 'home') {
    return (
      <div data-view="home" data-project-count={projects.length}>
        <HomeGallery
          projects={projects}
          onOpenProject={handleOpenProject}
          onOpenNewModal={() => setNewProjectModalOpen(true)}
          onImportProject={handleCreateOrImportProject}
          onRenameProject={handleRenameProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
          onExportProjectJson={handleExportProjectJson}
          onNotice={showNotice}
        />

        <ProjectModal
          open={newProjectModalOpen}
          onClose={() => setNewProjectModalOpen(false)}
          onCreateDocument={handleCreateOrImportProject}
        />

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-xl bg-[#202026]/95 border border-[#C8923A]/40 text-xs font-medium text-[#F4F2ED] shadow-xl z-50 pointer-events-none"
          >
            {notice}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden bg-[#141417] text-[#F4F2ED]"
      data-view="editor"
      data-project-count={projects.length}
      data-total-elements={totalElements}
      data-layer-count={doc.layers.length}
      data-theme={doc.style.themeId}
      data-active-tool={activeTool}
    >
      <TopBar
        title={doc.title}
        onTitleChange={(title) =>
          setHistory((prev) => ({
            ...prev,
            present: { ...prev.present, title, updatedAt: Date.now() },
          }))
        }
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoomPercent={zoomPercent}
        onZoomIn={() =>
          setViewport((vp) =>
            zoomAroundPoint(
              vp,
              containerSizeRef.current.width / 2,
              containerSizeRef.current.height / 2,
              vp.scale * 1.25
            )
          )
        }
        onZoomOut={() =>
          setViewport((vp) =>
            zoomAroundPoint(
              vp,
              containerSizeRef.current.width / 2,
              containerSizeRef.current.height / 2,
              vp.scale * 0.8
            )
          )
        }
        onFitView={() => fitMapToScreen()}
        palmRejection={palmRejection}
        onTogglePalmRejection={() => {
          setPalmRejection((prev) => {
            const next = !prev;
            showNotice(
              next
                ? 'Stylus-Only Mode enabled: finger touches pan the map.'
                : 'Touch + Pen Drawing enabled.'
            );
            return next;
          });
        }}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        activeLayerName={activeLayer?.name ?? 'Layer'}
        onGoHome={handleGoHome}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="flex-1 flex min-h-0 relative overflow-hidden">
        <LeftToolRail
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          brushSize={brushSettings.size}
          minSize={activeBrush.minSize}
          maxSize={activeBrush.maxSize}
          onBrushSizeChange={(size) =>
            setBrushSettings((prev) => ({ ...prev, size }))
          }
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          showSizeSliders={isDrawingBrushTool}
        />

        <CanvasStage
          doc={doc}
          activeTool={activeTool}
          activeLayerId={activeLayer?.id ?? ''}
          brushSettings={brushSettings}
          stampSettings={stampSettings}
          labelSettings={labelSettings}
          viewport={viewport}
          onViewportChange={setViewport}
          palmRejection={palmRejection}
          selectedElementId={selectedElementId}
          onSelectElement={setSelectedElementId}
          onCommitStroke={handleCommitStroke}
          onPlaceStamp={handlePlaceStamp}
          onPlaceLabel={handlePlaceLabel}
          onUpdateElement={handleUpdateElement}
          onDeleteElement={handleDeleteElement}
          onNotice={showNotice}
          onContainerResize={handleContainerResize}
        />

        <StudioDrawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          activeTab={drawerTab}
          onSelectTab={setDrawerTab}
          activeTool={activeTool}
          brushSettings={brushSettings}
          onSelectBrushPreset={handleSelectBrushPreset}
          onUpdateBrushSettings={(patch) =>
            setBrushSettings((prev) => ({ ...prev, ...patch }))
          }
          labelSettings={labelSettings}
          onUpdateLabelSettings={(patch) =>
            setLabelSettings((prev) => ({ ...prev, ...patch }))
          }
          stampSettings={stampSettings}
          onSelectStamp={handleSelectStamp}
          onUpdateStampSettings={(patch) =>
            setStampSettings((prev) => ({ ...prev, ...patch }))
          }
          layers={doc.layers}
          activeLayerId={activeLayer?.id ?? ''}
          onSelectLayer={setActiveLayerId}
          onAddLayer={() => {
            const added = addLayer(
              doc,
              `Layer ${doc.layers.length + 1}`,
              'custom',
              activeLayerId
            );
            setHistory((prev) =>
              commitDocumentChange(prev, { ...added.doc, updatedAt: Date.now() })
            );
            setActiveLayerId(added.newLayerId);
          }}
          onDuplicateLayer={(layerId) => {
            const dup = duplicateLayer(doc, layerId);
            if (dup.newLayerId) {
              setHistory((prev) =>
                commitDocumentChange(prev, { ...dup.doc, updatedAt: Date.now() })
              );
              setActiveLayerId(dup.newLayerId);
            }
          }}
          onDeleteLayer={(layerId) => {
            const nextDoc = deleteLayer(doc, layerId);
            if (nextDoc !== doc) {
              setHistory((prev) =>
                commitDocumentChange(prev, { ...nextDoc, updatedAt: Date.now() })
              );
              if (activeLayerId === layerId) {
                setActiveLayerId(nextDoc.layers[0].id);
              }
            }
          }}
          onClearLayer={(layerId) => {
            commitChange((d) => clearLayer(d, layerId));
            showNotice('Cleared layer contents.');
          }}
          onMoveLayer={(layerId, direction) => {
            commitChange((d) => moveLayerOrder(d, layerId, direction));
          }}
          onMergeDown={(layerId) => {
            const idx = doc.layers.findIndex((l) => l.id === layerId);
            const targetId = idx > 0 ? doc.layers[idx - 1].id : activeLayerId;
            commitChange((d) => mergeLayerDown(d, layerId));
            setActiveLayerId(targetId);
          }}
          onUpdateLayer={(layerId, patch) => {
            commitChange((d) => updateLayerProps(d, layerId, patch));
          }}
          mapStyle={doc.style}
          onUpdateMapStyle={(patch: Partial<MapStyleSettings>) => {
            commitChange((d) => updateDocumentStyle(d, patch));
          }}
        />

        {/* Quiet Floating Notice */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-xl bg-[#202026]/95 border border-[#C8923A]/40 text-xs font-medium text-[#F4F2ED] shadow-xl z-40 pointer-events-none"
          >
            {notice}
          </div>
        )}
      </main>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        doc={doc}
      />
    </div>
  );
}
