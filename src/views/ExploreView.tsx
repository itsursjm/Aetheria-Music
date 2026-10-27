import React, { useState } from 'react';
import { Track, Playlist } from '../types/music';
import { Visualizer } from '../components/Visualizer';
import { PlatformService } from '../services/platformService';
import {
  Play,
  Pause,
  Sparkles,
  Disc,
  Flame,
  ArrowUpRight,
  CloudLightning,
  ShieldCheck,
  Compass,
  Radio,
  Plus,
  Clock,
  Heart,
} from 'lucide-react';

interface ExploreViewProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onSelectPlaylist: (playlist: Playlist) => void;
  onOpenImport: () => void;
  onAddToQueue: (track: Track) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  tracks,
  playlists,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onSelectPlaylist,
  onOpenImport,
  onAddToQueue,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [categoryTracks, setCategoryTracks] = useState<Track[]>([]);
  const [loadingCategory, setLoadingCategory] = useState(false);

  const heroTrack = tracks[0];
  const quickAccessItems = tracks.slice(0, 6);

  const categories = [
    { id: 'all', label: 'All Releases' },
    { id: 'global_top', label: 'Global Top 50' },
    { id: 'spotify_viral', label: 'Spotify Viral Hits' },
    { id: 'cyberpunk', label: 'Synthwave & Cyber' },
    { id: 'audiophile_flac', label: 'Hi-Res FLAC Master' },
    { id: 'rock_legends', label: 'Rock Legends' },
    { id: 'lofi_chill', label: 'Lo-Fi Chill Beats' },
    { id: 'cinematic', label: 'Cinematic & Strings' },
    { id: 'hiphop', label: 'Hip-Hop & Trap' },
  ];

  const handleSelectCategory = async (catId: string) => {
    setActiveCategory(catId);
    if (catId === 'all') {
      setCategoryTracks([]);
      return;
    }

    setLoadingCategory(true);
    try {
      const results = await PlatformService.getCategoryTracks(catId);
      setCategoryTracks(results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingCategory(false);
    }
  };

  const displayedTracks = activeCategory === 'all' || categoryTracks.length === 0 ? tracks : categoryTracks;

  // Determine greeting based on local time
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="p-8 space-y-8 select-none text-white max-w-7xl">
      {/* Top Greeting Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">{greeting}</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Stream 100M+ unlocked full songs across Spotify, YouTube Music, and Amazon Music
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenImport}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-all border border-white/5"
          >
            <CloudLightning size={14} className="text-[#1db954]" />
            <span>Import Playlist</span>
          </button>
        </div>
      </div>

      {/* Quick Access Grid (Spotify-inspired 6-card quick launch) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {quickAccessItems.map((item) => {
          const isCurrent = currentTrack?.id === item.id;

          return (
            <div
              key={item.id}
              onClick={() => onPlayTrack(item)}
              className="group relative flex items-center bg-white/5 hover:bg-white/10 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 border border-white/5 hover:border-white/10"
            >
              <img
                src={item.coverUrl}
                alt={item.title}
                className="w-16 h-16 object-cover shrink-0"
              />
              <div className="p-3 min-w-0 flex-1 flex flex-col justify-center">
                <p className="text-xs font-bold text-white truncate group-hover:text-[#1db954] transition-colors">
                  {item.title}
                </p>
                <p className="text-[11px] text-zinc-400 truncate">{item.artist}</p>
              </div>

              {/* Floating Green Play Button on Hover */}
              <div className="pr-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                <button
                  className="w-10 h-10 rounded-full bg-[#1db954] text-black flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform"
                  title="Play"
                >
                  {isCurrent && isPlaying ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dynamic Ambient Hero Release Card */}
      {heroTrack && (
        <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-r from-emerald-950/30 via-zinc-900/60 to-black/80 p-8 backdrop-blur-2xl shadow-2xl">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#1db954]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 justify-between">
            <div className="space-y-4 max-w-lg">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-full bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/30">
                  <Sparkles size={11} /> Featured Hi-Res Release
                </span>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/10 text-zinc-300">
                  Full Song Unlocked
                </span>
              </div>

              <div>
                <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-1">
                  {heroTrack.title}
                </h2>
                <p className="text-zinc-300 text-sm font-medium">
                  {heroTrack.artist} &bull; <span className="text-zinc-400">{heroTrack.album}</span>
                </p>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                Streamed in pristine bit-perfect lossless quality with active 10-band DSP shaping and real-time Discord Rich Presence registered directly as Spotify.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => onPlayTrack(heroTrack)}
                  className="flex items-center gap-2.5 px-7 py-3 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#1db954]/30"
                >
                  {currentTrack?.id === heroTrack.id && isPlaying ? (
                    <>
                      <Pause size={15} fill="currentColor" /> Playing
                    </>
                  ) : (
                    <>
                      <Play size={15} fill="currentColor" className="ml-0.5" /> Play Full Song
                    </>
                  )}
                </button>

                <button
                  onClick={() => onAddToQueue(heroTrack)}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/10 text-xs font-semibold transition-all"
                >
                  <Plus size={15} /> Add to Queue
                </button>
              </div>
            </div>

            {/* Visualizer & Cover Card */}
            <div className="w-full md:w-80 flex flex-col gap-3">
              <div className="relative group rounded-2xl overflow-hidden shadow-2xl border border-white/10 aspect-square max-h-56">
                <img
                  src={heroTrack.coverUrl}
                  alt={heroTrack.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                  <div className="text-xs">
                    <p className="font-semibold text-white">{heroTrack.album}</p>
                    <p className="text-[10px] text-[#1db954] font-mono">100% Unlocked Stream &bull; FLAC Lossless</p>
                  </div>
                </div>
              </div>

              {/* Live Spectrum Visualizer */}
              <Visualizer isPlaying={isPlaying} />
            </div>
          </div>
        </div>
      )}

      {/* Modern Filter Category Pills */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Compass size={14} className="text-[#1db954]" /> Browse Worldwide Categories
          </p>
          <span className="text-[11px] text-zinc-500 font-mono">100M+ Unlocked Tracks</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => handleSelectCategory(c.id)}
              className={`text-xs px-4 py-2 rounded-full font-medium transition-all ${
                activeCategory === c.id
                  ? 'bg-white text-black font-bold shadow-lg'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/5'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tracks Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="text-purple-400" size={20} />
            <h3 className="text-lg font-bold text-white">
              {activeCategory === 'all'
                ? 'Trending Songs'
                : categories.find((c) => c.id === activeCategory)?.label || 'Worldwide Tracks'}
            </h3>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono text-[11px]">
            Full Length Audio
          </span>
        </div>

        {loadingCategory ? (
          <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
            <div className="w-8 h-8 border-2 border-[#1db954] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-xs">Fetching worldwide catalog tracks...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayedTracks.map((track) => {
              const isCurrent = currentTrack?.id === track.id;

              return (
                <div
                  key={track.id}
                  className={`group flex items-center justify-between p-3 rounded-2xl border transition-all ${
                    isCurrent
                      ? 'bg-[#1db954]/10 border-[#1db954]/40 shadow-lg'
                      : 'bg-zinc-900/40 border-white/5 hover:bg-white/10 hover:border-white/15'
                  }`}
                >
                  <div
                    onClick={() => onPlayTrack(track)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-14 h-14 rounded-xl object-cover shadow"
                      />
                      <div
                        className={`absolute inset-0 rounded-xl bg-black/50 flex items-center justify-center transition-opacity ${
                          isCurrent && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <div className="w-3.5 h-3.5 bg-[#1db954] rounded-full animate-ping" />
                        ) : (
                          <Play size={18} fill="white" className="text-white ml-0.5" />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate group-hover:text-[#1db954] transition-colors">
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
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onAddToQueue(track)}
                    className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors ml-2"
                    title="Add to queue"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Worldwide Playlists Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Disc className="text-[#1db954]" size={20} />
            <h3 className="text-lg font-bold text-white">Popular Playlists</h3>
          </div>
          <button
            onClick={onOpenImport}
            className="text-xs text-[#1db954] hover:underline flex items-center gap-1 font-semibold"
          >
            + Connect Any Playlist
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => onSelectPlaylist(pl)}
              className="group cursor-pointer p-3.5 rounded-2xl bg-zinc-900/50 hover:bg-zinc-900/90 border border-white/5 hover:border-white/15 transition-all duration-300 shadow-md flex flex-col justify-between"
            >
              <div>
                <div className="relative rounded-xl overflow-hidden mb-3 aspect-square shadow-lg">
                  <img
                    src={pl.coverUrl}
                    alt={pl.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Circular Hover Play Button like Spotify */}
                  <div className="absolute right-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                    <button className="w-10 h-10 rounded-full bg-[#1db954] text-black flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform">
                      <Play size={16} fill="currentColor" className="ml-0.5" />
                    </button>
                  </div>
                </div>
                <h4 className="text-xs font-bold text-white truncate group-hover:text-[#1db954] transition-colors">
                  {pl.title}
                </h4>
                <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1 leading-snug">
                  {pl.description}
                </p>
              </div>

              <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono mt-3 pt-2 border-t border-white/5">
                <span>{pl.trackCount} Tracks</span>
                <span className="capitalize text-[#1db954] font-semibold">{pl.platform}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
