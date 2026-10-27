import React, { useState } from 'react';
import { Track, Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import {
  Play,
  Pause,
  Sparkles,
  Flame,
  TrendingUp,
  Heart,
  MessageCircle,
  Quote,
  Sliders,
  Disc3,
  ShieldCheck,
  Compass,
  ArrowRight,
  Clock,
  Radio,
  Plus,
} from 'lucide-react';
import { RessoCommentDrawer } from '../components/RessoCommentDrawer';

interface RessoHomeSnapshotProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, contextTracks?: Track[], contextTitle?: string) => void;
  onSelectPlaylist: (playlist: Playlist) => void;
  onOpenVibesCinema: () => void;
  onOpenImport: () => void;
  onAddToQueue: (track: Track) => void;
}

export const RessoHomeSnapshot: React.FC<RessoHomeSnapshotProps> = ({
  tracks,
  playlists,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onSelectPlaylist,
  onOpenVibesCinema,
  onOpenImport,
  onAddToQueue,
}) => {
  const [activeMood, setActiveMood] = useState<string>('all');
  const [moodTracks, setMoodTracks] = useState<Track[]>([]);
  const [loadingMood, setLoadingMood] = useState(false);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(new Set(['sp_top_1', 'sp_top_2']));

  const heroTrack = currentTrack || tracks[0];
  const quickPicks = tracks.slice(0, 6);

  const moodPills = [
    { id: 'all', label: '🔥 All Vibes' },
    { id: 'spotify_viral', label: '⚡ TikTok Viral' },
    { id: 'global_top', label: '🌍 Top 50 Charts' },
    { id: 'audiophile_flac', label: '🎧 Hi-Res FLAC' },
    { id: 'lofi_chill', label: '☕ Lo-Fi Chill' },
    { id: 'cyberpunk', label: '🌃 Night Drive' },
    { id: 'rock_legends', label: '🎸 Rock Legends' },
  ];

  const handleSelectMood = async (moodId: string) => {
    setActiveMood(moodId);
    if (moodId === 'all') {
      setMoodTracks([]);
      return;
    }

    setLoadingMood(true);
    try {
      const results = await PlatformService.getCategoryTracks(moodId);
      setMoodTracks(results);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoadingMood(false);
    }
  };

  const displayedTracks = activeMood === 'all' || moodTracks.length === 0 ? tracks : moodTracks;

  const toggleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLikedTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  // Sample community vibe quotes (Signature Resso Feature)
  const vibeQuotes = [
    {
      song: 'Starboy',
      artist: 'The Weeknd',
      quote: 'Look what you’ve done, I’m a motherf*ckin’ starboy...',
      user: 'Luna_Vibes',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100',
    },
    {
      song: 'Blinding Lights',
      artist: 'The Weeknd',
      quote: 'I said, ooh, I’m blinded by the lights, no, I can’t sleep...',
      user: 'EchoWalker',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
    },
    {
      song: 'Levitating',
      artist: 'Dua Lipa',
      quote: 'You want me, I want you, baby, my sugarboo, I’m levitating...',
      user: 'NeonDreamer',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100',
    },
  ];

  return (
    <div className="p-8 space-y-9 select-none text-white max-w-7xl mx-auto">
      {/* 1. TOP SNAPSHOT HEADER (GREETING & QUICK STATS) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-400 border border-pink-500/30 font-bold uppercase font-mono tracking-wider">
              Resso Home Snapshot
            </span>
            <span className="text-xs text-zinc-400 font-medium">• 100M+ Worldwide Unlocked</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">{greeting}</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Your personalized vibe snapshot — stream seamlessly in FLAC Lossless Audio
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenVibesCinema}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-pink-600/25 hover:scale-105 active:scale-95"
          >
            <Flame size={15} className="fill-white" />
            <span>Open Vibes Cinema</span>
          </button>

          <button
            onClick={onOpenImport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-all border border-white/5"
          >
            <Plus size={14} />
            <span>Import Playlist</span>
          </button>
        </div>
      </div>

      {/* 2. RESSO HERO SPOTLIGHT CARD (DAILY VIBE BANNER) */}
      {heroTrack && (
        <div className="relative rounded-3xl overflow-hidden p-6 md:p-8 border border-white/10 shadow-2xl group transition-all duration-300">
          {/* Ambient blurred backdrop image */}
          <div className="absolute inset-0 -z-10">
            <img
              src={heroTrack.coverUrl}
              alt={heroTrack.title}
              className="w-full h-full object-cover scale-125 blur-3xl opacity-40 brightness-75 transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Left Content */}
            <div className="md:col-span-8 space-y-4">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-[11px] px-3 py-1 rounded-full bg-pink-600/30 text-pink-300 border border-pink-500/40 font-bold uppercase tracking-wider">
                  <Sparkles size={12} className="text-pink-400" />
                  Featured Daily Vibe
                </span>
                <span className="text-[11px] text-zinc-400 font-mono">
                  {heroTrack.audioQuality}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-3xl md:text-5xl font-black tracking-tight text-white drop-shadow-md">
                  {heroTrack.title}
                </h2>
                <p className="text-base font-bold text-pink-400 flex items-center gap-2">
                  <span>{heroTrack.artist}</span>
                  <span className="text-zinc-500">•</span>
                  <span className="text-zinc-300 font-normal">{heroTrack.album}</span>
                </p>
              </div>

              {/* Resso Lyric Quote Preview */}
              <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 max-w-xl flex items-start gap-3">
                <Quote size={18} className="text-pink-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs italic text-zinc-200">
                    "Sing along in real-time with synchronized vertical lyrics & studio acoustics..."
                  </p>
                  <span className="text-[10px] text-pink-400 font-semibold mt-1 block">
                    Full Karaoke Lyrics Available in Vibes Mode
                  </span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => onPlayTrack(heroTrack)}
                  className="flex items-center gap-2.5 px-6 py-3 rounded-full bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-all shadow-xl shadow-pink-600/40 hover:scale-105 active:scale-95"
                >
                  {isPlaying && currentTrack?.id === heroTrack.id ? (
                    <>
                      <Pause size={16} className="fill-white" />
                      <span>Pause Vibe</span>
                    </>
                  ) : (
                    <>
                      <Play size={16} className="fill-white translate-x-0.5" />
                      <span>Listen Now</span>
                    </>
                  )}
                </button>

                <button
                  onClick={onOpenVibesCinema}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/10"
                >
                  <Flame size={15} className="text-pink-400" />
                  <span>Vibes Cinema</span>
                </button>

                <button
                  onClick={() => onAddToQueue(heroTrack)}
                  className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
                  title="Add to Queue"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Right Side: Artwork Vinyl Display */}
            <div className="hidden md:flex md:col-span-4 justify-center relative">
              <div className="relative group/art">
                <img
                  src={heroTrack.coverUrl}
                  alt={heroTrack.title}
                  className={`w-52 h-52 rounded-2xl object-cover shadow-2xl border border-white/15 transition-transform duration-500 ${
                    isPlaying && currentTrack?.id === heroTrack.id ? 'scale-105 shadow-pink-600/30' : ''
                  }`}
                />
                <div className="absolute -inset-4 bg-gradient-to-tr from-pink-500/30 to-purple-600/30 rounded-full blur-2xl pointer-events-none -z-10" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. JUMP BACK IN / QUICK VIBE PICKS (6-CARD HORIZONTAL GRID) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Sparkles size={16} className="text-pink-500" />
            Jump Back In
          </h3>
          <span className="text-xs text-zinc-400">Quick Access</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickPicks.map((track) => {
            const isCurrent = currentTrack?.id === track.id;
            return (
              <div
                key={track.id}
                onClick={() => onPlayTrack(track)}
                className={`flex items-center gap-3 p-2.5 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800/80 border border-white/5 hover:border-pink-500/30 transition-all cursor-pointer group shadow-sm ${
                  isCurrent ? 'bg-pink-600/15 border-pink-500/40' : ''
                }`}
              >
                <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 shadow-md">
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    {isCurrent && isPlaying ? (
                      <Pause size={18} className="text-white fill-white" />
                    ) : (
                      <Play size={18} className="text-white fill-white translate-x-0.5" />
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold truncate group-hover:text-pink-400 transition-colors ${
                      isCurrent ? 'text-pink-400' : 'text-white'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
                </div>

                <div className="pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-8 h-8 rounded-full bg-pink-600 text-white flex items-center justify-center shadow-md shadow-pink-600/30">
                    <Play size={13} className="fill-white translate-x-0.5" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. RESSO MOOD & VIBE CHIPS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Flame size={16} className="text-pink-500" />
            Vibe Moods & Radar
          </h3>
          <span className="text-xs text-zinc-400">Filter Worldwide Stream</span>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {moodPills.map((mood) => (
            <button
              key={mood.id}
              onClick={() => handleSelectMood(mood.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                activeMood === mood.id
                  ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-pink-600/25 scale-105'
                  : 'bg-zinc-900/80 text-zinc-400 hover:text-white border border-white/5 hover:border-white/10'
              }`}
            >
              {mood.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. TOP VIBE CHARTS (NUMBERED LIST WITH RANKINGS & LIKE STATS) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <TrendingUp size={16} className="text-pink-500" />
            Top Vibe Charts
          </h3>
          <span className="text-xs text-zinc-400">{displayedTracks.length} Unlocked Tracks</span>
        </div>

        {loadingMood ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-zinc-400">
            <div className="w-8 h-8 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs">Streaming vibe catalog...</span>
          </div>
        ) : (
          <div className="space-y-2">
            {displayedTracks.map((track, idx) => {
              const isSelected = currentTrack?.id === track.id;
              const isLiked = likedTrackIds.has(track.id);

              return (
                <div
                  key={track.id || idx}
                  onClick={() => onPlayTrack(track)}
                  className={`flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer group ${
                    isSelected
                      ? 'bg-pink-600/15 border border-pink-500/40'
                      : 'bg-zinc-900/40 hover:bg-zinc-800/70 border border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <span
                      className={`text-sm font-black w-6 text-center ${
                        idx < 3
                          ? 'text-pink-500 text-base scale-110 font-mono'
                          : 'text-zinc-500 font-mono'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <img
                      src={track.coverUrl}
                      alt={track.title}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs md:text-sm font-bold truncate group-hover:text-pink-400 transition-colors ${
                          isSelected ? 'text-pink-400' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
                    </div>

                    <div className="hidden md:block min-w-0 w-1/4 text-xs text-zinc-400 truncate">
                      {track.album}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pl-3">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-zinc-400 font-mono hidden sm:inline">
                      FLAC 24-bit
                    </span>

                    <button
                      onClick={(e) => toggleLike(track.id, e)}
                      className={`p-2 rounded-full transition-colors ${
                        isLiked ? 'text-pink-500' : 'text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <Heart size={16} className={isLiked ? 'fill-pink-500' : ''} />
                    </button>

                    <button className="w-9 h-9 rounded-full bg-white/10 hover:bg-pink-600 hover:text-white text-zinc-300 flex items-center justify-center transition-all hover:scale-105">
                      {isSelected && isPlaying ? (
                        <Pause size={14} className="fill-current" />
                      ) : (
                        <Play size={14} className="fill-current translate-x-0.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. RESSO VIBE QUOTES COMMUNITY SHOWCASE */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Quote size={16} className="text-pink-500" />
            Vibe Quotes & Thoughts
          </h3>
          <button
            onClick={() => setIsCommentOpen(true)}
            className="text-xs text-pink-400 hover:text-pink-300 font-semibold"
          >
            Join Conversation &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {vibeQuotes.map((vq, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 hover:border-pink-500/20 transition-all space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={vq.avatar}
                  alt={vq.user}
                  className="w-7 h-7 rounded-full object-cover border border-white/10"
                />
                <div>
                  <p className="text-xs font-semibold text-zinc-300">{vq.user}</p>
                  <p className="text-[10px] text-zinc-500">
                    on {vq.song} • {vq.artist}
                  </p>
                </div>
              </div>
              <p className="text-xs italic text-zinc-200 leading-relaxed font-serif">
                "{vq.quote}"
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 7. CURATED PLAYLISTS GRID */}
      {playlists.length > 0 && (
        <div className="space-y-4 pt-2 pb-8">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Disc3 size={16} className="text-purple-400" />
              Curated Vibe Playlists
            </h3>
            <span className="text-xs text-zinc-400">{playlists.length} Collections</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onSelectPlaylist(pl)}
                className="p-3 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800/80 border border-white/5 hover:border-pink-500/30 transition-all cursor-pointer group"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden mb-2.5 shadow-md">
                  <img
                    src={pl.coverUrl}
                    alt={pl.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-10 h-10 rounded-full bg-pink-600 text-white flex items-center justify-center shadow-lg shadow-pink-600/40">
                      <Play size={16} className="fill-white translate-x-0.5" />
                    </div>
                  </div>
                </div>
                <p className="text-xs font-bold text-white truncate group-hover:text-pink-400 transition-colors">
                  {pl.title}
                </p>
                <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                  {pl.trackCount} songs • {pl.platform === 'spotify' ? 'Spotify' : 'FLAC Vault'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resso Comments Drawer */}
      <RessoCommentDrawer
        isOpen={isCommentOpen}
        onClose={() => setIsCommentOpen(false)}
        track={heroTrack}
      />
    </div>
  );
};
