import React, { useState } from 'react';
import { Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import {
  CloudLightning,
  RefreshCw,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Play,
  Trash2,
  PlusCircle,
} from 'lucide-react';

interface CloudSyncViewProps {
  playlists: Playlist[];
  onSelectPlaylist: (playlist: Playlist) => void;
  onOpenImport: () => void;
  onRefreshAllSync: () => void;
  isSyncing: boolean;
}

export const CloudSyncView: React.FC<CloudSyncViewProps> = ({
  playlists,
  onSelectPlaylist,
  onOpenImport,
  onRefreshAllSync,
  isSyncing,
}) => {
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const syncedPlaylists = playlists.filter((p) => p.platform !== 'local');

  const handleSyncSingle = async (playlist: Playlist) => {
    setSyncingId(playlist.id);
    try {
      await PlatformService.syncSinglePlaylist(playlist.id);
      onRefreshAllSync();
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setSyncingId(null), 800);
    }
  };

  return (
    <div className="p-8 space-y-8 select-none text-white max-w-5xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2.5">
            <CloudLightning className="text-cyan-400" size={24} />
            Real-Time Cloud Sync Center
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Bi-directional playlist synchronization across Spotify, YouTube Music, and Amazon Music
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefreshAllSync}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-all disabled:opacity-50"
          >
            <RefreshCw size={13} className={isSyncing ? 'animate-spin text-cyan-400' : ''} />
            {isSyncing ? 'Syncing All...' : 'Sync All Now'}
          </button>

          <button
            onClick={onOpenImport}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-xs font-semibold text-white hover:shadow-lg hover:shadow-cyan-500/25 transition-all"
          >
            <PlusCircle size={14} /> Connect Playlist
          </button>
        </div>
      </div>

      {/* Sync Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Spotify Cloud Engine</span>
            <span className="w-2 h-2 rounded-full bg-[#1db954]" />
          </div>
          <p className="text-2xl font-bold text-white">
            {playlists.filter((p) => p.platform === 'spotify').length} Playlists
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">Active polling every 15 min</p>
        </div>

        <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>YouTube Music Stream</span>
            <span className="w-2 h-2 rounded-full bg-red-500" />
          </div>
          <p className="text-2xl font-bold text-white">
            {playlists.filter((p) => p.platform === 'youtube').length} Playlists
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">Full audio/video metadata sync</p>
        </div>

        <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Amazon Music HD</span>
            <span className="w-2 h-2 rounded-full bg-[#00a8e1]" />
          </div>
          <p className="text-2xl font-bold text-white">
            {playlists.filter((p) => p.platform === 'amazon').length} Playlists
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">24-bit Ultra HD mapping</p>
        </div>
      </div>

      {/* Synced Playlists List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          Synchronized Playlists ({syncedPlaylists.length})
        </h2>

        {syncedPlaylists.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900/30 rounded-2xl border border-white/5 text-zinc-500 text-xs">
            No cloud playlists connected yet. Click "Connect Playlist" above!
          </div>
        ) : (
          <div className="space-y-3">
            {syncedPlaylists.map((pl) => {
              const isItemSyncing = isSyncing || syncingId === pl.id;

              return (
                <div
                  key={pl.id}
                  className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-zinc-900/50 hover:bg-zinc-900/80 rounded-2xl border border-white/5 transition-all gap-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={pl.coverUrl}
                      alt={pl.title}
                      className="w-14 h-14 rounded-xl object-cover shadow-md shrink-0"
                    />

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">{pl.title}</h3>
                        <span className="text-[9px] px-2 py-0.2 rounded-full bg-white/10 text-zinc-300 capitalize font-mono">
                          {pl.platform}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">{pl.description}</p>
                      <div className="flex items-center gap-3 text-[11px] text-zinc-500 mt-1 font-mono">
                        <span>{pl.trackCount} tracks</span>
                        <span>&bull;</span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} /> Synced:{' '}
                          {pl.syncedAt ? new Date(pl.syncedAt).toLocaleTimeString() : 'Just now'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sync Metrics & Actions */}
                  <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                    {pl.lastSyncDiff && (
                      <div className="text-right text-[11px] font-mono mr-2 hidden sm:block">
                        <span className="text-emerald-400">+{pl.lastSyncDiff.added} added</span>
                        <span className="text-zinc-600 mx-1">/</span>
                        <span className="text-zinc-400">-{pl.lastSyncDiff.removed} removed</span>
                      </div>
                    )}

                    <button
                      onClick={() => handleSyncSingle(pl)}
                      disabled={isItemSyncing}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 text-xs border border-white/5 transition-all disabled:opacity-50"
                      title="Sync Now"
                    >
                      <RefreshCw size={12} className={isItemSyncing ? 'animate-spin text-cyan-400' : ''} />
                      <span>{isItemSyncing ? 'Syncing' : 'Sync'}</span>
                    </button>

                    <button
                      onClick={() => onSelectPlaylist(pl)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-semibold border border-cyan-500/30 transition-all"
                    >
                      <Play size={12} fill="currentColor" /> Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
