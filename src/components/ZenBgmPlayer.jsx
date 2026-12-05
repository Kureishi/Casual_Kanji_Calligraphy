import React, { useState, useEffect, useRef } from 'react';
import { Music, Pause, Play, Volume2, VolumeX, ChevronDown, ChevronUp } from 'lucide-react';
import {
  ZEN_TRACKS,
  subscribeZenBgm,
  toggleZenBgm,
  setZenBgmTrack,
  setZenBgmVolume,
  getZenBgmState
} from '../utils/zenBgmEngine';

export default function ZenBgmPlayer() {
  const [bgmState, setBgmState] = useState(getZenBgmState());
  const [isExpanded, setIsExpanded] = useState(false);
  const [showPulse, setShowPulse] = useState(false);
  const panelRef = useRef(null);

  // Subscribe to bgm engine state changes
  useEffect(() => {
    const unsub = subscribeZenBgm((state) => {
      setBgmState((prev) => ({ ...prev, ...state }));
    });
    return unsub;
  }, []);

  // Pulse animation when music starts
  useEffect(() => {
    if (bgmState.isPlaying) {
      setShowPulse(true);
      const timer = setTimeout(() => setShowPulse(false), 1200);
      return () => clearTimeout(timer);
    }
  }, [bgmState.isPlaying]);

  // Close panel when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setIsExpanded(false);
      }
    }
    if (isExpanded) {
      document.addEventListener('pointerdown', handleClickOutside);
      return () => document.removeEventListener('pointerdown', handleClickOutside);
    }
  }, [isExpanded]);

  const currentTrack = ZEN_TRACKS.find((t) => t.id === bgmState.currentTrackId) || ZEN_TRACKS[0];

  return (
    <div
      ref={panelRef}
      className="fixed bottom-4 sm:bottom-6 right-3 sm:right-6 z-50 flex flex-col items-end gap-2 max-w-[calc(100vw-24px)]"
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom, 0px))', pointerEvents: 'auto' }}
    >
      {/* Expanded Track Selector Panel */}
      {isExpanded && (
        <div
          className="w-72 sm:w-80 max-w-[calc(100vw-24px)] washi-panel rounded-3xl border border-amber-900/15 dark:border-amber-500/20 shadow-2xl overflow-hidden animate-fade-in"
          style={{
            animation: 'slideUp 0.3s ease-out forwards',
          }}
        >
          {/* Panel Header */}
          <div className="px-5 pt-5 pb-3 border-b border-amber-900/10 dark:border-amber-500/20">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-amber-950 dark:text-amber-100 font-serif flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-amber-800 text-amber-200 border border-amber-600/50 flex items-center justify-center text-[10px] shadow-inner">
                  音
                </span>
                <span>禅の音楽 Zen BGM</span>
              </h3>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition text-stone-400"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-stone-500 dark:text-stone-400">
              Procedural • Copyright-Free • Offline
            </p>
          </div>

          {/* Track List */}
          <div className="p-3 space-y-1.5 max-h-64 overflow-y-auto">
            {ZEN_TRACKS.map((track) => {
              const isActive = bgmState.currentTrackId === track.id;
              const isCurrentlyPlaying = isActive && bgmState.isPlaying;
              return (
                <button
                  key={track.id}
                  onClick={() => setZenBgmTrack(track.id)}
                  className={`w-full text-left px-3.5 py-3 rounded-2xl border transition group ${
                    isActive
                      ? 'bg-amber-700/10 dark:bg-amber-900/30 border-amber-600/30 shadow-sm'
                      : 'bg-transparent border-transparent hover:bg-amber-50 dark:hover:bg-gray-800/60 hover:border-amber-200 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Playing indicator */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 group-hover:bg-amber-100'
                      }`}
                    >
                      {isCurrentlyPlaying ? (
                        <div className="flex items-end gap-[2px] h-4">
                          <span className="w-[3px] bg-white rounded-full animate-eq-bar1" style={{ animationDuration: '0.45s' }}></span>
                          <span className="w-[3px] bg-white rounded-full animate-eq-bar2" style={{ animationDuration: '0.55s' }}></span>
                          <span className="w-[3px] bg-white rounded-full animate-eq-bar3" style={{ animationDuration: '0.35s' }}></span>
                        </div>
                      ) : (
                        <Music className="w-4 h-4" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-bold truncate ${
                        isActive ? 'text-amber-900 dark:text-amber-100' : 'text-gray-800 dark:text-gray-200'
                      }`}>
                        {track.name}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                        {track.description}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Volume Control */}
          <div className="px-5 pb-4 pt-2 border-t border-amber-900/10">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setZenBgmVolume(bgmState.volume > 0 ? 0 : 0.5)}
                className="text-gray-500 dark:text-gray-400 hover:text-amber-700 transition p-0.5"
                title={bgmState.volume > 0 ? 'Mute' : 'Unmute'}
              >
                {bgmState.volume > 0 ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={bgmState.volume}
                onChange={(e) => setZenBgmVolume(parseFloat(e.target.value))}
                className="flex-1 accent-amber-700 cursor-pointer h-1.5"
              />
              <span className="text-[10px] text-gray-500 dark:text-gray-400 w-8 text-right font-mono">
                {Math.round(bgmState.volume * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (always visible) */}
      <button
        onClick={() => {
          if (!isExpanded) {
            setIsExpanded(true);
          } else {
            toggleZenBgm();
          }
        }}
        className={`group relative w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl border transition-all duration-300 ${
          bgmState.isPlaying
            ? 'bg-gradient-to-br from-amber-800 to-amber-950 border-amber-500/60 text-amber-100 shadow-[0_0_15px_rgba(212,175,55,0.25)]'
            : 'washi-panel border-amber-900/15 dark:border-amber-500/20 text-stone-700 dark:text-stone-300 hover:border-amber-500/50'
        }`}
        title={bgmState.isPlaying ? `Now playing: ${currentTrack.name}` : 'Play Zen BGM'}
      >
        {/* Pulse ring when playing */}
        {bgmState.isPlaying && (
          <span className="absolute inset-0 rounded-2xl border-2 border-amber-400/40 animate-ping pointer-events-none" style={{ animationDuration: '2.5s' }} />
        )}

        {bgmState.isPlaying ? (
          <Pause className="w-5 h-5 relative z-10" />
        ) : (
          <Music className="w-5 h-5 relative z-10" />
        )}

        {/* Tiny now-playing genre label */}
        {bgmState.isPlaying && (
          <span className="absolute -top-1 -left-1 px-1.5 py-0.5 bg-amber-600 text-white text-[8px] font-bold rounded-lg shadow-sm whitespace-nowrap">
            ♪
          </span>
        )}
      </button>
    </div>
  );
}
