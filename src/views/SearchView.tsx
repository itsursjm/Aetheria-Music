import React, { useState } from 'react';
import { Track } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Search, Play, Plus, Sparkles, Filter, ExternalLink, Disc, Globe2 } from 'lucide-react';

interface SearchViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  currentTrack,
  isPlaying,
  onPlayTrack,
  onAddToQueue,
}) => {
  const [query, setQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | 'spotify' | 'youtube' | 'amazon' | 'flac'>('all');
  const [results, setResults] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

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
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-3">
              <span>{filteredResults.length} tracks matched worldwide</span>
              <span className="text-emerald-400 font-mono text-[11px]">✔ 100% Full Duration Unlocked</span>
            </div>
            {filteredResults.map((track) => {
              const isCurrent = currentTrack?.id === track.id;

              return (
                <div
                  key={track.id}
                  className={`group flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-purple-950/30 border-purple-500/40 shadow-md'
                      : 'bg-zinc-900/40 border-white/5 hover:bg-white/10 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div
                      onClick={() => onPlayTrack(track)}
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
                        onClick={() => onPlayTrack(track)}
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
