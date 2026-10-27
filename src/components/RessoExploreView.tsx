import React, { useState } from 'react';
import { Track, Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Search, Flame, TrendingUp, Sparkles, Play, Music, Radio, X } from 'lucide-react';

interface RessoExploreViewProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onSelectPlaylist: (playlist: Playlist) => void;
}

export const RessoExploreView: React.FC<RessoExploreViewProps> = ({
  tracks,
  playlists,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onSelectPlaylist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', label: '🔥 For You' },
    { id: 'spotify_viral', label: '⚡ Viral Hits' },
    { id: 'global_top', label: '🌍 Top 50' },
    { id: 'audiophile_flac', label: '🎧 Hi-Res FLAC' },
    { id: 'lofi_chill', label: '☕ Lo-Fi Beats' },
    { id: 'cyberpunk', label: '🌃 Night Drive' },
    { id: 'rock_legends', label: '🎸 Rock Legends' },
  ];

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await PlatformService.searchTracks(query);
      setSearchResults(results);
    } catch (e) {
      console.warn('Search error:', e);
    } finally {
      setIsSearching(false);
    }
  };

  const displayedTracks = searchResults.length > 0 ? searchResults : tracks;

  return (
    <div className="w-full h-full overflow-y-auto no-scrollbar bg-zinc-950 text-white p-4 space-y-6 select-none pb-24">
      {/* Top Search Bar (Android Style) */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search size={16} className="absolute left-3.5 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search 100M+ songs, artists, vibes..."
            className="w-full bg-zinc-900 border border-white/10 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
          />
          {searchQuery && (
            <button
              onClick={() => handleSearch('')}
              className="absolute right-3 text-zinc-400 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Category Chips */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              setActiveCategory(c.id);
              if (c.id !== 'all') {
                handleSearch(c.label.replace(/[^a-zA-Z ]/g, ''));
              } else {
                setSearchResults([]);
              }
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              activeCategory === c.id
                ? 'bg-pink-600 text-white shadow-md shadow-pink-600/30'
                : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Resso Featured Vibe Banners */}
      {!searchQuery && (
        <div className="grid grid-cols-2 gap-3">
          <div
            onClick={() => tracks[0] && onPlayTrack(tracks[0])}
            className="relative h-28 rounded-2xl overflow-hidden p-3 flex flex-col justify-between cursor-pointer group shadow-lg"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-900 to-pink-600 opacity-90 group-hover:scale-105 transition-transform" />
            <span className="relative text-[10px] uppercase font-mono font-bold tracking-wider text-white/80">
              Daily Mix
            </span>
            <div className="relative">
              <h4 className="text-sm font-black text-white">Today's Hot Vibes</h4>
              <p className="text-[10px] text-white/80">Personalized for you</p>
            </div>
          </div>

          <div
            onClick={() => tracks[1] && onPlayTrack(tracks[1])}
            className="relative h-28 rounded-2xl overflow-hidden p-3 flex flex-col justify-between cursor-pointer group shadow-lg"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900 to-blue-600 opacity-90 group-hover:scale-105 transition-transform" />
            <span className="relative text-[10px] uppercase font-mono font-bold tracking-wider text-white/80">
              Lossless
            </span>
            <div className="relative">
              <h4 className="text-sm font-black text-white">Hi-Res FLAC Vault</h4>
              <p className="text-[10px] text-white/80">24-bit Studio Sound</p>
            </div>
          </div>
        </div>
      )}

      {/* Trending Songs Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5 text-white">
            <TrendingUp size={16} className="text-pink-500" />
            {searchQuery ? `Search Results (${displayedTracks.length})` : 'Trending Now'}
          </h3>
          <span className="text-[10px] text-zinc-500">100M+ Worldwide</span>
        </div>

        {isSearching ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-zinc-400">
            <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Searching songs...</span>
          </div>
        ) : (
          <div className="space-y-2">
            {displayedTracks.map((track, idx) => {
              const isSelected = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id || idx}
                  onClick={() => onPlayTrack(track)}
                  className={`flex items-center justify-between p-2.5 rounded-2xl transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-pink-600/15 border border-pink-500/30'
                      : 'bg-zinc-900/60 hover:bg-zinc-800/80 border border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`text-xs font-black w-4 text-center ${
                        idx < 3 ? 'text-pink-500' : 'text-zinc-500'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <img
                      src={track.coverUrl}
                      alt={track.title}
                      className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold truncate ${
                          isSelected ? 'text-pink-400' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate">{track.artist}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-2">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-zinc-400 font-mono">
                      FLAC
                    </span>
                    <button className="w-8 h-8 rounded-full bg-white/10 hover:bg-pink-600 hover:text-white text-zinc-300 flex items-center justify-center transition-colors">
                      {isSelected && isPlaying ? (
                        <span className="w-2.5 h-2.5 bg-pink-500 rounded-sm animate-pulse" />
                      ) : (
                        <Play size={13} className="fill-current translate-x-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Featured Playlists */}
      {!searchQuery && playlists.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5 text-white">
            <Sparkles size={16} className="text-purple-400" />
            Curated Vibe Playlists
          </h3>

          <div className="grid grid-cols-2 gap-3">
            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onSelectPlaylist(pl)}
                className="p-2.5 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-pink-500/30 transition-all cursor-pointer group"
              >
                <img
                  src={pl.coverUrl}
                  alt={pl.title}
                  className="w-full aspect-square rounded-xl object-cover mb-2 group-hover:scale-[1.02] transition-transform"
                />
                <p className="text-xs font-bold text-white truncate">{pl.title}</p>
                <p className="text-[10px] text-zinc-400 truncate">{pl.trackCount} tracks</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
