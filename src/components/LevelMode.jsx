import React, { useState, useEffect, useMemo } from 'react';
import CalligraphyCanvas from './CalligraphyCanvas';
import { JLPT_LEVELS } from '../data/kanjiData';
import { playPassSound, speakKanji } from '../utils/soundEngine';
import confetti from 'canvas-confetti';
import { Trophy, Star, Clock, Lock, CheckCircle, RotateCcw, ArrowRight, Play, Award, Volume2, Plus, Search, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';

// Stroke range buckets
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

export default function LevelMode({ kanjiList = [], activeTheme, onOpenAddModal }) {
  const [selectedLevel, setSelectedLevel] = useState('N5');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [strokeRange, setStrokeRange] = useState(STROKE_RANGES[0]);
  const [sortOrder, setSortOrder] = useState('default');
  const PAGE_SIZE = 30;

  const [progress, setProgress] = useState(() => {
    const saved = localStorage.getItem('kanji_calligraphy_progress');
    return saved ? JSON.parse(saved) : { n5_1: { passed: true, stars: 3, score: 98 } };
  });

  // Active Challenge modal state
  const [activeKanji, setActiveKanji] = useState(null);
  const [currentStrokeIndex, setCurrentStrokeIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [challengeResult, setChallengeResult] = useState(null); // 'pass' | 'fail' | null
  const [strokeScores, setStrokeScores] = useState([]);
  const [earnedStars, setEarnedStars] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [challengeSession, setChallengeSession] = useState(0);

  // Save progress to local storage
  useEffect(() => {
    localStorage.setItem('kanji_calligraphy_progress', JSON.stringify(progress));
  }, [progress]);

  // Timer countdown logic
  useEffect(() => {
    let timer = null;
    if (isTimerRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            setChallengeResult('fail');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTimerRunning, timeLeft]);

  // Start Kanji Challenge
  const startChallenge = (kanjiItem) => {
    setActiveKanji(kanjiItem);
    setCurrentStrokeIndex(0);
    setTimeLeft(kanjiItem.timeAllowed);
    setIsTimerRunning(true);
    setChallengeResult(null);
    setStrokeScores([]);
    setChallengeSession((prev) => prev + 1);
    speakKanji(kanjiItem.kanji);
  };

  // Close / Reset Challenge
  const closeChallenge = () => {
    setActiveKanji(null);
    setIsTimerRunning(false);
    setChallengeResult(null);
    setEarnedStars(0);
    setFinalScore(0);
  };

  // Stroke completion callback from canvas
  const handleStrokeEvaluated = (evalResult) => {
    if (!isTimerRunning || challengeResult) return;

    if (evalResult.isValid) {
      const nextIndex = currentStrokeIndex + 1;
      const updatedScores = [...strokeScores, evalResult.score];
      setStrokeScores(updatedScores);

      if (nextIndex >= activeKanji.strokes) {
        // CHALLENGE CLEARED / PASSED!
        setIsTimerRunning(false);
        playPassSound();
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });

        // Calculate stars — use functional updater to get latest timeLeft
        setTimeLeft((currentTimeLeft) => {
          const avgScore = updatedScores.reduce((a, b) => a + b, 0) / updatedScores.length;
          const timeBonus = (currentTimeLeft / activeKanji.timeAllowed) * 20;
          const computed = Math.min(100, Math.round(avgScore * 0.8 + timeBonus));

          let stars = 1;
          if (computed >= 85) stars = 3;
          else if (computed >= 70) stars = 2;

          setFinalScore(computed);
          setEarnedStars(stars);
          setChallengeResult('pass');

          setProgress((prev) => ({
            ...prev,
            [activeKanji.id]: {
              passed: true,
              stars: Math.max(stars, prev[activeKanji.id]?.stars || 0),
              score: Math.max(computed, prev[activeKanji.id]?.score || 0)
            }
          }));

          return currentTimeLeft; // keep timeLeft unchanged
        });
      } else {
        setCurrentStrokeIndex(nextIndex);
      }
    }
  };

  // Filter Kanji list
  const queryLower = searchQuery.trim().toLowerCase();
  const filteredLevelList = useMemo(() => {
    let list = kanjiList.filter((k) => k.jlpt === selectedLevel);

    // Stroke range
    list = list.filter((k) => k.strokes >= strokeRange.min && k.strokes <= strokeRange.max);

    // Search query
    if (queryLower) {
      list = list.filter((k) =>
        k.kanji.includes(queryLower) ||
        k.meaning.toLowerCase().includes(queryLower) ||
        k.onyomi.toLowerCase().includes(queryLower) ||
        k.kunyomi.toLowerCase().includes(queryLower) ||
        String(k.strokes) === queryLower
      );
    }

    // Sort
    if (sortOrder === 'asc')  list = [...list].sort((a, b) => a.strokes - b.strokes);
    if (sortOrder === 'desc') list = [...list].sort((a, b) => b.strokes - a.strokes);

    return list;
  }, [kanjiList, selectedLevel, queryLower, strokeRange, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredLevelList.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedKanjiList = filteredLevelList.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Total level stats
  const totalPassed = Object.keys(progress).length;
  const levelPassedCount = kanjiList.filter((k) => k.jlpt === selectedLevel && progress[k.id]?.passed).length;

  return (
    <div className="w-full max-w-6xl mx-auto p-3 sm:p-6 space-y-6">
      {/* Header Level Selector */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl p-5 border border-amber-900/10 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold font-serif text-amber-950 dark:text-amber-100 flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" /> JLPT Kanji Mastery Levels
          </h2>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Draw each Kanji with correct stroke order within the time limit to advance!
          </p>
        </div>

        {/* JLPT Level Tabs */}
        <div className="flex flex-wrap gap-2">
          {JLPT_LEVELS.map((lvl) => (
            <button
              key={lvl}
              onClick={() => {
                setSelectedLevel(lvl);
                setPage(1);
                setSearchQuery('');
              }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${
                selectedLevel === lvl
                  ? 'bg-gradient-to-r from-amber-700 to-amber-900 text-white shadow-md scale-105 ring-2 ring-amber-500'
                  : 'bg-white/60 dark:bg-gray-700/60 text-gray-700 dark:text-gray-200 hover:bg-amber-100'
              }`}
            >
              <span>{lvl}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Level Progress Stats Bar & Search / Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-950/40 rounded-2xl border border-amber-200 dark:border-amber-900 text-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap">
            Level {selectedLevel}: {levelPassedCount} / {filteredLevelList.length.toLocaleString()} Kanji
          </span>
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search in level..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-8 pr-2 py-1.5 rounded-xl border border-amber-900/20 bg-white/80 dark:bg-gray-800 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Pagination Controls */}
        <div className="flex items-center gap-3">
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-amber-900/20 bg-white/80 dark:bg-gray-800 disabled:opacity-40 hover:bg-amber-100"
                title="Previous page"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-gray-600 dark:text-gray-300 font-medium">
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-amber-900/20 bg-white/80 dark:bg-gray-800 disabled:opacity-40 hover:bg-amber-100"
                title="Next page"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            onClick={onOpenAddModal}
            className="font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Add Custom
          </button>
        </div>
      </div>

      {/* Stroke Filter & Sort Bar */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md rounded-2xl border border-amber-900/10 shadow-sm text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-gray-500 dark:text-gray-400 font-semibold whitespace-nowrap">筆画 Strokes:</span>
          {STROKE_RANGES.map((range) => (
            <button
              key={range.label}
              onClick={() => { setStrokeRange(range); setPage(1); }}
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
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => { setSortOrder(opt.value); setPage(1); }}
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
        <span className="ml-auto text-gray-400 dark:text-gray-500">
          {filteredLevelList.length.toLocaleString()} kanji
        </span>
      </div>

      {/* Kanji Challenge Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {pagedKanjiList.map((item, index) => {
          const itemProgress = progress[item.id];
          const isPassed = itemProgress?.passed;
          const stars = itemProgress?.stars || 0;

          // Unlock requirement: previous kanji passed, first items, search active, or outliers
          const isUnlocked = selectedLevel === 'Outliers' || searchQuery.length > 0 || index < 4 || isPassed || progress[pagedKanjiList[index - 1]?.id]?.passed;

          return (
            <div
              key={item.id}
              onClick={() => isUnlocked && startChallenge(item)}
              className={`kanji-card-interactive relative rounded-3xl p-5 flex flex-col items-center justify-between border transition transform cursor-pointer group ${
                isPassed
                  ? 'bg-gradient-to-b from-amber-50/90 to-orange-50/90 dark:from-stone-900 dark:to-amber-950/80 border-amber-500/60 shadow-md hover:scale-105 ring-1 ring-amber-400/40'
                  : isUnlocked
                  ? 'washi-panel border-amber-900/15 dark:border-amber-500/20 shadow-sm hover:border-amber-500 hover:scale-105'
                  : 'bg-stone-200/50 dark:bg-stone-900/40 border-stone-300 dark:border-stone-800 opacity-50 cursor-not-allowed'
              }`}
            >
              {/* Passed Badge or Lock */}
              <div className="absolute top-3 right-3">
                {isPassed ? (
                  <CheckCircle className="w-5 h-5 text-emerald-600 fill-emerald-100 dark:fill-emerald-950" />
                ) : !isUnlocked ? (
                  <Lock className="w-4 h-4 text-stone-400" />
                ) : null}
              </div>

              {/* Stroke count badge — top-left */}
              <div className="absolute top-2.5 left-2.5">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full leading-none border ${
                  isPassed
                    ? 'bg-amber-200/80 dark:bg-amber-900/80 text-amber-950 dark:text-amber-200 border-amber-400/50'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                }`}>
                  {item.strokes}画
                </span>
              </div>

              {/* Character Display */}
              <div className="text-5xl font-serif font-black text-amber-950 dark:text-amber-100 my-3 group-hover:scale-110 transition tracking-widest">
                {item.kanji}
              </div>

              {/* Kanji Meaning & Strokes */}
              <div className="text-center w-full">
                <div className="text-xs font-serif font-bold text-stone-800 dark:text-stone-200 truncate">
                  {item.meaning}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center justify-center gap-2 mt-1 font-mono">
                  <span>{item.strokes} strokes</span>
                  <span>•</span>
                  <span>{item.timeAllowed}s</span>
                </div>
              </div>

              {/* Star Rating */}
              <div className="flex items-center gap-0.5 mt-3">
                {[1, 2, 3].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= stars
                        ? 'text-amber-500 fill-amber-400'
                        : 'text-gray-300 dark:text-gray-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {/* Add Custom Kanji Card */}
        <div
          onClick={onOpenAddModal}
          className="rounded-2xl p-4 flex flex-col items-center justify-center border-2 border-dashed border-amber-400 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100/60 transition cursor-pointer text-amber-900 dark:text-amber-200 space-y-2 min-h-[140px]"
        >
          <div className="p-3 rounded-full bg-amber-700 text-white">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold">Add Any Kanji</span>
        </div>
      </div>

      {/* ACTIVE CHALLENGE MODAL */}
      {activeKanji && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/75 backdrop-blur-md p-2 sm:p-6 overflow-y-auto">
          <div className="bg-amber-50 dark:bg-gray-900 rounded-3xl p-3 sm:p-6 max-w-2xl w-full border-2 border-amber-800/30 shadow-2xl flex flex-col items-center gap-3 sm:gap-4 relative animate-fade-in my-auto max-h-[96vh] overflow-y-auto">
            {/* Header / Kanji Info */}
            <div className="flex items-center justify-between w-full border-b border-amber-900/10 dark:border-gray-800 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-4xl font-serif font-bold text-amber-950 dark:text-amber-100">
                  {activeKanji.kanji}
                </span>
                <div>
                  <div className="text-sm font-bold text-gray-800 dark:text-gray-200">
                    {activeKanji.meaning}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium flex-wrap mt-1">
                    {activeKanji.onyomi && activeKanji.onyomi !== '—' && (
                      <span className="flex items-center gap-1 bg-amber-100/70 dark:bg-amber-950/50 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-900">
                        <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">音</span>
                        <span>{activeKanji.onyomi}</span>
                        <button
                          onClick={() => speakKanji(activeKanji.onyomi)}
                          className="hover:scale-110 transition p-0.5 text-amber-600"
                          title="Pronounce Onyomi"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                    {activeKanji.kunyomi && activeKanji.kunyomi !== '—' && (
                      <span className="flex items-center gap-1 bg-emerald-100/70 dark:bg-emerald-950/50 px-2 py-0.5 rounded-lg text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-900">
                        <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">訓</span>
                        <span>{activeKanji.kunyomi}</span>
                        <button
                          onClick={() => speakKanji(activeKanji.kunyomi)}
                          className="hover:scale-110 transition p-0.5 text-emerald-600"
                          title="Pronounce Kunyomi"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => speakKanji(activeKanji.kanji)}
                className="p-2 rounded-full bg-amber-200/60 dark:bg-gray-800 text-amber-900 dark:text-amber-200 hover:scale-110 transition"
                title="Pronounce"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {/* Timer Bar & Stroke Step Counter */}
            <div className="w-full flex items-center justify-between gap-4 bg-white/70 dark:bg-gray-800/70 p-3 rounded-2xl border border-amber-900/10">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <Clock className="w-5 h-5 text-amber-600 animate-pulse" />
                <span>Time Left: {timeLeft}s</span>
              </div>

              {/* Time progress bar */}
              <div className="flex-1 h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 ${
                    timeLeft < 5 ? 'bg-red-600' : timeLeft < 10 ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${(timeLeft / activeKanji.timeAllowed) * 100}%` }}
                />
              </div>

              <div className="text-sm font-bold text-amber-900 dark:text-amber-200 px-3 py-1 bg-amber-100 dark:bg-gray-700 rounded-xl">
                Stroke {currentStrokeIndex + 1} / {activeKanji.strokes}
              </div>
            </div>

            {/* Interactive Calligraphy Canvas */}
            <CalligraphyCanvas
              key={`${activeKanji.id}_${challengeSession}`}
              targetKanji={activeKanji}
              mode="level"
              theme={activeTheme}
              currentStrokeIndex={currentStrokeIndex}
              showWatermark={true}
              showCornerSample={false}
              gridType="9box"
              onStrokeEvaluated={handleStrokeEvaluated}
              onClear={() => {
                setCurrentStrokeIndex(0);
                setStrokeScores([]);
              }}
              onUndo={() => {
                setCurrentStrokeIndex((prev) => Math.max(0, prev - 1));
                setStrokeScores((prev) => prev.slice(0, -1));
              }}
            />

            {/* RESULT MODAL OVERLAY (Pass / Fail) */}
            {challengeResult && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-6 text-center animate-fade-in z-20">
                {challengeResult === 'pass' ? (
                  <div className="space-y-4">
                    <div className="text-6xl animate-bounce">💮</div>
                    <h3 className="text-3xl font-extrabold text-amber-300 font-serif">
                      KANJI ACCOMPLISHED!
                    </h3>
                    <p className="text-sm text-gray-200">
                      Successfully drawn in {activeKanji.timeAllowed - timeLeft}s — Score: {finalScore}
                    </p>
                    <div className="flex justify-center gap-2">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-8 h-8 transition-all duration-300 ${
                            s <= earnedStars
                              ? 'text-amber-400 fill-amber-400 scale-110'
                              : 'text-gray-600 fill-gray-700 opacity-40'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-amber-300/70">
                      {earnedStars === 3 ? '✨ Perfect mastery!' : earnedStars === 2 ? '👍 Well drawn!' : '📝 Keep practicing!'}
                    </p>

                    {/* Learned vocabulary words showcase */}
                    {activeKanji.examples && activeKanji.examples.length > 0 && (
                      <div className="pt-3 border-t border-white/15 text-left w-full max-w-sm">
                        <div className="text-[11px] font-bold text-amber-200 mb-1.5 flex items-center justify-between">
                          <span>語彙 • Vocabulary Mastered:</span>
                          <span className="text-[10px] text-gray-400 font-normal">Tap to listen</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeKanji.examples.slice(0, 3).map((ex, idx) => (
                            <button
                              key={idx}
                              onClick={() => speakKanji(ex.word || ex.reading)}
                              className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs flex items-center gap-1.5 transition text-amber-100 hover:scale-105"
                              title={`Listen: ${ex.word}`}
                            >
                              <Volume2 className="w-3 h-3 text-amber-400" />
                              <span className="font-bold">{ex.word}</span>
                              <span className="text-[10px] text-amber-300/80">({ex.reading})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-6xl">⏰</div>
                    <h3 className="text-3xl font-extrabold text-red-400 font-serif">
                      TIME EXPIRED!
                    </h3>
                    <p className="text-sm text-gray-300">
                      Keep practicing stroke order and speed!
                    </p>
                  </div>
                )}

                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => startChallenge(activeKanji)}
                    className="px-6 py-2.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 transition flex items-center gap-2 shadow-lg"
                  >
                    <RotateCcw className="w-4 h-4" /> Try Again
                  </button>
                  <button
                    onClick={closeChallenge}
                    className="px-6 py-2.5 rounded-xl bg-gray-700 text-white font-bold hover:bg-gray-600 transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {/* Cancel Button */}
            {!challengeResult && (
              <button
                onClick={closeChallenge}
                className="mt-2 text-xs font-semibold text-gray-500 hover:text-red-500 underline"
              >
                Quit Challenge
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
