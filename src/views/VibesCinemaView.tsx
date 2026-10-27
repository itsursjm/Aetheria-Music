import React, { useState, useEffect, useRef } from 'react';
import { Track, LyricLine, SpotifySession } from '../types/music';
import {
  Heart,
  MessageCircle,
  Disc3,
  Sliders,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Play,
  Pause,
  Repeat,
  Shuffle,
  Music2,
  Quote,
  ShieldCheck,
  Disc,
} from 'lucide-react';
import { RessoCommentDrawer } from '../components/RessoCommentDrawer';
import { Visualizer } from '../components/Visualizer';

interface VibesCinemaViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  lyrics: LyricLine[];
  lyricsLoading: boolean;
  spotifySession: SpotifySession | null;
  discordConnected: boolean;
  repeatMode: 'off' | 'all' | 'one';
  isShuffle: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onOpenEqualizer: () => void;
  onOpenSpotifyLogin: () => void;
}

export const VibesCinemaView: React.FC<VibesCinemaViewProps> = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  lyrics,
  lyricsLoading,
  spotifySession,
  discordConnected,
  repeatMode,
  isShuffle,
  onTogglePlay,
  onSeek,
  onNext,
  onPrev,
  onToggleRepeat,
  onToggleShuffle,
  onOpenEqualizer,
  onOpenSpotifyLogin,
}) => {
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(142850);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [heartBursts, setHeartBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [viewMode, setViewMode] = useState<'split' | 'lyrics_focus' | 'visual_focus'>('split');
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

  // Active lyric calculation
  const activeLyricIndex = lyrics.findIndex((line, i) => {
    const nextLine = lyrics[i + 1];
    return currentTime >= line.time && (!nextLine || currentTime < nextLine.time);
  });

  // Auto-scroll lyrics smoothly
  useEffect(() => {
    if (lyricsContainerRef.current && activeLyricIndex >= 0) {
      const activeEl = lyricsContainerRef.current.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeLyricIndex]);

  // Double click heart burst
  const handleDoubleClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = Date.now();

    setHeartBursts((prev) => [...prev, { id: now, x, y }]);
    setTimeout(() => {
      setHeartBursts((prev) => prev.filter((h) => h.id !== now));
    }, 900);

    if (!isLiked) {
      setIsLiked(true);
      setLikeCount((prev) => prev + 1);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!currentTrack) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-zinc-500 space-y-2">
        <Music2 size={40} className="animate-pulse" />
        <p className="text-sm">Choose any track to immerse in Vibes Cinema</p>
      </div>
    );
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      className="relative w-full h-full overflow-hidden select-none bg-[#09090e] text-white flex flex-col justify-between p-6 md:p-8"
    >
      {/* 1. Ambient Background Layer */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <img
          src={currentTrack.coverUrl}
          alt={currentTrack.title}
          className="w-full h-full object-cover scale-150 blur-3xl opacity-30 transition-all duration-1000 brightness-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090e] via-[#09090e]/80 to-[#09090e]/60" />
      </div>

      {/* Floating Heart Burst Particles (Double-click) */}
      {heartBursts.map((h) => (
        <div
          key={h.id}
          className="absolute z-50 pointer-events-none animate-ping text-pink-500 drop-shadow-xl"
          style={{ left: h.x - 20, top: h.y - 20 }}
        >
          <Heart size={44} className="fill-pink-500" />
        </div>
      ))}

      {/* 2. Top Header Bar (Desktop & Cross-Platform Ergonomic) */}
      <div className="relative z-10 flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-black tracking-widest bg-gradient-to-r from-pink-500 via-purple-400 to-cyan-400 bg-clip-text text-transparent uppercase">
            Vibes Cinema
          </span>
          <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 font-bold font-mono">
            FLAC 24-bit / 96kHz Lossless
          </span>
        </div>

        {/* View Switchers (Split, Lyrics Focus, Visual Focus) */}
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center bg-black/40 border border-white/10 rounded-xl p-0.5 text-xs font-semibold">
            <button
              onClick={() => setViewMode('split')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === 'split' ? 'bg-white/15 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Split View
            </button>
            <button
              onClick={() => setViewMode('lyrics_focus')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === 'lyrics_focus' ? 'bg-white/15 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Karaoke Lyrics
            </button>
            <button
              onClick={() => setViewMode('visual_focus')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === 'visual_focus' ? 'bg-white/15 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Studio Visuals
            </button>
          </div>

          {/* Social Quick Actions */}
          <button
            onClick={() => setIsCommentOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-xs text-zinc-300 hover:text-white transition-all"
          >
            <MessageCircle size={14} className="text-pink-400" />
            <span>Vibe Thoughts (1.2k)</span>
          </button>
        </div>
      </div>

      {/* 3. Main Center Area (Responsive Grid) */}
      <div className="relative z-10 flex-1 grid grid-cols-1 md:grid-cols-12 gap-8 items-center py-6 overflow-hidden">
        {/* Left Column: Album Art & Track Identity (Columns 1-5 in split mode) */}
        {(viewMode === 'split' || viewMode === 'visual_focus') && (
          <div
            className={`flex flex-col items-center md:items-start space-y-6 ${
              viewMode === 'visual_focus' ? 'md:col-span-12 items-center' : 'md:col-span-5'
            }`}
          >
            {/* Album Vinyl Canvas with Glow */}
            <div className="relative group">
              <div className="relative w-64 h-64 md:w-80 md:h-80 rounded-3xl overflow-hidden shadow-2xl border border-white/10 group-hover:scale-[1.02] transition-transform duration-300">
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <p className="text-xs text-zinc-300 font-mono">Double-click to drop a Heart ❤️</p>
                </div>
              </div>

              {/* Ambient backlight glow */}
              <div className="absolute -inset-4 bg-gradient-to-tr from-pink-500/25 to-purple-600/25 rounded-3xl blur-2xl pointer-events-none -z-10" />
            </div>

            {/* Metadata & Quick Action Rail */}
            <div className="space-y-3 w-full max-w-sm text-center md:text-left">
              <div>
                <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white line-clamp-1 drop-shadow-md">
                  {currentTrack.title}
                </h1>
                <p className="text-sm font-semibold text-pink-400 mt-1 flex items-center justify-center md:justify-start gap-1.5">
                  <span>{currentTrack.artist}</span>
                  <span>•</span>
                  <span className="text-zinc-400 text-xs font-normal truncate">{currentTrack.album}</span>
                </p>
              </div>

              {/* Interactive Toolbar */}
              <div className="flex items-center justify-center md:justify-start gap-3 pt-1">
                <button
                  onClick={() => {
                    setIsLiked(!isLiked);
                    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isLiked
                      ? 'bg-pink-600 text-white shadow-lg shadow-pink-600/30'
                      : 'bg-white/10 hover:bg-white/15 text-zinc-300'
                  }`}
                >
                  <Heart size={14} className={isLiked ? 'fill-white' : ''} />
                  <span>{(likeCount / 1000).toFixed(1)}k</span>
                </button>

                <button
                  onClick={onOpenEqualizer}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs text-zinc-300 hover:text-white transition-all"
                >
                  <Sliders size={14} />
                  <span>10-Band EQ</span>
                </button>

                <div className="flex items-center gap-1 text-zinc-500">
                  <button
                    onClick={onPrev}
                    className="p-1.5 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    title="Previous Song (Arrow Up)"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    onClick={onNext}
                    className="p-1.5 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    title="Next Song (Arrow Down)"
                  >
                    <ChevronDown size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Synchronized Karaoke Lyrics (Columns 6-12 in split mode) */}
        {(viewMode === 'split' || viewMode === 'lyrics_focus') && (
          <div
            className={`h-full max-h-[55vh] md:max-h-[65vh] flex flex-col justify-center overflow-hidden ${
              viewMode === 'lyrics_focus' ? 'md:col-span-12 max-w-3xl mx-auto' : 'md:col-span-7'
            }`}
          >
            <div
              ref={lyricsContainerRef}
              className="w-full h-full overflow-y-auto no-scrollbar space-y-7 py-12 px-4"
            >
              {lyricsLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 text-zinc-400 py-16">
                  <div className="w-8 h-8 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs">Connecting to Synchronized Karaoke Engine...</span>
                </div>
              ) : lyrics.length > 0 ? (
                lyrics.map((line, idx) => {
                  const isActive = idx === activeLyricIndex;
                  const isPast = idx < activeLyricIndex;
                  return (
                    <p
                      key={idx}
                      onClick={() => onSeek(line.time)}
                      className={`transition-all duration-300 font-extrabold tracking-tight cursor-pointer ${
                        isActive
                          ? 'text-3xl md:text-4xl text-white scale-105 drop-shadow-[0_0_25px_rgba(236,72,153,0.9)] origin-left'
                          : isPast
                          ? 'text-lg md:text-xl text-white/35 hover:text-white/70'
                          : 'text-lg md:text-xl text-white/20 hover:text-white/60'
                      }`}
                    >
                      {line.text}
                    </p>
                  );
                })
              ) : (
                <div className="text-center py-16 space-y-3">
                  <Music2 size={40} className="text-zinc-600 mx-auto" />
                  <p className="text-base font-bold text-zinc-300">Sing along to {currentTrack.title}</p>
                  <p className="text-xs text-zinc-500">Lyrics will stream as available</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Bottom Controls & Scrubber Dock */}
      <div className="relative z-10 pt-4 border-t border-white/5 space-y-3">
        {/* Scrubber Range */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-pink-500 hover:h-2 transition-all"
          />
          <div className="flex justify-between text-xs text-zinc-400 font-mono">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback Transport Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onToggleShuffle}
              className={`p-2 rounded-xl transition-colors ${
                isShuffle ? 'text-pink-400 bg-pink-500/15' : 'text-zinc-400 hover:text-white'
              }`}
              title="Shuffle"
            >
              <Shuffle size={16} />
            </button>
            <button
              onClick={onToggleRepeat}
              className={`p-2 rounded-xl transition-colors ${
                repeatMode !== 'off' ? 'text-pink-400 bg-pink-500/15' : 'text-zinc-400 hover:text-white'
              }`}
              title="Repeat"
            >
              <Repeat size={16} />
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={onPrev}
              className="p-2.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white transition-all hover:scale-105"
            >
              <ChevronUp size={22} />
            </button>

            <button
              onClick={onTogglePlay}
              className="w-12 h-12 rounded-full bg-gradient-to-tr from-pink-600 to-purple-600 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg shadow-pink-600/30"
            >
              {isPlaying ? (
                <Pause size={20} className="fill-white" />
              ) : (
                <Play size={20} className="fill-white translate-x-0.5" />
              )}
            </button>

            <button
              onClick={onNext}
              className="p-2.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white transition-all hover:scale-105"
            >
              <ChevronDown size={22} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 hidden sm:inline">Use $\uparrow$ / $\downarrow$ arrows to change song</span>
          </div>
        </div>
      </div>

      {/* Resso Vibe Comments Drawer */}
      <RessoCommentDrawer
        isOpen={isCommentOpen}
        onClose={() => setIsCommentOpen(false)}
        track={currentTrack}
      />
    </div>
  );
};
