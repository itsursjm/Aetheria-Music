import React, { useState, useEffect } from 'react';
import { Track } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Search, Play, Pause, Plus, Sparkles, Filter, ExternalLink, Disc, Globe2, Check, ArrowRight } from 'lucide-react';

interface SearchViewProps {
  initialQuery?: string;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, contextTracks?: Track[], contextTitle?: string) => void;
  onAddToQueue: (track: Track) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  initialQuery = '',
  currentTrack,
  isPlaying,
  onPlayTrack,
  onAddToQueue,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'spotify' | 'youtube' | 'amazon' | 'flac'>('all');
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [addedTrackIds, setAddedTrackIds] = useState<Set<string>>(new Set());

  // Listen to initialQuery changes
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQuery(initialQuery);
      handleSearch(undefined, initialQuery.trim());
    }
  }, [initialQuery]);

  // Live Spotify-style auto-search as user types (debounced 250ms)
  useEffect(() => {
    const clean = query.trim();
    if (clean.length >= 2) {
      const timer = setTimeout(() => {
        handleSearch(undefined, clean);
      }, 250);
      return () => clearTimeout(timer);
    } else if (clean.length === 0) {
      setResults([]);
      setHasSearched(false);
    }
  }, [query, selectedPlatform]);

  const popularSearches = [
    'The Weeknd',
    'Taylor Swift',
    'Billie Eilish',
    'Daft Punk',
    'Dua Lipa',
    'Linkin Park',
    'Synthwave',
    'Lofi Chill Beats',
    'Hans Zimmer',
    'Coldplay',
    'Imagine Dragons',
    'Eminem',
  ];

  const handleSearch = async (e?: React.FormEvent, searchQuery?: string) => {
    if (e) e.preventDefault();
    const q = searchQuery !== undefined ? searchQuery : query;
    if (!q.trim()) return;

    if (searchQuery !== undefined) setQuery(searchQuery);

    setLoading(true);
    setHasSearched(true);

    try {
      const searchRes = await PlatformService.searchTracks(q.trim(), selectedPlatform);
      setResults(searchRes);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const platforms = [
    { id: 'all', label: 'All Worldwide Sources (100M+)' },
    { id: 'spotify', label: 'Spotify Worldwide' },
    { id: 'youtube', label: 'YouTube Music Full' },
    { id: 'flac', label: 'Lossless FLAC Master' },
  ];

  const filteredResults = results.filter((track) => {
    if (selectedPlatform === 'all') return true;
    if (selectedPlatform === 'flac') return track.isFlac;
    return track.platform === selectedPlatform;
  });

  return (
    <div className="p-8 space-y-6 select-none text-white max-w-5xl">
      {/* Search Bar & Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            Worldwide Unlocked Music Search
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1">
              <Globe2 size={12} /> Full Songs Unlocked
            </span>
          </h1>
          <p className="text-xs text-zinc-400">
            Search 100,000,000+ tracks across Spotify, YouTube Music, and Amazon Music without 30-second cutoffs
          </p>
        </div>

        <form onSubmit={(e) => handleSearch(e)} className="relative">
          <Search size={20} className="absolute left-4 top-3.5 text-zinc-400" />
          <input
            type="text"
            placeholder="Search any artist, song, album, or paste direct URLs worldwide..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-zinc-900/80 border border-white/10 rounded-2xl pl-12 pr-28 py-3.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 shadow-xl"
          />
          <button
            type="submit"
            disabled={loading}
            className="absolute right-2 top-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:shadow-lg hover:shadow-cyan-500/25 transition-all disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-zinc-500 flex items-center gap-1 mr-1">
            <Filter size={12} /> Source:
          </span>
          {platforms.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPlatform(p.id as any)}
              className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                selectedPlatform === p.id
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm shadow-cyan-500/20 font-medium'
                  : 'bg-white/5 text-zinc-400 border-white/5 hover:border-white/20 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Popular Trending Suggestions */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-zinc-500 mr-1">Popular:</span>
          {popularSearches.map((term) => (
            <button
              key={term}
              onClick={() => handleSearch(undefined, term)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900/80 hover:bg-white/10 text-zinc-400 hover:text-cyan-300 border border-white/5 transition-all"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Results Section */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
            <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-xs">Searching 100M+ worldwide tracks & resolving full audio streams...</p>
          </div>
        ) : filteredResults.length > 0 ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1.5 font-medium text-white">
                <Sparkles size={14} className="text-[#1db954]" />
                {filteredResults.length} tracks matched worldwide
              </span>
              <span className="text-[#1db954] font-mono text-[11px] bg-[#1db954]/10 px-2 py-0.5 rounded-full border border-[#1db954]/20">
                ✔ 100% Full Unlocked Audio
              </span>
            </div>

            {/* Spotify Signature Split: Top Result (Left) + Top Songs (Right) */}
            {filteredResults.length >= 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Top Result Card */}
                <div className="lg:col-span-5 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Top Result</h3>
                  <div
                    onClick={() => onPlayTrack(filteredResults[0])}
                    className="group relative p-5 rounded-3xl bg-zinc-900/60 hover:bg-zinc-850/80 border border-white/5 hover:border-white/15 transition-all duration-300 cursor-pointer shadow-xl flex flex-col justify-between h-[230px] overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#1db954]/10 rounded-full blur-2xl pointer-events-none" />

                    <div className="relative w-24 h-24 rounded-2xl overflow-hidden shadow-2xl shrink-0">
                      <img
                        src={filteredResults[0].coverUrl}
                        alt={filteredResults[0].title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {currentTrack?.id === filteredResults[0].id && isPlaying && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="flex items-end gap-1 h-4">
                            <span className="w-1 bg-[#1db954] animate-bounce h-4 rounded-full" />
                            <span className="w-1 bg-[#1db954] animate-bounce h-2 rounded-full delay-100" />
                            <span className="w-1 bg-[#1db954] animate-bounce h-5 rounded-full delay-200" />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-end justify-between mt-auto">
                      <div className="min-w-0 pr-3">
                        <h4 className="text-lg font-bold text-white truncate group-hover:text-[#1db954] transition-colors">
                          {filteredResults[0].title}
                        </h4>
                        <p className="text-xs text-zinc-400 truncate mt-0.5">
                          {filteredResults[0].artist}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-white font-bold uppercase">
                            Song
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono">
                            FLAC Lossless
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="w-12 h-12 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black flex items-center justify-center shadow-xl shadow-[#1db954]/30 group-hover:scale-110 active:scale-95 transition-all shrink-0"
                      >
                        {currentTrack?.id === filteredResults[0].id && isPlaying ? (
                          <Pause size={20} fill="currentColor" />
                        ) : (
                          <Play size={20} fill="currentColor" className="ml-1" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right: Top 4 Matching Songs */}
                <div className="lg:col-span-7 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Songs</h3>
                  <div className="space-y-1">
                    {filteredResults.slice(0, 4).map((track) => {
                      const isCurrent = currentTrack?.id === track.id;
                      return (
                        <div
                          key={track.id}
                          onClick={() => onPlayTrack(track, filteredResults, `Search: ${query}`)}
                          className={`group flex items-center justify-between p-2.5 rounded-2xl transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-zinc-800 border border-[#1db954]/30'
                              : 'bg-zinc-900/40 hover:bg-zinc-800/60 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-zinc-800">
                              <img
                                src={track.coverUrl}
                                alt={track.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                {isCurrent && isPlaying ? (
                                  <Pause size={14} className="text-white fill-white" />
                                ) : (
                                  <Play size={14} className="text-white fill-white ml-0.5" />
                                )}
                              </div>
                            </div>

                            <div className="min-w-0 flex-1 pr-2">
                              <p className={`text-xs font-semibold truncate ${isCurrent ? 'text-[#1db954]' : 'text-white'}`}>
                                {track.title}
                              </p>
                              <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="text-[10px] text-zinc-500 font-mono">
                              {Math.floor(track.duration / 60)}:{String(Math.floor(track.duration % 60)).padStart(2, '0')}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddToQueue(track);
                                setAddedTrackIds((prev) => new Set(prev).add(track.id));
                              }}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                              title="Add to Queue"
                            >
                              {addedTrackIds.has(track.id) ? (
                                <Check size={14} className="text-[#1db954]" />
                              ) : (
                                <Plus size={14} />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Complete Catalog Results List */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">All Results</h3>
              {filteredResults.map((track) => {
                const isCurrent = currentTrack?.id === track.id;

                return (
                  <div
                    key={track.id}
                    className={`group flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'bg-[#1db954]/10 border-[#1db954]/40 shadow-md'
                        : 'bg-zinc-900/40 border-white/5 hover:bg-white/10 hover:border-white/15'
                    }`}
                  >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      onClick={() => onPlayTrack(track, filteredResults, `Search: ${query}`)}
                      className="relative shrink-0 cursor-pointer"
                    >
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-12 h-12 rounded-xl object-cover shadow"
                      />
                      <div
                        className={`absolute inset-0 rounded-xl bg-black/40 flex items-center justify-center transition-opacity ${
                          isCurrent && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Play size={16} fill="white" className="text-white" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        onClick={() => onPlayTrack(track, filteredResults, `Search: ${query}`)}
                        className="text-xs font-semibold text-white truncate cursor-pointer group-hover:text-cyan-400 transition-colors"
                      >
                        {track.title}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-mono">
                          {track.audioQuality}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {Math.floor(track.duration / 60)}:{String(Math.floor(track.duration % 60)).padStart(2, '0')}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono">
                          Full Track
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => onAddToQueue(track)}
                      className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                      title="Add to Up Next Queue"
                    >
                      <Plus size={16} />
                    </button>

                    <button
                      onClick={() => onPlayTrack(track)}
                      className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-gradient-to-r hover:from-purple-600 hover:to-cyan-500 text-white text-xs font-semibold transition-all"
                    >
                      Play Full Song
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        ) : hasSearched ? (
          <div className="text-center py-20 text-zinc-500 text-xs">
            No tracks found matching "{query}". Try a different artist or song name!
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500 text-xs">
            <Disc size={36} className="mb-2 opacity-30 text-cyan-400" />
            <p>Search any song, artist, album, or genre to stream unlocked full tracks from Spotify, YouTube Music, and Amazon Music.</p>
          </div>
        )}
      </div>
    </div>
  );
};
