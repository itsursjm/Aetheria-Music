import React, { useState, useEffect, useRef } from 'react';
import { Track } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Search, Play, Pause, Plus, Check, ArrowRight, Loader2, Sparkles, X, Disc } from 'lucide-react';

interface SearchAutocompleteProps {
  currentTrack?: Track | null;
  isPlaying?: boolean;
  onPlayTrack?: (track: Track) => void;
  onAddToQueue?: (track: Track) => void;
  onNavigateSearch?: (query: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

export const SearchAutocomplete: React.FC<SearchAutocompleteProps> = ({
  currentTrack,
  isPlaying,
  onPlayTrack,
  onAddToQueue,
  onNavigateSearch,
  placeholder = 'What do you want to play?',
  className = '',
  autoFocus = false,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [addedTrackIds, setAddedTrackIds] = useState<Set<string>>(new Set());

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global shortcut Ctrl+K or Cmd+K to focus search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Debounced search query
  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      setResults([]);
      setLoading(false);
      setSelectedIndex(-1);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const searchRes = await PlatformService.searchTracks(clean);
        setResults(searchRes.slice(0, 7));
        setSelectedIndex(-1);
      } catch (err) {
        console.warn('[SearchAutocomplete] error:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const topResult = results[0] || null;
  const songResults = results.slice(1, 6);
  const totalNavItems = (topResult ? 1 : 0) + songResults.length + 1; // +1 for "See all results"

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen && query.trim().length >= 2) {
      setIsOpen(true);
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1 < totalNavItems ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : totalNavItems - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex === -1 || selectedIndex === totalNavItems - 1) {
        // Execute full search navigation
        if (query.trim() && onNavigateSearch) {
          onNavigateSearch(query.trim());
          setIsOpen(false);
        }
      } else if (selectedIndex === 0 && topResult) {
        // Play top result
        if (onPlayTrack) onPlayTrack(topResult);
        setIsOpen(false);
      } else {
        // Play selected song in list
        const songIdx = selectedIndex - 1;
        if (songResults[songIdx] && onPlayTrack) {
          onPlayTrack(songResults[songIdx]);
          setIsOpen(false);
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleQueueTrack = (track: Track, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddToQueue) {
      onAddToQueue(track);
      setAddedTrackIds((prev) => new Set(prev).add(track.id));
      setTimeout(() => {
        setAddedTrackIds((prev) => {
          const next = new Set(prev);
          next.delete(track.id);
          return next;
        });
      }, 2000);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  // Highlight matching letters in title
  const renderHighlightedText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <span key={i} className="text-[#1db954] font-bold">
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  const formatDuration = (sec?: number) => {
    if (!sec) return '3:30';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div ref={containerRef} className={`relative select-none ${className}`}>
      {/* Search Input Bar (Spotify Style) */}
      <div
        className={`group relative flex items-center bg-zinc-900/90 hover:bg-zinc-850 border rounded-2xl transition-all duration-200 px-3.5 py-1.5 shadow-inner ${
          isOpen
            ? 'border-[#1db954] ring-1 ring-[#1db954]/50 bg-zinc-900'
            : 'border-white/10 hover:border-white/20'
        }`}
      >
        <Search
          size={16}
          className={`shrink-0 transition-colors ${
            isOpen || query ? 'text-[#1db954]' : 'text-zinc-400 group-hover:text-zinc-200'
          }`}
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          autoFocus={autoFocus}
          placeholder={placeholder}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent px-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
        />

        {/* Status / Clear Icons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {loading && <Loader2 size={13} className="text-[#1db954] animate-spin" />}

          {query && !loading && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 text-zinc-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={13} />
            </button>
          )}

          {!query && (
            <kbd className="hidden sm:inline-block text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-400">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Floating Spotify Auto-Suggestion Dropdown */}
      {isOpen && query.trim().length >= 2 && (
        <div className="absolute top-full mt-2 left-0 right-0 sm:min-w-[420px] md:min-w-[480px] bg-zinc-950/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 text-white animate-fadeIn max-h-[82vh] flex flex-col">
          {/* Header Summary */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-zinc-900/80 via-zinc-900/40 to-transparent border-b border-white/5 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles size={12} className="text-[#1db954]" />
              Spotify Quick Suggestions
            </span>
            <span>{results.length} instant matches</span>
          </div>

          <div className="p-3 overflow-y-auto space-y-3 flex-1 custom-scrollbar">
            {/* 1. TOP RESULT (Best Match - Spotify Signature Card) */}
            {topResult && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-1">
                  Top Result
                </span>

                <div
                  onClick={() => {
                    if (onPlayTrack) onPlayTrack(topResult);
                    setIsOpen(false);
                  }}
                  className={`group relative p-3.5 rounded-2xl transition-all duration-200 cursor-pointer flex items-center justify-between overflow-hidden border ${
                    selectedIndex === 0
                      ? 'bg-zinc-800/90 border-[#1db954] shadow-lg shadow-[#1db954]/10'
                      : 'bg-zinc-900/60 hover:bg-zinc-800/70 border-white/5 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden shadow-md shrink-0">
                      <img
                        src={topResult.coverUrl}
                        alt={topResult.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {currentTrack?.id === topResult.id && isPlaying && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="flex items-end gap-0.5 h-3">
                            <span className="w-1 bg-[#1db954] animate-bounce h-3 rounded-full" />
                            <span className="w-1 bg-[#1db954] animate-bounce h-2 rounded-full delay-100" />
                            <span className="w-1 bg-[#1db954] animate-bounce h-3.5 rounded-full delay-200" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 pr-2">
                      <h4 className="text-sm font-bold text-white truncate group-hover:text-[#1db954] transition-colors">
                        {renderHighlightedText(topResult.title, query)}
                      </h4>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">{topResult.artist}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-white/10 text-white font-semibold uppercase tracking-wider">
                          Song
                        </span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono">
                          FLAC Lossless
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Play Button Pill */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleQueueTrack(topResult, e)}
                      title="Add to queue"
                      className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-300 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                    >
                      {addedTrackIds.has(topResult.id) ? (
                        <Check size={14} className="text-[#1db954]" />
                      ) : (
                        <Plus size={14} />
                      )}
                    </button>

                    <button
                      type="button"
                      className="w-10 h-10 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black flex items-center justify-center shadow-lg shadow-[#1db954]/30 hover:scale-105 active:scale-95 transition-all"
                    >
                      {currentTrack?.id === topResult.id && isPlaying ? (
                        <Pause size={18} fill="currentColor" />
                      ) : (
                        <Play size={18} fill="currentColor" className="ml-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SONGS LIST (Spotify Matching Tracks) */}
            {songResults.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider px-1 block">
                  Songs
                </span>

                <div className="space-y-0.5">
                  {songResults.map((track, idx) => {
                    const isSelected = selectedIndex === idx + 1;
                    const isCurrent = currentTrack?.id === track.id;

                    return (
                      <div
                        key={track.id}
                        onClick={() => {
                          if (onPlayTrack) onPlayTrack(track);
                          setIsOpen(false);
                        }}
                        className={`group flex items-center justify-between p-2 rounded-xl transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-zinc-800 text-white'
                            : 'hover:bg-zinc-900/80 text-zinc-300 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-zinc-800">
                            <img
                              src={track.coverUrl}
                              alt={track.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              {isCurrent && isPlaying ? (
                                <Pause size={13} className="text-white fill-white" />
                              ) : (
                                <Play size={13} className="text-white fill-white ml-0.5" />
                              )}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1 pr-2">
                            <p
                              className={`text-xs font-semibold truncate ${
                                isCurrent ? 'text-[#1db954]' : 'text-white'
                              }`}
                            >
                              {renderHighlightedText(track.title, query)}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {track.artist} {track.album ? `• ${track.album}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[10px] text-zinc-500 font-mono">
                            {formatDuration(track.duration)}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => handleQueueTrack(track, e)}
                            title="Add to queue"
                            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            {addedTrackIds.has(track.id) ? (
                              <Check size={13} className="text-[#1db954]" />
                            ) : (
                              <Plus size={13} />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Zero State */}
            {!loading && results.length === 0 && (
              <div className="py-6 text-center text-xs text-zinc-400 space-y-2">
                <Disc size={24} className="mx-auto text-zinc-600 animate-spin" />
                <p>No quick suggestions found for "{query}".</p>
                <p className="text-[11px] text-zinc-500">
                  Press Enter to search 100,000,000+ songs across Spotify, YouTube & Apple Music.
                </p>
              </div>
            )}
          </div>

          {/* 3. FOOTER: See all results */}
          <div
            onClick={() => {
              if (onNavigateSearch && query.trim()) {
                onNavigateSearch(query.trim());
                setIsOpen(false);
              }
            }}
            className={`p-3 bg-zinc-900/90 border-t border-white/5 flex items-center justify-between text-xs font-medium cursor-pointer transition-colors ${
              selectedIndex === totalNavItems - 1
                ? 'bg-[#1db954]/20 text-[#1db954]'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <span className="flex items-center gap-2">
              <Search size={14} className="text-[#1db954]" />
              See all results for <strong className="text-white">"{query}"</strong>
            </span>
            <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
              <span>Explore all</span>
              <ArrowRight size={13} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
