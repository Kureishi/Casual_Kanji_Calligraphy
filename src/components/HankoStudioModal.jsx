import React, { useState } from 'react';
import { getStoredHankoConfig, setStoredHankoConfig } from '../utils/hankoStorage';
import { triggerHankoStampHaptic } from '../utils/haptics';
import { Stamp, X, Check, Sparkles, RefreshCw } from 'lucide-react';

export default function HankoStudioModal({ isOpen, onClose, onSave }) {
  const [config, setConfig] = useState(() => getStoredHankoConfig());

  if (!isOpen) return null;

  const handleSave = () => {
    const saved = setStoredHankoConfig(config);
    triggerHankoStampHaptic();
    if (onSave) onSave(saved);
    onClose();
  };

  const currentName = config.name || '雅号';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in select-none">
      <div className="bg-[#1c1815] text-stone-200 rounded-3xl border border-amber-900/30 shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-700 text-white font-serif font-black flex items-center justify-center text-lg shadow-md border border-red-500">
              印
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-amber-100">
                Hanko Seal Studio (落款印工房)
              </h3>
              <p className="text-[11px] text-amber-400/70">
                Craft your personalized traditional artist stamp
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

        {/* Live Stamp Visual Preview on Washi Paper */}
        <div className="p-6 rounded-2xl bg-[#fbf7ee] border-2 border-amber-900/20 shadow-inner flex flex-col items-center justify-center relative overflow-hidden">
          {/* Faint washi fiber texture pattern */}
          <div className="text-[11px] font-serif text-stone-500/80 mb-3 uppercase tracking-wider">
            落款押印プレビュー • Stamp Preview
          </div>

          {/* Interactive Hanko Seal Renderer */}
          <div
            className={`transition-all duration-300 flex items-center justify-center shadow-lg relative ${
              config.shape === 'circle'
                ? 'w-20 h-20 rounded-full'
                : config.shape === 'gourd'
                ? 'w-18 h-24 rounded-[45%_45%_48%_48%]'
                : 'w-20 h-20 rounded-xl'
            } ${
              config.style === 'shubun'
                ? 'bg-transparent border-4 border-red-600 text-red-600'
                : 'bg-red-600 border-4 border-red-700 text-white'
            }`}
          >
            {/* Weathered Stone Chips */}
            {config.weathering === 'vintage' && (
              <>
                <span className="absolute top-1 right-2 w-1.5 h-1 bg-amber-100/60 rounded-full" />
                <span className="absolute bottom-2 left-1.5 w-1 h-1.5 bg-amber-100/50 rounded-full" />
              </>
            )}

            <div
              className={`font-serif font-black tracking-wider leading-none text-center ${
                currentName.length > 2 ? 'grid grid-cols-2 gap-1 text-sm' : 'text-2xl'
              }`}
            >
              {currentName.length > 2 ? (
                <>
                  <span>{currentName[0]}</span>
                  <span>{currentName[1]}</span>
                  <span>{currentName[2]}</span>
                  <span>{currentName[3] || ''}</span>
                </>
              ) : (
                <span>{currentName.slice(0, 2)}</span>
              )}
            </div>
          </div>

          <div className="mt-3 text-[10px] text-stone-400 font-serif">
            {config.shape === 'circle' ? '丸印 (Circle)' : config.shape === 'gourd' ? '瓢箪印 (Gourd)' : '角印 (Square)'} • {config.style === 'shubun' ? '朱文 Relief' : '白文 Intaglio'}
          </div>
        </div>

        {/* Seal Inscription Name Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-300 flex items-center justify-between">
            <span>Artist Name / Pseudonym (雅号・落款文字)</span>
            <span className="text-[10px] text-amber-400/80">1–4 Characters</span>
          </label>
          <input
            type="text"
            maxLength={4}
            value={config.name}
            onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="雅号"
            className="w-full px-4 py-2.5 rounded-xl text-sm font-serif font-bold tracking-widest bg-stone-900 border border-white/15 text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {/* Seal Shape Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-300">
            Seal Contour Shape (印影の形状)
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'square', label: '角印', desc: 'Square' },
              { id: 'circle', label: '丸印', desc: 'Circle' },
              { id: 'gourd', label: '瓢箪印', desc: 'Gourd' }
            ].map((shape) => (
              <button
                key={shape.id}
                onClick={() => setConfig((prev) => ({ ...prev, shape: shape.id }))}
                className={`py-2 px-3 rounded-xl border text-center transition ${
                  config.shape === shape.id
                    ? 'bg-amber-700 text-white border-amber-500 font-bold shadow-md'
                    : 'bg-stone-900/80 border-white/10 text-stone-300 hover:bg-white/10'
                }`}
              >
                <div className="text-xs font-serif">{shape.label}</div>
                <div className="text-[10px] opacity-75">{shape.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Carving Style Selector (Hakubun vs Shubun) */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-300">
            Carving Technique (彫刻様式)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'hakubun', label: '白文 (Hakubun)', desc: 'Intaglio: White text on solid red' },
              { id: 'shubun', label: '朱文 (Shubun)', desc: 'Relief: Red text on paper' }
            ].map((style) => (
              <button
                key={style.id}
                onClick={() => setConfig((prev) => ({ ...prev, style: style.id }))}
                className={`py-2 px-3 rounded-xl border text-left transition ${
                  config.style === style.id
                    ? 'bg-amber-700 text-white border-amber-500 font-bold shadow-md'
                    : 'bg-stone-900/80 border-white/10 text-stone-300 hover:bg-white/10'
                }`}
              >
                <div className="text-xs font-serif">{style.label}</div>
                <div className="text-[10px] opacity-75">{style.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Weathering Texture */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-300">
            Stone Texture & Edge (印面の風合い)
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'vintage', label: '古風 Vintage', desc: 'Hand-carved weathered stone' },
              { id: 'clean', label: '清雅 Precision', desc: 'Crisp smooth modern edge' }
            ].map((w) => (
              <button
                key={w.id}
                onClick={() => setConfig((prev) => ({ ...prev, weathering: w.id }))}
                className={`py-2 px-3 rounded-xl border text-left transition ${
                  config.weathering === w.id
                    ? 'bg-amber-700 text-white border-amber-500 font-bold shadow-md'
                    : 'bg-stone-900/80 border-white/10 text-stone-300 hover:bg-white/10'
                }`}
              >
                <div className="text-xs font-serif">{w.label}</div>
                <div className="text-[10px] opacity-75">{w.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-stone-300 text-xs font-semibold transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-lg"
          >
            <Check className="w-4 h-4" />
            <span>Apply Hanko (印鑑決定)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

