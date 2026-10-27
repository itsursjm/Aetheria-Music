import React, { useState } from 'react';
import { Playlist, Track } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Play, RefreshCw, Clock, Music2, Plus, Sparkles, ExternalLink, Trash2, Shuffle } from 'lucide-react';

interface PlaylistDetailViewProps {
  playlist: Playlist;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, contextTracks?: Track[], contextTitle?: string) => void;
  onPlayAll: (tracks: Track[], title?: string) => void;
  onAddToQueue: (track: Track) => void;
  onRefreshSync: () => void;
}

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps> = ({
  playlist,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onPlayAll,
  onAddToQueue,
  onRefreshSync,
}) => {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await PlatformService.syncSinglePlaylist(playlist.id);
      onRefreshSync();
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setSyncing(false), 800);
    }
  };

  const totalDuration = playlist.tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
  const totalMinutes = Math.floor(totalDuration / 60);

  return (
    <div className="p-8 space-y-8 select-none text-white max-w-5xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-end gap-6 pb-6 border-b border-white/10">
        <img
          src={playlist.coverUrl}
          alt={playlist.title}
          className="w-48 h-48 rounded-2xl object-cover shadow-2xl border border-white/10 shrink-0"
        />

        <div className="space-y-3 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white/10 text-cyan-400 font-mono tracking-wider">
              {playlist.platform.toUpperCase()} PLAYLIST
            </span>
            {playlist.autoSync && (
              <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Real-Time Cloud Sync
              </span>
            )}
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight truncate">
            {playlist.title}
          </h1>

          <p className="text-xs text-zinc-400 line-clamp-2">{playlist.description}</p>

          <div className="flex items-center gap-3 text-xs text-zinc-400 pt-1">
            <span className="font-medium text-white">{playlist.owner}</span>
            <span>&bull;</span>
            <span>{playlist.tracks.length} Songs</span>
            <span>&bull;</span>
            <span>{totalMinutes} mins</span>
            {playlist.syncedAt && (
              <>
                <span>&bull;</span>
                <span className="text-zinc-500 flex items-center gap-1">
                  <Clock size={11} /> Synced {new Date(playlist.syncedAt).toLocaleTimeString()}
                </span>
              </>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 pt-3 flex-wrap">
            <button
              onClick={() => onPlayAll(playlist.tracks, playlist.title)}
              disabled={playlist.tracks.length === 0}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-cyan-500/25 transition-all disabled:opacity-40 hover:scale-[1.02] cursor-pointer"
            >
              <Play size={14} fill="currentColor" /> Play All
            </button>

            <button
              onClick={() => {
                if (playlist.tracks.length === 0) return;
                const shuffled = [...playlist.tracks].sort(() => Math.random() - 0.5);
                onPlayTrack(shuffled[0], shuffled, `Shuffled: ${playlist.title}`);
              }}
              disabled={playlist.tracks.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/10 transition-all disabled:opacity-40 hover:scale-[1.02] cursor-pointer"
              title="Shuffle & Play All"
            >
              <Shuffle size={14} className="text-[#1db954]" /> Shuffle Play
            </button>

            {playlist.platform !== 'local' && (
              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-200 text-xs font-semibold border border-white/10 transition-all disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={13} className={syncing ? 'animate-spin text-cyan-400' : ''} />
                <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tracks Table */}
      <div className="space-y-2">
        <div className="grid grid-cols-12 text-[11px] font-mono uppercase text-zinc-500 px-4 py-2 border-b border-white/5">
          <span className="col-span-1">#</span>
          <span className="col-span-6">Title</span>
          <span className="col-span-3">Album</span>
          <span className="col-span-2 text-right">Duration</span>
        </div>

        {playlist.tracks.length === 0 ? (
          <div className="text-center py-12 text-zinc-500 text-xs">
            No tracks in this playlist yet.
          </div>
        ) : (
          playlist.tracks.map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;

            return (
              <div
                key={`${track.id}_${idx}`}
                className={`group grid grid-cols-12 items-center px-4 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-purple-950/30 border border-purple-500/40 text-cyan-300'
                    : 'hover:bg-white/5 text-zinc-300'
                }`}
              >
                <div className="col-span-1 text-xs font-mono text-zinc-500 flex items-center">
                  <span className="group-hover:hidden">{idx + 1}</span>
                  <button
                    onClick={() => onPlayTrack(track, playlist.tracks, `Playlist: ${playlist.title}`)}
                    className="hidden group-hover:block text-white"
                  >
                    <Play size={13} fill="currentColor" />
                  </button>
                </div>

                <div
                  className="col-span-6 flex items-center gap-3 min-w-0"
                  onClick={() => onPlayTrack(track, playlist.tracks, `Playlist: ${playlist.title}`)}
                >
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-9 h-9 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate text-white group-hover:text-cyan-400 transition-colors">
                      {track.title}
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate">{track.artist}</p>
                  </div>
                </div>

                <div className="col-span-3 text-xs text-zinc-400 truncate">
                  {track.album}
                </div>

                <div className="col-span-2 flex items-center justify-end gap-3 text-xs font-mono text-zinc-400">
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/5 text-purple-300 font-mono hidden md:inline-block">
                    {track.audioQuality}
                  </span>
                  <span>
                    {Math.floor(track.duration / 60)}:{String(Math.floor(track.duration % 60)).padStart(2, '0')}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToQueue(track);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-white"
                    title="Add to queue"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
