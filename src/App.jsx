import React, { useState, useEffect, useMemo } from 'react';
import HeaderBar from './components/HeaderBar';
import CasualMode from './components/CasualMode';
import LevelMode from './components/LevelMode';
import PracticeMode from './components/PracticeMode';
import DailyKanjiMode from './components/DailyKanjiMode';
import GalleryMode from './components/GalleryMode';
import EijiHappoMode from './components/EijiHappoMode';
import AddKanjiModal from './components/AddKanjiModal';
import ZenBgmPlayer from './components/ZenBgmPlayer';
import { KANJI_DATA, THEMES } from './data/kanjiData';

export default function App() {
  const [activeTab, setActiveTab] = useState('casual'); // 'casual' | 'eiji' | 'daily' | 'gallery' | 'level' | 'practice'
  const [activeTheme, setActiveTheme] = useState('washi');
  const [darkMode, setDarkMode] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Persistent Custom Kanji (only stores user-added custom characters in localStorage to avoid quota limits)
  const [userCustomKanji, setUserCustomKanji] = useState(() => {
    const saved = localStorage.getItem('kanji_calligraphy_custom_added');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  });

  // Save only user custom kanji to local storage
  useEffect(() => {
    try {
      localStorage.setItem('kanji_calligraphy_custom_added', JSON.stringify(userCustomKanji));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }, [userCustomKanji]);

  // Combined full kanji library: User custom kanji at the front, followed by all 13,000+ known kanji
  const kanjiList = useMemo(() => {
    return [...userCustomKanji, ...KANJI_DATA];
  }, [userCustomKanji]);

  // Sync dark mode class on document element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleAddKanji = (newKanji) => {
    setUserCustomKanji((prev) => [newKanji, ...prev]);
  };

  const currentThemeObj = THEMES.find((t) => t.id === activeTheme) || THEMES[0];

  return (
    <div className={`min-h-dvh flex flex-col transition-colors duration-300 ${currentThemeObj.bgClass} ${darkMode ? 'dark text-stone-100' : 'text-stone-900'}`}>
      {/* Header Navigation Bar */}
      <HeaderBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      {/* Main View Area */}
      <main className="flex-1 py-3 sm:py-6 pb-safe">
        {activeTab === 'casual' && (
          <CasualMode
            kanjiList={kanjiList}
            activeTheme={activeTheme}
            setActiveTheme={setActiveTheme}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}

        {activeTab === 'eiji' && (
          <EijiHappoMode
            activeTheme={activeTheme}
          />
        )}

        {activeTab === 'daily' && (
          <DailyKanjiMode
            kanjiList={kanjiList}
            activeTheme={activeTheme}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryMode
            onNavigateToStudio={() => setActiveTab('casual')}
          />
        )}

        {activeTab === 'level' && (
          <LevelMode
            kanjiList={kanjiList}
            activeTheme={activeTheme}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeMode
            kanjiList={kanjiList}
            activeTheme={activeTheme}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}
      </main>

      {/* Add Custom Kanji Modal */}
      <AddKanjiModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddKanji={handleAddKanji}
      />

      {/* Floating Zen BGM Music Player */}
      <ZenBgmPlayer />

      {/* Traditional Footer */}
      <footer className="py-3 sm:py-4 border-t border-amber-900/10 text-center text-xs text-gray-500 dark:text-gray-400 bg-white/40 dark:bg-gray-900/40 backdrop-blur" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 font-serif font-semibold px-4">
          <span>筆耕不倦</span>
          <span className="hidden xs:inline">•</span>
          <span className="hidden xs:inline">Japanese Calligraphy & JLPT Master</span>
          <span className="text-amber-700 dark:text-amber-400">({kanjiList.length.toLocaleString()} Kanji)</span>
        </div>
      </footer>
    </div>
  );
}
