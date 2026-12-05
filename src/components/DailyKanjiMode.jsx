import React, { useState, useEffect } from 'react';
import CalligraphyCanvas from './CalligraphyCanvas';
import { getDailyKanji, getStreakInfo, markDailyCompleted } from '../utils/dailyKanji';
import { playPassSound, speakKanji } from '../utils/soundEngine';
import { parseReadings } from '../data/kanjiData';
import { getStoredHankoName } from '../utils/hankoStorage';
import { Flame, Calendar, Award, Volume2, Sparkles, CheckCircle2, ChevronRight, Bookmark, BookA } from 'lucide-react';

export default function DailyKanjiMode({ kanjiList = [], activeTheme }) {
  const [dailyKanji, setDailyKanji] = useState(null);
  const [streakInfo, setStreakInfo] = useState(getStreakInfo());
  const [justCompleted, setJustCompleted] = useState(false);

  useEffect(() => {
    if (kanjiList.length > 0) {
      setDailyKanji(getDailyKanji(kanjiList));
    }
  }, [kanjiList]);

  const handleCompleteRitual = () => {
    if (!dailyKanji) return;
    const updated = markDailyCompleted(dailyKanji.kanji);
    setStreakInfo(updated);
    playPassSound();
    setJustCompleted(true);
    setTimeout(() => setJustCompleted(false), 5000);
  };

  if (!dailyKanji) {
    return (
      <div className="flex items-center justify-center p-12 text-gray-500 font-serif">
        Loading today's Kanji ritual...
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-2 sm:p-4 flex flex-col lg:flex-row items-start gap-4 sm:gap-6">
      {/* Left Column: Daily Information & Streak Dashboard */}
      <div className="w-full lg:w-80 flex flex-col gap-4 order-2 lg:order-1">
        {/* Streak & Today Banner */}
        <div className="bg-gradient-to-br from-amber-800 to-amber-950 text-white rounded-3xl p-5 shadow-xl border border-amber-600/40 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 text-8xl font-serif font-black text-white/5 select-none pointer-events-none">
            日
          </div>

          <div className="flex items-center justify-between mb-3">
            <span className="text-xs uppercase tracking-widest font-semibold text-amber-300">
              今日の一字 • Daily Ritual
            </span>
            <span className="text-xs bg-amber-700/80 px-2.5 py-1 rounded-full font-mono text-amber-100 border border-amber-500/30">
              {dailyKanji.dateString}
            </span>
          </div>

          {/* Large Streak Counter */}
          <div className="flex items-baseline gap-2 mb-2">
            <Flame className="w-8 h-8 text-orange-400 animate-pulse" />
            <span className="text-4xl font-extrabold font-serif text-white">
              {streakInfo.currentStreak}
            </span>
            <span className="text-sm text-amber-200 font-medium">Days Streak</span>
          </div>

          <p className="text-xs text-amber-100/80 mb-4">
            Practice one mindful character every day to cultivate patience and fluid stroke control.
          </p>

          {/* Today's Status Badge */}
          {streakInfo.isCompletedToday ? (
            <div className="w-full py-2.5 px-3 bg-emerald-500/20 border border-emerald-400/50 rounded-2xl flex items-center justify-center gap-2 text-emerald-200 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>本日の精進完了 (Completed Today!)</span>
            </div>
          ) : (
            <button
              onClick={handleCompleteRitual}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-amber-950 font-bold rounded-2xl text-xs shadow-lg transition transform hover:scale-105 flex items-center justify-center gap-1.5"
            >
              <Award className="w-4 h-4" />
              <span>精進印を押す (Mark Daily Practice Done)</span>
            </button>
          )}

          {justCompleted && (
            <div className="mt-3 p-2 bg-white/20 backdrop-blur rounded-xl text-center text-xs text-white font-semibold animate-fade-in flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span>Streak Updated! 継続は力なり (Continuity is Power)</span>
            </div>
          )}
        </div>

        {/* Kanji Insight Card */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-3xl p-5 border border-amber-900/10 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-wider font-bold text-gray-500 dark:text-gray-400">
              Kanji Meaning & Essence
            </h3>
            <button
              onClick={() => speakKanji(dailyKanji.kanji)}
              className="p-1.5 rounded-lg bg-amber-100 dark:bg-gray-700 text-amber-900 dark:text-amber-200 hover:bg-amber-200 transition"
              title="Pronounce Kanji"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-gray-900 border border-amber-900/20 flex items-center justify-center text-4xl font-serif font-black text-amber-950 dark:text-amber-100 shadow-inner">
              {dailyKanji.kanji}
            </div>
            <div>
              <div className="text-xl font-bold font-serif text-gray-900 dark:text-gray-100">
                {dailyKanji.meaning}
              </div>
              <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                JLPT {dailyKanji.jlpt} • {dailyKanji.strokes} Strokes
              </div>
            </div>
          </div>

          {dailyKanji.dailyNote && (
            <div className="p-3 bg-amber-50/80 dark:bg-gray-900/50 rounded-2xl border border-amber-900/10 text-xs text-amber-900 dark:text-amber-200 italic">
              "{dailyKanji.dailyNote}"
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-semibold">音読み (On'yomi)</span>
                {dailyKanji.onyomi && dailyKanji.onyomi !== '—' && (
                  <button
                    onClick={() => speakKanji(dailyKanji.onyomi)}
                    className="p-0.5 rounded text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-gray-800 transition"
                    title="Pronounce Onyomi"
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {parseReadings(dailyKanji.onyomi).map((r, i) => (
                  <button
                    key={i}
                    onClick={() => speakKanji(r)}
                    className="px-1.5 py-0.5 rounded-md bg-amber-100/70 dark:bg-amber-950/50 hover:bg-amber-200 text-amber-900 dark:text-amber-200 font-mono text-[11px] font-semibold border border-amber-200 dark:border-amber-800 flex items-center gap-0.5 transition"
                    title={`Listen: ${r}`}
                  >
                    <Volume2 className="w-2 h-2 text-amber-600" />
                    <span>{r}</span>
                  </button>
                ))}
                {(!dailyKanji.onyomi || dailyKanji.onyomi === '—') && (
                  <span className="text-gray-400 italic text-[11px]">—</span>
                )}
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-semibold">訓読み (Kun'yomi)</span>
                {dailyKanji.kunyomi && dailyKanji.kunyomi !== '—' && (
                  <button
                    onClick={() => speakKanji(dailyKanji.kunyomi)}
                    className="p-0.5 rounded text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-gray-800 transition"
                    title="Pronounce Kunyomi"
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {parseReadings(dailyKanji.kunyomi).map((r, i) => (
                  <button
                    key={i}
                    onClick={() => speakKanji(r)}
                    className="px-1.5 py-0.5 rounded-md bg-emerald-100/70 dark:bg-emerald-950/50 hover:bg-emerald-200 text-emerald-900 dark:text-emerald-200 font-mono text-[11px] font-semibold border border-emerald-200 dark:border-emerald-800 flex items-center gap-0.5 transition"
                    title={`Listen: ${r}`}
                  >
                    <Volume2 className="w-2 h-2 text-emerald-600" />
                    <span>{r}</span>
                  </button>
                ))}
                {(!dailyKanji.kunyomi || dailyKanji.kunyomi === '—') && (
                  <span className="text-gray-400 italic text-[11px]">—</span>
                )}
              </div>
            </div>
          </div>

          {/* Daily Vocabulary Snippet */}
          {dailyKanji.examples && dailyKanji.examples.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-gray-200 dark:border-gray-700">
              <span className="text-[10px] uppercase tracking-wider font-bold text-gray-400 flex items-center gap-1">
                <BookA className="w-3 h-3 text-amber-600" />
                <span>Example Vocabulary (語彙)</span>
              </span>
              <div className="space-y-1">
                {dailyKanji.examples.slice(0, 2).map((ex, idx) => (
                  <div
                    key={idx}
                    onClick={() => speakKanji(ex.word || ex.reading)}
                    className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 hover:border-amber-400 transition cursor-pointer group"
                    title={`Listen: ${ex.word}`}
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif font-bold text-xs text-amber-950 dark:text-amber-100 group-hover:text-amber-600">
                        {ex.word}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        【{ex.reading}】
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-600 dark:text-gray-300 truncate max-w-[120px]">
                      {ex.meaning}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Streak History (Past 14 Days) */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-3xl p-5 border border-amber-900/10 shadow-lg">
          <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>習字の記録 (Recent Practice Stamps)</span>
          </h4>

          {streakInfo.history.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400 italic text-center py-2">
              Mark today's kanji complete to begin your journal!
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {streakInfo.history.slice(0, 10).map((h, i) => (
                <div
                  key={i}
                  className="w-10 h-10 rounded-xl bg-red-600/10 border border-red-500/40 flex flex-col items-center justify-center text-red-700 dark:text-red-300 shadow-sm"
                  title={`${h.date}: ${h.kanji}`}
                >
                  <span className="font-serif font-black text-sm">{h.kanji}</span>
                  <span className="text-[8px] opacity-75">{h.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Full Interactive Studio Canvas */}
      <div className="flex-1 flex flex-col items-center justify-start w-full order-1 lg:order-2">
        <CalligraphyCanvas
          targetKanji={dailyKanji}
          mode="casual"
          theme={activeTheme}
          inkColor="#161412"
          brushSize={18}
          inkWetness={0.5}
          showWatermark={true}
          showCornerSample={true}
          gridType="9box"
          stampName={(() => {
            const saved = getStoredHankoName();
            return saved && saved !== '雅号' ? saved : '精進';
          })()}
          styleId="kaisho"
          brushTypeId="futofude"
        />
      </div>
    </div>
  );
}
