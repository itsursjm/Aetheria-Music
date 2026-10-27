import React from 'react';
import { Track } from '../types/music';
import { Flame, Compass, User, Play, Pause, SkipForward } from 'lucide-react';

interface RessoNavBarProps {
  currentTab: 'vibes' | 'explore' | 'me';
  onSelectTab: (tab: 'vibes' | 'explore' | 'me') => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
}

export const RessoNavBar: React.FC<RessoNavBarProps> = ({
  currentTab,
  onSelectTab,
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNext,
}) => {
  return (
    <div className="relative z-30 w-full select-none">
      {/* 1. Floating Mini Player (Shown when browsing Explore or Me) */}
      {currentTab !== 'vibes' && currentTrack && (
        <div
          onClick={() => onSelectTab('vibes')}
          className="mx-3 mb-2 p-2 rounded-2xl bg-zinc-900/90 backdrop-blur-xl border border-white/10 shadow-2xl flex items-center justify-between cursor-pointer hover:bg-zinc-800/90 transition-all text-white group"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 border border-white/20">
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className={`w-full h-full object-cover ${isPlaying ? 'animate-[spin_8s_linear_infinite]' : ''}`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate group-hover:text-pink-400 transition-colors">
                {currentTrack.title}
              </p>
              <p className="text-[10px] text-zinc-400 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pr-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={onTogglePlay}
              className="w-8 h-8 rounded-full bg-pink-600 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-md shadow-pink-600/30"
            >
              {isPlaying ? <Pause size={14} className="fill-white" /> : <Play size={14} className="fill-white translate-x-0.5" />}
            </button>
            <button
              onClick={onNext}
              className="w-8 h-8 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
            >
              <SkipForward size={15} />
            </button>
          </div>
        </div>
      )}

      {/* 2. Android Glass Bottom Navigation Bar */}
      <div className="h-16 bg-black/90 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around px-4">
        {/* Tab 1: Vibes */}
        <button
          onClick={() => onSelectTab('vibes')}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-all ${
            currentTab === 'vibes' ? 'text-pink-500 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Flame size={20} className={currentTab === 'vibes' ? 'fill-pink-500' : ''} />
          <span className="text-[10px] tracking-tight">Vibes</span>
          {currentTab === 'vibes' && <span className="w-1 h-1 rounded-full bg-pink-500 -mt-0.5" />}
        </button>

        {/* Tab 2: Explore */}
        <button
          onClick={() => onSelectTab('explore')}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-all ${
            currentTab === 'explore' ? 'text-pink-500 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <Compass size={20} />
          <span className="text-[10px] tracking-tight">Explore</span>
          {currentTab === 'explore' && <span className="w-1 h-1 rounded-full bg-pink-500 -mt-0.5" />}
        </button>

        {/* Tab 3: Me */}
        <button
          onClick={() => onSelectTab('me')}
          className={`flex flex-col items-center justify-center gap-1 flex-1 py-1 transition-all ${
            currentTab === 'me' ? 'text-pink-500 font-bold scale-105' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <User size={20} />
          <span className="text-[10px] tracking-tight">Me</span>
          {currentTab === 'me' && <span className="w-1 h-1 rounded-full bg-pink-500 -mt-0.5" />}
        </button>
      </div>

      {/* Android Bottom Home Gesture Pill */}
      <div className="h-2.5 bg-black flex items-center justify-center pb-1">
        <div className="w-32 h-1 bg-zinc-700/80 rounded-full" />
      </div>
    </div>
  );
};
