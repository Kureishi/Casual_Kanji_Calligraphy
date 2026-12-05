import React, { useState } from 'react';
import CalligraphyCanvas from './CalligraphyCanvas';
import { EIJI_HAPPO_PRINCIPLES } from '../data/eijiHappoData';
import { INK_COLORS } from '../data/kanjiData';
import { Sparkles, ChevronLeft, ChevronRight, BookOpen, Compass, Award } from 'lucide-react';

export default function EijiHappoMode({ activeTheme }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentPrinciple = EIJI_HAPPO_PRINCIPLES[currentIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % EIJI_HAPPO_PRINCIPLES.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + EIJI_HAPPO_PRINCIPLES.length) % EIJI_HAPPO_PRINCIPLES.length);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-stone-900 to-amber-950 border border-amber-700/40 rounded-3xl p-6 text-amber-100 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-6 opacity-10 pointer-events-none select-none text-9xl font-serif font-black text-amber-400">
          永
        </div>
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-700 text-white font-serif font-bold text-xs shadow-sm">
              永字八法 • Eiji Happō
            </span>
            <span className="text-xs text-amber-300/80 font-mono">
              The Eight Classical Principles of Calligraphy
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100 tracking-wide">
            Master the Foundation of All Kanji
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed font-sans">
            Ancient masters observed that the character <strong className="text-amber-300 font-serif">永 (Eternity)</strong> encapsulates all eight fundamental brush movements in East Asian calligraphy. Master these individual strokes to write every single one of the 13,000+ kanji with authentic bone, flesh, and spirit.
          </p>
        </div>

        {/* 9-Step Horizontal Navigation Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {EIJI_HAPPO_PRINCIPLES.map((item, idx) => {
            const isSelected = idx === currentIndex;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentIndex(idx)}
                className={`flex-shrink-0 px-3 py-2 rounded-2xl border transition-all flex items-center gap-2 text-xs font-serif ${
                  isSelected
                    ? 'bg-amber-600 text-white border-amber-400 shadow-lg scale-105 ring-2 ring-amber-400/50'
                    : 'bg-white/10 text-stone-300 border-white/15 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span className="w-6 h-6 rounded-lg bg-black/40 flex items-center justify-center font-bold text-sm text-amber-200">
                  {item.principle}
                </span>
                <div className="text-left">
                  <div className="font-bold leading-none">{item.name.split(' ')[0]}</div>
                  <div className="text-[10px] opacity-75">{item.reading.split(' ')[0]}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Classical Principle Guide & Metaphor (4 cols) */}
        <div className="lg:col-span-4 space-y-4 order-2 lg:order-1">
          <div className="washi-panel rounded-3xl p-5 shadow-xl space-y-4">
            {/* Header info */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-800 text-amber-100 flex items-center justify-center text-3xl font-serif font-black shadow-inner border border-amber-600">
                  {currentPrinciple.principle}
                </div>
                <div>
                  <div className="text-[11px] font-mono text-amber-700 dark:text-amber-400 font-bold">
                    Principle {currentPrinciple.number} of 8
                  </div>
                  <h3 className="text-lg font-serif font-bold text-gray-900 dark:text-gray-100">
                    {currentPrinciple.name}
                  </h3>
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-serif">
                    {currentPrinciple.reading}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrev}
                  className="p-1.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-amber-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 transition"
                  title="Previous Principle"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-amber-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 transition"
                  title="Next Principle"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Classical Metaphor */}
            <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-amber-900 dark:text-amber-200">
                <BookOpen className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>古来の筆意 • Ancient Brush Metaphor</span>
              </div>
              <p className="text-xs italic text-amber-950 dark:text-amber-200/90 font-serif leading-relaxed">
                "{currentPrinciple.metaphor}"
              </p>
            </div>

            {/* Three-Phase Hand Movement (三過折) */}
            <div className="space-y-2">
              <div className="text-xs font-serif font-bold text-gray-900 dark:text-gray-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>三過折の筆運び • Three-Stage Brush Dynamics</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700/60">
                  <span className="font-serif font-bold text-amber-800 dark:text-amber-300 mr-1.5">
                    1. 起筆 (Kihitsu — Entry):
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">{currentPrinciple.phases.kihitsu}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700/60">
                  <span className="font-serif font-bold text-amber-800 dark:text-amber-300 mr-1.5">
                    2. 送筆 (Sōhitsu — Transit):
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">{currentPrinciple.phases.sohitsu}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700/60">
                  <span className="font-serif font-bold text-amber-800 dark:text-amber-300 mr-1.5">
                    3. 終筆 (Shūhitsu — Release):
                  </span>
                  <span className="text-gray-700 dark:text-gray-300">{currentPrinciple.phases.shuhitsu}</span>
                </div>
              </div>
            </div>

            {/* Stylus & Tablet Tip */}
            <div className="p-3 rounded-2xl bg-stone-100 dark:bg-gray-900/80 border border-stone-200 dark:border-gray-700 space-y-1 text-xs">
              <div className="flex items-center gap-1 font-bold text-stone-800 dark:text-stone-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Stylus & Tablet Execution Tip</span>
              </div>
              <p className="text-gray-600 dark:text-gray-400 leading-normal">
                {currentPrinciple.stylusTip}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Practice Canvas (8 cols) */}
        <div className="lg:col-span-8 flex flex-col items-center order-1 lg:order-2 w-full">
          <CalligraphyCanvas
            key={currentPrinciple.id}
            targetKanji={currentPrinciple.targetKanji}
            theme={activeTheme}
            mode="practice"
            styleId="kaisho"
            brushTypeId="futofude"
            gridType="mizi"
            showWatermark={true}
            showCornerSample={true}
          />
        </div>
      </div>
    </div>
  );
}

