import React, { useState } from 'react';
import {
  Compass,
  Search,
  CloudLightning,
  Library,
  Disc3,
  Sliders,
  Settings,
  Plus,
  ExternalLink,
  FolderOpen,
  Sparkles,
  ListMusic,
  Flame,
} from 'lucide-react';
import { Playlist, SpotifySession } from '../types/music';

interface SidebarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  playlists: Playlist[];
  onSelectPlaylist: (playlist: Playlist) => void;
  selectedPlaylistId: string | null;
  spotifySession: SpotifySession | null;
  onOpenSpotifyLogin: () => void;
  onOpenImport: () => void;
  onOpenEqualizer: () => void;
  onOpenSettings: () => void;
  onScanLocalFolder: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  playlists,
  onSelectPlaylist,
  selectedPlaylistId,
  spotifySession,
  onOpenSpotifyLogin,
  onOpenImport,
  onOpenEqualizer,
  onOpenSettings,
  onScanLocalFolder,
}) => {
  const [libraryFilter, setLibraryFilter] = useState<'all' | 'spotify' | 'custom'>('all');

  const navItems = [
    { id: 'explore', label: 'Home Snapshot', icon: Compass, badge: 'Hot' },
    { id: 'vibes', label: 'Vibes Cinema', icon: Flame, badge: 'Karaoke' },
    { id: 'search', label: 'Search Worldwide', icon: Search },
    { id: 'sync', label: 'Cloud Sync Center', icon: CloudLightning, badge: 'Live' },
    { id: 'hifi', label: 'Hi-Fi FLAC Vault', icon: Disc3, badge: 'Lossless' },
  ];

  const filteredPlaylists = playlists.filter((pl) => {
    if (libraryFilter === 'all') return true;
    if (libraryFilter === 'spotify') return pl.platform === 'spotify';
    return pl.platform !== 'spotify';
  });

  return (
    <aside className="w-64 bg-zinc-950/80 backdrop-blur-2xl border-r border-white/5 flex flex-col justify-between p-3 select-none shrink-0 text-zinc-300">
      <div className="space-y-4">
        {/* Main Navigation (Spotify-like clean navigation) */}
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white/10 text-white font-bold'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    size={18}
                    className={isActive ? 'text-[#1db954]' : 'text-zinc-400 group-hover:text-white'}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/30 font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Your Library Section */}
        <div className="pt-2 border-t border-white/5 space-y-2.5">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors cursor-pointer">
              <Library size={18} className="text-zinc-400" />
              <span className="text-xs font-bold uppercase tracking-wider">Your Library</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={onOpenImport}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                title="Create or Import Playlist"
              >
                <Plus size={16} />
              </button>
              <button
                onClick={onScanLocalFolder}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                title="Scan Local Music Folder"
              >
                <FolderOpen size={16} />
              </button>
            </div>
          </div>

          {/* Library Filter Pills */}
          <div className="flex items-center gap-1.5 px-2">
            <button
              onClick={() => setLibraryFilter('all')}
              className={`text-[10px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                libraryFilter === 'all'
                  ? 'bg-white text-black'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setLibraryFilter('spotify')}
              className={`text-[10px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                libraryFilter === 'spotify'
                  ? 'bg-[#1db954] text-black font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              Spotify
            </button>
            <button
              onClick={() => setLibraryFilter('custom')}
              className={`text-[10px] px-2.5 py-1 rounded-full font-semibold transition-colors ${
                libraryFilter === 'custom'
                  ? 'bg-white text-black'
                  : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              Playlists
            </button>
          </div>

          {/* Playlist list */}
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {filteredPlaylists.map((pl) => {
              const isSelected = currentView === 'playlist' && selectedPlaylistId === pl.id;

              return (
                <button
                  key={pl.id}
                  onClick={() => onSelectPlaylist(pl)}
                  className={`w-full flex items-center gap-3 p-2 rounded-xl text-xs text-left transition-all ${
                    isSelected
                      ? 'bg-white/15 text-white font-bold'
                      : 'hover:bg-white/5 text-zinc-300'
                  }`}
                >
                  <img
                    src={pl.coverUrl}
                    alt={pl.title}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 shadow"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate text-white">{pl.title}</p>
                    <p className="text-[10px] text-zinc-400 truncate capitalize">
                      Playlist &bull; {pl.owner}
                    </p>
                  </div>
                  {pl.autoSync && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1db954] shrink-0" title="Auto-Sync" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Spotify Account Banner & Tools Footer */}
      <div className="pt-3 border-t border-white/5 space-y-2">
        <div
          onClick={onOpenSpotifyLogin}
          className="cursor-pointer p-2.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-900/90 border border-white/5 hover:border-[#1db954]/40 transition-all flex items-center gap-2.5"
        >
          {spotifySession ? (
            <>
              <img
                src={spotifySession.user.avatar}
                alt="Avatar"
                className="w-8 h-8 rounded-full object-cover border border-[#1db954]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{spotifySession.user.displayName}</p>
                <p className="text-[10px] text-[#1db954] font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1db954] animate-pulse" /> Spotify Connected
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg bg-[#1db954] text-black font-black flex items-center justify-center text-xs shadow-md">
                S
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">Log in with Spotify</p>
                <p className="text-[10px] text-zinc-400 truncate">Authorize via browser</p>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={onOpenEqualizer}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Sliders size={13} className="text-cyan-400" />
            <span>Equalizer</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
          >
            <Settings size={13} className="text-zinc-400" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
