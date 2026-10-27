import React, { useState, useEffect, useRef } from 'react';
import { Track, LyricLine, EqualizerSettings, SpotifySession } from '../types/music';
import {
  Heart,
  MessageCircle,
  Music2,
  Sliders,
  Disc,
  Disc3,
  Share2,
  Play,
  Pause,
  ChevronUp,
  ChevronDown,
  Volume2,
  VolumeX,
  Sparkles,
  Repeat,
  Shuffle,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import { RessoCommentDrawer } from './RessoCommentDrawer';

interface RessoVibesPlayerProps {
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
  onOpenSettings: () => void;
}

export const RessoVibesPlayer: React.FC<RessoVibesPlayerProps> = ({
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
  onOpenSettings,
}) => {
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(142850);
  const [isCommentOpen, setIsCommentOpen] = useState(false);
  const [vibeMode, setVibeMode] = useState<'lyrics' | 'visualizer'>('lyrics');
  const [showPlayPop, setShowPlayPop] = useState(false);
  const [heartBursts, setHeartBursts] = useState<{ id: number; x: number; y: number }[]>([]);

  // Gestures state
  const touchStartY = useRef<number | null>(null);
  const lastTapTime = useRef<number>(0);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

  // Active lyric index
  const activeLyricIndex = lyrics.findIndex((line, i) => {
    const nextLine = lyrics[i + 1];
    return currentTime >= line.time && (!nextLine || currentTime < nextLine.time);
  });

  // Auto-scroll lyrics smoothly to active line
  useEffect(() => {
    if (lyricsContainerRef.current && activeLyricIndex >= 0) {
      const activeEl = lyricsContainerRef.current.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeLyricIndex]);

  // Screen Tap / Double-tap detection
  const handleScreenClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const timeDiff = now - lastTapTime.current;

    if (timeDiff < 300) {
      // Double Tap -> Heart Burst (Resso Signature)
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setHeartBursts((prev) => [...prev, { id: now, x, y }]);
      setTimeout(() => {
        setHeartBursts((prev) => prev.filter((h) => h.id !== now));
      }, 1000);

      if (!isLiked) {
        setIsLiked(true);
        setLikeCount((prev) => prev + 1);
      }
    } else {
      // Single Tap -> Play / Pause Pop
      onTogglePlay();
      setShowPlayPop(true);
      setTimeout(() => setShowPlayPop(false), 600);
    }
    lastTapTime.current = now;
  };

  // Touch Swipe for Next/Prev (Mobile & PWA)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (diff > 50) {
      onNext(); // Swiped UP -> Next Song
    } else if (diff < -50) {
      onPrev(); // Swiped DOWN -> Previous Song
    }
    touchStartY.current = null;
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!currentTrack) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black text-white">
        <p className="text-zinc-500 text-sm">Select a song to start Resso Vibes</p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none bg-black flex flex-col justify-between"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 1. Immersive Ambient Background Layer */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src={currentTrack.coverUrl}
          alt={currentTrack.title}
          className="w-full h-full object-cover scale-125 blur-3xl opacity-50 transition-all duration-1000 brightness-75"
        />
        {/* Animated Radial Lighting Pulse */}
        <div
          className={`absolute inset-0 bg-radial from-pink-600/20 via-purple-900/30 to-black/90 transition-opacity duration-1000 ${
            isPlaying ? 'opacity-90 animate-pulse' : 'opacity-60'
          }`}
        />
        {/* Dark Vignette Overlay for Crisp Contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90" />
      </div>

      {/* Floating Heart Burst Particles (Double-tap) */}
      {heartBursts.map((h) => (
        <div
          key={h.id}
          className="absolute z-40 pointer-events-none animate-ping text-pink-500 drop-shadow-lg"
          style={{ left: h.x - 24, top: h.y - 24 }}
        >
          <Heart size={48} className="fill-pink-500" />
        </div>
      ))}

      {/* Play/Pause Center Pop Animation */}
      {showPlayPop && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="w-20 h-20 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white scale-125 transition-all animate-bounce">
            {isPlaying ? <Play size={36} className="fill-white translate-x-0.5" /> : <Pause size={36} className="fill-white" />}
          </div>
        </div>
      )}

      {/* 2. Top Bar (Android Resso Vibe Header) */}
      <div className="relative z-20 flex items-center justify-between px-5 pt-3 pb-2 text-white">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-extrabold tracking-wider bg-gradient-to-r from-pink-500 to-purple-400 bg-clip-text text-transparent uppercase">
            Resso Vibes
          </span>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 font-bold font-mono">
            FLAC 24-bit
          </span>
        </div>

        {/* Discord & Spotify Live Indicators */}
        <div className="flex items-center gap-2">
          {discordConnected && (
            <button
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-[10px] text-zinc-300 transition-all"
              title="Discord 24/7 Rich Presence Active"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#1db954] animate-pulse" />
              <Disc size={11} className="text-[#1db954]" />
              <span className="font-semibold text-white">Discord</span>
            </button>
          )}

          <button
            onClick={onOpenSpotifyLogin}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1db954]/20 hover:bg-[#1db954]/30 backdrop-blur-md border border-[#1db954]/40 text-[10px] text-[#1db954] transition-all font-semibold"
          >
            {spotifySession ? spotifySession.user.displayName : 'Connect Spotify'}
          </button>
        </div>
      </div>

      {/* 3. Center Interactive Canvas (Lyrics or Visualizer) */}
      <div
        className="relative z-10 flex-1 flex items-center justify-center px-6 overflow-hidden cursor-pointer"
        onClick={handleScreenClick}
      >
        {vibeMode === 'lyrics' ? (
          /* Resso Synchronized Vertical Karaoke Lyrics */
          <div
            ref={lyricsContainerRef}
            className="w-full h-full max-h-[50vh] overflow-y-auto no-scrollbar flex flex-col items-center justify-center space-y-7 text-center py-10"
          >
            {lyricsLoading ? (
              <div className="flex flex-col items-center gap-2 text-zinc-400">
                <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs">Fetching dynamic lyrics...</span>
              </div>
            ) : lyrics.length > 0 ? (
              lyrics.map((line, idx) => {
                const isActive = idx === activeLyricIndex;
                const isPast = idx < activeLyricIndex;
                return (
                  <p
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(line.time);
                    }}
                    className={`transition-all duration-300 font-bold tracking-tight cursor-pointer ${
                      isActive
                        ? 'text-2xl md:text-3xl text-white scale-110 drop-shadow-[0_0_20px_rgba(236,72,153,0.8)]'
                        : isPast
                        ? 'text-lg md:text-xl text-white/40 hover:text-white/70'
                        : 'text-lg md:text-xl text-white/20 hover:text-white/60'
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })
            ) : (
              <div className="text-center space-y-3">
                <Music2 size={36} className="text-zinc-500 mx-auto animate-bounce" />
                <p className="text-sm font-semibold text-zinc-300">Sing along to {currentTrack.title}</p>
                <p className="text-xs text-zinc-500">Tap anywhere to play or pause</p>
              </div>
            )}
          </div>
        ) : (
          /* Resso Vinyl Disc & Visualizer Mode */
          <div className="flex flex-col items-center justify-center space-y-6">
            <div className="relative group">
              <div
                className={`w-60 h-60 md:w-64 md:h-64 rounded-full p-2 bg-gradient-to-tr from-zinc-900 to-black border-4 border-zinc-800 shadow-2xl relative flex items-center justify-center ${
                  isPlaying ? 'animate-[spin_12s_linear_infinite]' : ''
                }`}
              >
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="w-36 h-36 rounded-full object-cover border-4 border-black/80 shadow-inner"
                />
                <div className="absolute w-10 h-10 rounded-full bg-zinc-950 border-2 border-zinc-700 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-pink-500" />
                </div>
              </div>

              {/* Glowing ring */}
              <div className="absolute -inset-4 bg-gradient-to-r from-pink-500/20 to-purple-600/20 rounded-full blur-xl pointer-events-none -z-10" />
            </div>

            <div className="text-center space-y-1">
              <span className="text-[11px] font-mono uppercase px-3 py-1 rounded-full bg-white/10 text-pink-400 border border-pink-500/20">
                {currentTrack.audioQuality}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 4. Right Side Floating Social Rail (Resso Signature Vertical Dock) */}
      <div className="absolute right-4 bottom-28 z-20 flex flex-col items-center gap-5 text-white">
        {/* Like / Heart Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsLiked(!isLiked);
            setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
          }}
          className="flex flex-col items-center gap-1 group"
        >
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg ${
              isLiked
                ? 'bg-pink-600 text-white scale-110 shadow-pink-600/40'
                : 'bg-black/50 backdrop-blur-md border border-white/15 text-white hover:bg-white/20'
            }`}
          >
            <Heart size={20} className={isLiked ? 'fill-white' : ''} />
          </div>
          <span className="text-[10px] font-semibold text-zinc-300 font-mono">
            {(likeCount / 1000).toFixed(1)}k
          </span>
        </button>

        {/* Comments Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsCommentOpen(true);
          }}
          className="flex flex-col items-center gap-1 group"
        >
          <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all shadow-lg">
            <MessageCircle size={20} />
          </div>
          <span className="text-[10px] font-semibold text-zinc-300 font-mono">1.2k</span>
        </button>

        {/* Lyrics / Vibe Mode Switcher */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setVibeMode(vibeMode === 'lyrics' ? 'visualizer' : 'lyrics');
          }}
          className="flex flex-col items-center gap-1 group"
        >
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-lg ${
              vibeMode === 'visualizer'
                ? 'bg-purple-600 text-white'
                : 'bg-black/50 backdrop-blur-md border border-white/15 text-white hover:bg-white/20'
            }`}
          >
            <Disc3 size={20} />
          </div>
          <span className="text-[10px] font-semibold text-zinc-300">Vibe</span>
        </button>

        {/* Equalizer / Audio FX Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenEqualizer();
          }}
          className="flex flex-col items-center gap-1 group"
        >
          <div className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-all shadow-lg">
            <Sliders size={18} />
          </div>
          <span className="text-[10px] font-semibold text-zinc-300">EQ</span>
        </button>

        {/* Swipe Up/Down Navigation Hints */}
        <div className="flex flex-col items-center gap-1 pt-1 opacity-70 hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
            className="p-1 text-zinc-400 hover:text-white"
            title="Previous Track"
          >
            <ChevronUp size={16} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
            className="p-1 text-zinc-400 hover:text-white"
            title="Next Track"
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      {/* 5. Bottom Track Info, Scrub Bar & Controls */}
      <div className="relative z-20 px-5 pb-5 pt-2 space-y-3 bg-gradient-to-t from-black via-black/80 to-transparent">
        {/* Track Title & Artist */}
        <div className="space-y-1 max-w-[80%]">
          <h2 className="text-xl font-black tracking-tight text-white line-clamp-1 drop-shadow-md">
            {currentTrack.title}
          </h2>
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <span className="font-semibold text-pink-400">{currentTrack.artist}</span>
            <span>•</span>
            <span className="truncate text-zinc-400">{currentTrack.album}</span>
          </div>
        </div>

        {/* Slim Audio Scrubber Bar */}
        <div className="space-y-1">
          <div className="relative flex items-center group">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500 hover:h-1.5 transition-all"
            />
          </div>

          <div className="flex justify-between text-[10px] text-zinc-400 font-mono px-0.5">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Minimal Playback Toolbar */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-4">
            <button
              onClick={onToggleShuffle}
              className={`p-1.5 rounded-full transition-colors ${
                isShuffle ? 'text-pink-500' : 'text-zinc-500 hover:text-white'
              }`}
            >
              <Shuffle size={15} />
            </button>
            <button
              onClick={onToggleRepeat}
              className={`p-1.5 rounded-full transition-colors ${
                repeatMode !== 'off' ? 'text-pink-500' : 'text-zinc-500 hover:text-white'
              }`}
            >
              <Repeat size={15} />
            </button>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-zinc-400">
            <ChevronUp size={13} className="animate-bounce text-pink-400" />
            <span>Swipe up for next song</span>
          </div>
        </div>
      </div>

      {/* Resso Comments Drawer */}
      <RessoCommentDrawer
        isOpen={isCommentOpen}
        onClose={() => setIsCommentOpen(false)}
        track={currentTrack}
      />
    </div>
  );
};
