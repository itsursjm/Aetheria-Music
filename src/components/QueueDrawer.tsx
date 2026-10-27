import React from 'react';
import { Track } from '../types/music';
import { ListMusic, Trash2, Play, Volume2, X, MoveUp, MoveDown, Shuffle, Sparkles } from 'lucide-react';

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  queue: Track[];
  onPlayTrack: (track: Track) => void;
  onRemoveFromQueue: (index: number) => void;
  onMoveQueueItem: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
  onShuffleQueue?: () => void;
  contextTitle?: string;
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  isOpen,
  onClose,
  currentTrack,
  queue,
  onPlayTrack,
  onRemoveFromQueue,
  onMoveQueueItem,
  onClearQueue,
  onShuffleQueue,
  contextTitle,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed top-11 bottom-20 right-0 z-40 w-80 md:w-96 bg-zinc-950/95 border-l border-white/10 shadow-2xl backdrop-blur-2xl flex flex-col animate-slideLeft text-white overflow-hidden">
      {/* Header (Cleanly below titlebar) */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-zinc-900/60 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
            <ListMusic size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              Play Queue
              <span className="text-[10px] px-2 py-0.2 rounded-full bg-white/10 text-zinc-300 font-mono font-normal">
                {queue.length}
              </span>
            </h3>
            <p className="text-[11px] text-zinc-400 truncate max-w-[160px]">
              {contextTitle ? contextTitle : `${queue.length} tracks waiting`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {queue.length > 1 && onShuffleQueue && (
            <button
              onClick={onShuffleQueue}
              className="p-2 text-zinc-400 hover:text-[#1db954] hover:bg-white/10 rounded-xl transition-all cursor-pointer"
              title="Shuffle Queue (Randomize upcoming tracks)"
            >
              <Shuffle size={16} />
            </button>
          )}

          {queue.length > 0 && (
            <button
              onClick={onClearQueue}
              className="p-2 text-zinc-400 hover:text-red-400 hover:bg-white/10 rounded-xl transition-all cursor-pointer"
              title="Clear Queue"
            >
              <Trash2 size={16} />
            </button>
          )}

          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            title="Close Drawer"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Currently Playing Card */}
      {currentTrack && (
        <div className="p-4 bg-gradient-to-r from-purple-950/40 via-zinc-900/60 to-transparent border-b border-white/5 shrink-0">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400 flex items-center gap-1 mb-2">
            <Volume2 size={12} className="animate-pulse text-[#1db954]" /> Now Playing
          </span>
          <div className="flex items-center gap-3">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-12 h-12 rounded-xl object-cover shadow-md shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{currentTrack.title}</p>
              <p className="text-[11px] text-zinc-400 truncate mt-0.5">{currentTrack.artist}</p>
              <span className="inline-block mt-1 text-[9px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono font-medium border border-purple-500/30">
                {currentTrack.audioQuality}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Queue subheader with Quick Shuffle & Singer badge */}
      <div className="px-4 py-2 bg-black/40 border-b border-white/5 flex items-center justify-between text-xs text-zinc-400 shrink-0">
        <span className="font-semibold uppercase text-[10px] tracking-wider text-zinc-400 flex items-center gap-1.5">
          <Sparkles size={11} className="text-[#1db954]" />
          Up Next
        </span>

        {queue.length > 1 && onShuffleQueue && (
          <button
            onClick={onShuffleQueue}
            className="flex items-center gap-1 text-[11px] text-[#1db954] hover:text-[#1ed760] hover:underline cursor-pointer font-medium"
          >
            <Shuffle size={12} />
            <span>Shuffle All</span>
          </button>
        )}
      </div>

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
        {queue.length === 0 ? (
          <div className="text-center py-16 text-zinc-500 text-xs space-y-1.5">
            <ListMusic size={32} className="mx-auto text-zinc-700" />
            <p className="text-zinc-400 font-medium">Queue is empty</p>
            <p className="text-[11px] text-zinc-600">
              Songs from your playlist or related singer will automatically queue here!
            </p>
          </div>
        ) : (
          queue.map((track, idx) => (
            <div
              key={`${track.id}_${idx}`}
              className="group flex items-center gap-2.5 p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
            >
              <span className="text-[11px] font-mono text-zinc-500 w-4 text-center shrink-0">
                {idx + 1}
              </span>

              <div
                className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                onClick={() => onPlayTrack(track)}
              >
                <img
                  src={track.coverUrl}
                  alt={track.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Play size={13} fill="white" className="text-white ml-0.5" />
                </div>
              </div>

              <div
                className="flex-1 min-w-0 cursor-pointer"
                onClick={() => onPlayTrack(track)}
              >
                <p className="text-xs font-semibold text-white truncate group-hover:text-[#1db954] transition-colors">
                  {track.title}
                </p>
                <p className="text-[10px] text-zinc-400 truncate">{track.artist}</p>
              </div>

              {/* Move up / down / remove */}
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-0.5">
                {idx > 0 && (
                  <button
                    onClick={() => onMoveQueueItem(idx, idx - 1)}
                    className="p-1 text-zinc-400 hover:text-white rounded hover:bg-white/10 cursor-pointer"
                    title="Move up"
                  >
                    <MoveUp size={12} />
                  </button>
                )}
                {idx < queue.length - 1 && (
                  <button
                    onClick={() => onMoveQueueItem(idx, idx + 1)}
                    className="p-1 text-zinc-400 hover:text-white rounded hover:bg-white/10 cursor-pointer"
                    title="Move down"
                  >
                    <MoveDown size={12} />
                  </button>
                )}
                <button
                  onClick={() => onRemoveFromQueue(idx)}
                  className="p-1 text-zinc-400 hover:text-red-400 rounded hover:bg-white/10 ml-0.5 cursor-pointer"
                  title="Remove"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
