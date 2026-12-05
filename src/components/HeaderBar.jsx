import React from 'react';
import { Feather, Trophy, BookOpen, Moon, Sun, Plus, Flame, Bookmark, Sparkles } from 'lucide-react';

export default function HeaderBar({ activeTab, setActiveTab, darkMode, setDarkMode, onOpenAddModal }) {
  return (
    <header className="w-full washi-panel border-b border-amber-900/15 dark:border-amber-500/20 sticky top-0 z-40 shadow-sm transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        {/* App Title & Japanese Logo Seal */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-850 to-amber-950 flex items-center justify-center text-white font-serif font-extrabold text-xl sm:text-2xl shadow-md border border-amber-500/60 shadow-[0_0_10px_rgba(212,175,55,0.25)] shrink-0">
            書
          </div>
          <div>
            <h1 className="text-base sm:text-xl font-bold font-serif text-amber-950 dark:text-amber-100 leading-tight font-ma-spaced">
              Kanji Fude <span className="text-amber-700 dark:text-amber-400 font-serif">書道</span>
            </h1>
            <p className="text-[9px] sm:text-[10px] text-stone-500 dark:text-stone-400 font-medium hidden xs:block">
              Casual Japanese Calligraphy & JLPT Master
            </p>
          </div>
        </div>

        {/* Mode Navigation Tabs */}
        <nav className="order-last lg:order-none w-full lg:w-auto flex items-center gap-1 sm:gap-1.5 washi-panel p-1 sm:p-1.5 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 overflow-x-auto max-w-full shadow-inner scrollbar-none">
          {[
            { id: 'casual', label: 'Casual Studio', icon: Feather },
            { id: 'eiji', label: '八法 Fundamentals', icon: Sparkles },
            { id: 'daily', label: 'Daily Ritual', icon: Flame },
            { id: 'gallery', label: 'Portfolio', icon: Bookmark },
            { id: 'level', label: 'JLPT Levels', icon: Trophy },
            { id: 'practice', label: 'Guide', icon: BookOpen }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-initial px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs sm:text-sm font-bold font-serif transition flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-800 to-amber-900 text-amber-50 border border-amber-500/50 shadow-md scale-[1.02]'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-amber-100/50 dark:hover:bg-amber-950/40 hover:text-amber-950 dark:hover:text-amber-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${tab.id === 'daily' && isActive ? 'text-orange-300' : ''}`} />
                <span className="inline">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right side controls (+ Add Kanji & Dark mode toggle) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onOpenAddModal}
            className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#8c430e] hover:bg-[#78350f] text-white border border-amber-500/40 transition font-serif font-bold text-xs flex items-center gap-1 shadow-sm shrink-0"
            title="Add any Kanji character to your collection"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Kanji</span>
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 sm:p-2.5 rounded-xl washi-panel border border-amber-900/15 dark:border-amber-500/20 text-stone-700 dark:text-stone-200 hover:border-amber-500/40 transition shrink-0"
            title="Toggle Dark Zen Mode"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-900" />}
          </button>
        </div>
      </div>
    </header>
  );
}
