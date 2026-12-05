import React, { useState } from 'react';
import { createCustomKanji, JLPT_LEVELS } from '../data/kanjiData';
import { Plus, Sparkles, X, Check } from 'lucide-react';

export default function AddKanjiModal({ isOpen, onClose, onAddKanji }) {
  const [kanjiChar, setKanjiChar] = useState('');
  const [meaning, setMeaning] = useState('');
  const [onyomi, setOnyomi] = useState('');
  const [kunyomi, setKunyomi] = useState('');
  const [level, setLevel] = useState('N5');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!kanjiChar.trim()) {
      setError('Please enter a Japanese Kanji character!');
      return;
    }

    const newKanji = createCustomKanji(
      kanjiChar.trim(),
      level,
      meaning.trim() || 'Custom Kanji',
      onyomi.trim() || '',
      kunyomi.trim() || ''
    );

    onAddKanji(newKanji);
    setKanjiChar('');
    setMeaning('');
    setOnyomi('');
    setKunyomi('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-fade-in">
      <div className="bg-amber-50 dark:bg-gray-900 rounded-3xl p-4 sm:p-6 max-w-md w-full border-2 border-amber-900/20 shadow-2xl space-y-4 sm:space-y-5 relative max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-900/10 dark:border-gray-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-700 text-white">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-serif text-amber-950 dark:text-amber-100">
                Add Any Kanji Character
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Type any Japanese character (Joyo, JLPT, Outliers, Jinmeiyo)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 text-gray-700 dark:text-gray-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <div className="p-2.5 rounded-xl bg-red-100 text-red-700 font-medium text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="font-bold text-gray-800 dark:text-gray-200 block mb-1">
              Kanji Character <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              maxLength={2}
              placeholder="e.g. 語, 漢, 桜, 薔, 鶴, 鬱..."
              value={kanjiChar}
              onChange={(e) => {
                setKanjiChar(e.target.value);
                setError('');
              }}
              className="w-full px-4 py-3 rounded-2xl text-2xl font-serif text-center font-bold border border-amber-900/20 bg-white dark:bg-gray-800 text-amber-950 dark:text-amber-100 focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                JLPT Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                {JLPT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                English Meaning
              </label>
              <input
                type="text"
                placeholder="e.g. Language, Cherry..."
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                Onyomi (音読み - Katakana)
              </label>
              <input
                type="text"
                placeholder="e.g. ゴ, カン"
                value={onyomi}
                onChange={(e) => setOnyomi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div>
              <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                Kunyomi (訓読み - Hiragana)
              </label>
              <input
                type="text"
                placeholder="e.g. かたる, さくら"
                value={kunyomi}
                onChange={(e) => setKunyomi(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-200 dark:bg-gray-800 font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-amber-700 text-white font-bold hover:bg-amber-800 transition shadow-md flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Add to Library
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
