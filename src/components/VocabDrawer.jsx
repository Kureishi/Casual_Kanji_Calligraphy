import React, { useState } from 'react';
import { Volume2, X, BookA, Sparkles, Languages } from 'lucide-react';
import { speakKanji } from '../utils/soundEngine';
import { parseReadings } from '../data/kanjiData';

export default function VocabDrawer({ isOpen, onClose, targetKanji }) {
  const [playingWord, setPlayingWord] = useState(null);

  if (!isOpen || !targetKanji) return null;

  const handleSpeak = (text, key) => {
    speakKanji(text);
    if (key) {
      setPlayingWord(key);
      setTimeout(() => setPlayingWord(null), 1200);
    }
  };

  const onyomiList = parseReadings(targetKanji.onyomi);
  const kunyomiList = parseReadings(targetKanji.kunyomi);
  const examples = targetKanji.examples || [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end animate-fade-in select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#191512] text-stone-200 h-full overflow-y-auto border-l border-amber-900/30 shadow-2xl p-4 sm:p-6 flex flex-col justify-between space-y-4 sm:space-y-6 animate-slide-left">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-orange-800 text-white font-serif font-black flex items-center justify-center text-xl shadow-md border border-orange-600/40">
                語
              </span>
              <div>
                <h3 className="font-serif font-bold text-base text-amber-100 flex items-center gap-1.5">
                  語彙 • Vocabulary & Readings
                </h3>
                <p className="text-[11px] text-amber-400/80">
                  Readings, furigana & native spoken pronunciation
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition"
              title="Close Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Central Hero Character Display */}
          <div className="p-5 rounded-3xl bg-gradient-to-b from-[#251f1a] to-[#1a1613] border border-amber-900/30 flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-amber-950/70 border border-amber-800/40 flex items-center justify-center text-5xl font-serif font-black text-amber-200 shadow-md">
                {targetKanji.kanji}
              </div>
              <div className="space-y-1">
                <div className="text-xl font-serif font-bold text-amber-100">
                  {targetKanji.meaning}
                </div>
                <div className="flex items-center gap-2 text-xs text-amber-400/80 font-mono">
                  <span className="px-2 py-0.5 rounded-full bg-amber-900/50 border border-amber-700/40">
                    JLPT {targetKanji.jlpt}
                  </span>
                  <span>{targetKanji.strokes} 画 (Strokes)</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => handleSpeak(targetKanji.kanji, 'hero')}
              className={`p-3 rounded-2xl border transition shadow-md flex items-center gap-1.5 ${
                playingWord === 'hero'
                  ? 'bg-amber-600 text-white border-amber-500 scale-105 ring-2 ring-amber-400'
                  : 'bg-white/10 border-white/15 text-amber-300 hover:bg-white/20'
              }`}
              title="Listen to Japanese pronunciation"
            >
              <Volume2 className="w-5 h-5" />
              <span className="text-xs font-bold">Listen</span>
            </button>
          </div>

          {/* Readings Section: Onyomi & Kunyomi */}
          <div className="grid grid-cols-2 gap-3">
            {/* Onyomi */}
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <span>音読み (Onyomi)</span>
                </span>
                {onyomiList.length > 0 && (
                  <button
                    onClick={() => handleSpeak(targetKanji.onyomi, 'onyomi-all')}
                    className="p-1 rounded-lg text-stone-400 hover:text-amber-300 hover:bg-white/10 transition"
                    title="Pronounce Onyomi"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {onyomiList.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => handleSpeak(r, `on-${i}`)}
                    className={`px-2.5 py-1 rounded-xl font-mono text-xs font-semibold border flex items-center gap-1 transition ${
                      playingWord === `on-${i}`
                        ? 'bg-amber-600 text-white border-amber-500 shadow-sm'
                        : 'bg-amber-950/40 border-amber-900/40 text-amber-200 hover:bg-amber-900/60'
                    }`}
                    title={`Listen: ${r}`}
                  >
                    <Volume2 className="w-2.5 h-2.5 text-amber-400" />
                    <span>{r}</span>
                  </button>
                ))}
                {onyomiList.length === 0 && (
                  <span className="text-xs text-stone-500 italic">—</span>
                )}
              </div>
            </div>

            {/* Kunyomi */}
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                  <span>訓読み (Kunyomi)</span>
                </span>
                {kunyomiList.length > 0 && (
                  <button
                    onClick={() => handleSpeak(targetKanji.kunyomi, 'kunyomi-all')}
                    className="p-1 rounded-lg text-stone-400 hover:text-emerald-300 hover:bg-white/10 transition"
                    title="Pronounce Kunyomi"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {kunyomiList.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => handleSpeak(r, `kun-${i}`)}
                    className={`px-2.5 py-1 rounded-xl font-mono text-xs font-semibold border flex items-center gap-1 transition ${
                      playingWord === `kun-${i}`
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : 'bg-emerald-950/30 border-emerald-900/40 text-emerald-200 hover:bg-emerald-900/60'
                    }`}
                    title={`Listen: ${r}`}
                  >
                    <Volume2 className="w-2.5 h-2.5 text-emerald-400" />
                    <span>{r}</span>
                  </button>
                ))}
                {kunyomiList.length === 0 && (
                  <span className="text-xs text-stone-500 italic">—</span>
                )}
              </div>
            </div>
          </div>

          {/* Vocabulary Example Words */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookA className="w-4 h-4 text-orange-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Vocabulary Example Words (熟語・単語)
                </h4>
              </div>
              <span className="text-[10px] text-stone-400 font-mono">
                {examples.length} entries
              </span>
            </div>

            <div className="space-y-2">
              {examples.map((ex, idx) => (
                <div
                  key={idx}
                  onClick={() => handleSpeak(ex.word || ex.reading, `ex-${idx}`)}
                  className={`p-3.5 rounded-2xl border transition flex items-center justify-between cursor-pointer group ${
                    playingWord === `ex-${idx}`
                      ? 'bg-amber-900/40 border-amber-500/80 ring-2 ring-amber-500/30'
                      : 'bg-white/5 border-white/10 hover:border-amber-500/50 hover:bg-white/10'
                  }`}
                  title={`Click to listen pronunciation of ${ex.word}`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition shrink-0 ${
                        playingWord === `ex-${idx}`
                          ? 'bg-amber-600 text-white'
                          : 'bg-amber-950/60 text-amber-300 group-hover:bg-amber-600 group-hover:text-white'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-serif font-bold text-amber-100 group-hover:text-amber-300 transition">
                          {ex.word}
                        </span>
                        <span className="text-xs font-mono text-amber-400/90">
                          【{ex.reading}】
                        </span>
                      </div>
                      <div className="text-xs text-stone-300 mt-0.5">
                        {ex.meaning}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-stone-400 group-hover:text-amber-300 flex items-center gap-1 shrink-0 transition">
                    <span>Listen</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Guidance */}
        <div className="pt-4 border-t border-white/10 text-center text-xs text-stone-400">
          <span>Tap any word or reading to hear native Japanese speech</span>
        </div>
      </div>
    </div>
  );
}

