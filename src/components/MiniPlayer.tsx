import React from 'react';
import { Track } from '../types/music';
import { Play, Pause, SkipForward, SkipBack, Maximize2, Volume2, Sparkles } from 'lucide-react';

interface MiniPlayerProps {
  track: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onExpand: () => void;
  currentTime: number;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  track,
  isPlaying,
  onTogglePlay,
  onNext,
  onPrev,
  onExpand,
  currentTime,
}) => {
  if (!track) return null;

  const progress = track.duration ? (currentTime / track.duration) * 100 : 0;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-72 bg-zinc-950/95 border border-white/15 rounded-2xl shadow-2xl p-3.5 backdrop-blur-2xl text-white animate-scaleUp">
      {/* Top action */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] uppercase font-bold tracking-wider text-purple-400 flex items-center gap-1">
          <Sparkles size={10} /> Mini Player
        </span>
        <button
          onClick={onExpand}
          className="p-1 text-zinc-400 hover:text-white rounded-md hover:bg-white/10 transition-colors"
          title="Restore Full Window"
        >
          <Maximize2 size={13} />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <img
          src={track.coverUrl}
          alt={track.title}
          className={`w-12 h-12 rounded-xl object-cover shadow-lg transition-transform ${
            isPlaying ? 'scale-105 shadow-purple-500/20' : ''
          }`}
        />

        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white truncate">{track.title}</p>
          <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
          <span className="text-[9px] text-cyan-400 font-mono">{track.audioQuality}</span>
        </div>
      </div>

      {/* Progress line */}
      <div className="w-full bg-white/10 h-1 rounded-full mt-3 overflow-hidden">
        <div
          className="bg-gradient-to-r from-purple-500 to-cyan-400 h-full rounded-full transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Playback Controls */}
      <div className="flex items-center justify-center gap-3 mt-3">
        <button
          onClick={onPrev}
          className="p-1 text-zinc-400 hover:text-white transition-colors"
        >
          <SkipBack size={15} />
        </button>

        <button
          onClick={onTogglePlay}
          className="p-2 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform"
        >
          {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        </button>

        <button
          onClick={onNext}
          className="p-1 text-zinc-400 hover:text-white transition-colors"
        >
          <SkipForward size={15} />
        </button>
      </div>
    </div>
  );
};
