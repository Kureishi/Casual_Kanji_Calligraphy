import React from 'react';
import { getKanjiEtymology } from '../data/etymologyData';
import { BookOpen, X, Sparkles, Compass, History } from 'lucide-react';

export default function EtymologyDrawer({ isOpen, onClose, targetKanji }) {
  if (!isOpen || !targetKanji) return null;

  const etymology = getKanjiEtymology(
    targetKanji.kanji,
    targetKanji.meaning,
    targetKanji.onyomi,
    targetKanji.kunyomi,
    targetKanji.strokes
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end animate-fade-in select-none"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-md bg-[#191512] text-stone-200 h-full overflow-y-auto border-l border-amber-900/30 shadow-2xl p-4 sm:p-6 flex flex-col justify-between space-y-4 sm:space-y-6 animate-slide-left">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-amber-800 text-white font-serif font-black flex items-center justify-center text-xl shadow-md border border-amber-600/40">
                源
              </span>
              <div>
                <h3 className="font-serif font-bold text-base text-amber-100">
                  字源 • Kanji Etymology & Lore
                </h3>
                <p className="text-[11px] text-amber-400/80">
                  Ancient origins, Oracle bones & brush wisdom
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Central Hero Character Display */}
          <div className="p-6 rounded-3xl bg-gradient-to-b from-[#251f1a] to-[#1a1613] border border-amber-900/30 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            <div className="text-8xl font-serif font-black text-amber-200 drop-shadow-md mb-2">
              {targetKanji.kanji}
            </div>
            <div className="text-lg font-serif font-bold text-amber-100">
              {targetKanji.meaning}
            </div>
            <div className="text-xs text-amber-400/80 font-serif mt-1">
              {targetKanji.onyomi !== '—' ? targetKanji.onyomi : ''} {targetKanji.kunyomi !== '—' ? `• ${targetKanji.kunyomi}` : ''}
            </div>
            <div className="mt-2 text-[10px] px-3 py-1 bg-amber-950/60 text-amber-300 rounded-full border border-amber-800/40 font-mono">
              JLPT {targetKanji.jlpt} • {targetKanji.strokes} 画 (Strokes)
            </div>
          </div>

          {/* Radical & Semantic Root */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>部首 (Radical Semantic Classifier)</span>
            </div>
            <div className="text-sm font-serif font-bold text-stone-100">
              {etymology.radical}
            </div>
            <p className="text-xs text-stone-300/80">
              {etymology.radicalMeaning}
            </p>
          </div>

          {/* Ancient Evolution Timeline */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span>Historical Script Evolution (書体の変遷)</span>
            </div>
            <div className="text-xs font-serif text-amber-200/90 font-medium">
              {etymology.evolution}
            </div>
            <p className="text-xs text-stone-300/80 leading-relaxed">
              {etymology.ancientShape}
            </p>
          </div>

          {/* Ideogram Meaning Origin */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Original Meaning & Symbolism (字義の起源)</span>
            </div>
            <p className="text-xs text-stone-300/90 leading-relaxed font-serif">
              {etymology.meaningOrigin}
            </p>
          </div>

          {/* Master Calligrapher’s Wisdom (書話) */}
          <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-800/30 space-y-2">
            <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Calligraphic Brush Wisdom (揮毫の極意)</span>
            </div>
            <p className="text-xs text-amber-100/90 leading-relaxed italic font-serif">
              "{etymology.brushWisdom}"
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-2xl bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs transition shadow-lg font-serif"
          >
            習字に戻る (Return to Studio)
          </button>
        </div>
      </div>
    </div>
  );
}

