import React, { useState, useEffect, useMemo } from 'react';
import { speakKanji } from '../utils/soundEngine';
import { parseReadings } from '../data/kanjiData';
import { BookOpen, Volume2, Plus, ArrowUpDown } from 'lucide-react';

// Stroke range buckets for the filter
const STROKE_RANGES = [
  { label: 'All', min: 0,  max: Infinity },
  { label: '1–5',  min: 1,  max: 5 },
  { label: '6–10', min: 6,  max: 10 },
  { label: '11–15',min: 11, max: 15 },
  { label: '16+',  min: 16, max: Infinity },
];

const SORT_OPTIONS = [
  { value: 'default',  label: 'Default' },
  { value: 'asc',      label: '↑ Easiest' },
  { value: 'desc',     label: '↓ Hardest' },
];

export default function PracticeMode({ kanjiList = [], activeTheme, onOpenAddModal }) {
  const [selectedKanji, setSelectedKanji] = useState(kanjiList[0] || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [displayLimit, setDisplayLimit] = useState(60);
  const [strokeRange, setStrokeRange] = useState(STROKE_RANGES[0]);
  const [sortOrder, setSortOrder] = useState('default');

  // Filter Kanji by Search, JLPT Category, and stroke range; then sort
  const queryLower = searchQuery.trim().toLowerCase();
  const filteredKanji = useMemo(() => {
    let list = kanjiList.filter((k) => {
      const matchesCategory = selectedCategory === 'All' || k.jlpt === selectedCategory;
      if (!matchesCategory) return false;

      const matchesStrokes = k.strokes >= strokeRange.min && k.strokes <= strokeRange.max;
      if (!matchesStrokes) return false;

      if (!queryLower) return true;
      return (
        k.kanji.includes(queryLower) ||
        k.meaning.toLowerCase().includes(queryLower) ||
        k.onyomi.toLowerCase().includes(queryLower) ||
        k.kunyomi.toLowerCase().includes(queryLower) ||
        String(k.strokes) === queryLower
      );
    });

    if (sortOrder === 'asc')  list = [...list].sort((a, b) => a.strokes - b.strokes);
    if (sortOrder === 'desc') list = [...list].sort((a, b) => b.strokes - a.strokes);
    return list;
  }, [kanjiList, selectedCategory, queryLower, strokeRange, sortOrder]);

  // Ensure a valid kanji is selected when filters change
  useEffect(() => {
    if (filteredKanji.length > 0 && (!selectedKanji || !filteredKanji.some(k => k.id === selectedKanji.id))) {
      setSelectedKanji(filteredKanji[0]);
    }
  }, [selectedCategory, searchQuery, kanjiList, strokeRange, sortOrder]);

  return (
    <div className="w-full max-w-7xl mx-auto p-3 sm:p-6 space-y-6">
      {/* Header with JLPT Level Tabs */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl p-5 border border-amber-900/10 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-serif text-amber-950 dark:text-amber-100 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-amber-600" /> Kanji Study & Stroke Order Guide
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Learn readings, meanings, stroke order sequence, and sample vocabulary words!
          </p>
        </div>

        {/* JLPT Level Filter Tabs (Placed in red box area) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs bg-amber-900/5 dark:bg-gray-900/50 p-1.5 rounded-2xl border border-amber-900/10">
          {['All', 'N5', 'N4', 'N3', 'N2', 'N1', 'Outliers'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl font-bold transition ${
                selectedCategory === cat
                  ? 'bg-amber-700 text-white shadow-md ring-2 ring-amber-500 scale-105'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-amber-100 dark:hover:bg-gray-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Add Button */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder="Search Kanji, furigana, meaning..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-56 px-4 py-2 rounded-xl text-sm border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-900/70 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />

          <button
            onClick={onOpenAddModal}
            className="px-3 py-2 rounded-xl bg-amber-700 text-white font-bold text-xs hover:bg-amber-800 transition shadow-sm whitespace-nowrap flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </div>

      {/* Stroke Filter & Sort Bar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-2xl border border-amber-900/10 shadow-sm text-xs">
        {/* Stroke range pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-gray-500 dark:text-gray-400 font-semibold whitespace-nowrap">筆画 Strokes:</span>
          {STROKE_RANGES.map((range) => (
            <button
              key={range.label}
              onClick={() => { setStrokeRange(range); setDisplayLimit(60); }}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                strokeRange.label === range.label
                  ? 'bg-amber-700 text-white shadow-sm'
                  : 'bg-amber-50 dark:bg-gray-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-gray-600 border border-amber-200 dark:border-gray-600'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-gray-200 dark:bg-gray-600 hidden sm:block" />

        {/* Sort order */}
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSortOrder(opt.value)}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                sortOrder === opt.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 border border-gray-200 dark:border-gray-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <span className="ml-auto text-gray-400 dark:text-gray-500 font-normal">
          {filteredKanji.length.toLocaleString()} kanji
        </span>
      </div>

      {selectedKanji && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Left Column: Kanji List */}
          <div className="washi-panel rounded-3xl p-4 sm:p-5 shadow-xl max-h-80 sm:max-h-96 lg:max-h-[600px] flex flex-col order-2 lg:order-1">
            <h3 className="text-sm font-serif font-bold text-stone-700 dark:text-stone-300 mb-3 flex items-center justify-between pb-2 border-b border-amber-900/10 dark:border-amber-500/20">
              <span>{selectedCategory === 'All' ? 'All Kanji' : selectedCategory} ({filteredKanji.length.toLocaleString()})</span>
              <span className="text-xs text-stone-500 font-mono">
                Showing {Math.min(displayLimit, filteredKanji.length)}
              </span>
            </h3>
            
            {filteredKanji.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 font-serif">
                No Kanji found for "{selectedCategory}". Click "+ Add" to add any character!
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 overflow-y-auto pr-1 flex-1">
                  {filteredKanji.slice(0, displayLimit).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedKanji(item)}
                      className={`kanji-card-interactive p-3 rounded-2xl border flex flex-col items-center justify-center relative ${
                        selectedKanji?.id === item.id
                          ? 'bg-gradient-to-br from-amber-800 to-amber-900 text-amber-50 border-amber-500/60 shadow-lg scale-105 ring-2 ring-amber-400/50'
                          : 'washi-panel border-amber-900/10 dark:border-amber-500/20 text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      {/* Stroke count badge */}
                      <span className={`absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none font-mono ${
                        selectedKanji?.id === item.id
                          ? 'bg-amber-600/80 text-amber-100 border border-amber-400/40'
                          : 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300/40 dark:border-amber-700/40'
                      }`}>
                        {item.strokes}
                      </span>
                      <span className="text-3xl font-serif font-bold tracking-widest">{item.kanji}</span>
                      <span className="text-[10px] mt-1 opacity-80 truncate max-w-full font-serif">{item.meaning}</span>
                    </button>
                  ))}
                </div>

                {filteredKanji.length > displayLimit && (
                  <button
                    onClick={() => setDisplayLimit((prev) => prev + 60)}
                    className="w-full mt-2 py-1.5 text-center text-xs font-serif font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/40 rounded-xl hover:bg-amber-100 transition border border-amber-200 dark:border-amber-800"
                  >
                    Load More (+60) — Showing {Math.min(displayLimit, filteredKanji.length)} of {filteredKanji.length.toLocaleString()}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Detailed Information Card & Audio */}
          <div className="washi-panel rounded-3xl p-4 sm:p-6 shadow-xl flex flex-col justify-between space-y-4 sm:space-y-6 order-1 lg:order-2">
            {/* Main Info Header */}
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 text-xs font-serif font-bold border border-amber-300/40 dark:border-amber-700/40 shadow-sm">
                    JLPT {selectedKanji.jlpt}
                  </span>
                  <h2 className="text-5xl sm:text-6xl md:text-7xl font-serif font-black text-amber-950 dark:text-amber-100 my-2 sm:my-3 tracking-widest">
                    {selectedKanji.kanji}
                  </h2>
                </div>

                <button
                  onClick={() => speakKanji(selectedKanji.kanji)}
                  className="p-2.5 sm:p-3.5 rounded-2xl bg-gradient-to-br from-amber-700 to-amber-850 text-white hover:from-amber-600 hover:to-amber-800 shadow-md transition transform hover:scale-105 flex items-center gap-1.5 text-xs font-serif font-bold border border-amber-500/40 shrink-0"
                  title="Listen Japanese Pronunciation"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Listen</span>
                </button>
              </div>

              <div className="space-y-3 mt-4 text-sm">
                <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-gray-900/50 border border-amber-900/10">
                  <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                    English Meaning
                  </span>
                  <span className="text-base text-gray-800 dark:text-gray-200 font-medium">
                    {selectedKanji.meaning}
                  </span>
                </div>

                <div className="grid grid-cols-1 xs:grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-gray-900/50 border border-amber-900/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                        音読み (Onyomi)
                      </span>
                      {selectedKanji.onyomi && selectedKanji.onyomi !== '—' && (
                        <button
                          onClick={() => speakKanji(selectedKanji.onyomi)}
                          className="p-1 rounded-md text-amber-700 dark:text-amber-400 hover:bg-amber-200/50 dark:hover:bg-gray-800 transition"
                          title="Pronounce all Onyomi"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {parseReadings(selectedKanji.onyomi).map((r, i) => (
                        <button
                          key={i}
                          onClick={() => speakKanji(r)}
                          className="px-2 py-0.5 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 hover:bg-amber-200 text-amber-900 dark:text-amber-200 font-mono text-xs font-semibold border border-amber-200 dark:border-amber-900 flex items-center gap-1 transition group"
                          title={`Click to listen: ${r}`}
                        >
                          <Volume2 className="w-2.5 h-2.5 text-amber-600 opacity-70 group-hover:opacity-100" />
                          <span>{r}</span>
                        </button>
                      ))}
                      {(!selectedKanji.onyomi || selectedKanji.onyomi === '—') && (
                        <span className="text-gray-400 text-xs italic">None</span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-gray-900/50 border border-amber-900/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                        訓読み (Kunyomi)
                      </span>
                      {selectedKanji.kunyomi && selectedKanji.kunyomi !== '—' && (
                        <button
                          onClick={() => speakKanji(selectedKanji.kunyomi)}
                          className="p-1 rounded-md text-amber-700 dark:text-amber-400 hover:bg-amber-200/50 dark:hover:bg-gray-800 transition"
                          title="Pronounce all Kunyomi"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {parseReadings(selectedKanji.kunyomi).map((r, i) => (
                        <button
                          key={i}
                          onClick={() => speakKanji(r)}
                          className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 font-mono text-xs font-semibold border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 transition group"
                          title={`Click to listen: ${r}`}
                        >
                          <Volume2 className="w-2.5 h-2.5 text-emerald-600 opacity-70 group-hover:opacity-100" />
                          <span>{r}</span>
                        </button>
                      ))}
                      {(!selectedKanji.kunyomi || selectedKanji.kunyomi === '—') && (
                        <span className="text-gray-400 text-xs italic">None</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 text-xs text-gray-600 dark:text-gray-400 pt-1">
                  <span>Radical: <strong className="text-gray-800 dark:text-gray-200">{selectedKanji.radicals}</strong></span>
                  <span>•</span>
                  <span>Strokes: <strong className="text-gray-800 dark:text-gray-200">{selectedKanji.strokes}</strong></span>
                </div>
              </div>
            </div>

            {/* Vocabulary Examples Panel */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Example Words & Vocabulary (語彙)</span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-normal">Tap word to listen</span>
                </h4>
                <span className="text-[10px] text-gray-400 font-mono">
                  {selectedKanji.examples?.length || 0} words
                </span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {selectedKanji.examples?.map((ex, idx) => (
                  <div
                    key={idx}
                    onClick={() => speakKanji(ex.word || ex.reading)}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-amber-400 hover:shadow-md transition cursor-pointer group"
                    title={`Click to pronounce: ${ex.word}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-gray-800 text-amber-700 dark:text-amber-300 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition shrink-0">
                        <Volume2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-serif font-bold text-amber-950 dark:text-amber-100 group-hover:text-amber-600">
                            {ex.word}
                          </span>
                          <span className="text-xs text-amber-700 dark:text-amber-400 font-mono">
                            【{ex.reading}】
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-300">
                          {ex.meaning}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-gray-400 group-hover:text-amber-600 flex items-center gap-0.5 shrink-0 transition">
                      <Volume2 className="w-3 h-3" />
                      <span>Audio</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>


        </div>
      )}
    </div>
  );
}
