import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { getSavedArtworks, deleteArtworkFromGallery } from '../utils/portfolioStorage';
import { speakKanji } from '../utils/soundEngine';
import { downloadGalleryArtwork } from '../utils/exportArtwork';
import {
  Bookmark, Download, Share2, Trash2, X, Eye, Sparkles, Filter,
  Play, Pause, ChevronLeft, ChevronRight, Maximize2, Minimize2,
  ZoomIn, ZoomOut, RotateCcw, Copy, Check, Search, ArrowUpDown,
  Volume2, SlidersHorizontal, Image as ImageIcon, ChevronDown, FileImage, FileText
} from 'lucide-react';

const STYLE_OPTIONS = [
  { id: 'All', label: 'All Styles' },
  { id: 'kaisho', label: '楷書 Kaisho' },
  { id: 'gyosho', label: '行書 Gyōsho' },
  { id: 'sosho', label: '草書 Sōsho' },
  { id: 'reisho', label: '隷書 Reisho' },
  { id: 'tensho', label: '篆書 Tensho' },
  { id: 'bokushou', label: '墨象 Bokushō' }
];

const FORMAT_OPTIONS = [
  { id: 'All', label: 'All Formats' },
  { id: 'shikishi', label: '色紙 (1:1)' },
  { id: 'tanzaku', label: '短冊 (1:2.2)' },
  { id: 'hengaku', label: '扁額 (2:1)' }
];

const SORT_OPTIONS = [
  { id: 'newest', label: 'Newest First (最新順)' },
  { id: 'oldest', label: 'Oldest First (最古順)' },
  { id: 'kanji',  label: 'Character (漢字順)' }
];

export default function GalleryMode({ onNavigateToStudio }) {
  const [artworks, setArtworks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStyle, setFilterStyle] = useState('All');
  const [filterFormat, setFilterFormat] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  // Lightbox / Slideshow State
  const [activeArtIndex, setActiveArtIndex] = useState(null); // index in filtered list
  const [isSlideshowPlaying, setIsSlideshowPlaying] = useState(false);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const slideshowTimerRef = useRef(null);
  const [downloadMenuArtId, setDownloadMenuArtId] = useState(null); // id of art whose download menu is open
  const downloadMenuRef = useRef(null);

  useEffect(() => {
    setArtworks(getSavedArtworks());
  }, []);

  // Filtered and sorted artworks
  const filteredArtworks = useMemo(() => {
    let list = [...artworks];

    // Search query
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((art) =>
        art.kanji?.toLowerCase().includes(q) ||
        art.meaning?.toLowerCase().includes(q) ||
        art.reading?.toLowerCase().includes(q) ||
        art.hankoName?.toLowerCase().includes(q)
      );
    }

    // Filter style
    if (filterStyle !== 'All') {
      list = list.filter((art) =>
        art.styleId === filterStyle || (art.styleName && art.styleName.includes(filterStyle))
      );
    }

    // Filter paper format
    if (filterFormat !== 'All') {
      list = list.filter((art) => art.paperFormat === filterFormat);
    }

    // Sort
    if (sortBy === 'newest') {
      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    } else if (sortBy === 'kanji') {
      list.sort((a, b) => (a.kanji || '').localeCompare(b.kanji || '', 'ja'));
    }

    return list;
  }, [artworks, searchQuery, filterStyle, filterFormat, sortBy]);

  const activeArt = activeArtIndex !== null ? filteredArtworks[activeArtIndex] : null;

  // Next / Previous navigation in lightbox
  const handleNextArt = useCallback(() => {
    if (filteredArtworks.length === 0) return;
    setActiveArtIndex((prev) => (prev + 1) % filteredArtworks.length);
    setLightboxZoom(1);
  }, [filteredArtworks.length]);

  const handlePrevArt = useCallback(() => {
    if (filteredArtworks.length === 0) return;
    setActiveArtIndex((prev) => (prev - 1 + filteredArtworks.length) % filteredArtworks.length);
    setLightboxZoom(1);
  }, [filteredArtworks.length]);

  // Slideshow interval timer
  useEffect(() => {
    if (isSlideshowPlaying && activeArtIndex !== null) {
      slideshowTimerRef.current = setInterval(() => {
        handleNextArt();
      }, 4000);
    } else {
      if (slideshowTimerRef.current) clearInterval(slideshowTimerRef.current);
    }
    return () => {
      if (slideshowTimerRef.current) clearInterval(slideshowTimerRef.current);
    };
  }, [isSlideshowPlaying, activeArtIndex, handleNextArt]);

  // Keyboard navigation inside lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeArtIndex === null) return;

      if (e.key === 'Escape') {
        setDownloadMenuArtId(null);
        setActiveArtIndex(null);
        setIsSlideshowPlaying(false);
      } else if (e.key === 'ArrowRight') {
        handleNextArt();
      } else if (e.key === 'ArrowLeft') {
        handlePrevArt();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsSlideshowPlaying((p) => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeArtIndex, handleNextArt, handlePrevArt]);

  // Close download menu on outside click
  useEffect(() => {
    if (!downloadMenuArtId) return;
    const handler = (e) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target)) {
        setDownloadMenuArtId(null);
      }
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [downloadMenuArtId]);

  // Delete artwork
  const handleDelete = (id, e) => {
    if (e) e.stopPropagation();
    if (window.confirm('この作品を蔵から削除しますか？ (Delete this artwork from your portfolio?)')) {
      const updated = deleteArtworkFromGallery(id);
      setArtworks(updated);
      if (activeArt?.id === id) {
        if (updated.length === 0) {
          setActiveArtIndex(null);
        } else {
          setActiveArtIndex(0);
        }
      }
    }
  };

  // Web Share
  const handleShare = async (art, e) => {
    if (e) e.stopPropagation();
    if (navigator.share && navigator.canShare) {
      try {
        const res = await fetch(art.imageData);
        const blob = await res.blob();
        const file = new File([blob], `shodo_${art.kanji}.png`, { type: 'image/png' });

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `書道 Calligraphy: ${art.kanji}`,
            text: `Calligraphy Artwork: ${art.kanji} (${art.meaning}) • Casual Kanji Calligraphy`
          });
          return;
        }
      } catch (err) {
        if (err.name !== 'AbortError') console.warn('Share error:', err);
      }
    }
    handleDownload(art, e);
  };

  // Download PNG (simple, used for quick card hover action)
  const handleDownload = (art, e) => {
    if (e) e.stopPropagation();
    downloadGalleryArtwork({ art, format: 'png', resolution: 'hd' });
  };

  // HD download with explicit format & resolution
  const handleDownloadAs = (art, format, resolution, e) => {
    if (e) e.stopPropagation();
    setDownloadMenuArtId(null);
    downloadGalleryArtwork({ art, format, resolution });
  };

  // Copy Image to Clipboard
  const handleCopyImage = async (art, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(art.imageData);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch (err) {
      console.warn('Copy image to clipboard failed:', err);
      // Fallback
      handleDownload(art);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* ─── Gallery Header with Search, Filter & Slideshow Trigger ─── */}
      <div className="washi-panel rounded-3xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-amber-800 text-amber-100 font-serif font-black flex items-center justify-center text-xl shadow-md border border-amber-500/30">
              蔵
            </span>
            <div>
              <h2 className="text-xl font-bold font-serif font-ma-spaced text-stone-900 dark:text-stone-100 flex items-center gap-2">
                作品蔵 • Calligraphy Gallery & Archive
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Your personal collection of brushed scrolls, shikishi & mounted plaques ({artworks.length} saved)
              </p>
            </div>
          </div>

          {/* Quick Slideshow & Studio Navigation */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            {filteredArtworks.length > 0 && (
              <button
                onClick={() => {
                  setActiveArtIndex(0);
                  setIsSlideshowPlaying(true);
                }}
                className="flex-1 md:flex-initial px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-600 hover:to-amber-800 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 group"
                title="Start Fullscreen Exhibition Slideshow"
              >
                <Play className="w-4 h-4 fill-white group-hover:scale-110 transition" />
                <span>鑑賞 Slideshow</span>
              </button>
            )}

            {onNavigateToStudio && (
              <button
                onClick={onNavigateToStudio}
                className="px-4 py-2.5 rounded-2xl bg-white dark:bg-gray-700 border border-amber-900/20 text-amber-900 dark:text-amber-200 font-bold text-xs hover:bg-amber-50 dark:hover:bg-gray-600 transition"
              >
                + New Piece (揮毫)
              </button>
            )}
          </div>
        </div>

        {/* ─── Search, Filters & Sorter Bar ─── */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-gray-100 dark:border-gray-700/60 text-xs">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by Kanji, meaning, reading, Hanko..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-gray-300 dark:border-gray-700 bg-white/70 dark:bg-gray-900/70 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Style Filter */}
          <div className="flex items-center gap-1 bg-amber-50/70 dark:bg-gray-900/60 px-2 py-1 rounded-xl border border-amber-900/10">
            <Filter className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <select
              value={filterStyle}
              onChange={(e) => setFilterStyle(e.target.value)}
              className="bg-transparent text-gray-800 dark:text-gray-200 font-medium focus:outline-none cursor-pointer text-xs"
            >
              {STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-gray-800">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Format Filter */}
          <div className="flex items-center gap-1 bg-amber-50/70 dark:bg-gray-900/60 px-2 py-1 rounded-xl border border-amber-900/10">
            <ImageIcon className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <select
              value={filterFormat}
              onChange={(e) => setFilterFormat(e.target.value)}
              className="bg-transparent text-gray-800 dark:text-gray-200 font-medium focus:outline-none cursor-pointer text-xs"
            >
              {FORMAT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-gray-800">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sorter */}
          <div className="flex items-center gap-1 bg-amber-50/70 dark:bg-gray-900/60 px-2 py-1 rounded-xl border border-amber-900/10">
            <ArrowUpDown className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-gray-800 dark:text-gray-200 font-medium focus:outline-none cursor-pointer text-xs"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-gray-800">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Counter Badge */}
          <span className="text-[11px] text-gray-400 font-mono ml-auto">
            Showing {filteredArtworks.length} of {artworks.length}
          </span>
        </div>
      </div>

      {/* ─── Empty State ─── */}
      {artworks.length === 0 ? (
        <div className="washi-panel rounded-3xl p-12 border-dashed border-2 text-center space-y-4 max-w-lg mx-auto shadow-md">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-stone-800 mx-auto flex items-center justify-center text-amber-800 dark:text-amber-300">
            <Bookmark className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold font-serif font-ma-spaced text-stone-900 dark:text-stone-100">
            作品蔵は空です (Your Portfolio is Empty)
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto">
            Paint any Kanji in Casual Studio, practice JLPT characters, then tap "蔵に保存 (Save)" to preserve your calligraphy piece in this gallery.
          </p>
          {onNavigateToStudio && (
            <button
              onClick={onNavigateToStudio}
              className="py-2.5 px-6 rounded-2xl bg-gradient-to-r from-amber-700 to-amber-900 hover:from-amber-600 hover:to-amber-800 text-amber-100 font-bold text-xs shadow-md transition"
            >
              Go to Casual Studio (揮毫を始める)
            </button>
          )}
        </div>
      ) : filteredArtworks.length === 0 ? (
        <div className="washi-panel rounded-3xl p-12 text-center space-y-3 shadow-md">
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
            No artworks match your search or filter criteria.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setFilterStyle('All');
              setFilterFormat('All');
            }}
            className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        /* ─── Artwork Cards Grid ─── */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredArtworks.map((art, index) => (
            <div
              key={art.id}
              onClick={() => {
                setActiveArtIndex(index);
                setIsSlideshowPlaying(false);
              }}
              className="group kanji-card-interactive washi-panel rounded-3xl overflow-hidden shadow-md transition-all duration-300 cursor-pointer flex flex-col"
            >
              {/* Artwork Image Preview */}
              <div className="relative aspect-[10/11] bg-stone-100 dark:bg-stone-900 overflow-hidden flex items-center justify-center border-b border-amber-900/10">
                <img
                  src={art.imageData}
                  alt={art.kanji}
                  className="w-full h-full object-contain p-2.5 group-hover:scale-105 transition-transform duration-300"
                />

                {/* Top badges (Format & Style) */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1 pointer-events-none">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-900/80 text-amber-200 backdrop-blur-md border border-white/20 shadow-sm">
                    {art.paperFormat === 'tanzaku' ? '短冊' : art.paperFormat === 'hengaku' ? '扁額' : '色紙'}
                  </span>
                </div>

                {/* Hover overlay with action buttons */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    onClick={(e) => handleDownload(art, e)}
                    className="p-2.5 bg-white text-stone-900 rounded-full shadow-lg hover:bg-amber-100 transition transform hover:scale-110"
                    title="Download PNG"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleCopyImage(art, e)}
                    className="p-2.5 bg-white text-stone-900 rounded-full shadow-lg hover:bg-amber-100 transition transform hover:scale-110"
                    title="Copy Image to Clipboard"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleShare(art, e)}
                    className="p-2.5 bg-white text-stone-900 rounded-full shadow-lg hover:bg-amber-100 transition transform hover:scale-110"
                    title="Share Artwork"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(art.id, e)}
                    className="p-2.5 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition transform hover:scale-110"
                    title="Delete Artwork"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Artwork Details Card Bottom */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-2xl font-bold font-serif text-amber-950 dark:text-amber-100">
                        {art.kanji}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          speakKanji(art.kanji);
                        }}
                        className="p-1 rounded-md text-amber-700 dark:text-amber-400 hover:bg-amber-100 transition"
                        title="Pronounce"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-500/20 font-serif">
                      {art.styleName}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 truncate">
                    {art.meaning}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 dark:border-gray-700/60 text-[10px] text-gray-400">
                  <span>{art.dateFormatted}</span>
                  <span>{art.hankoName ? `印: 「${art.hankoName}」` : art.brushTypeName || '太筆'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── Fullscreen Lightbox & Slideshow Modal ─── */}
      {activeArt && (
        <div
          className="fixed inset-0 z-50 bg-[#0c0a09]/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-fade-in select-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveArtIndex(null);
              setIsSlideshowPlaying(false);
            }
          }}
        >
          {/* Top Bar: Title, Slideshow Controls, Zoom & Action Buttons */}
          <div className="flex items-center justify-between pb-3 border-b border-stone-800 text-stone-200">
            {/* Info Summary */}
            <div className="flex items-center gap-3">
              <span className="text-3xl font-serif font-black text-amber-300">
                {activeArt.kanji}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-stone-100">{activeArt.meaning}</h4>
                  <button
                    onClick={() => speakKanji(activeArt.kanji)}
                    className="p-1 rounded-lg text-amber-400 hover:bg-white/10 transition"
                    title="Pronounce Kanji"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-stone-400">
                  書体: {activeArt.styleName} • {activeArt.dateFormatted} {activeArt.hankoName ? `• 印: 「${activeArt.hankoName}」` : ''}
                </p>
              </div>
            </div>

            {/* Center: Slideshow Autoplay Button */}
            <div className="hidden sm:flex items-center gap-2 bg-stone-900/80 px-3 py-1.5 rounded-2xl border border-stone-700 text-xs">
              <button
                onClick={() => setIsSlideshowPlaying((prev) => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-bold transition ${
                  isSlideshowPlaying
                    ? 'bg-amber-600 text-white animate-pulse'
                    : 'bg-white/10 text-stone-300 hover:bg-white/20'
                }`}
                title="Autoplay Slideshow (Space)"
              >
                {isSlideshowPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isSlideshowPlaying ? 'Playing' : 'Slideshow'}</span>
              </button>

              <span className="text-stone-500 font-mono text-[11px] px-1">
                {activeArtIndex + 1} / {filteredArtworks.length}
              </span>
            </div>

            {/* Right: Actions (Zoom, Copy, Share, Download, Close) */}
            <div className="flex items-center gap-1.5">
              {/* Zoom controls */}
              <div className="hidden md:flex items-center bg-stone-900/80 rounded-xl border border-stone-700 overflow-hidden text-xs">
                <button
                  onClick={() => setLightboxZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                  className="p-2 hover:bg-white/10 text-stone-300 transition"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setLightboxZoom(1)}
                  className="px-2 font-mono text-[11px] text-stone-300 hover:bg-white/10 transition"
                  title="Reset Zoom"
                >
                  {Math.round(lightboxZoom * 100)}%
                </button>
                <button
                  onClick={() => setLightboxZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
                  className="p-2 hover:bg-white/10 text-stone-300 transition"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Copy image button */}
              <button
                onClick={(e) => handleCopyImage(activeArt, e)}
                className={`p-2 rounded-xl border transition flex items-center gap-1 text-xs ${
                  copyFeedback
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
                }`}
                title="Copy Image to Clipboard"
              >
                {copyFeedback ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                <span className="hidden lg:inline">{copyFeedback ? 'Copied!' : 'Copy'}</span>
              </button>

              {/* Share button */}
              <button
                onClick={(e) => handleShare(activeArt, e)}
                className="p-2 rounded-xl bg-stone-800 border border-stone-700 text-stone-300 hover:bg-stone-700 transition"
                title="Share via Native Share"
              >
                <Share2 className="w-4 h-4" />
              </button>

              {/* Download menu (HD PNG / JPG / PDF) */}
              <div className="relative" ref={downloadMenuRef}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDownloadMenuArtId(downloadMenuArtId === activeArt.id ? null : activeArt.id);
                  }}
                  className="p-2 rounded-xl bg-amber-700 hover:bg-amber-600 text-white shadow-md transition flex items-center gap-1 text-xs font-bold"
                  title="Download options"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Download</span>
                  <svg className="w-3 h-3 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>
                {downloadMenuArtId === activeArt.id && (
                  <div
                    className="absolute right-0 top-full mt-1 z-30 w-52 rounded-2xl bg-stone-900 border border-stone-700 shadow-2xl overflow-hidden animate-fade-in"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-3 py-2 text-[10px] font-bold text-amber-400 border-b border-stone-700 tracking-widest uppercase">
                      Select Format & Quality
                    </div>
                    {[
                      { label: 'PNG — Standard',    fmt: 'png', res: 'standard', desc: 'Screen resolution' },
                      { label: 'PNG — HD (2×)',     fmt: 'png', res: 'hd',       desc: 'Crisp digital use' },
                      { label: 'PNG — 4K Print',    fmt: 'png', res: 'print4k',  desc: '~300 DPI · A3 quality' },
                      { label: 'JPG — HD (2×)',     fmt: 'jpg', res: 'hd',       desc: 'Smaller file size' },
                      { label: 'JPG — 4K Print',    fmt: 'jpg', res: 'print4k',  desc: 'High quality JPEG' },
                      { label: 'PDF — A4 print',    fmt: 'pdf', res: 'hd',       desc: 'Press-ready PDF' },
                      { label: 'PDF — A3 (300DPI)', fmt: 'pdf', res: 'print4k',  desc: 'Professional A3 print' },
                    ].map((opt) => (
                      <button
                        key={`${opt.fmt}-${opt.res}`}
                        onClick={(e) => handleDownloadAs(activeArt, opt.fmt, opt.res, e)}
                        className="w-full px-3 py-2 text-left hover:bg-stone-800 transition flex items-center justify-between group"
                      >
                        <div>
                          <div className="text-xs font-semibold text-stone-100 group-hover:text-amber-300 transition">{opt.label}</div>
                          <div className="text-[10px] text-stone-500">{opt.desc}</div>
                        </div>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                          opt.fmt === 'pdf' ? 'bg-red-900/60 text-red-300' :
                          opt.fmt === 'jpg' ? 'bg-sky-900/60 text-sky-300' :
                          'bg-emerald-900/60 text-emerald-300'
                        }`}>{opt.fmt}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Delete button */}
              <button
                onClick={(e) => handleDelete(activeArt.id, e)}
                className="p-2 rounded-xl text-stone-400 hover:text-red-400 hover:bg-red-950/30 transition"
                title="Delete from Portfolio"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {/* Close button */}
              <button
                onClick={() => {
                  setActiveArtIndex(null);
                  setIsSlideshowPlaying(false);
                }}
                className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition ml-1"
                title="Close Lightbox (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* ─── Center Display with Navigation Chevrons ─── */}
          <div className="relative flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden">
            {/* Previous Button */}
            {filteredArtworks.length > 1 && (
              <button
                onClick={handlePrevArt}
                className="absolute left-2 sm:left-4 z-20 p-3 rounded-full bg-stone-900/80 hover:bg-stone-800 text-stone-200 border border-stone-700/60 shadow-xl transition transform hover:scale-110"
                title="Previous Artwork (Left Arrow)"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            {/* Central Large Artwork View */}
            <div
              className="relative max-h-[72vh] flex items-center justify-center transition-transform duration-200"
              style={{ transform: `scale(${lightboxZoom})` }}
            >
              <img
                src={activeArt.imageData}
                alt={activeArt.kanji}
                className="max-h-[72vh] max-w-[85vw] object-contain rounded-2xl shadow-2xl border border-stone-800"
              />
            </div>

            {/* Next Button */}
            {filteredArtworks.length > 1 && (
              <button
                onClick={handleNextArt}
                className="absolute right-2 sm:right-4 z-20 p-3 rounded-full bg-stone-900/80 hover:bg-stone-800 text-stone-200 border border-stone-700/60 shadow-xl transition transform hover:scale-110"
                title="Next Artwork (Right Arrow)"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* ─── Bottom Thumbnail Filmstrip Carousel ─── */}
          {filteredArtworks.length > 1 && (
            <div className="pt-3 border-t border-stone-800 flex items-center justify-center gap-2 overflow-x-auto max-w-4xl mx-auto px-4 scrollbar-thin">
              {filteredArtworks.map((art, idx) => (
                <button
                  key={art.id}
                  onClick={() => {
                    setActiveArtIndex(idx);
                    setLightboxZoom(1);
                  }}
                  className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition shrink-0 transform ${
                    idx === activeArtIndex
                      ? 'border-amber-500 scale-110 shadow-lg ring-2 ring-amber-500/50'
                      : 'border-stone-700 opacity-60 hover:opacity-100 hover:border-stone-500'
                  }`}
                  title={`${art.kanji} - ${art.meaning}`}
                >
                  <img
                    src={art.imageData}
                    alt={art.kanji}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0 right-0 bg-black/70 text-[9px] font-serif font-bold text-amber-200 px-1 rounded-tl">
                    {art.kanji}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
