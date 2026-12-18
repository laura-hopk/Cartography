import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BrushSettingsState,
  LabelElement,
  LabelSettingsState,
  MapDocument,
  StampElement,
  StampSettingsState,
  StrokeElement,
  StylusPoint,
  ToolId,
  ViewportTransform,
} from '../types/map';
import { getBrushById } from '../data/brushes';
import { MAP_THEMES } from '../data/themes';
import { drawStampGlyph } from '../data/stamps';
import {
  computeEffectivePressure,
  hitTestSelectableElement,
  screenToWorld,
  stabilizePoint,
  zoomAroundPoint,
} from '../engine/geometry';
import { createId } from '../engine/documentStore';
import {
  IncrementalStrokeState,
  createIncrementalStrokeState,
  renderIncrementalStrokeSegment,
  renderLiveStroke,
  renderMapDocument,
} from '../engine/renderer';
import { FlipHorizontal, RotateCcw, RotateCw, Trash2 } from 'lucide-react';

interface CanvasStageProps {
  doc: MapDocument;
  activeTool: ToolId;
  activeLayerId: string;
  brushSettings: BrushSettingsState;
  stampSettings: StampSettingsState;
  labelSettings: LabelSettingsState;
  viewport: ViewportTransform;
  onViewportChange: (vp: ViewportTransform) => void;
  palmRejection: boolean;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  onCommitStroke: (stroke: StrokeElement, layerId: string) => void;
  onPlaceStamp: (stamp: StampElement, layerId: string) => void;
  onPlaceLabel: (label: LabelElement, layerId: string) => void;
  onUpdateElement: (
    elementId: string,
    updater: (el: StampElement | LabelElement) => StampElement | LabelElement,
    commitHistory?: boolean
  ) => void;
  onDeleteElement: (elementId: string) => void;
  onNotice: (message: string) => void;
  onContainerResize: (width: number, height: number) => void;
}

interface ActivePointer {
  x: number;
  y: number;
  pointerType: string;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  doc,
  activeTool,
  activeLayerId,
  brushSettings,
  stampSettings,
  labelSettings,
  viewport,
  onViewportChange,
  palmRejection,
  selectedElementId,
  onSelectElement,
  onCommitStroke,
  onPlaceStamp,
  onPlaceLabel,
  onUpdateElement,
  onDeleteElement,
  onNotice,
  onContainerResize,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const canvasRectRef = useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 1000,
    height: 700,
  });

  const [containerSize, setContainerSize] = useState({ width: 1000, height: 700 });
  const [spacePressed, setSpacePressed] = useState(false);

  // Refs for zero-lag 120Hz tablet stylus drawing without React re-render stalls
  const hoverWorldRef = useRef<{ x: number; y: number } | null>(null);
  const boardCacheRef = useRef<HTMLCanvasElement | null>(null);
  const deskPatternRef = useRef<CanvasPattern | null>(null);
  const boardDirtyRef = useRef<boolean>(true);
  const activeStrokeRef = useRef<StrokeElement | null>(null);
  const incrementalStateRef = useRef<IncrementalStrokeState | null>(null);
  const pendingClearLiveRef = useRef<boolean>(false);
  const lastStylusPointRef = useRef<StylusPoint | null>(null);
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const pinchStateRef = useRef<{
    initialDist: number;
    initialViewport: ViewportTransform;
    midX: number;
    midY: number;
  } | null>(null);
  const panDragRef = useRef<{
    startScreenX: number;
    startScreenY: number;
    startViewport: ViewportTransform;
  } | null>(null);
  const selectDragRef = useRef<{
    elementId: string;
    startWorldX: number;
    startWorldY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const rafRef = useRef<number | null>(null);

  const activeLayer = doc.layers.find((l) => l.id === activeLayerId);
  const theme = MAP_THEMES[doc.style.themeId] ?? MAP_THEMES.parchment;

  // Find selected stamp or label for floating quick-transform bar
  const selectedElement = (() => {
    if (!selectedElementId) return null;
    for (const layer of doc.layers) {
      const found = layer.elements.find((e) => e.id === selectedElementId);
      if (found && (found.type === 'stamp' || found.type === 'label')) {
        return found;
      }
    }
    return null;
  })();

  const syncCanvasRect = useCallback(() => {
    const el = canvasRef.current ?? containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvasRectRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    }
  }, []);

  // Ensure live overlay canvas matches viewport resolution & uses low-latency desynchronized context
  const getLiveContext = useCallback((): CanvasRenderingContext2D | null => {
    const liveCanvas = liveCanvasRef.current;
    if (!liveCanvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(containerSize.width * dpr));
    const targetH = Math.max(1, Math.round(containerSize.height * dpr));
    if (liveCanvas.width !== targetW || liveCanvas.height !== targetH) {
      liveCanvas.width = targetW;
      liveCanvas.height = targetH;
      liveCtxRef.current = null;
    }
    if (!liveCtxRef.current) {
      liveCtxRef.current =
        liveCanvas.getContext('2d', { desynchronized: true }) ??
        liveCanvas.getContext('2d');
    }
    return liveCtxRef.current;
  }, [containerSize.width, containerSize.height]);

  // Pre-warm live overlay canvas dimensions & desynchronized context before the first stylus tap
  useEffect(() => {
    getLiveContext();
  }, [getLiveContext]);

  const clearLiveCanvas = useCallback(() => {
    const liveCanvas = liveCanvasRef.current;
    const lctx = getLiveContext();
    if (!liveCanvas || !lctx) return;
    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, liveCanvas.width, liveCanvas.height);
    lctx.restore();
  }, [getLiveContext]);

  /**
   * Paint ONLY the newest stylus segment(s) directly onto the dedicated live overlay canvas
   * in O(1) constant time (<0.1ms) without touching the base map canvas!
   */
  const paintIncrementalLiveStroke = useCallback(() => {
    const stroke = activeStrokeRef.current;
    const state = incrementalStateRef.current;
    if (!stroke || !state) return;
    const lctx = getLiveContext();
    if (!lctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    lctx.save();
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.translate(viewport.x, viewport.y);
    lctx.scale(viewport.scale, viewport.scale);
    lctx.beginPath();
    lctx.rect(0, 0, doc.width, doc.height);
    lctx.clip();
    renderIncrementalStrokeSegment(lctx, stroke, state, doc.style.themeId);
    lctx.restore();
  }, [getLiveContext, viewport.x, viewport.y, viewport.scale, doc.width, doc.height, doc.style.themeId]);

  // Track container dimensions & cached bounding rect
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvasRectRef.current = {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        };
        setContainerSize({ width: rect.width, height: rect.height });
        onContainerResize(rect.width, rect.height);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [onContainerResize]);

  // CRITICAL iPadOS Safari / Tablet Fix:
  // Native non-passive touchstart/touchmove preventDefault() immediately cancels
  // Apple Pencil Scribble, text-selection magnifier, and 300ms scroll-gesture holdback!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const preventTouchDefault = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    canvas.addEventListener('touchstart', preventTouchDefault, { passive: false });
    canvas.addEventListener('touchmove', preventTouchDefault, { passive: false });
    canvas.addEventListener('touchend', preventTouchDefault, { passive: false });
    canvas.addEventListener('touchcancel', preventTouchDefault, { passive: false });
    return () => {
      canvas.removeEventListener('touchstart', preventTouchDefault);
      canvas.removeEventListener('touchmove', preventTouchDefault);
      canvas.removeEventListener('touchend', preventTouchDefault);
      canvas.removeEventListener('touchcancel', preventTouchDefault);
    };
  }, []);

  // Spacebar temporary pan shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Mark offscreen map cache dirty whenever committed document or selection changes
  useEffect(() => {
    boardDirtyRef.current = true;
  }, [doc, selectedElementId, activeLayerId]);

  const rebuildBoardCache = useCallback(() => {
    // Render committed document onto cached board canvas (only on commit, NEVER during pen drag!)
    const maxCacheEdge = 1400;
    const cacheScale = Math.min(1, maxCacheEdge / Math.max(doc.width, doc.height));
    const cw = Math.max(1, Math.round(doc.width * cacheScale));
    const ch = Math.max(1, Math.round(doc.height * cacheScale));

    if (!boardCacheRef.current) {
      boardCacheRef.current = document.createElement('canvas');
    }
    const board = boardCacheRef.current;
    if (board.width !== cw || board.height !== ch) {
      board.width = cw;
      board.height = ch;
    }
    const bctx = board.getContext('2d');
    if (!bctx) return;

    bctx.clearRect(0, 0, cw, ch);
    bctx.save();
    bctx.scale(cacheScale, cacheScale);
    renderMapDocument(bctx, doc, {
      selectedElementId,
      exportScale: 1,
    });
    bctx.restore();
    boardDirtyRef.current = false;
  }, [doc, selectedElementId]);

  // Base Map Canvas Render (skipped completely during active pen strokes!)
  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(containerSize.width * dpr));
    const targetH = Math.max(1, Math.round(containerSize.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const wasDirty = boardDirtyRef.current || !boardCacheRef.current;
    if (wasDirty) {
      rebuildBoardCache();
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Drafting desk backdrop (cached tiny dot pattern)
    ctx.fillStyle = '#141417';
    ctx.fillRect(0, 0, containerSize.width, containerSize.height);

    if (!deskPatternRef.current) {
      const tile = document.createElement('canvas');
      tile.width = 28;
      tile.height = 28;
      const tctx = tile.getContext('2d');
      if (tctx) {
        tctx.fillStyle = 'rgba(255, 255, 255, 0.038)';
        tctx.fillRect(14, 14, 1.5, 1.5);
      }
      deskPatternRef.current = ctx.createPattern(tile, 'repeat');
    }
    if (deskPatternRef.current) {
      ctx.fillStyle = deskPatternRef.current;
      ctx.fillRect(0, 0, containerSize.width, containerSize.height);
    }

    // Apply viewport pan/zoom transform
    ctx.save();
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.scale, viewport.scale);

    // Fast layered sheet elevation shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(-10, 6, doc.width + 20, doc.height + 22);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(-3, 12, doc.width + 6, doc.height + 8);

    if (boardCacheRef.current) {
      ctx.drawImage(boardCacheRef.current, 0, 0, doc.width, doc.height);
    }

    const hoverWorld = hoverWorldRef.current;

    // Live stamp ghost preview under cursor/pen
    if (hoverWorld && activeTool === 'stamp' && !spacePressed && !activeStrokeRef.current) {
      ctx.save();
      ctx.translate(hoverWorld.x, hoverWorld.y);
      ctx.rotate((stampSettings.rotation * Math.PI) / 180);
      ctx.scale(
        stampSettings.flipX ? -stampSettings.scale : stampSettings.scale,
        stampSettings.scale
      );
      ctx.globalAlpha = 0.52;
      const ink = stampSettings.useThemeColor ? theme.inkPrimary : stampSettings.color;
      drawStampGlyph(ctx, stampSettings.stampId, ink, theme.landBase, theme.accentSeal);
      ctx.restore();
    }

    // Live brush cursor ring (only when hovering with mouse, not dragging stylus)
    if (
      hoverWorld &&
      !spacePressed &&
      !activeStrokeRef.current &&
      (activeTool === 'landmass' ||
        activeTool === 'coast-eraser' ||
        activeTool === 'river' ||
        activeTool === 'mountain' ||
        activeTool === 'biome' ||
        activeTool === 'path' ||
        activeTool === 'fog')
    ) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hoverWorld.x, hoverWorld.y, Math.max(4, brushSettings.size * 0.5), 0, Math.PI * 2);
      const isClearingFog = activeTool === 'fog' && brushSettings.brushId === 'fog-clear';
      ctx.strokeStyle =
        activeTool === 'coast-eraser'
          ? 'rgba(220, 74, 62, 0.85)'
          : isClearingFog
            ? 'rgba(244, 214, 155, 0.9)'
            : activeTool === 'fog'
              ? 'rgba(226, 232, 240, 0.85)'
              : 'rgba(200, 146, 58, 0.85)';
      if (isClearingFog) {
        ctx.setLineDash([6 / viewport.scale, 4 / viewport.scale]);
      }
      ctx.lineWidth = Math.max(1.2, 1.8 / viewport.scale);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();

    // Seamlessly clear live ink overlay right after committed board cache renders
    if (wasDirty && pendingClearLiveRef.current) {
      clearLiveCanvas();
      pendingClearLiveRef.current = false;
      // If the user already started a rapid next stroke before the commit finished, preserve it!
      if (activeStrokeRef.current) {
        const lctx = getLiveContext();
        if (lctx) {
          lctx.save();
          lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          lctx.translate(viewport.x, viewport.y);
          lctx.scale(viewport.scale, viewport.scale);
          lctx.beginPath();
          lctx.rect(0, 0, doc.width, doc.height);
          lctx.clip();
          renderLiveStroke(lctx, activeStrokeRef.current, doc.style.themeId);
          lctx.restore();
        }
      }
    }
  }, [
    containerSize,
    viewport,
    doc,
    theme,
    rebuildBoardCache,
    clearLiveCanvas,
    getLiveContext,
    activeTool,
    spacePressed,
    stampSettings,
    brushSettings.size,
    brushSettings.brushId,
  ]);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      drawFrame();
    });
  }, [drawFrame]);

  useEffect(() => {
    scheduleDraw();
  }, [scheduleDraw]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Zero-layout-read coordinate helper using cached bounding rect!
  const getLocalCoordsFast = (clientX: number, clientY: number) => {
    const rect = canvasRectRef.current;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    syncCanvasRect();
    const pt = getLocalCoordsFast(e.clientX, e.clientY);
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    onViewportChange(zoomAroundPoint(viewport, pt.x, pt.y, viewport.scale * zoomFactor));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without active pointerId
    }
    // Single rect sync on pointerdown -> ZERO layout reads during 240Hz pointermove!
    syncCanvasRect();
    const local = getLocalCoordsFast(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, {
      x: local.x,
      y: local.y,
      pointerType: e.pointerType,
    });

    // Two-finger pinch-zoom & pan gesture (works natively on iPad / Android tablets!)
    if (pointersRef.current.size === 2) {
      if (activeStrokeRef.current) {
        activeStrokeRef.current = null;
        incrementalStateRef.current = null;
        clearLiveCanvas();
      }
      panDragRef.current = null;
      const pts = Array.from(pointersRef.current.values());
      const distPx = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStateRef.current = {
        initialDist: Math.max(10, distPx),
        initialViewport: { ...viewport },
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      return;
    }

    // Palm rejection: when Stylus-Only mode is enabled, single-finger touch pans smoothly instead of drawing
    const shouldPan =
      activeTool === 'pan' ||
      spacePressed ||
      e.button === 1 ||
      (palmRejection && e.pointerType === 'touch');

    if (shouldPan) {
      panDragRef.current = {
        startScreenX: local.x,
        startScreenY: local.y,
        startViewport: { ...viewport },
      };
      return;
    }

    const world = screenToWorld(local.x, local.y, viewport);

    // Select & drag tool (searches across all visible unlocked layers)
    if (activeTool === 'select') {
      let hit: StampElement | LabelElement | null = null;
      for (let i = doc.layers.length - 1; i >= 0; i--) {
        const layer = doc.layers[i];
        if (!layer.visible || layer.locked) continue;
        const found = hitTestSelectableElement(layer.elements, world.x, world.y);
        if (found && (found.type === 'stamp' || found.type === 'label')) {
          hit = found;
          break;
        }
      }
      if (hit) {
        onSelectElement(hit.id);
        selectDragRef.current = {
          elementId: hit.id,
          startWorldX: world.x,
          startWorldY: world.y,
          origX: hit.x,
          origY: hit.y,
          moved: false,
        };
      } else {
        onSelectElement(null);
      }
      return;
    }

    // Guard against drawing on hidden or locked layer
    if (!activeLayer || activeLayer.locked) {
      onNotice('Active layer is locked. Unlock it or choose another layer.');
      return;
    }
    if (!activeLayer.visible) {
      onNotice('Active layer is hidden. Show it in the Layers panel to draw.');
      return;
    }

    // Place Vector Stamp
    if (activeTool === 'stamp') {
      const scatterScale = stampSettings.scatterMode
        ? stampSettings.scale * (0.8 + Math.random() * 0.4)
        : stampSettings.scale;
      const scatterRot = stampSettings.scatterMode
        ? stampSettings.rotation + (Math.random() - 0.5) * 26
        : stampSettings.rotation;
      const newStamp: StampElement = {
        id: createId('stamp'),
        type: 'stamp',
        stampId: stampSettings.stampId,
        x: world.x,
        y: world.y,
        scale: Number(scatterScale.toFixed(2)),
        rotation: Math.round(scatterRot),
        flipX: stampSettings.flipX,
        color: stampSettings.useThemeColor ? theme.inkPrimary : stampSettings.color,
        opacity: stampSettings.opacity,
      };
      onPlaceStamp(newStamp, activeLayerId);
      onSelectElement(newStamp.id);
      return;
    }

    // Place Cartographic Label
    if (activeTool === 'label') {
      const labelText = labelSettings.text.trim() || 'New Region';
      const newLabel: LabelElement = {
        id: createId('label'),
        type: 'label',
        text: labelText,
        x: world.x,
        y: world.y,
        fontSize: labelSettings.fontSize,
        rotation: labelSettings.rotation,
        curve: labelSettings.curve,
        style: labelSettings.style,
        color: labelSettings.useThemeColor
          ? labelSettings.style === 'ocean'
            ? theme.riverBank
            : theme.inkPrimary
          : labelSettings.color,
        opacity: 0.95,
        letterSpacing: labelSettings.letterSpacing,
      };
      onPlaceLabel(newLabel, activeLayerId);
      onSelectElement(newLabel.id);
      return;
    }

    // Start Zero-Lag Incremental Stylus / Brush Stroke
    const brush = getBrushById(brushSettings.brushId);
    const now = performance.now();
    const pressure = computeEffectivePressure(
      e.pressure,
      e.pointerType,
      null,
      world.x,
      world.y,
      now
    );

    const startPoint: StylusPoint = {
      x: world.x,
      y: world.y,
      pressure,
      tiltX: e.tiltX || 0,
      tiltY: e.tiltY || 0,
      timestamp: now,
    };

    const isFogBrush =
      brush.kind === 'fog-shroud' ||
      brush.kind === 'fog-mist' ||
      brush.kind === 'fog-clouds' ||
      brush.kind === 'fog-clear';

    const resolvedColor = brushSettings.useThemeColor
      ? isFogBrush
        ? ''
        : brush.defaultColor || theme.inkPrimary
      : brushSettings.color;

    const seed = Math.floor(Math.random() * 1000000);
    lastStylusPointRef.current = startPoint;
    activeStrokeRef.current = {
      id: createId('stroke'),
      type: 'stroke',
      brushId: brush.id,
      brushKind: brush.kind,
      points: [startPoint],
      size: brushSettings.size,
      opacity: brushSettings.opacity,
      color: resolvedColor,
      roughness: brushSettings.roughness,
      spacing: brushSettings.spacing,
      pressureSize: brushSettings.pressureSize,
      pressureOpacity: brushSettings.pressureOpacity,
      tiltShading: brushSettings.tiltShading,
      seed,
    };
    incrementalStateRef.current = createIncrementalStrokeState(seed);

    if (selectedElementId !== null) {
      onSelectElement(null);
    }

    // Paint directly onto dedicated low-latency live overlay canvas (<0.1ms!)
    paintIncrementalLiveStroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const local = getLocalCoordsFast(e.clientX, e.clientY);
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, {
        x: local.x,
        y: local.y,
        pointerType: e.pointerType,
      });
    }

    // Pinch-zoom & pan update
    if (pointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const newDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const newMidX = (pts[0].x + pts[1].x) / 2;
      const newMidY = (pts[0].y + pts[1].y) / 2;
      const ratio = newDist / pinchStateRef.current.initialDist;
      const zoomed = zoomAroundPoint(
        pinchStateRef.current.initialViewport,
        pinchStateRef.current.midX,
        pinchStateRef.current.midY,
        pinchStateRef.current.initialViewport.scale * ratio
      );
      onViewportChange({
        scale: zoomed.scale,
        x: zoomed.x + (newMidX - pinchStateRef.current.midX),
        y: zoomed.y + (newMidY - pinchStateRef.current.midY),
      });
      return;
    }

    // Pan drag
    if (panDragRef.current) {
      const dx = local.x - panDragRef.current.startScreenX;
      const dy = local.y - panDragRef.current.startScreenY;
      onViewportChange({
        scale: panDragRef.current.startViewport.scale,
        x: panDragRef.current.startViewport.x + dx,
        y: panDragRef.current.startViewport.y + dy,
      });
      return;
    }

    // HOT PATH: Active stylus stroke — direct O(1) incremental ink on dedicated overlay canvas!
    if (activeStrokeRef.current) {
      const coalesced =
        typeof e.nativeEvent.getCoalescedEvents === 'function'
          ? e.nativeEvent.getCoalescedEvents()
          : [];
      const sampleEvents = coalesced.length > 0 ? coalesced : [e.nativeEvent];
      const stroke = activeStrokeRef.current;
      let added = false;

      for (const ev of sampleEvents) {
        const ptLocal = getLocalCoordsFast(ev.clientX, ev.clientY);
        const ptWorld = screenToWorld(ptLocal.x, ptLocal.y, viewport);
        const now = performance.now();
        const prev = lastStylusPointRef.current;
        const rawPressure = computeEffectivePressure(
          ev.pressure,
          ev.pointerType,
          prev,
          ptWorld.x,
          ptWorld.y,
          now
        );
        const rawPt: StylusPoint = {
          x: ptWorld.x,
          y: ptWorld.y,
          pressure: rawPressure,
          tiltX: ev.tiltX || 0,
          tiltY: ev.tiltY || 0,
          timestamp: now,
        };
        const smoothPt =
          brushSettings.stabilization > 0.01
            ? stabilizePoint(prev, rawPt, brushSettings.stabilization)
            : rawPt;

        if (!prev || Math.hypot(smoothPt.x - prev.x, smoothPt.y - prev.y) >= 1.2) {
          stroke.points.push(smoothPt);
          lastStylusPointRef.current = smoothPt;
          added = true;
        }
      }

      if (added) {
        // Synchronous O(1) incremental segment paint onto desynchronized live canvas — ZERO rAF queue lag!
        paintIncrementalLiveStroke();
      }
      return;
    }

    const world = screenToWorld(local.x, local.y, viewport);

    // Dragging selected stamp/label
    if (selectDragRef.current) {
      const drag = selectDragRef.current;
      const dx = world.x - drag.startWorldX;
      const dy = world.y - drag.startWorldY;
      if (Math.hypot(dx, dy) > 2) {
        drag.moved = true;
        onUpdateElement(
          drag.elementId,
          (el) => ({
            ...el,
            x: Math.round(drag.origX + dx),
            y: Math.round(drag.origY + dy),
          }),
          false
        );
      }
      return;
    }

    // Avoid redundant base canvas hover repaints for touch pointers
    if (e.pointerType !== 'touch') {
      hoverWorldRef.current = world;
      scheduleDraw();
    }
  };

  const finishInteraction = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (panDragRef.current) {
      panDragRef.current = null;
    }
    if (selectDragRef.current) {
      const drag = selectDragRef.current;
      selectDragRef.current = null;
      if (drag.moved) {
        onUpdateElement(drag.elementId, (el) => ({ ...el }), true);
      }
    }
    if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      incrementalStateRef.current = null;
      lastStylusPointRef.current = null;
      // Keep live overlay pixels visible until committed base board renders, then clear cleanly
      pendingClearLiveRef.current = true;
      onCommitStroke(finished, activeLayerId);
    }
  };

  const cursorClass =
    activeTool === 'pan' || spacePressed
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'select'
        ? 'cursor-default'
        : 'cursor-crosshair';

  return (
    <div
      ref={containerRef}
      className="relative flex-1 h-full overflow-hidden bg-[#141417] select-none"
    >
      {/* Layer 1: Committed Map Board Canvas (untouched during active pen strokes!) */}
      <canvas
        ref={canvasRef}
        data-testid="map-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishInteraction}
        onPointerCancel={finishInteraction}
        onPointerLeave={() => {
          hoverWorldRef.current = null;
          if (!activeStrokeRef.current) {
            scheduleDraw();
          }
        }}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block stylus-surface ${cursorClass}`}
      />

      {/* Layer 2: Dedicated Low-Latency Incremental Stylus Ink Overlay */}
      <canvas
        ref={liveCanvasRef}
        data-testid="live-ink-canvas"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block pointer-events-none stylus-surface"
      />

      {/* Contextual Floating Transform Bar when a Stamp or Label is selected */}
      {selectedElement && (
        <div
          role="toolbar"
          aria-label="Selected element controls"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1D1D22]/95 backdrop-blur-md border border-white/15 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 shadow-2xl z-20"
        >
          <span className="text-xs font-medium text-[#D4D0C8] px-2 whitespace-nowrap max-w-[140px] truncate">
            {selectedElement.type === 'label'
              ? selectedElement.text
              : selectedElement.stampId.replace('-', ' ')}
          </span>

          <div className="w-px h-5 bg-white/10" />

          <button
            type="button"
            onClick={() =>
              onUpdateElement(
                selectedElement.id,
                (el) =>
                  el.type === 'stamp'
                    ? { ...el, scale: Math.max(0.35, Number((el.scale - 0.15).toFixed(2))) }
                    : { ...el, fontSize: Math.max(14, el.fontSize - 4) },
                true
              )
            }
            aria-label="Decrease size"
            className="h-9 px-2.5 rounded-lg text-xs font-medium text-[#E5E2DC] hover:bg-white/10 transition-colors"
          >
            −
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateElement(
                selectedElement.id,
                (el) =>
                  el.type === 'stamp'
                    ? { ...el, scale: Math.min(3.6, Number((el.scale + 0.15).toFixed(2))) }
                    : { ...el, fontSize: Math.min(84, el.fontSize + 4) },
                true
              )
            }
            aria-label="Increase size"
            className="h-9 px-2.5 rounded-lg text-xs font-medium text-[#E5E2DC] hover:bg-white/10 transition-colors"
          >
            +
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateElement(
                selectedElement.id,
                (el) => ({ ...el, rotation: el.rotation - 15 }),
                true
              )
            }
            aria-label="Rotate left"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#E5E2DC] hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateElement(
                selectedElement.id,
                (el) => ({ ...el, rotation: el.rotation + 15 }),
                true
              )
            }
            aria-label="Rotate right"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#E5E2DC] hover:bg-white/10 transition-colors"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {selectedElement.type === 'stamp' && (
            <button
              type="button"
              onClick={() =>
                onUpdateElement(
                  selectedElement.id,
                  (el) => (el.type === 'stamp' ? { ...el, flipX: !el.flipX } : el),
                  true
                )
              }
              aria-label="Flip horizontally"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#E5E2DC] hover:bg-white/10 transition-colors"
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>
          )}

          <div className="w-px h-5 bg-white/10" />

          <button
            type="button"
            onClick={() => {
              onDeleteElement(selectedElement.id);
              onSelectElement(null);
            }}
            aria-label="Delete selected element"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#E57368] hover:bg-[#E57368]/15 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
