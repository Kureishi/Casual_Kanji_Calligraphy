import React, { useState, useEffect } from 'react';
import CalligraphyCanvas from './CalligraphyCanvas';
import { THEMES, INK_COLORS, CALLIGRAPHY_STYLES, BRUSH_TYPES } from '../data/kanjiData';
import { Search, Palette, Eye, Grid, Sparkles, Feather, Plus, PenTool } from 'lucide-react';
import {
  getStoredHankoName,
  setStoredHankoName,
  subscribeHankoName,
  getStoredHankoConfig,
  subscribeHankoConfig
} from '../utils/hankoStorage';

export default function CasualMode({ kanjiList = [], activeTheme, setActiveTheme, onOpenAddModal }) {
  const [selectedKanji, setSelectedKanji] = useState(kanjiList[0] || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [displayLimit, setDisplayLimit] = useState(80);

  // Drawing settings
  const [selectedStyle, setSelectedStyle] = useState('kaisho'); // 'kaisho' | 'gyosho' | 'sosho'
  const [selectedBrushType, setSelectedBrushType] = useState('futofude'); // 'futofude' | 'mensofude' | 'reishofude'
  const [inkColor, setInkColor] = useState(INK_COLORS[0].color);
  const [brushSize, setBrushSize] = useState(18);
  const [inkWetness, setInkWetness] = useState(0.5);
  const [showWatermark, setShowWatermark] = useState(true); // Kanji in background
  const [showCornerSample, setShowCornerSample] = useState(true);
  const [gridType, setGridType] = useState('9box');
  const [stampName, setStampName] = useState(() => getStoredHankoName());
  const [hankoConfig, setHankoConfig] = useState(() => getStoredHankoConfig());

  // Keep Hanko stamp name & style synced across components & tabs
  useEffect(() => {
    return subscribeHankoConfig((newConfig) => {
      setHankoConfig(newConfig);
      setStampName(newConfig.name);
    });
  }, []);

  const handleStampNameChange = (e) => {
    const val = e.target.value;
    setStampName(val);
    setStoredHankoName(val);
  };

  // Filter Kanji efficiently
  const queryLower = searchQuery.trim().toLowerCase();
  const filteredKanji = kanjiList.filter((k) => {
    const matchesCategory =
      selectedCategory === 'All' || k.jlpt === selectedCategory;
    if (!matchesCategory) return false;

    if (!queryLower) return true;

    return (
      k.kanji.includes(queryLower) ||
      k.meaning.toLowerCase().includes(queryLower) ||
      k.onyomi.toLowerCase().includes(queryLower) ||
      k.kunyomi.toLowerCase().includes(queryLower) ||
      String(k.strokes) === queryLower
    );
  });

  const visibleKanji = filteredKanji.slice(0, displayLimit);

  return (
    <div className="flex flex-col lg:flex-row items-start gap-4 sm:gap-6 w-full max-w-7xl mx-auto p-2 sm:p-4">
      {/* Left Column: Kanji Picker & Controls Drawer */}
      <div className="w-full lg:w-80 flex flex-col gap-4 order-2 lg:order-1">
        {/* Kanji Selector Box */}
        <div className="washi-panel rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-amber-900/10 dark:border-amber-500/20">
            <div>
              <h2 className="text-base font-serif font-bold text-amber-950 dark:text-amber-100 flex items-center gap-2">
                <Feather className="w-4 h-4 text-amber-600" /> Kanji Library
              </h2>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                {filteredKanji.length.toLocaleString()} available
              </span>
            </div>
            <button
              onClick={onOpenAddModal}
              className="text-xs font-serif font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
              title="Add Custom Kanji"
            >
              <Plus className="w-3.5 h-3.5" /> Add Any
            </button>
          </div>

          {/* Search bar */}
          <div className="relative mb-3">
            <Search className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
            <input
              type="text"
              placeholder="Search 13,000+ Kanji, meaning, reading..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDisplayLimit(80);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-amber-900/15 dark:border-amber-500/20 washi-panel text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Level Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
            {['All', 'N5', 'N4', 'N3', 'N2', 'N1', 'Outliers'].map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setDisplayLimit(80);
                }}
                className={`px-2.5 py-1 rounded-lg transition font-serif ${
                  selectedCategory === cat
                    ? 'bg-amber-800 text-white font-bold shadow-sm'
                    : 'washi-panel text-stone-600 dark:text-stone-300 hover:text-amber-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Kanji Grid List */}
          <div className="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
            {visibleKanji.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedKanji(item)}
                className={`kanji-card-interactive flex flex-col items-center justify-center p-2 rounded-xl border ${
                  selectedKanji?.id === item.id
                    ? 'bg-gradient-to-br from-amber-800 to-amber-900 text-amber-50 border-amber-500/60 shadow-lg scale-105 ring-2 ring-amber-400/50'
                    : 'washi-panel border-amber-900/10 dark:border-amber-500/20 text-stone-800 dark:text-stone-200'
                }`}
              >
                <span className="text-2xl font-serif font-bold tracking-widest">{item.kanji}</span>
                <span className="text-[10px] opacity-80 mt-0.5 truncate max-w-full font-serif">{item.meaning}</span>
              </button>
            ))}
          </div>

          {filteredKanji.length > displayLimit && (
            <button
              onClick={() => setDisplayLimit((prev) => prev + 100)}
              className="w-full mt-2 py-1.5 text-center text-xs font-serif font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/40 rounded-xl hover:bg-amber-100 transition border border-amber-200 dark:border-amber-800"
            >
              Load More (+100) — Showing {visibleKanji.length} of {filteredKanji.length.toLocaleString()}
            </button>
          )}
        </div>

        {/* Studio Controls Box (Brush, Ink, Background, Grid) */}
        <div className="washi-panel rounded-3xl p-4 sm:p-5 shadow-xl space-y-4">
          <h3 className="text-sm font-serif font-bold text-amber-950 dark:text-amber-100 flex items-center gap-2 pb-2 border-b border-amber-900/10 dark:border-amber-500/20">
            <Palette className="w-4 h-4 text-amber-600" /> Ink & Brush Physics
          </h3>

          {/* Calligraphy Style Selector (Kaisho / Gyosho / Sosho) */}
          <div>
            <label className="text-xs font-serif font-semibold text-stone-700 dark:text-stone-300 mb-1.5 flex items-center justify-between">
              <span>書体 Calligraphy Style</span>
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                {CALLIGRAPHY_STYLES.find(s => s.id === selectedStyle)?.romaji}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {CALLIGRAPHY_STYLES.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  className={`py-2 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center font-serif ${
                    selectedStyle === style.id
                      ? 'bg-gradient-to-br from-amber-800 to-amber-900 text-white border-amber-500/60 shadow-md font-bold'
                      : 'washi-panel border-amber-900/10 dark:border-amber-500/20 text-stone-800 dark:text-stone-200 hover:border-amber-400'
                  }`}
                  title={style.description}
                >
                  <span className="text-base font-serif font-bold">{style.name}</span>
                  <span className="text-[9px] opacity-80 mt-0.5">{style.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 italic font-serif">
              {CALLIGRAPHY_STYLES.find(s => s.id === selectedStyle)?.description}
            </p>
          </div>

          {/* Brush Type Selector (Futofude / Mensofude / Reishofude) */}
          <div>
            <label className="text-xs font-serif font-semibold text-stone-700 dark:text-stone-300 mb-1.5 flex items-center justify-between">
              <span>筆の型 Brush Type</span>
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono">
                {BRUSH_TYPES.find(b => b.id === selectedBrushType)?.romaji}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {BRUSH_TYPES.map((brush) => (
                <button
                  key={brush.id}
                  onClick={() => setSelectedBrushType(brush.id)}
                  className={`py-1.5 px-1 rounded-xl border text-center transition flex flex-col items-center justify-center font-serif ${
                    selectedBrushType === brush.id
                      ? 'bg-gradient-to-br from-amber-800 to-amber-900 text-white border-amber-500/60 shadow-md font-semibold'
                      : 'washi-panel border-amber-900/10 dark:border-amber-500/20 text-stone-700 dark:text-stone-300 hover:border-amber-400'
                  }`}
                  title={brush.description}
                >
                  <span className="text-xs font-serif font-bold">{brush.name}</span>
                  <span className="text-[9px] opacity-80 mt-0.5 truncate max-w-full">{brush.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <hr className="border-amber-900/10 dark:border-amber-500/20" />

          {/* Ink Color Selector */}
          <div>
            <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 block">
              Ink Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {INK_COLORS.map((ink) => (
                <button
                  key={ink.id}
                  onClick={() => setInkColor(ink.color)}
                  className={`w-7 h-7 rounded-full border-2 transition transform hover:scale-110 ${
                    inkColor === ink.color ? 'ring-2 ring-amber-500 ring-offset-2 scale-110' : 'border-white'
                  }`}
                  style={{ backgroundColor: ink.color }}
                  title={ink.name}
                />
              ))}
            </div>
          </div>

          {/* Brush Size Slider */}
          <div>
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
              <span>Brush Size</span>
              <span>{brushSize}px</span>
            </div>
            <input
              type="range"
              min="6"
              max="40"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-full accent-amber-700 cursor-pointer"
            />
          </div>

          {/* Ink Bleed Slider */}
          <div>
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
              <span>Ink Bleed / Wetness</span>
              <span>{Math.round(inkWetness * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={inkWetness}
              onChange={(e) => setInkWetness(Number(e.target.value))}
              className="w-full accent-amber-700 cursor-pointer"
            />
          </div>

          <hr className="border-gray-200 dark:border-gray-700" />

          {/* Background Canvas Paper Theme */}
          <div>
            <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 block">
              Paper / Canvas Background
            </label>
            <select
              value={activeTheme}
              onChange={(e) => setActiveTheme(e.target.value)}
              className="w-full p-2 rounded-xl text-xs bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-200 focus:ring-2 focus:ring-amber-500"
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Grid Style */}
          <div>
            <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 block">
              Calligraphy Grid
            </label>
            <div className="grid grid-cols-4 gap-1 text-xs">
              {[
                { id: '9box', label: '9-Box' },
                { id: 'cross', label: 'Cross' },
                { id: 'diagonal', label: 'Diagonal' },
                { id: 'none', label: 'Clear' }
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGridType(g.id)}
                  className={`py-1 px-2 rounded-lg border text-center transition ${
                    gridType === g.id
                      ? 'bg-amber-700 text-white border-amber-800 font-semibold'
                      : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-amber-50'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Guides Toggles */}
          <div className="space-y-2 pt-1 text-xs">
            <label className="flex items-center justify-between text-gray-700 dark:text-gray-300 cursor-pointer p-1 rounded-lg hover:bg-amber-50 dark:hover:bg-gray-700/50">
              <span className="flex items-center gap-1.5 font-medium">
                <Eye className="w-3.5 h-3.5 text-amber-600" /> Kanji Background Guide
              </span>
              <input
                type="checkbox"
                checked={showWatermark}
                onChange={(e) => setShowWatermark(e.target.checked)}
                className="accent-amber-700 w-4 h-4 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between text-gray-700 dark:text-gray-300 cursor-pointer p-1 rounded-lg hover:bg-amber-50 dark:hover:bg-gray-700/50">
              <span>Corner Reference Sample</span>
              <input
                type="checkbox"
                checked={showCornerSample}
                onChange={(e) => setShowCornerSample(e.target.checked)}
                className="accent-amber-700 w-4 h-4 rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Hanko Name Input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-serif font-semibold text-stone-700 dark:text-stone-300">
                Hanko Stamp Name / Character (落款印)
              </label>
              <span className="text-[10px] text-amber-700 dark:text-amber-400 font-serif">
                Auto-saved
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={4}
                value={stampName}
                onChange={handleStampNameChange}
                placeholder="雅号"
                className="flex-1 px-3 py-1.5 rounded-xl text-xs border border-amber-900/15 dark:border-amber-500/20 washi-panel text-stone-900 dark:text-stone-100 font-serif font-bold tracking-widest"
              />
              <div
                className={`w-7 h-7 flex items-center justify-center font-serif font-bold text-xs select-none shrink-0 hanko-stamp-ink ${
                  hankoConfig.shape === 'circle'
                    ? 'rounded-full'
                    : hankoConfig.shape === 'gourd'
                    ? 'rounded-[45%_45%_48%_48%]'
                    : 'rounded'
                } ${
                  hankoConfig.style === 'shubun'
                    ? 'bg-transparent border-2 border-[#c23616] text-[#c23616]'
                    : 'bg-[#c23616] border border-[#9b2c12] text-white'
                }`}
                title="Hanko Seal Preview"
              >
                {(stampName || '雅号').slice(0, 2)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Main Canvas */}
      <div className="flex-1 flex flex-col items-center justify-start w-full order-1 lg:order-2">
        <CalligraphyCanvas
          targetKanji={selectedKanji}
          mode="casual"
          theme={activeTheme}
          inkColor={inkColor}
          brushSize={brushSize}
          inkWetness={inkWetness}
          showWatermark={showWatermark}
          onToggleWatermark={() => setShowWatermark(!showWatermark)}
          showCornerSample={showCornerSample}
          gridType={gridType}
          stampName={stampName}
          styleId={selectedStyle}
          brushTypeId={selectedBrushType}
        />
      </div>
    </div>
  );
}
