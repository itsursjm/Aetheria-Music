import React, { useEffect, useRef } from 'react';
import { LyricLine, Track } from '../types/music';
import { Mic2, Sparkles } from 'lucide-react';

interface LyricsViewProps {
  track: Track | null;
  lyrics: LyricLine[];
  currentTime: number;
  onSeek: (seconds: number) => void;
  isLoading?: boolean;
}

export const LyricsView: React.FC<LyricsViewProps> = ({
  track,
  lyrics,
  currentTime,
  onSeek,
  isLoading = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  // Find active line index
  let activeIndex = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (currentTime >= lyrics[i].time) {
      activeIndex = i;
    } else {
      break;
    }
  }

  // Auto-scroll to active line
  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeIndex]);

  if (!track) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-16">
        <Mic2 size={48} className="mb-4 opacity-40 animate-pulse text-purple-400" />
        <p className="text-lg font-medium text-zinc-400">No Track Playing</p>
        <p className="text-sm text-zinc-600">Select any track to view real-time synchronized lyrics</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative overflow-hidden bg-gradient-to-b from-purple-950/20 via-zinc-950/40 to-black/60 rounded-2xl border border-white/5 p-6 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
            <Mic2 size={18} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white tracking-wide flex items-center gap-2">
              Synchronized Karaoke Lyrics
              <span className="flex items-center gap-1 text-[11px] font-normal px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                <Sparkles size={11} /> Real-Time Sync
              </span>
            </h3>
            <p className="text-xs text-zinc-400">
              {track.title} &bull; {track.artist}
            </p>
          </div>
        </div>

        <div className="text-xs text-zinc-400 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10">
          Click any lyric to seek
        </div>
      </div>

      {/* Lyrics container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto space-y-5 px-4 py-8 scroll-smooth lyrics-scrollbar select-none"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm text-zinc-400">Fetching synchronized lyrics...</p>
          </div>
        ) : lyrics.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500">
            <p className="text-base text-zinc-400 font-medium">No lyrics available for this track</p>
            <p className="text-xs text-zinc-600 mt-1">Enjoy the pure high-resolution instrumental audio</p>
          </div>
        ) : (
          lyrics.map((line, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;

            return (
              <div
                key={idx}
                ref={isActive ? activeLineRef : null}
                onClick={() => onSeek(line.time)}
                className={`transition-all duration-300 cursor-pointer rounded-xl px-4 py-2.5 ${
                  isActive
                    ? 'text-white text-2xl font-bold scale-[1.03] translate-x-2 bg-gradient-to-r from-purple-500/30 to-cyan-500/10 border-l-4 border-cyan-400 shadow-lg shadow-purple-950/40 text-shadow-neon'
                    : isPast
                    ? 'text-zinc-500 text-lg hover:text-zinc-300 hover:bg-white/5'
                    : 'text-zinc-400 text-lg hover:text-zinc-200 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{line.text}</span>
                  <span className="text-[11px] font-mono opacity-0 group-hover:opacity-60 text-zinc-400">
                    {Math.floor(line.time / 60)}:{String(Math.floor(line.time % 60)).padStart(2, '0')}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
