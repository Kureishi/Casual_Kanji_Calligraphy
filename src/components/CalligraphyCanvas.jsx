import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { startBrushSound, updateBrushSound, stopBrushSound, startMaMetronome, stopMaMetronome, speakKanji } from '../utils/soundEngine';
import { evaluateStroke, calculateGuideOverlap } from '../utils/strokeEvaluator';
import { exportCalligraphyArtwork, getTraditionalJapaneseDate } from '../utils/exportArtwork';
import { saveArtworkToGallery } from '../utils/portfolioStorage';
import {
  getStoredHankoName,
  setStoredHankoName,
  getStoredHankoConfig,
  setStoredHankoConfig,
  subscribeHankoConfig
} from '../utils/hankoStorage';
import { triggerStrokeStartHaptic, triggerKasuriSweepHaptic, triggerHankoStampHaptic, triggerEraserToggleHaptic } from '../utils/haptics';
import {
  RotateCcw, Undo2, Redo2, Download, Stamp, Eye, EyeOff, Grid, Sparkles, Music,
  Bookmark, Share2, Check, X, Maximize2, Minimize2, ZoomIn, ZoomOut, Calendar,
  BookOpen, Settings, ChevronUp, ChevronDown, PenTool, Eraser, BookA, Volume2,
  Scroll, Image as ImageIcon
} from 'lucide-react';
import { INK_COLORS } from '../data/kanjiData';
import { CALLIGRAPHY_IDIOMS } from '../data/idiomsData';
import { classifyCalligraphyStroke, drawKimyakuTrail } from '../utils/calligraphyTechniques';
import HankoStudioModal from './HankoStudioModal';
import EtymologyDrawer from './EtymologyDrawer';
import VocabDrawer from './VocabDrawer';

// ─── Grid style definitions ─────────────────────────────────────────────────
const GRID_STYLES = [
  { id: 'none',     label: '無',  title: 'No Grid' },
  { id: 'cross',    label: '十',  title: 'Cross (中心線)' },
  { id: '9box',     label: '田',  title: 'Tian-zi-ge 田字格 (9-box)' },
  { id: 'mizi',     label: '米',  title: 'Mi-zi-ge 米字格 (8-star)' },
  { id: 'lines',    label: '行',  title: 'Horizontal Lines' },
];

export default function CalligraphyCanvas({
  targetKanji,
  mode = 'casual', // 'casual' | 'level' | 'practice'
  theme = 'washi',
  inkColor = '#161412',
  brushSize = 16,
  inkWetness = 0.5,
  showWatermark = true,
  showKanjiBackground,
  onToggleWatermark,
  showCornerSample = true,
  gridType = '9box', // '9box' | 'cross' | 'diagonal' | 'none'
  onStrokeEvaluated,
  onClear,
  onUndo,
  currentStrokeIndex = 0,
  completedStrokesCount = 0,
  stampName,
  styleId = 'kaisho',
  brushTypeId = 'futofude'
}) {
  const isBackgroundVisible = showKanjiBackground !== undefined ? showKanjiBackground : showWatermark;
  const canvasRef = useRef(null);
  const guideCanvasRef = useRef(null);
  const containerRef = useRef(null);

  // Drawing state
  const isDrawing = useRef(false);
  const currentStrokePoints = useRef([]);
  const allStrokes = useRef([]);
  const lastPoint = useRef(null);
  const lastTime = useRef(0);
  const lastVelocity = useRef(0);
  const smoothedCoord = useRef({ x: 0, y: 0, pressure: 0.5 });
  const lastAudioUpdateTime = useRef(0);

  // Dynamic ink and brush settings (controllable via Floating Dock as well as sidebar)
  const [activeInkColor, setActiveInkColor] = useState(inkColor);
  const [activeBrushSize, setActiveBrushSize] = useState(brushSize);

  useEffect(() => { setActiveInkColor(inkColor); }, [inkColor]);
  useEffect(() => { setActiveBrushSize(brushSize); }, [brushSize]);

  // Pre-parse ink color so hexToRgb is not run repeatedly during 60/120fps painting
  const inkRgb = useMemo(() => hexToRgb(activeInkColor), [activeInkColor]);
  const inkRgbRef = useRef(inkRgb);
  inkRgbRef.current = inkRgb;

  // Stroke history for Revert / Undo / Redo functionality
  const historyStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const strokeStartSnapshotRef = useRef(null);
  const [historyLength, setHistoryLength] = useState(0);
  const [redoLength, setRedoLength] = useState(0);

  // Classical Calligraphy Dynamics & Technique Recognition states
  const hadCornerTurnRef = useRef(false);
  const lastStrokeLiftPointRef = useRef(null);
  const lastStrokeLiftTimeRef = useRef(0);
  const [techniqueBadge, setTechniqueBadge] = useState(null);
  const techniqueTimeoutRef = useRef(null);

  // Studio Realism & Tablet Workflow states
  const [isZenFocusMode, setIsZenFocusMode] = useState(false);
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const isSpacePressedRef = useRef(false);

  // 1. Grid Overlay Style State
  const [currentGrid, setCurrentGrid] = useState(gridType || '9box');
  useEffect(() => {
    if (gridType) setCurrentGrid(gridType);
  }, [gridType]);

  // 2. Eraser Tool State
  const [isEraserMode, setIsEraserMode] = useState(false);

  const [includeDate, setIncludeDate] = useState(true);
  const [dateInscription, setDateInscription] = useState(() => getTraditionalJapaneseDate());

  // 1. Paper Format (Aspect Ratio Switcher: Shikishi 1:1, Tanzaku 1:2.2, Hengaku 2:1)
  const [paperFormat, setPaperFormat] = useState('shikishi');

  // 1. Collapsible Floating Brush Dock
  const [showFloatingDock, setShowFloatingDock] = useState(true);
  const [isFloatingDockCollapsed, setIsFloatingDockCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);

  // ── Toolbar Auto-Hide while drawing ──────────────────────────────────────────
  // Toolbar fades out 2 s after drawing starts; restores on pointer-up or tap.
  const [isToolbarVisible, setIsToolbarVisible] = useState(true);
  const toolbarHideTimerRef = useRef(null);

  // 2. Hanko Seal Studio Customization State
  const [isHankoStudioOpen, setIsHankoStudioOpen] = useState(false);
  const [hankoConfig, setHankoConfig] = useState(() => getStoredHankoConfig());

  useEffect(() => {
    return subscribeHankoConfig((c) => setHankoConfig(c));
  }, []);

  // 3. Multi-Character Idiom Strip Mode (四字熟語・連綿書道)
  const [isIdiomMode, setIsIdiomMode] = useState(false);
  const [selectedIdiom, setSelectedIdiom] = useState(CALLIGRAPHY_IDIOMS[0]);

  // 4. Dynamic Wet Ink Sheen Layer
  const sheenCanvasRef = useRef(null);
  const sheenRafRef = useRef(null);

  // 6. Kanji Etymology & Vocabulary Drawer States
  const [isEtymologyOpen, setIsEtymologyOpen] = useState(false);
  const [isVocabOpen, setIsVocabOpen] = useState(false);

  // UI state
  const [feedback, setFeedback] = useState(null);
  const [stampActive, setStampActive] = useState(false);
  const [stamps, setStamps] = useState([]);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 600, height: 600 });
  const [isRhythmActive, setIsRhythmActive] = useState(false);
  const [rhythmBeat, setRhythmBeat] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportPresentation, setExportPresentation] = useState('shikishi');
  const [exportFormat, setExportFormat] = useState('png');       // 'png' | 'jpg' | 'pdf'
  const [exportResolution, setExportResolution] = useState('hd'); // 'standard' | 'hd' | 'print4k'
  const [saveStatus, setSaveStatus] = useState(null);
  const [exportingState, setExportingState] = useState(null); // 'saving' | 'sharing' | null

  // Persistent Hanko Stamp Name (remembered across sessions/resumes)
  const [activeHankoName, setActiveHankoName] = useState(() => stampName || hankoConfig.name || getStoredHankoName());

  useEffect(() => {
    if (stampName !== undefined && stampName !== null) {
      setActiveHankoName(stampName);
    }
  }, [stampName]);

  // Responsive format-based dimension calculator
  const updateDimensionsForFormat = useCallback((format, containerWidth) => {
    const availW = Math.min(containerWidth || 650, 650);
    // Respect viewport height on phones & landscape mobile devices
    const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
    const isShortScreen = winH < 620;
    const maxUsableH = Math.max(260, winH - (isShortScreen ? 140 : 250));

    if (format === 'tanzaku') {
      const targetW = Math.min(availW, 300, Math.round(maxUsableH / 2.18));
      const targetH = Math.round(targetW * 2.18);
      return { width: targetW, height: targetH };
    } else if (format === 'hengaku') {
      const targetW = Math.min(availW, 640);
      const targetH = Math.min(Math.round(targetW * 0.52), maxUsableH);
      const adjustedW = Math.round(targetH / 0.52);
      return { width: Math.min(targetW, adjustedW), height: targetH };
    } else {
      const targetDim = Math.min(availW, 600, maxUsableH);
      const finalDim = Math.max(260, targetDim);
      return { width: finalDim, height: finalDim };
    }
  }, []);

  // Update canvas sizing responsively for tablets & mobile
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      setCanvasDimensions(updateDimensionsForFormat(paperFormat, rect.width));
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [paperFormat, updateDimensionsForFormat]);

  // Clear main drawing canvas
  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    allStrokes.current = [];
    currentStrokePoints.current = [];
    historyStackRef.current = [];
    redoStackRef.current = [];
    strokeStartSnapshotRef.current = null;
    setHistoryLength(0);
    setRedoLength(0);
    setStamps([]);
    setFeedback(null);
    if (onClear) onClear();
  }, [onClear]);

  // ─── Revert / Undo Last Stroke (一画戻す) ───────────────────────────────
  const handleRevertLastStroke = useCallback(() => {
    if (historyStackRef.current.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const lastAction = historyStackRef.current.pop();
    if (lastAction.type === 'stroke') {
      const currentCanvasPixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const poppedStroke = allStrokes.current.pop();
      redoStackRef.current.push({
        type: 'stroke',
        imageData: currentCanvasPixels,
        strokeData: poppedStroke
      });

      if (lastAction.imageData) {
        ctx.putImageData(lastAction.imageData, 0, 0);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    } else if (lastAction.type === 'stamp') {
      const poppedStamp = stamps[stamps.length - 1];
      redoStackRef.current.push({
        type: 'stamp',
        stamp: poppedStamp
      });
      setStamps((prev) => prev.slice(0, -1));
    }

    setHistoryLength(historyStackRef.current.length);
    setRedoLength(redoStackRef.current.length);
    setFeedback(null);

    if (onUndo) {
      onUndo();
    }
  }, [onUndo, stamps]);

  // ─── Redo Stroke / Action (やり直し) ──────────────────────────────────
  const handleRedoStroke = useCallback(() => {
    if (redoStackRef.current.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const redoAction = redoStackRef.current.pop();
    if (redoAction.type === 'stroke') {
      const beforeRedoPixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyStackRef.current.push({
        type: 'stroke',
        imageData: beforeRedoPixels
      });

      ctx.putImageData(redoAction.imageData, 0, 0);
      if (redoAction.strokeData) {
        allStrokes.current.push(redoAction.strokeData);
      }
    } else if (redoAction.type === 'stamp') {
      historyStackRef.current.push({ type: 'stamp' });
      if (redoAction.stamp) {
        setStamps((prev) => [...prev, redoAction.stamp]);
      }
    }

    setHistoryLength(historyStackRef.current.length);
    setRedoLength(redoStackRef.current.length);
  }, []);

  // Keyboard shortcuts: Ctrl+Z (Undo), Ctrl+Y / Redo, Escape, Space (Pan), E (Eraser), B (Brush), +/-/0 (Zoom)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        isSpacePressedRef.current = true;
        setIsSpacePressed(true);
        return;
      }

      // E to toggle eraser, B to return to brush
      if (e.key.toLowerCase() === 'e' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setIsEraserMode((prev) => !prev);
        setStampActive(false);
        triggerEraserToggleHaptic();
        return;
      }
      if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setIsEraserMode(false);
        return;
      }

      // Zoom + / - / 0
      if ((e.key === '+' || e.key === '=') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setCanvasZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
        return;
      }
      if ((e.key === '-' || e.key === '_') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setCanvasZoom((z) => {
          const nz = Math.max(1, +(z - 0.25).toFixed(2));
          if (nz === 1) setPanOffset({ x: 0, y: 0 });
          return nz;
        });
        return;
      }
      if (e.key === '0' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setCanvasZoom(1);
        setPanOffset({ x: 0, y: 0 });
        return;
      }

      if (e.key === 'Escape') {
        setIsZenFocusMode(false);
        setIsEraserMode(false);
        setStampActive(false);
        setIsVocabOpen(false);
        setIsEtymologyOpen(false);
        return;
      }

      // Undo: Ctrl+Z or Cmd+Z (without Shift)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleRevertLastStroke();
      }
      // Redo: Ctrl+Y, or Ctrl+Shift+Z, or Cmd+Shift+Z
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.shiftKey)
      ) {
        e.preventDefault();
        handleRedoStroke();
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        setIsSpacePressed(false);
        isPanningRef.current = false;
      }
    };

    const handleWindowPointerUp = () => {
      if (isPanningRef.current) {
        isPanningRef.current = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointerup', handleWindowPointerUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('pointerup', handleWindowPointerUp);
    };
  }, [handleRevertLastStroke, handleRedoStroke]);

  // Automatically clear canvas when switching between kanji
  const prevKanjiIdRef = useRef(targetKanji?.id || targetKanji?.kanji);
  useEffect(() => {
    const currentId = targetKanji?.id || targetKanji?.kanji;
    if (prevKanjiIdRef.current && currentId && prevKanjiIdRef.current !== currentId) {
      clearCanvas();
    }
    prevKanjiIdRef.current = currentId;
  }, [targetKanji?.id, targetKanji?.kanji, clearCanvas]);

  // Redraw guide layer (Grid + Kanji Background Tracing Guide)
  useEffect(() => {
    const canvas = guideCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvasDimensions;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw Grid
    if (currentGrid !== 'none') {
      const isDark = ['slate', 'shikkoku', 'indigo', 'crimson'].includes(theme);
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(140, 110, 80, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);

      // Cross lines (for cross, 9box, mizi, diagonal)
      if (currentGrid === 'cross' || currentGrid === '9box' || currentGrid === 'mizi' || currentGrid === 'diagonal') {
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height);
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }

      // 9 Box lines (Tian-zi-ge / 9box)
      if (currentGrid === '9box') {
        ctx.beginPath();
        ctx.moveTo(width / 3, 0);
        ctx.lineTo(width / 3, height);
        ctx.moveTo((width * 2) / 3, 0);
        ctx.lineTo((width * 2) / 3, height);
        ctx.moveTo(0, height / 3);
        ctx.lineTo(width, height / 3);
        ctx.moveTo(0, (height * 2) / 3);
        ctx.lineTo(width, (height * 2) / 3);
        ctx.stroke();
      }

      // Diagonal / Star lines (Mi-zi-ge 米字格 or diagonal)
      if (currentGrid === 'mizi' || currentGrid === 'diagonal') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width, height);
        ctx.moveTo(width, 0);
        ctx.lineTo(0, height);
        ctx.stroke();
      }

      // Horizontal ruled lines (罫線)
      if (currentGrid === 'lines') {
        const lineCount = 4;
        for (let i = 1; i <= lineCount; i++) {
          const y = (height / (lineCount + 1)) * i;
          ctx.beginPath();
          ctx.moveTo(10, y);
          ctx.lineTo(width - 10, y);
          ctx.stroke();
        }
      }

      ctx.setLineDash([]);
    }

    // 2. Draw Kanji in Background as Clear Tracing Guide (No dotted strokes)
    if (isIdiomMode && selectedIdiom) {
      const chars = selectedIdiom.characters;
      const count = chars.length;
      const tileH = height / count;
      ctx.save();
      const isDarkTheme = ['slate', 'shikkoku', 'indigo', 'crimson'].includes(theme);

      // Subtle horizontal quadrant dividers
      ctx.strokeStyle = isDarkTheme ? 'rgba(255, 255, 255, 0.12)' : 'rgba(120, 80, 40, 0.18)';
      ctx.setLineDash([4, 4]);
      for (let c = 1; c < count; c++) {
        ctx.beginPath();
        ctx.moveTo(12, c * tileH);
        ctx.lineTo(width - 12, c * tileH);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      if (isBackgroundVisible) {
        ctx.fillStyle = isDarkTheme ? 'rgba(255, 255, 255, 0.18)' : 'rgba(80, 60, 40, 0.16)';
        const charFontSize = Math.min(width * 0.72, tileH * 0.72);
        ctx.font = `900 ${charFontSize}px "Noto Serif JP", "Sawarabi Mincho", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        chars.forEach((ch, idx) => {
          ctx.fillText(ch, width / 2, idx * tileH + tileH / 2 + charFontSize * 0.04);
        });
      }
      ctx.restore();
      return;
    }

    if (!targetKanji) return;

    if (isBackgroundVisible) {
      ctx.save();
      const isDarkTheme = ['slate', 'shikkoku', 'indigo', 'crimson'].includes(theme);
      ctx.fillStyle = isDarkTheme
        ? 'rgba(255, 255, 255, 0.18)'
        : theme === 'white'
        ? 'rgba(0, 0, 0, 0.13)'
        : 'rgba(80, 60, 40, 0.15)';
      const fontBaseSize = Math.min(width, height);
      ctx.font = `900 ${fontBaseSize * 0.72}px "Noto Serif JP", "Sawarabi Mincho", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(targetKanji.kanji, width / 2, height / 2 + fontBaseSize * 0.04);
      ctx.restore();
    }
  }, [canvasDimensions, targetKanji, theme, currentGrid, isBackgroundVisible, isIdiomMode, selectedIdiom]);

  // ─── Brush Physics Constants ────────────────────────────────────────────────
  const BRISTLE_COUNT = 9;          // number of individual hair fibres
  const BRISTLE_SPREAD_BASE = 0.55; // how far bristles fan out at zero pressure
  const INK_BASE_ALPHA = 0.92;      // base ink opacity
  const BLEED_LAYERS = 3;           // ink bleed diffusion passes

  // Smoothed point buffer for Catmull-Rom interpolation
  const smoothedPoints = useRef([]);

  // ─── Stylus / Palm Rejection state ──────────────────────────────────────────
  // Track the pointerId of the active pen so touch contacts are ignored while
  // the stylus is on the surface (palm rejection).
  const activePenPointerIdRef = useRef(null);  // null = no pen down
  const [hoverPos, setHoverPos] = useState(null);  // { x, y, r } canvas-relative px
  const hoverPointerTypeRef = useRef(null);

  // ─── Pointer Down ────────────────────────────────────────────────────────────
  const handlePointerDown = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    // ── Palm Rejection ────────────────────────────────────────────────────────
    // If a pen is already drawing, ignore all subsequent touch contacts (palms).
    if (activePenPointerIdRef.current !== null && e.pointerType === 'touch') return;
    // Record pen pointer so we can palm-reject while it is active.
    if (e.pointerType === 'pen') {
      activePenPointerIdRef.current = e.pointerId;
    }

    // ── Pointer Capture ───────────────────────────────────────────────────────
    // Prevents "stuck brush" when the stylus exits the element rect at high speed.
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}

    // ── Stylus Barrel Button → Eraser toggle ──────────────────────────────────
    // e.button === 5  → eraser end of stylus (Wacom, Samsung S-Pen eraser facet)
    // e.buttons & 32  → primary barrel button held (Wacom, Surface Pen, XP-Pen)
    // e.buttons & 64  → secondary barrel button held (some Wacom tablets)
    if (e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32) || (e.buttons & 64))) {
      setIsEraserMode((prev) => {
        const next = !prev;
        triggerEraserToggleHaptic(); // Distinct double-buzz on tool change
        return next;
      });
      setStampActive(false);
      return; // Don't start drawing on the toggle event itself
    }

    // Check if user initiated a canvas pan (Spacebar held or middle mouse button)
    if (e.button === 1 || isSpacePressedRef.current) {
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
      return;
    }

    if (stampActive) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const currentHanko = hankoConfig.name || activeHankoName || '雅号';
      setStamps((prev) => [
        ...prev,
        {
          x,
          y,
          text: currentHanko,
          shape: hankoConfig.shape,
          style: hankoConfig.style,
          weathering: hankoConfig.weathering
        }
      ]);
      triggerHankoStampHaptic();
      historyStackRef.current.push({ type: 'stamp' });
      redoStackRef.current = [];
      setHistoryLength(historyStackRef.current.length);
      setRedoLength(0);
      setStampActive(false);
      return;
    }

    isDrawing.current = true;
    redoStackRef.current = [];
    setRedoLength(0);

    // ── Toolbar Auto-Hide: start 2 s countdown when drawing begins ────────────
    if (toolbarHideTimerRef.current) clearTimeout(toolbarHideTimerRef.current);
    toolbarHideTimerRef.current = setTimeout(() => setIsToolbarVisible(false), 2000);

    // Cancel any ongoing sheen fade-out and keep wet sheen bright
    if (sheenRafRef.current) {
      cancelAnimationFrame(sheenRafRef.current);
      sheenRafRef.current = null;
    }
    if (sheenCanvasRef.current) {
      sheenCanvasRef.current.style.opacity = 1;
    }
    triggerStrokeStartHaptic();

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // Snapshot canvas pixels before this new stroke/erase begins (enables Undo)
    const ctx = canvas.getContext('2d');
    strokeStartSnapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (isEraserMode) {
      const eraseRadius = activeBrushSize * 1.5;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, eraseRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (sheenCanvasRef.current) {
        const sCtx = sheenCanvasRef.current.getContext('2d');
        sCtx.save();
        sCtx.globalCompositeOperation = 'destination-out';
        sCtx.beginPath();
        sCtx.arc(x, y, eraseRadius, 0, Math.PI * 2);
        sCtx.fill();
        sCtx.restore();
      }

      lastPoint.current = { x, y, time: Date.now() };
      return;
    }

    // Pressure: stylus gives 0.0–1.0; finger coalesces around 0.5
    const rawPressure = (e.pressure != null && e.pressure > 0) ? e.pressure : 0.5;
    // Tilt for future angling (degrees → radians)
    const tiltX = (e.tiltX || 0) * (Math.PI / 180);
    const tiltY = (e.tiltY || 0) * (Math.PI / 180);
    const time = Date.now();

    hadCornerTurnRef.current = false;

    // ── Cursive Air Trails (気脈 Kimyaku / 筆脈) ──────────────────────────────────
    // In semi-cursive (行書) or cursive (草書), rapid successive strokes form an
    // authentic ethereal ink trail connecting the previous lift point to the new entry.
    if (
      (styleId === 'gyosho' || styleId === 'sosho') &&
      lastStrokeLiftPointRef.current &&
      (time - lastStrokeLiftTimeRef.current < 900)
    ) {
      drawKimyakuTrail(
        ctx,
        lastStrokeLiftPointRef.current.x,
        lastStrokeLiftPointRef.current.y,
        x,
        y,
        inkRgbRef.current
      );
    }

    const pt = { x, y, pressure: rawPressure, tiltX, tiltY, time };
    currentStrokePoints.current = [pt];
    smoothedPoints.current = [pt];
    lastPoint.current = pt;
    lastTime.current = time;
    lastVelocity.current = 0;

    startBrushSound(rawPressure);

    smoothedCoord.current = { x, y, pressure: rawPressure };

    // Draw initial brush loading dot with classical 起筆 (Kihitsu) chisel angle (45° for Kaisho)
    const entryAngle = styleId === 'kaisho' ? Math.PI / 4 : 0;
    drawBristleDot(ctx, x, y, rawPressure, 0, inkRgbRef.current, entryAngle);
  };

  // ─── Pointer Move (High-Performance Smooth Event Processing) ─────────────────
  const handlePointerMove = (e) => {
    // ── Palm Rejection ────────────────────────────────────────────────────────
    if (activePenPointerIdRef.current !== null && e.pointerType === 'touch') return;

    // ── Stylus Hover Preview ──────────────────────────────────────────────────
    if (!isDrawing.current && e.pointerType === 'pen' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const hx = e.clientX - rect.left;
      const hy = e.clientY - rect.top;
      const rawPressure = (e.pressure != null && e.pressure > 0) ? e.pressure : 0.5;
      hoverPointerTypeRef.current = 'pen';
      setHoverPos({ x: hx, y: hy, r: activeBrushSize * Math.max(0.5, rawPressure) * 1.2 });
    } else if (hoverPos !== null && (isDrawing.current || e.pointerType !== 'pen')) {
      setHoverPos(null);
    }

    if (isPanningRef.current) {
      e.preventDefault();
      setPanOffset({
        x: e.clientX - panStartRef.current.x,
        y: e.clientY - panStartRef.current.y
      });
      return;
    }

    if (!isDrawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const ctx = canvas.getContext('2d');

    if (isEraserMode) {
      const evX = (e.clientX - rect.left) * scaleX;
      const evY = (e.clientY - rect.top) * scaleY;
      const eraseRadius = activeBrushSize * 1.5;

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = eraseRadius * 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (lastPoint.current) {
        ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
      } else {
        ctx.moveTo(evX, evY);
      }
      ctx.lineTo(evX, evY);
      ctx.stroke();
      ctx.restore();

      if (sheenCanvasRef.current) {
        const sCtx = sheenCanvasRef.current.getContext('2d');
        sCtx.save();
        sCtx.globalCompositeOperation = 'destination-out';
        sCtx.lineWidth = eraseRadius * 2;
        sCtx.lineCap = 'round';
        sCtx.lineJoin = 'round';
        sCtx.beginPath();
        if (lastPoint.current) {
          sCtx.moveTo(lastPoint.current.x, lastPoint.current.y);
        } else {
          sCtx.moveTo(evX, evY);
        }
        sCtx.lineTo(evX, evY);
        sCtx.stroke();
        sCtx.restore();
      }

      lastPoint.current = { x: evX, y: evY, time: Date.now() };
      return;
    }

    // Use coalesced events when available (e.g. stylus / Apple Pencil / high-rate devices)
    const events = (e.getCoalescedEvents && e.getCoalescedEvents().length > 0)
      ? e.getCoalescedEvents()
      : [e];

    const currentRgb = inkRgbRef.current;

    for (let evIdx = 0; evIdx < events.length; evIdx++) {
      const ev = events[evIdx];
      const evX = (ev.clientX - rect.left) * scaleX;
      const evY = (ev.clientY - rect.top) * scaleY;
      const rawPressure = (ev.pressure != null && ev.pressure > 0) ? ev.pressure : 0.5;

      // Exponential moving average filter: eliminates hand jitter while keeping zero perceptual latency
      const SMOOTH_ALPHA = 0.65;
      const smoothX = smoothedCoord.current.x + (evX - smoothedCoord.current.x) * SMOOTH_ALPHA;
      const smoothY = smoothedCoord.current.y + (evY - smoothedCoord.current.y) * SMOOTH_ALPHA;
      const smoothPressure = smoothedCoord.current.pressure + (rawPressure - smoothedCoord.current.pressure) * SMOOTH_ALPHA;
      smoothedCoord.current = { x: smoothX, y: smoothY, pressure: smoothPressure };

      const time = Date.now();
      const dt = Math.max(1, time - lastTime.current);
      const dist = Math.hypot(smoothX - lastPoint.current.x, smoothY - lastPoint.current.y);

      // Skip micro-jitter duplicate points on intermediate sub-events
      if (dist < 0.4 && evIdx < events.length - 1) continue;

      const velocity = dist / dt; // px/ms

      // Throttle audio parameter updates to ~40ms to avoid audio-graph stalls
      if (time - lastAudioUpdateTime.current > 40) {
        updateBrushSound(velocity);
        lastAudioUpdateTime.current = time;
      }

      const currentPt = {
        x: smoothX,
        y: smoothY,
        pressure: smoothPressure,
        tiltX: (ev.tiltX || 0) * (Math.PI / 180),
        tiltY: (ev.tiltY || 0) * (Math.PI / 180),
        time,
        velocity
      };

      currentStrokePoints.current.push(currentPt);
      smoothedPoints.current.push(currentPt);

      // ── Calligraphic Corner Turn (折 Ore / 頓挫 Tonzā) Detection ──
      // Sharp directional change (> 60°) triggers a spline break + Tonzā anchor deposit.
      // Keeps corners in characters like 口, 日, 田, 月, 五 razor-sharp instead of round arcs.
      if (smoothedPoints.current.length >= 3) {
        const sPts = smoothedPoints.current;
        const pA = sPts[sPts.length - 3];
        const pB = sPts[sPts.length - 2];
        const pC = sPts[sPts.length - 1];
        const v1x = pB.x - pA.x;
        const v1y = pB.y - pA.y;
        const v2x = pC.x - pB.x;
        const v2y = pC.y - pB.y;
        const l1 = Math.hypot(v1x, v1y);
        const l2 = Math.hypot(v2x, v2y);
        if (l1 > 2.5 && l2 > 2.5) {
          const a1 = Math.atan2(v1y, v1x);
          const a2 = Math.atan2(v2y, v2x);
          let diff = Math.abs(a2 - a1);
          if (diff > Math.PI) diff = 2 * Math.PI - diff;
          if (diff > 1.05) { // > 60° turn
            hadCornerTurnRef.current = true;
            // Tonzā (頓挫) — pause and deposit ink shoulder at vertex
            paintBristleBundle(ctx, pB.x, pB.y, Math.min(1.0, (pB.pressure || 0.5) * 1.35), 0, a2, currentRgb, 0);
            triggerStrokeStartHaptic();
            // Spline break: restart smoothed points from the vertex to keep corner crisp
            smoothedPoints.current = [pB, pC];
          }
        }
      }

      // Render Catmull-Rom interpolated segment between points
      const pts = smoothedPoints.current;
      if (pts.length >= 2) {
        const p0 = pts[Math.max(0, pts.length - 4)];
        const p1 = pts[Math.max(0, pts.length - 3)];
        const p2 = pts[pts.length - 2];
        const p3 = pts[pts.length - 1];
        drawBristleSegment(ctx, p0, p1, p2, p3, velocity, currentRgb);
      }

      lastPoint.current = currentPt;
      lastTime.current = time;
      lastVelocity.current = velocity;
    }
  };

  // ─── Pointer Up / Cancel ──────────────────────────────────────────────────────
  const handlePointerUp = (e) => {
    // Clear palm rejection when the pen lifts
    if (e && e.pointerType === 'pen' && e.pointerId === activePenPointerIdRef.current) {
      activePenPointerIdRef.current = null;
    }
    // Hide hover preview when pen lifts
    setHoverPos(null);

    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }

    if (!isDrawing.current) return;
    isDrawing.current = false;
    stopBrushSound();

    // ── Toolbar Auto-Hide: restore toolbar when user lifts pen/finger ─────────
    if (toolbarHideTimerRef.current) clearTimeout(toolbarHideTimerRef.current);
    setIsToolbarVisible(true);

    if (isEraserMode) {
      if (strokeStartSnapshotRef.current) {
        historyStackRef.current.push({
          type: 'stroke',
          imageData: strokeStartSnapshotRef.current
        });
        strokeStartSnapshotRef.current = null;
        setHistoryLength(historyStackRef.current.length);
      }
      currentStrokePoints.current = [];
      smoothedPoints.current = [];
      lastPoint.current = null;
      return;
    }

    const canvas = canvasRef.current;
    const points = currentStrokePoints.current;
    if (!canvas || points.length === 0) return;

    const ctx = canvas.getContext('2d');
    const vel = lastVelocity.current;
    const last = points[points.length - 1];

    // Record lift point for cursive Renmen/Kimyaku air trails
    lastStrokeLiftPointRef.current = { x: last.x, y: last.y };
    lastStrokeLiftTimeRef.current = Date.now();

    // Check if stroke ends with an upward or leftward snapping Hook (趯・跳ね Hane)
    let isHookRelease = false;
    if (points.length >= 4 && vel > 0.42 && styleId !== 'tensho') {
      const prev = points[points.length - 2];
      const pOlder = points[Math.max(0, points.length - 4)];
      const bodyAngle = Math.atan2(prev.y - pOlder.y, prev.x - pOlder.x);
      const exitAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
      let diff = Math.abs(exitAngle - bodyAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;

      // Hook criteria: sharp exit angle redirect (> 45°) with upward or leftward whip
      if (diff > 0.78 && (last.y < prev.y || (last.x < prev.x && Math.abs(last.y - prev.y) < 12))) {
        isHookRelease = true;
        const hookLen = Math.min(activeBrushSize * 3.2, vel * 24);
        const hookEnd = {
          x: last.x + Math.cos(exitAngle) * hookLen,
          y: last.y + Math.sin(exitAngle) * hookLen,
          pressure: 0.02,
          velocity: vel * 2.0,
          time: last.time,
          tiltX: last.tiltX,
          tiltY: last.tiltY
        };
        drawBristleSegment(ctx, prev, last, hookEnd, hookEnd, vel * 2.0, inkRgbRef.current);
      }
    }

    if (!isHookRelease) {
      // In Tensho (Seal Script), strokes terminate with rounded 蔵鋒 (hidden tip) rather than sharp flick (Harai)
      if (points.length >= 3 && vel > 0.6 && styleId !== 'tensho') {
        // ── Harai (掃き / はらい) — tapered flick tip ──
        const prev = points[points.length - 2];
        const dx = last.x - prev.x;
        const dy = last.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const flickLen = Math.min(activeBrushSize * 3.5, vel * 22);
        const flickEnd = {
          x: last.x + (dx / len) * flickLen,
          y: last.y + (dy / len) * flickLen,
          pressure: 0.02,
          velocity: vel * 1.8,
          time: last.time,
          tiltX: last.tiltX,
          tiltY: last.tiltY
        };
        drawBristleSegment(ctx, prev, last, flickEnd, flickEnd, vel * 1.8, inkRgbRef.current);
      } else {
        // ── Tome (止め) — weighted stopping dot / 蔵鋒 ──
        drawBristleDot(ctx, last.x, last.y, last.pressure * (styleId === 'tensho' ? 0.9 : 0.7), vel, inkRgbRef.current);
      }
    }

    // ── Calligraphic Technique Recognition & Artistic Badge (技法判定) ──
    const recognizedTech = classifyCalligraphyStroke(points, hadCornerTurnRef.current, styleId);
    if (recognizedTech) {
      setTechniqueBadge(recognizedTech);
      if (techniqueTimeoutRef.current) clearTimeout(techniqueTimeoutRef.current);
      techniqueTimeoutRef.current = setTimeout(() => {
        setTechniqueBadge(null);
      }, 3200);
    }

    // Dynamic Ink Drying Sheen (smoothly transitions gloss into dry washi over ~3.5 seconds)
    if (sheenCanvasRef.current) {
      if (sheenRafRef.current) cancelAnimationFrame(sheenRafRef.current);
      let alpha = 1.0;
      const fadeStep = () => {
        alpha -= 0.012;
        if (sheenCanvasRef.current) {
          sheenCanvasRef.current.style.opacity = Math.max(0, alpha);
          if (alpha > 0) {
            sheenRafRef.current = requestAnimationFrame(fadeStep);
          } else {
            const sCtx = sheenCanvasRef.current.getContext('2d');
            sCtx.clearRect(0, 0, sheenCanvasRef.current.width, sheenCanvasRef.current.height);
            sheenCanvasRef.current.style.opacity = 1;
            sheenRafRef.current = null;
          }
        }
      };
      sheenRafRef.current = requestAnimationFrame(fadeStep);
    }

    if (points.length > 0) {
      allStrokes.current.push([...points]);
      if (strokeStartSnapshotRef.current) {
        historyStackRef.current.push({
          type: 'stroke',
          imageData: strokeStartSnapshotRef.current
        });
        strokeStartSnapshotRef.current = null;
        setHistoryLength(historyStackRef.current.length);
      }
    }
    smoothedPoints.current = [];

    // Normalize to 100×100 for evaluation
    const normPoints = points.map((p) => ({
      x: (p.x / canvasDimensions.width) * 100,
      y: (p.y / canvasDimensions.height) * 100
    }));

    if (targetKanji) {
      const overlapRatio = calculateGuideOverlap(
        normPoints,
        targetKanji.kanji
      );

      const evalResult = evaluateStroke(
        normPoints,
        targetKanji.strokePoints || [],
        currentStrokeIndex,
        targetKanji.strokes,
        overlapRatio
      );
      setFeedback(evalResult.feedback);
      if (onStrokeEvaluated) onStrokeEvaluated(evalResult, normPoints);
    }
  };

  // ─── Core Bristle Renderer ────────────────────────────────────────────────────
  // Renders a Catmull-Rom interpolated segment using individual bristle fibres.
  // Pre-computes angle once and clamps step count to eliminate lag during fast strokes.
  function drawBristleSegment(ctx, p0, p1, p2, p3, velocity, rgb) {
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(3, Math.min(22, Math.ceil(dist / 2.2)));
    // Stroke direction angle — computed ONCE per segment
    const strokeAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    // ── Tilt-based brush azimuth (筆の傾き) ───────────────────────────────────
    // tiltX / tiltY are stored in radians (converted on capture).
    // Azimuth = direction the pen leans; magnitude = how far it leans (0 = vertical).
    const tx = lerp(p1.tiltX || 0, p2.tiltX || 0, 0.5);
    const ty = lerp(p1.tiltY || 0, p2.tiltY || 0, 0.5);
    const tiltMag = Math.hypot(tx, ty); // 0 (vertical) → ~1.4 rad (45° lean)
    // Azimuth of lean direction in canvas space
    const tiltAzimuth = Math.atan2(ty, tx);
    // Blend: strong tilt pulls the bristle fan toward the lean direction (30% weight)
    const tiltBlend = Math.min(1, tiltMag * 1.2) * 0.30;
    const angle = strokeAngle * (1 - tiltBlend) + tiltAzimuth * tiltBlend;

    // ── Migi-harai Swell & Sweep (右はらい・波磔 Hatakuseki) ──
    // In downward-right strokes (~15° to ~70°), naturally bloom width into the stroke belly
    const isMigiHaraiAngle = strokeAngle >= 0.25 && strokeAngle <= 1.25;
    const migiSwell = isMigiHaraiAngle ? 1.15 : 1.0;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const pt = catmullRom(p0, p1, p2, p3, t);
      const pressure = Math.min(1.0, lerp(p1.pressure, p2.pressure, t) * migiSwell);
      const vel = velocity || pt.velocity || 0;

      paintBristleBundle(ctx, pt.x, pt.y, pressure, vel, angle, rgb, tiltMag);
    }
  }

  // Renders a bristle bundle at a single point (used for start/end dots, corners)
  function drawBristleDot(ctx, x, y, pressure, velocity, rgb, angle = 0) {
    paintBristleBundle(ctx, x, y, pressure, velocity, angle, rgb, 0);
  }

  // ── paintBristleBundle: dynamic calligraphy style & brush physics simulation ──
  function paintBristleBundle(ctx, x, y, pressure, velocity, angle, rgb, tiltMag = 0) {
    let clampedPressure = Math.max(0.05, Math.min(1.0, pressure));

    // Dynamic style characteristics (Kaisho / Gyosho / Sosho / Reisho / Tensho / Bokushou)
    let bristleCount = 9;
    let spreadBase = 0.55;
    let baseAlpha = 0.94;
    let speedSensitivity = 0.28;
    let styleFlatRatio = 1.0;
    const isSosho = styleId === 'sosho';
    const isBokushou = styleId === 'bokushou';

    if (styleId === 'gyosho') {
      bristleCount = 12;
      spreadBase = 0.72;
      baseAlpha = 0.88;
      speedSensitivity = 0.42;
    } else if (styleId === 'sosho') {
      bristleCount = 16;
      spreadBase = 1.05;
      baseAlpha = 0.82;
      speedSensitivity = 0.62;
    } else if (styleId === 'reisho') {
      bristleCount = 11;
      spreadBase = 0.65;
      baseAlpha = 0.95;
      speedSensitivity = 0.22;
      styleFlatRatio = 1.6; // Slight horizontal poise (蚕頭燕尾)
    } else if (styleId === 'tensho') {
      bristleCount = 10;
      spreadBase = 0.48;
      baseAlpha = 0.96;
      speedSensitivity = 0.08; // Tubular jade chopstick lines, minimal speed thinning
      clampedPressure = 0.65 + (clampedPressure - 0.5) * 0.25; // damp pressure fluctuations
    } else if (styleId === 'bokushou') {
      bristleCount = 18;
      spreadBase = 1.25;
      baseAlpha = 0.90;
      speedSensitivity = 0.75;
    }

    // Brush type characteristics (Futofude / Mensofude / Reishofude / Kappitsufude / Goumoufude / Kanafude)
    let sizeMod = 1.0;
    let brushFlatRatio = 1.0;
    const isKappitsu = brushTypeId === 'kappitsufude';
    const isGoumou = brushTypeId === 'goumoufude';

    if (brushTypeId === 'mensofude') {
      sizeMod = 0.65;
      spreadBase *= 0.72;
    } else if (brushTypeId === 'reishofude') {
      sizeMod = 1.15;
      brushFlatRatio = 2.4; // Flat chisel distribution across stroke angle
    } else if (brushTypeId === 'kappitsufude') {
      sizeMod = 1.1;
      spreadBase *= 1.35;
      baseAlpha *= 0.85;
    } else if (brushTypeId === 'goumoufude') {
      sizeMod = 1.15;
      spreadBase *= 1.1;
    } else if (brushTypeId === 'kanafude') {
      sizeMod = 0.55;
      spreadBase *= 0.60;
      baseAlpha = 0.92;
    }

    const flatRatio = Math.max(styleFlatRatio, brushFlatRatio);
    const effectiveBrushSize = activeBrushSize * sizeMod;

    // Velocity → ink concentration: fast = thinner, lighter; slow = thick, dark
    const speedFactor = Math.max(0.15, 1 - Math.min(0.85, velocity * speedSensitivity));

    // Brush width: pressure expands width; speed reduces it
    const fullRadius = effectiveBrushSize * clampedPressure * speedFactor;

    // Bristle spread: light pressure fans out; heavy pressure bundles tight
    // Tilt widens the fan: a 45° lean adds up to 35% extra spread (real brush lean physics)
    const tiltSpreadBoost = 1 + Math.min(0.35, tiltMag * 0.25);
    const spread = fullRadius * spreadBase * (1.2 - clampedPressure) * tiltSpreadBoost;

    // Ink darkness: heavier + slower = darker
    const inkAlpha = Math.min(baseAlpha, clampedPressure * speedFactor * 1.15);

    // Parse base ink color and compute sumi variation
    const [r, g, b] = rgb || inkRgbRef.current;
    // Slight grey wash at high speed (diluted ink)
    const dilution = Math.max(0, (velocity - 0.4) * 0.14);
    const cr = Math.min(255, r + dilution * 60) | 0;
    const cg = Math.min(255, g + dilution * 55) | 0;
    const cb = Math.min(255, b + dilution * 50) | 0;

    // ── Ultra-fast GPU-accelerated Ink Bleed / Washi Absorption Halo ──
    // Uses hardware radial gradient instead of CPU-stalling ctx.filter='blur()'
    if (inkWetness > 0.15 && fullRadius > 2 && !isKappitsu) {
      const bleedR = fullRadius * (1 + inkWetness * (styleId === 'gyosho' ? 0.9 : 0.7));
      const bleedAlpha = inkAlpha * inkWetness * 0.15;
      const grad = ctx.createRadialGradient(x, y, fullRadius * 0.35, x, y, bleedR * 1.25);
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${bleedAlpha})`);
      grad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${bleedAlpha * 0.4})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, bleedR * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dynamic Wet Ink Specular Gloss Reflection (墨の濡れ色・光沢)
    if (sheenCanvasRef.current && inkWetness > 0.12 && fullRadius > 2) {
      const sheenCtx = sheenCanvasRef.current.getContext('2d');
      sheenCtx.save();
      sheenCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      sheenCtx.beginPath();
      sheenCtx.arc(x, y - fullRadius * 0.12, Math.max(1, fullRadius * 0.32), 0, Math.PI * 2);
      sheenCtx.fill();
      sheenCtx.restore();
    }

    // ── Individual bristle fibres ──
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Kasuri / Flying-White (飛白) dry brush effect
    const isKasuri = isKappitsu || (isSosho && velocity > 0.65) || (isBokushou && velocity > 0.75);
    if (isKasuri && velocity > 0.72) {
      triggerKasuriSweepHaptic();
    }

    const fibreColor = `rgb(${cr},${cg},${cb})`;
    ctx.fillStyle = fibreColor;

    for (let i = 0; i < bristleCount; i++) {
      // In Kasuri mode, some bristle fibers split and lift off the paper
      if (isKasuri) {
        if (isKappitsu && (i % 2 === 1) && Math.random() > 0.3) continue;
        if (!isKappitsu && (i % 3 === 1) && Math.random() > 0.42) continue;
      }

      const frac = (i / (bristleCount - 1)) - 0.5; // -0.5 to +0.5
      let bx = frac * spread * 2;
      let by = (Math.sin(i * 2.399) * 0.3) * spread;

      // Reishofude flat chisel distortion
      if (flatRatio > 1.0) {
        bx *= flatRatio;
        by /= flatRatio;
      }

      // Bristle thickness tapers toward edges (fatter in middle)
      const edgeFactor = 1 - Math.abs(frac) * 0.85;
      const bristleW = Math.max(0.35, (fullRadius * (isKappitsu ? 0.18 : 0.22)) * edgeFactor);

      // Micro-alpha variation for authentic hair texture
      const fibreAlpha = inkAlpha * (0.68 + edgeFactor * 0.32) * (0.85 + Math.random() * 0.15);

      ctx.globalAlpha = fibreAlpha;
      ctx.beginPath();
      ctx.ellipse(bx, by, bristleW, bristleW * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ── Core dense ink centre ──
    if ((!isKasuri || velocity < 0.9) && !isKappitsu) {
      ctx.globalAlpha = inkAlpha * 0.55;
      ctx.fillStyle = `rgb(${(r * 0.85) | 0},${(g * 0.85) | 0},${(b * 0.85) | 0})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, fullRadius * 0.42 * (flatRatio > 1 ? flatRatio * 0.7 : 1), fullRadius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ── Kinetic ink splatters for Wild Boar (剛毛) & Avant-Garde (墨象) ──
    if ((isGoumou || isBokushou) && velocity > 0.65) {
      const splatterCount = Math.floor(Math.random() * 2) + 1;
      for (let s = 0; s < splatterCount; s++) {
        const offsetDist = (Math.random() - 0.5) * fullRadius * 3.2;
        const splatterR = Math.max(0.5, Math.random() * (fullRadius * 0.18));
        ctx.globalAlpha = inkAlpha * (0.4 + Math.random() * 0.5);
        ctx.fillStyle = fibreColor;
        ctx.beginPath();
        ctx.arc(offsetDist, (Math.random() - 0.5) * fullRadius * 1.5, splatterR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ─── Catmull-Rom spline interpolation ────────────────────────────────────────
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2*p0.x - 5*p1.x + 4*p2.x - p3.x) * t2 + (-p0.x + 3*p1.x - 3*p2.x + p3.x) * t3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2*p0.y - 5*p1.y + 4*p2.y - p3.y) * t2 + (-p0.y + 3*p1.y - 3*p2.y + p3.y) * t3),
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }

  function getStrokeAngle(p1, p2) {
    return Math.atan2(p2.y - p1.y, p2.x - p1.x);
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const bigint = parseInt(h.length === 3
      ? h.split('').map(c => c + c).join('')
      : h, 16);
    return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
  }

  // ─── Save Artwork to Personal Gallery (作品蔵) ─────────────────────────
  const handleSaveToGallery = async () => {
    const mainCanvas = canvasRef.current;
    if (!mainCanvas) return;

    try {
      const currentHanko = activeHankoName || stampName || getStoredHankoName();
      const dataUrl = await exportCalligraphyArtwork({
        mainCanvas,
        stamps,
        kanjiInfo: targetKanji,
        theme,
        presentation: 'shikishi',
        styleName: styleId === 'gyosho' ? '行書' : (styleId === 'sosho' ? '草書' : '楷書'),
        stampName: currentHanko,
        action: 'dataUrl'
      });

      if (dataUrl) {
        const res = saveArtworkToGallery({
          imageData: dataUrl,
          kanji: targetKanji?.kanji || '字',
          meaning: targetKanji?.meaning || 'Calligraphy Piece',
          reading: targetKanji?.onyomi || targetKanji?.kunyomi || '書道',
          styleId,
          styleName: styleId === 'gyosho' ? '行書 Gyōsho' : (styleId === 'sosho' ? '草書 Sōsho' : (styleId === 'reisho' ? '隷書 Reisho' : (styleId === 'tensho' ? '篆書 Tensho' : (styleId === 'bokushou' ? '墨象 Bokushō' : '楷書 Kaisho')))),
          brushTypeId,
          brushTypeName: brushTypeId === 'mensofude' ? '面相筆' : (brushTypeId === 'reishofude' ? '隷書平筆' : '太筆'),
          theme,
          paperFormat,
          jlpt: targetKanji?.jlpt || 'N5',
          hankoName: currentHanko
        });

        if (res.success) {
          setSaveStatus('作品蔵に保存しました (Saved to Portfolio)');
          setTimeout(() => setSaveStatus(null), 3000);
        }
      }
    } catch (e) {
      console.warn('Gallery save error:', e);
    }
  };

  // ─── Execute Export (Download or Native Web Share) ─────────────────────
  const handleExecuteExport = async (actionType = 'download') => {
    const mainCanvas = canvasRef.current;
    if (!mainCanvas) return;

    setExportingState(actionType === 'share' ? 'sharing' : 'saving');

    try {
      const currentHanko = activeHankoName || stampName || getStoredHankoName();
      await exportCalligraphyArtwork({
        mainCanvas,
        stamps,
        kanjiInfo: targetKanji,
        theme,
        presentation: exportPresentation,
        styleName: styleId === 'gyosho' ? '行書' : (styleId === 'sosho' ? '草書' : '楷書'),
        stampName: currentHanko,
        includeDate,
        dateInscription,
        action: actionType,
        format: exportFormat,
        resolution: exportResolution,
      });
      setIsExportModalOpen(false);
    } catch (e) {
      console.warn('Export error:', e);
    } finally {
      setExportingState(null);
    }
  };

  return (
    <div
      className={
        isZenFocusMode
          ? 'fixed inset-0 z-50 bg-[#141210]/95 backdrop-blur-2xl flex flex-col items-center justify-between p-3 sm:p-5 select-none animate-fade-in'
          : 'flex flex-col items-center w-full select-none'
      }
      ref={containerRef}
    >
      {/* Top Canvas Controls Bar — auto-hides after 2 s of drawing, tap canvas edge to restore */}
      <div
        className={`flex flex-wrap items-center justify-between w-full mb-3 px-2 gap-2 text-sm transition-all duration-500 ${
          isZenFocusMode ? 'max-w-4xl p-2.5 rounded-2xl bg-white/10 border border-white/15 text-white backdrop-blur-md' : 'max-w-[680px]'
        } ${!isToolbarVisible && !isZenFocusMode ? 'opacity-0 pointer-events-none -translate-y-2 h-0 mb-0 overflow-hidden' : 'opacity-100'}`}
        onPointerDown={() => { if (!isToolbarVisible) setIsToolbarVisible(true); }}
      >
        <div className="flex items-center gap-2">
          {targetKanji && (showCornerSample || isZenFocusMode) && (
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${
                isZenFocusMode
                  ? 'bg-black/40 border-amber-500/30 text-amber-200'
                  : 'bg-white/70 dark:bg-gray-800/70 backdrop-blur border-amber-900/10'
              }`}
            >
              <div className="flex items-center gap-1">
                <span className="text-2xl font-bold font-serif text-amber-900 dark:text-amber-100">
                  {targetKanji.kanji}
                </span>
                <button
                  onClick={() => speakKanji(targetKanji.kanji)}
                  className="p-1 rounded-md text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-white/10 transition"
                  title="Pronounce Kanji (発音)"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs text-gray-600 dark:text-gray-300">
                <div>{targetKanji.meaning}</div>
                <div className="text-[10px] text-gray-400">{targetKanji.strokes} strokes</div>
              </div>
            </div>
          )}

          {feedback && (
            <div className="px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 font-medium animate-fade-in text-xs flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              {feedback}
            </div>
          )}

          {saveStatus && (
            <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-semibold animate-fade-in text-xs flex items-center gap-1 shadow-sm">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              {saveStatus}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Stroke Rhythm (間 - Ma) Toggle */}
          <button
            onClick={() => setIsRhythmActive(!isRhythmActive)}
            className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-serif ${
              isRhythmActive
                ? 'bg-amber-700 text-white border-amber-600 shadow-md ring-2 ring-amber-400/50'
                : isZenFocusMode
                ? 'bg-white/10 border-white/20 text-stone-200 hover:bg-white/20'
                : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-stone-800 dark:text-stone-200 hover:border-amber-500/50'
            }`}
            title="Stroke Rhythm Metronome (間 - Ma Rhythm with Temple Bell)"
          >
            <Music className={`w-4 h-4 ${isRhythmActive ? 'animate-bounce' : ''}`} />
            <span className="hidden sm:inline">間 Rhythm</span>
          </button>

          {/* 6. Kanji Etymology & Lore (字源・古代文字) */}
          {targetKanji && (
            <button
              onClick={() => setIsEtymologyOpen(true)}
              className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-serif font-bold ${
                isEtymologyOpen
                  ? 'bg-amber-800 text-white border-amber-600 shadow-md ring-2 ring-amber-500/50'
                  : isZenFocusMode
                  ? 'bg-white/10 border-white/20 text-amber-200 hover:bg-white/20'
                  : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-amber-900 dark:text-amber-200 hover:border-amber-500/50'
              }`}
              title="Kanji Etymology & History — Ancient Oracle Bone, Bronze Inscriptions & Brush Wisdom (字源)"
            >
              <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">字源</span>
            </button>
          )}

          {/* Kanji Vocab & Readings Drawer Toggle (語彙・例文) */}
          {targetKanji && (
            <button
              onClick={() => setIsVocabOpen(true)}
              className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-serif font-bold ${
                isVocabOpen
                  ? 'bg-orange-800 text-white border-orange-600 shadow-md ring-2 ring-orange-500/50'
                  : isZenFocusMode
                  ? 'bg-white/10 border-white/20 text-orange-200 hover:bg-white/20'
                  : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-orange-900 dark:text-orange-200 hover:border-amber-500/50'
              }`}
              title="Kanji Vocabulary & Spoken Readings — Example Words & Spoken Audio (語彙)"
            >
              <BookA className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              <span className="hidden sm:inline">語彙</span>
            </button>
          )}

          {/* 3. Multi-Character Idiom Strip Mode (四字熟語) */}
          <button
            onClick={() => {
              const next = !isIdiomMode;
              setIsIdiomMode(next);
              if (next) {
                setPaperFormat('tanzaku');
                if (containerRef.current) {
                  const rect = containerRef.current.getBoundingClientRect();
                  setCanvasDimensions(updateDimensionsForFormat('tanzaku', rect.width));
                }
              }
              clearCanvas();
            }}
            className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-serif font-bold ${
              isIdiomMode
                ? 'bg-orange-700 text-white border-orange-600 shadow-md ring-2 ring-orange-400/50'
                : isZenFocusMode
                ? 'bg-white/10 border-white/20 text-orange-200 hover:bg-white/20'
                : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-orange-800 dark:text-orange-300 hover:border-amber-500/50'
            }`}
            title="Multi-Character Idiom Strip Mode — Write 4-character idioms vertically (四字熟語・連綿書道)"
          >
            <Scroll className="w-4 h-4" />
            <span className="hidden sm:inline">四字熟語</span>
          </button>

          {onToggleWatermark && (
            <button
              onClick={onToggleWatermark}
              className={`p-2 rounded-xl border transition flex items-center gap-1 text-xs font-serif ${
                isBackgroundVisible
                  ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-500/60 text-amber-900 dark:text-amber-200 shadow-sm'
                  : isZenFocusMode
                  ? 'bg-white/10 border-white/20 text-stone-300 hover:bg-white/20'
                  : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-stone-600 dark:text-stone-300 hover:border-amber-500/50'
              }`}
              title="Toggle Background Kanji Tracing Guide"
            >
              {isBackgroundVisible ? <Eye className="w-4 h-4 text-amber-700 dark:text-amber-400" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden md:inline">Guide</span>
            </button>
          )}

          {/* 2. Hanko Stamp Button & Studio Customizer Trigger */}
          <div className="flex items-center rounded-xl border border-amber-900/15 dark:border-amber-500/20 overflow-hidden shadow-sm">
            <button
              onClick={() => setStampActive(!stampActive)}
              className={`p-2 transition flex items-center gap-1.5 text-xs ${
                stampActive
                  ? 'bg-[#c23616] text-white shadow-md ring-2 ring-red-400'
                  : isZenFocusMode
                  ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                  : 'washi-panel text-stone-700 dark:text-stone-200 hover:bg-amber-100/50'
              }`}
              title={`Place Hanko Seal ("${hankoConfig.name || activeHankoName || '雅号'}") on Canvas`}
            >
              <Stamp className="w-4 h-4 text-[#c23616]" />
              <span className="hidden sm:inline font-serif font-bold">
                印 [{hankoConfig.name || activeHankoName || '雅号'}]
              </span>
            </button>
            <button
              onClick={() => setIsHankoStudioOpen(true)}
              className={`p-2 border-l border-amber-900/10 dark:border-amber-500/20 transition ${
                isZenFocusMode
                  ? 'bg-white/10 text-stone-300 hover:bg-white/20'
                  : 'washi-panel text-stone-500 hover:text-amber-800'
              }`}
              title="Customize Hanko Seal Shape, Style & Weathering (落款印工房)"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 1. Paper Format (Aspect Ratio Switcher) */}
          <div
            className={`flex items-center rounded-xl border border-amber-900/15 dark:border-amber-500/20 overflow-hidden text-xs shadow-sm ${
              isZenFocusMode
                ? 'bg-white/10 text-white'
                : 'washi-panel text-stone-700 dark:text-stone-200'
            }`}
            title="Aspect Ratio: 色紙 Shikishi (1:1), 短冊 Tanzaku (1:2.2), 扁額 Hengaku (2:1)"
          >
            {[
              { id: 'shikishi', label: '色紙', ratio: '1:1' },
              { id: 'tanzaku', label: '短冊', ratio: '縦' },
              { id: 'hengaku', label: '扁額', ratio: '横' }
            ].map((fmt) => (
              <button
                key={fmt.id}
                onClick={() => {
                  if (fmt.id === paperFormat) return;
                  setPaperFormat(fmt.id);
                  if (containerRef.current) {
                    const rect = containerRef.current.getBoundingClientRect();
                    setCanvasDimensions(updateDimensionsForFormat(fmt.id, rect.width));
                  }
                }}
                className={`px-2 py-1.5 transition font-serif flex items-center gap-1 ${
                  paperFormat === fmt.id
                    ? isZenFocusMode
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-amber-700 text-white font-bold shadow-inner'
                    : 'hover:bg-amber-100/60 dark:hover:bg-gray-700/60'
                }`}
              >
                <span>{fmt.label}</span>
                <span className="text-[9px] opacity-75">{fmt.ratio}</span>
              </button>
            ))}
          </div>

          {/* Grid Overlay Style Picker */}
          <div
            className={`flex items-center rounded-lg border overflow-hidden text-xs ${
              isZenFocusMode
                ? 'bg-white/10 border-white/20 text-white'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
            }`}
            title="Grid Overlay Style: 田字格, 米字格, 十字, 罫線, 無"
          >
            <div className="px-1.5 py-1 text-gray-500 dark:text-gray-400 flex items-center border-r border-gray-300 dark:border-gray-700">
              <Grid className="w-3.5 h-3.5" />
            </div>
            {GRID_STYLES.map((g) => (
              <button
                key={g.id}
                onClick={() => setCurrentGrid(g.id)}
                className={`px-2 py-1.5 transition font-serif ${
                  currentGrid === g.id
                    ? isZenFocusMode
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-amber-700 text-white font-bold shadow-inner'
                    : 'hover:bg-amber-100/60 dark:hover:bg-gray-700/60'
                }`}
                title={g.title}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* Eraser Tool Toggle */}
          <button
            onClick={() => {
              setIsEraserMode((v) => !v);
              setStampActive(false);
            }}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              isEraserMode
                ? 'bg-rose-600 text-white border-rose-700 shadow-md ring-2 ring-rose-400/50'
                : isZenFocusMode
                ? 'bg-white/10 border-white/20 text-stone-300 hover:bg-white/20'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-rose-50 dark:hover:bg-rose-950/30'
            }`}
            title={isEraserMode ? 'Switch to Calligraphy Brush (B)' : 'Eraser Tool — Fix single strokes locally (E)'}
          >
            <Eraser className="w-4 h-4 text-rose-500" />
            <span className="hidden sm:inline">消しゴム</span>
          </button>

          {/* 1. Floating Dock Toggle Button */}
          <button
            onClick={() => setShowFloatingDock((v) => !v)}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              showFloatingDock
                ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-500 text-amber-900 dark:text-amber-200'
                : isZenFocusMode
                ? 'bg-white/10 border-white/20 text-stone-400'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-gray-500'
            }`}
            title="Toggle Floating Brush Dock (浮動筆置き)"
          >
            <PenTool className="w-4 h-4" />
          </button>

          {/* Save to Portfolio / Gallery */}
          <button
            onClick={handleSaveToGallery}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              isZenFocusMode
                ? 'bg-white/10 border-white/20 text-amber-300 hover:bg-white/20'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-amber-900 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30'
            }`}
            title="Save Artwork to in-app Gallery (作品蔵)"
          >
            <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">蔵に保存</span>
          </button>

          {/* Zoom Controls (Pinch / Zoom for Mobile & Tablets) */}
          <div
            className={`flex items-center rounded-lg border overflow-hidden text-xs ${
              isZenFocusMode
                ? 'bg-white/10 border-white/20 text-white'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            <button
              onClick={() => setCanvasZoom((z) => {
                const nz = Math.max(1, +(z - 0.25).toFixed(2));
                if (nz === 1) setPanOffset({ x: 0, y: 0 });
                return nz;
              })}
              disabled={canvasZoom <= 1}
              className="px-2 py-1.5 hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 transition"
              title="Zoom Out (-)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setCanvasZoom(1);
                setPanOffset({ x: 0, y: 0 });
              }}
              className="px-1.5 py-1 text-[11px] font-mono font-semibold hover:bg-black/10 dark:hover:bg-white/10 transition"
              title="Reset Zoom & Pan (0)"
            >
              {Math.round(canvasZoom * 100)}%
            </button>
            <button
              onClick={() => setCanvasZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              disabled={canvasZoom >= 3}
              className="px-2 py-1.5 hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-30 transition"
              title="Zoom In (+)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Revert / Undo Last Stroke Button */}
          <button
            onClick={handleRevertLastStroke}
            disabled={historyLength === 0}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              historyLength > 0
                ? isZenFocusMode
                  ? 'bg-white/15 border-white/30 text-amber-300 hover:bg-white/25 active:scale-95 shadow-sm'
                  : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-amber-950 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-950/40 hover:border-amber-400 active:scale-95 shadow-sm cursor-pointer'
                : 'bg-gray-100/60 dark:bg-gray-800/40 border-gray-200 dark:border-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed opacity-40'
            }`}
            title={historyLength > 0 ? "Undo Last Stroke (一画戻す) — Ctrl+Z" : "No strokes to revert"}
          >
            <Undo2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span className="hidden sm:inline">Undo</span>
          </button>

          {/* Redo Stroke Button */}
          <button
            onClick={handleRedoStroke}
            disabled={redoLength === 0}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              redoLength > 0
                ? isZenFocusMode
                  ? 'bg-white/15 border-white/30 text-amber-300 hover:bg-white/25 active:scale-95 shadow-sm'
                  : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-amber-950 dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-amber-950/40 hover:border-amber-400 active:scale-95 shadow-sm cursor-pointer'
                : 'bg-gray-100/60 dark:bg-gray-800/40 border-gray-200 dark:border-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed opacity-40'
            }`}
            title={redoLength > 0 ? "Redo Stroke (やり直す) — Ctrl+Y" : "No strokes to redo"}
          >
            <Redo2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span className="hidden sm:inline">Redo</span>
          </button>

          {/* Zen Focus Mode Toggle Button */}
          <button
            onClick={() => setIsZenFocusMode(!isZenFocusMode)}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs font-semibold ${
              isZenFocusMode
                ? 'bg-amber-700 text-white border-amber-600 shadow-md ring-2 ring-amber-400'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-stone-700 dark:text-stone-300 hover:bg-amber-50'
            }`}
            title={isZenFocusMode ? "Exit Zen Mode (Esc)" : "Enter Zen Fullscreen Focus Mode (全画面・集中揮毫)"}
          >
            {isZenFocusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-amber-600" />}
            <span className="hidden md:inline">{isZenFocusMode ? 'Exit Zen' : 'Zen Focus'}</span>
          </button>

          {/* Clear Canvas Button */}
          <button
            onClick={clearCanvas}
            className={`p-2 rounded-lg border transition flex items-center gap-1 text-xs ${
              isZenFocusMode
                ? 'bg-red-950/50 border-red-700/50 text-red-300 hover:bg-red-900/60'
                : 'bg-white/80 dark:bg-gray-800/80 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40'
            }`}
            title="Clear All Strokes (全消去)"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          {/* Export / Share Modal Trigger */}
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="p-2 rounded-lg bg-amber-700 text-white hover:bg-amber-800 transition flex items-center gap-1 text-xs shadow-sm font-semibold"
            title="Export artwork as Traditional Shikishi, Scroll, or Share to Mobile"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 3. Multi-Character Idiom Strip Selector Banner (四字熟語) */}
      {isIdiomMode && (
        <div className="w-full max-w-[650px] mb-3 p-3 rounded-2xl bg-amber-950/85 border border-amber-700/50 text-amber-100 backdrop-blur-md shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs animate-fade-in">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded-lg bg-orange-700 text-white font-serif font-black text-xs shadow-sm">
              四字熟語
            </span>
            <div>
              <span className="font-serif font-bold text-base tracking-widest text-amber-200">
                {selectedIdiom.kanji}
              </span>
              <span className="ml-2 text-stone-300 font-serif text-xs">
                {selectedIdiom.reading.split(' ')[0]} • {selectedIdiom.meaning}
              </span>
            </div>
          </div>
          <select
            value={selectedIdiom.id}
            onChange={(e) => {
              const found = CALLIGRAPHY_IDIOMS.find((i) => i.id === e.target.value);
              if (found) {
                setSelectedIdiom(found);
                clearCanvas();
              }
            }}
            className="bg-black/50 border border-white/20 text-amber-200 rounded-xl px-3 py-1.5 text-xs font-serif focus:ring-2 focus:ring-amber-500"
          >
            {CALLIGRAPHY_IDIOMS.map((item) => (
              <option key={item.id} value={item.id} className="bg-stone-900 text-white">
                {item.kanji} ({item.reading.split(' ')[0]})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Main Calligraphy Interactive Canvas Container — Mounted Tokonoma Frame with Fukurin Gold Bevel Rim */}
      <div
        className={`relative rounded-2xl overflow-hidden tokonoma-canvas-mount fukurin-gold-rim transition-all border-4 select-none touch-none ${
          isSpacePressed
            ? isPanningRef.current ? 'cursor-grabbing' : 'cursor-grab'
            : isEraserMode
            ? 'cursor-cell ring-4 ring-rose-400/40'
            : stampActive
            ? 'cursor-crosshair ring-4 ring-red-500/50'
            : 'cursor-crosshair'
        } ${rhythmBeat ? 'ring-8 ring-amber-500/40 scale-[1.008]' : ''}`}
        style={{
          width: canvasDimensions.width,
          height: canvasDimensions.height,
          borderColor: theme === 'slate' || theme === 'shikkoku' ? '#292524' : '#5c2808'
        }}
      >
        {/* Subtle Inner Gilded Rim (覆輪 Fukurin) */}
        <div className="absolute inset-0 pointer-events-none rounded-[12px] border border-amber-500/35 z-20 shadow-[inset_0_0_12px_rgba(212,175,55,0.12)]" />
        {/* Pan Active Indicator / Reset pill */}
        {(panOffset.x !== 0 || panOffset.y !== 0) && (
          <div className="absolute top-3 left-3 z-30 flex items-center gap-1.5 px-2.5 py-1 bg-stone-900/80 backdrop-blur-md border border-white/20 rounded-full text-[11px] text-stone-200 shadow-md">
            <span>移動中 Panned</span>
            <button
              onClick={() => setPanOffset({ x: 0, y: 0 })}
              className="text-amber-400 font-semibold hover:underline ml-1"
            >
              Reset
            </button>
          </div>
        )}

        {/* Calligraphic Technique Recognition Seal Badge (技法判定) */}
        {techniqueBadge && !isEraserMode && (
          <div className="absolute top-3 right-3 z-30 flex items-center gap-2 px-3 py-1.5 bg-stone-900/90 border border-amber-500/40 backdrop-blur-md rounded-2xl shadow-xl animate-fade-in text-amber-200 pointer-events-none select-none">
            <span className="w-5 h-5 rounded-md bg-amber-800 text-amber-100 flex items-center justify-center font-serif font-black text-[11px] shadow-inner border border-amber-600/50">
              {techniqueBadge.kanji.charAt(0)}
            </span>
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-serif font-bold text-xs text-amber-100">{techniqueBadge.name}</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-serif font-bold">
                  {techniqueBadge.quality}
                </span>
              </div>
              <span className="text-[10px] text-stone-400 font-sans mt-0.5">{techniqueBadge.detail}</span>
            </div>
          </div>
        )}

        {/* Eraser Active Pill */}
        {isEraserMode && (
          <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 px-3 py-1 bg-rose-600/90 backdrop-blur-md rounded-full text-white text-[11px] font-semibold shadow-md pointer-events-none animate-pulse">
            <Eraser className="w-3.5 h-3.5" />
            <span>消しゴムモード • Eraser Active</span>
          </div>
        )}

        <div
          className="relative w-full h-full origin-center transition-transform duration-75"
          style={{ transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${canvasZoom})` }}
        >
          {/* Layer 1: Guide Canvas (Grid + Kanji Background Tracing Guide) */}
          <canvas
            ref={guideCanvasRef}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            className="absolute inset-0 pointer-events-none"
          />

          {/* Layer 2: Main User Ink Painting Canvas */}
          <canvas
            ref={canvasRef}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => setHoverPos(null)}
            onContextMenu={(e) => e.preventDefault()}
            className="absolute inset-0 touch-none"
          />

          {/* Stylus Hover Cursor Preview — shows brush size ring while pen hovers above surface */}
          {hoverPos && (
            <svg
              className="absolute inset-0 pointer-events-none"
              width={canvasDimensions.width}
              height={canvasDimensions.height}
              style={{ overflow: 'visible' }}
            >
              <circle
                cx={hoverPos.x}
                cy={hoverPos.y}
                r={Math.max(4, hoverPos.r)}
                fill="none"
                stroke={isEraserMode ? 'rgba(220,38,38,0.7)' : 'rgba(120,53,15,0.55)'}
                strokeWidth={isEraserMode ? 2 : 1.5}
                strokeDasharray={isEraserMode ? '4 3' : 'none'}
              />
              <circle
                cx={hoverPos.x}
                cy={hoverPos.y}
                r={2}
                fill={isEraserMode ? 'rgba(220,38,38,0.6)' : 'rgba(120,53,15,0.5)'}
              />
            </svg>
          )}

          {/* 4. Layer 2.1: Dynamic Wet Ink Sheen Layer (墨の濡れ色・光沢) */}
          <canvas
            ref={sheenCanvasRef}
            width={canvasDimensions.width}
            height={canvasDimensions.height}
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          />

          {/* 2. Layer 3: Render Hanko Stamps with Custom Shapes & Carving (Authentic Vermilion 印泥 Bleed) */}
          {stamps.map((stamp, i) => (
            <div
              key={i}
              className={`absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center font-bold font-serif select-none hanko-stamp-ink ${
                stamp.shape === 'circle'
                  ? 'w-11 h-11 rounded-full'
                  : stamp.shape === 'gourd'
                  ? 'w-10 h-13 rounded-[45%_45%_48%_48%]'
                  : 'w-11 h-11 rounded-md'
              } ${
                stamp.style === 'shubun'
                  ? 'bg-transparent border-2 border-[#c23616] text-[#c23616]'
                  : 'bg-[#c23616] border-2 border-[#9b2c12] text-white'
              }`}
              style={{ left: stamp.x, top: stamp.y }}
            >
              {stamp.text.length > 2 ? (
                <div className="grid grid-cols-2 gap-0.5 text-[8.5px] leading-tight text-center">
                  <span>{stamp.text[0]}</span>
                  <span>{stamp.text[1]}</span>
                  <span>{stamp.text[2]}</span>
                  <span>{stamp.text[3] || ''}</span>
                </div>
              ) : (
                <span className="text-base">{stamp.text.slice(0, 2)}</span>
              )}
            </div>
          ))}

          {stampActive && (
            <div className="absolute top-3 left-1/2 transform -translate-x-1/2 px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded-full shadow-lg animate-pulse pointer-events-none">
              Tap anywhere on paper to stamp Hanko
            </div>
          )}

          {/* Visual Breathing Ring Indicator for Stroke Rhythm (間) */}
          {isRhythmActive && (
            <div
              className={`absolute inset-3 rounded-xl border-2 pointer-events-none transition-all duration-300 ${
                rhythmBeat ? 'border-amber-500/80 scale-100 opacity-100' : 'border-amber-500/20 scale-95 opacity-40'
              }`}
            />
          )}

        </div>

        {/* 1. Classical Inkstone Floating Dock (硯舟・浮動筆置きパレット) */}
        {showFloatingDock && (
          <div className="absolute z-20 bottom-3 right-3 select-none">
            {isFloatingDockCollapsed ? (
              <button
                onClick={() => setIsFloatingDockCollapsed(false)}
                className="px-3.5 py-2.5 rounded-2xl suzuri-dock text-amber-100 border border-amber-600/40 shadow-2xl flex items-center gap-2.5 text-xs font-semibold hover:border-amber-500/60 transition transform hover:scale-105"
                title="Open Floating Suzuri Inkstone Dock (硯舟)"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-amber-400/60 shadow-inner"
                  style={{ backgroundColor: activeInkColor }}
                />
                <span className="font-serif">{activeBrushSize}px</span>
                <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
              </button>
            ) : (
              <div className="suzuri-dock text-stone-200 rounded-3xl p-3.5 shadow-2xl space-y-3 w-64 max-w-[calc(100vw-32px)] sm:max-w-xs animate-fade-in border border-amber-600/35">
                {/* Header with Traditional Suzuri Inkstone Seal */}
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2 text-xs font-serif font-bold text-amber-200">
                    <span className="w-5 h-5 rounded-md bg-amber-800/80 border border-amber-600/50 flex items-center justify-center text-[10px] text-amber-200 shadow-inner font-serif">
                      硯
                    </span>
                    <span className="tracking-wide">硯舟 • Suzuri Studio Dock</span>
                  </div>
                  <button
                    onClick={() => setIsFloatingDockCollapsed(true)}
                    className="p-1 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-white/10 transition"
                    title="Minimize Dock"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Quick Undo / Redo / Stamp / Hanko Studio */}
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    onClick={handleRevertLastStroke}
                    disabled={historyLength === 0}
                    className="flex-1 min-h-[44px] px-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo2 className="w-4 h-4 text-amber-400" />
                    <span>Undo</span>
                  </button>
                  <button
                    onClick={handleRedoStroke}
                    disabled={redoLength === 0}
                    className="flex-1 min-h-[44px] px-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    title="Redo (Ctrl+Y)"
                  >
                    <Redo2 className="w-4 h-4 text-amber-400" />
                    <span>Redo</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsEraserMode(!isEraserMode);
                      setStampActive(false);
                      triggerEraserToggleHaptic();
                    }}
                    className={`min-h-[44px] min-w-[44px] px-2 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
                      isEraserMode
                        ? 'bg-rose-600 text-white border-rose-500 shadow-md ring-2 ring-rose-400'
                        : 'bg-white/10 border-white/15 text-rose-300 hover:bg-white/20'
                    }`}
                    title="Eraser (E)"
                  >
                    <Eraser className="w-4 h-4" />
                    <span className="hidden sm:inline">消し</span>
                  </button>
                  <button
                    onClick={() => setStampActive(!stampActive)}
                    className={`min-h-[44px] min-w-[44px] px-2 rounded-xl border text-xs font-serif font-bold transition flex items-center justify-center gap-1.5 ${
                      stampActive
                        ? 'bg-red-600 text-white border-red-500 shadow-md ring-2 ring-red-400'
                        : 'bg-white/10 border-white/15 text-red-400 hover:bg-white/20'
                    }`}
                    title="Place Stamp"
                  >
                    <Stamp className="w-4 h-4" />
                    <span>印</span>
                  </button>
                  <button
                    onClick={() => setIsHankoStudioOpen(true)}
                    className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-300 transition flex items-center justify-center"
                    title="Open Hanko Seal Studio"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Brush Size Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-stone-300">
                    <span>太さ Size</span>
                    <span className="font-mono text-amber-300">{activeBrushSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="40"
                    value={activeBrushSize}
                    onChange={(e) => setActiveBrushSize(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer h-1.5 bg-white/20 rounded-lg"
                  />
                </div>

                {/* Quick Ink Color Palette Swatches */}
                <div className="space-y-1">
                  <div className="text-[11px] text-stone-300">墨色 Ink</div>
                  <div className="grid grid-cols-4 gap-2">
                    {INK_COLORS.map((ink) => (
                      <button
                        key={ink.id}
                        onClick={() => setActiveInkColor(ink.color)}
                        className={`h-10 rounded-xl border transition transform hover:scale-105 ${
                          activeInkColor === ink.color
                            ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-stone-900 scale-105 border-white'
                            : 'border-white/20 opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: ink.color }}
                        title={ink.name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── Traditional Export & Share Presentation Modal ─── */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-md w-full p-6 border border-amber-900/10 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-amber-700 text-white font-serif font-bold flex items-center justify-center text-lg">
                  軸
                </span>
                <div>
                  <h3 className="font-serif font-bold text-lg text-gray-900 dark:text-gray-100">
                    Export Calligraphy Masterpiece
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Authentic Washi Texture & Traditional Mounts
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Presentation Format Selector */}
            <div>
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-2">
                Choose Presentation Mount (仕立て)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {[
                  {
                    id: 'shikishi',
                    title: '色紙 Shikishi',
                    sub: 'Gold-Trim Board',
                    icon: '📜'
                  },
                  {
                    id: 'kakejiku',
                    title: '掛軸 Scroll',
                    sub: 'Silk Hanging',
                    icon: '🏮'
                  },
                  {
                    id: 'tokonoma',
                    title: '床の間 Room',
                    sub: 'Tatami Alcove',
                    icon: '🏯'
                  },
                  {
                    id: 'framed',
                    title: '額装 Plaque',
                    sub: 'Lacquer Frame',
                    icon: '🖼️'
                  },
                  {
                    id: 'clean',
                    title: '純白 Clean',
                    sub: 'Pure Washi',
                    icon: '📄'
                  }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setExportPresentation(item.id)}
                    className={`p-2.5 rounded-2xl border text-left flex flex-col items-center text-center transition ${
                      exportPresentation === item.id
                        ? 'border-amber-600 bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-500'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:border-amber-300'
                    }`}
                  >
                    <span className="text-xl mb-0.5">{item.icon}</span>
                    <span className="text-[11px] font-bold text-gray-900 dark:text-gray-100 leading-tight">{item.title}</span>
                    <span className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">{item.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Traditional Date Colophon Inscription */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDate}
                    onChange={(e) => setIncludeDate(e.target.checked)}
                    className="accent-amber-700 w-3.5 h-3.5 rounded"
                  />
                  <Calendar className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>Traditional Date Colophon (落款添書)</span>
                </label>
                <span className="text-[10px] text-gray-500 font-serif">Vertical Inscription</span>
              </div>
              {includeDate && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={dateInscription}
                    onChange={(e) => setDateInscription(e.target.value)}
                    placeholder={getTraditionalJapaneseDate()}
                    className="flex-1 px-3 py-1.5 rounded-xl text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-serif"
                  />
                  <button
                    onClick={() => setDateInscription(getTraditionalJapaneseDate())}
                    className="px-2.5 py-1.5 text-[10px] bg-amber-100 dark:bg-gray-700 hover:bg-amber-200 text-amber-900 dark:text-amber-200 rounded-lg font-serif transition"
                    title="Reset to Imperial Reiwa season date"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>

            {/* Hanko Signature Name input in Export Modal */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Stamp className="w-3.5 h-3.5 text-red-600" />
                  <span>Hanko Artist Seal (落款印・雅号)</span>
                </label>
                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-serif">
                  Auto-saved
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={activeHankoName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setActiveHankoName(val);
                    setStoredHankoName(val);
                  }}
                  placeholder="雅号"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-serif font-bold tracking-wider"
                />
                <div
                  className="w-8 h-8 bg-red-600 border border-red-700 rounded-md text-white font-serif font-bold text-xs flex items-center justify-center shadow-md select-none shrink-0"
                  title="Seal Preview"
                >
                  {(activeHankoName || '雅号').slice(0, 2)}
                </div>
              </div>
            </div>

            {/* Export Details Preview Badge */}
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-gray-900/60 border border-amber-900/10 text-xs text-gray-700 dark:text-gray-300 space-y-1">
              <div className="flex justify-between">
                <span className="text-gray-500">Character:</span>
                <span className="font-serif font-bold text-amber-900 dark:text-amber-200">{targetKanji?.kanji || '漢字'} ({targetKanji?.meaning || ''})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Calligraphy Style:</span>
                <span className="font-semibold">{styleId === 'gyosho' ? '行書 Gyōsho' : (styleId === 'sosho' ? '草書 Sōsho' : '楷書 Kaisho')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Hanko Seal (印):</span>
                <span className="font-serif font-bold text-red-600 dark:text-red-400">「{activeHankoName || '雅号'}」</span>
              </div>
              {includeDate && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Date Inscription:</span>
                  <span className="font-serif font-medium text-amber-900 dark:text-amber-200">{dateInscription}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Texture:</span>
                <span className="font-semibold">Simulated Mulberry Washi Fibers & Bleed</span>
              </div>
            </div>

            {/* ─── File Format Selector ─── */}
            <div>
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-2">
                File Format (出力形式)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'png', label: 'PNG', sub: 'Lossless' },
                  { id: 'jpg', label: 'JPG', sub: 'Smaller file' },
                  { id: 'pdf', label: 'PDF', sub: 'Print-ready' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setExportFormat(f.id)}
                    className={`py-2 rounded-xl border text-center transition ${
                      exportFormat === f.id
                        ? 'border-amber-600 bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-500 text-amber-900 dark:text-amber-200'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:border-amber-300 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <div className="text-sm font-black tracking-wide">{f.label}</div>
                    <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">{f.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* ─── Resolution Selector ─── */}
            <div>
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-2">
                Print Resolution (解像度)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'standard', label: 'Standard', sub: '1× — fast', badge: '' },
                  { id: 'hd',       label: 'HD',       sub: '2× — crisp', badge: '✦' },
                  { id: 'print4k',  label: '4K Print',  sub: '3.5× · 300 DPI', badge: '★' },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setExportResolution(r.id)}
                    className={`py-2 rounded-xl border text-center transition relative ${
                      exportResolution === r.id
                        ? 'border-amber-600 bg-amber-50/80 dark:bg-amber-950/40 ring-2 ring-amber-500 text-amber-900 dark:text-amber-200'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 hover:border-amber-300 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {r.badge && (
                      <span className="absolute -top-1.5 -right-1 text-[9px] bg-amber-500 text-white rounded-full px-1 font-bold leading-tight">
                        {r.badge}
                      </span>
                    )}
                    <div className="text-xs font-bold">{r.label}</div>
                    <div className="text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">{r.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => handleExecuteExport('download')}
                disabled={!!exportingState}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-600 hover:to-amber-800 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{exportingState === 'saving' ? 'Rendering...' : `Download ${exportFormat.toUpperCase()}`}</span>
              </button>

              <button
                onClick={() => handleExecuteExport('share')}
                disabled={!!exportingState}
                className="py-3 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-amber-950 dark:text-amber-100 font-bold text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                title="Share directly via Android / Mobile Share Sheet"
              >
                <Share2 className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="hidden xs:inline">{exportingState === 'sharing' ? 'Sharing...' : 'Share'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Hanko Seal Studio Customization Modal */}
      <HankoStudioModal
        isOpen={isHankoStudioOpen}
        onClose={() => setIsHankoStudioOpen(false)}
        onSave={(newConfig) => {
          setHankoConfig(newConfig);
          setActiveHankoName(newConfig.name);
        }}
      />

      {/* 6. Kanji Etymology & Lore Slide-Over Drawer */}
      <EtymologyDrawer
        isOpen={isEtymologyOpen}
        onClose={() => setIsEtymologyOpen(false)}
        targetKanji={targetKanji}
      />

      {/* 7. Kanji Vocabulary & Spoken Readings Slide-Over Drawer */}
      <VocabDrawer
        isOpen={isVocabOpen}
        onClose={() => setIsVocabOpen(false)}
        targetKanji={targetKanji}
      />
    </div>
  );
}
