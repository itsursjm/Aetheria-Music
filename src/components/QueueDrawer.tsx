import React from 'react';
import { Track } from '../types/music';
import { ListMusic, Trash2, Play, Volume2, X, MoveUp, MoveDown } from 'lucide-react';

interface QueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  queue: Track[];
  onPlayTrack: (track: Track) => void;
  onRemoveFromQueue: (index: number) => void;
  onMoveQueueItem: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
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
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 md:w-96 bg-zinc-950/95 border-l border-white/10 shadow-2xl backdrop-blur-2xl flex flex-col animate-slideLeft text-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
            <ListMusic size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold">Play Queue</h3>
            <p className="text-[11px] text-zinc-400">{queue.length} tracks waiting</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {queue.length > 0 && (
            <button
              onClick={onClearQueue}
              className="p-1.5 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-white/5 transition-colors"
              title="Clear Queue"
            >
              <Trash2 size={16} />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Currently Playing Card */}
      {currentTrack && (
        <div className="p-4 bg-purple-950/20 border-b border-white/5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400 flex items-center gap-1 mb-2">
            <Volume2 size={12} className="animate-pulse" /> Now Playing
          </span>
          <div className="flex items-center gap-3">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-12 h-12 rounded-lg object-cover shadow"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{currentTrack.title}</p>
              <p className="text-[11px] text-zinc-400 truncate">{currentTrack.artist}</p>
              <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                {currentTrack.audioQuality}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Queue list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 px-2 py-1">
          Up Next
        </p>

        {queue.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs">
            Queue is empty. Add songs from Explore or Search!
          </div>
        ) : (
          queue.map((track, idx) => (
            <div
              key={`${track.id}_${idx}`}
              className="group flex items-center gap-2.5 p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
            >
              <span className="text-[11px] font-mono text-zinc-500 w-4 text-center">{idx + 1}</span>

              <img
                src={track.coverUrl}
                alt={track.title}
                className="w-9 h-9 rounded-md object-cover"
              />

              <div
                className="flex-1 min-w-0 cursor-pointer"
                onClick={() => onPlayTrack(track)}
              >
                <p className="text-xs font-medium text-white truncate group-hover:text-cyan-400 transition-colors">
                  {track.title}
                </p>
                <p className="text-[10px] text-zinc-400 truncate">{track.artist}</p>
              </div>

              {/* Move up / down / remove */}
              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                {idx > 0 && (
                  <button
                    onClick={() => onMoveQueueItem(idx, idx - 1)}
                    className="p-1 text-zinc-400 hover:text-white"
                    title="Move up"
                  >
                    <MoveUp size={12} />
                  </button>
                )}
                {idx < queue.length - 1 && (
                  <button
                    onClick={() => onMoveQueueItem(idx, idx + 1)}
                    className="p-1 text-zinc-400 hover:text-white"
                    title="Move down"
                  >
                    <MoveDown size={12} />
                  </button>
                )}
                <button
                  onClick={() => onRemoveFromQueue(idx)}
                  className="p-1 text-zinc-400 hover:text-red-400 ml-1"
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
