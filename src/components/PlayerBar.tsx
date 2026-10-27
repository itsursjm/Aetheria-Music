import React, { useState } from 'react';
import { Track } from '../types/music';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Volume1,
  Mic2,
  ListMusic,
  Sliders,
  ExternalLink,
  Disc3,
  Maximize2,
  Heart,
  Activity,
  Flame,
} from 'lucide-react';

interface PlayerBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  isLyricsOpen: boolean;
  isQueueOpen: boolean;
  isVibesOpen?: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleLyrics: () => void;
  onToggleQueue: () => void;
  onToggleVibes?: () => void;
  onOpenEqualizer: () => void;
  onOpenMiniPlayer: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isShuffle,
  repeatMode,
  isLyricsOpen,
  isQueueOpen,
  onTogglePlay,
  onSeek,
  onNext,
  onPrev,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleLyrics,
  onToggleQueue,
  onToggleVibes,
  isVibesOpen,
  onOpenEqualizer,
  onOpenMiniPlayer,
}) => {
  const [isLiked, setIsLiked] = useState(false);

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="h-24 bg-zinc-950/95 backdrop-blur-3xl border-t border-white/5 flex items-center justify-between px-6 z-40 shrink-0 text-white select-none">
      {/* Left: Track Information */}
      <div className="flex items-center gap-4 w-1/4 min-w-[240px]">
        {currentTrack ? (
          <>
            <div className="relative group shrink-0">
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className={`w-14 h-14 rounded-xl object-cover shadow-lg transition-transform ${
                  isPlaying ? 'shadow-emerald-500/10' : ''
                }`}
              />
              <div
                className="absolute inset-0 rounded-xl bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                onClick={onTogglePlay}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold truncate hover:text-[#1db954] cursor-pointer transition-colors text-white">
                  {currentTrack.title}
                </p>
                {isPlaying && (
                  <Activity size={12} className="text-[#1db954] animate-pulse shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-zinc-400 truncate hover:text-zinc-200 cursor-pointer">
                {currentTrack.artist}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {currentTrack.audioQuality}
                </span>
                <span className="text-[9px] text-emerald-400 font-mono font-semibold">
                  Full Song
                </span>
              </div>
            </div>

            {/* Heart Favorite Button */}
            <button
              onClick={() => setIsLiked(!isLiked)}
              className={`p-1.5 transition-colors ${
                isLiked ? 'text-[#1db954]' : 'text-zinc-500 hover:text-white'
              }`}
              title={isLiked ? 'In Your Library' : 'Save to Your Library'}
            >
              <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3 text-zinc-500 text-xs">
            <div className="w-14 h-14 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-center">
              <Disc3 size={24} className="opacity-30" />
            </div>
            <span>No track selected</span>
          </div>
        )}
      </div>

      {/* Middle: Controls & Smooth Progress */}
      <div className="flex flex-col items-center gap-2 max-w-xl w-2/4">
        <div className="flex items-center gap-5">
          <button
            onClick={onToggleShuffle}
            className={`p-1.5 rounded-lg transition-colors ${
              isShuffle ? 'text-[#1db954]' : 'text-zinc-400 hover:text-white'
            }`}
            title={isShuffle ? 'Shuffle Enabled' : 'Shuffle Disabled'}
          >
            <Shuffle size={16} />
          </button>

          <button
            onClick={onPrev}
            className="p-1.5 text-zinc-300 hover:text-white transition-colors"
            title="Previous"
          >
            <SkipBack size={19} />
          </button>

          {/* High Contrast Play Button (Spotify style) */}
          <button
            onClick={onTogglePlay}
            disabled={!currentTrack}
            className="w-10 h-10 rounded-full bg-white hover:scale-105 active:scale-95 text-black flex items-center justify-center transition-all shadow-xl shadow-white/10 disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause size={17} fill="currentColor" />
            ) : (
              <Play size={17} fill="currentColor" className="ml-0.5" />
            )}
          </button>

          <button
            onClick={onNext}
            className="p-1.5 text-zinc-300 hover:text-white transition-colors"
            title="Next"
          >
            <SkipForward size={19} />
          </button>

          <button
            onClick={onCycleRepeat}
            className={`p-1.5 rounded-lg transition-colors relative ${
              repeatMode !== 'off' ? 'text-[#1db954]' : 'text-zinc-400 hover:text-white'
            }`}
            title={`Repeat: ${repeatMode}`}
          >
            <Repeat size={16} />
            {repeatMode === 'one' && (
              <span className="absolute -top-1 -right-1 text-[8px] font-bold text-[#1db954]">1</span>
            )}
          </button>
        </div>

        {/* Progress bar */}
        <div className="w-full flex items-center gap-3 text-xs text-zinc-400 font-mono">
          <span className="w-10 text-right text-[11px]">{formatTime(currentTime)}</span>
          <div className="relative flex-1 group py-1 flex items-center">
            <input
              type="range"
              min="0"
              max={duration || 100}
              step="0.5"
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full accent-[#1db954] h-1 bg-zinc-800 rounded-full cursor-pointer group-hover:h-1.5 transition-all"
            />
          </div>
          <span className="w-10 text-[11px]">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Tools & Volume */}
      <div className="flex items-center justify-end gap-3 w-1/4 min-w-[240px]">
        {/* Vibes Cinema View Trigger */}
        {onToggleVibes && (
          <button
            onClick={onToggleVibes}
            className={`p-2 rounded-xl transition-all ${
              isVibesOpen
                ? 'bg-pink-600/20 text-pink-400 border border-pink-500/40 shadow-md shadow-pink-600/20'
                : 'text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
            title="Vibes Cinema (Immersive Lyrics & Visuals)"
          >
            <Flame size={17} className={isVibesOpen ? 'fill-pink-500' : ''} />
          </button>
        )}

        {/* Lyrics Button */}
        <button
          onClick={onToggleLyrics}
          className={`p-2 rounded-xl transition-all ${
            isLyricsOpen
              ? 'bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/40'
              : 'text-zinc-400 hover:text-white hover:bg-white/5'
          }`}
          title="Karaoke Synced Lyrics"
        >
          <Mic2 size={17} />
        </button>

        {/* Equalizer Access */}
        <button
          onClick={onOpenEqualizer}
          className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
          title="10-Band Graphic Equalizer"
        >
          <Sliders size={17} />
        </button>

        {/* Queue Drawer */}
        <button
          onClick={onToggleQueue}
          className={`p-2 rounded-xl transition-all ${
            isQueueOpen
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-zinc-400 hover:text-white hover:bg-white/5'
          }`}
          title="Play Queue"
        >
          <ListMusic size={17} />
        </button>

        {/* Mini Player Popout */}
        <button
          onClick={onOpenMiniPlayer}
          className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors"
          title="Mini Player Popout"
        >
          <Maximize2 size={15} />
        </button>

        {/* Volume Slider */}
        <div className="flex items-center gap-2 pl-2 border-l border-white/10">
          <button
            onClick={onToggleMute}
            className="text-zinc-400 hover:text-white transition-colors"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted || volume === 0 ? (
              <VolumeX size={17} />
            ) : volume < 0.5 ? (
              <Volume1 size={17} />
            ) : (
              <Volume2 size={17} />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-20 accent-[#1db954] h-1 bg-zinc-800 rounded-full cursor-pointer hover:h-1.5 transition-all"
          />
        </div>
      </div>
    </div>
  );
};
