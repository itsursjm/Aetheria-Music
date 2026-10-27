import React from 'react';
import { PlatformService } from '../services/platformService';
import { SpotifySession, Track } from '../types/music';
import { Minus, Square, X, Cloud, Disc, Sparkles } from 'lucide-react';
import { SearchAutocomplete } from './SearchAutocomplete';

interface TitleBarProps {
  discordConnected: boolean;
  isSyncing: boolean;
  spotifySession: SpotifySession | null;
  currentTrack?: Track | null;
  isPlaying?: boolean;
  onOpenSettings: () => void;
  onOpenSync: () => void;
  onOpenSpotifyLogin: () => void;
  onSearchFocus: () => void;
  onPlayTrack?: (track: Track) => void;
  onAddToQueue?: (track: Track) => void;
  onNavigateSearch?: (query: string) => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  discordConnected,
  isSyncing,
  spotifySession,
  currentTrack,
  isPlaying,
  onOpenSettings,
  onOpenSync,
  onOpenSpotifyLogin,
  onSearchFocus,
  onPlayTrack,
  onAddToQueue,
  onNavigateSearch,
}) => {
  return (
    <header className="titlebar-drag select-none h-11 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-3 text-white z-50 shrink-0">
      {/* Brand & Status */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2 titlebar-nodrag cursor-default">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-purple-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-md shadow-purple-500/30">
            <Sparkles size={13} className="text-white" />
          </div>
          <span className="font-bold text-xs tracking-wider bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            AETHERIA
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
            FLAC
          </span>
        </div>

        {/* Discord Presence as Spotify Status */}
        <button
          onClick={onOpenSettings}
          className="titlebar-nodrag flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
          title="Discord Profile Activity (Registered as Spotify)"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              discordConnected ? 'bg-[#1db954] animate-pulse' : 'bg-zinc-500'
            }`}
          />
          <Disc size={11} className={discordConnected ? 'text-[#1db954]' : 'text-zinc-500'} />
          <span className="text-zinc-300">
            {discordConnected ? 'Discord: Spotify Active' : 'Discord Standby'}
          </span>
        </button>

        {/* Spotify Account Pill */}
        <button
          onClick={onOpenSpotifyLogin}
          className={`titlebar-nodrag flex items-center gap-1.5 text-[10px] px-2.5 py-0.5 rounded-full border transition-all ${
            spotifySession
              ? 'bg-[#1db954]/20 border-[#1db954]/40 text-[#1db954]'
              : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
          }`}
          title={spotifySession ? `Logged in as ${spotifySession.user.displayName}` : 'Log in with Spotify'}
        >
          {spotifySession ? (
            <>
              <img
                src={spotifySession.user.avatar}
                alt="Avatar"
                className="w-3.5 h-3.5 rounded-full object-cover"
              />
              <span className="truncate max-w-[90px] font-semibold">{spotifySession.user.displayName}</span>
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[#1db954]" />
              <span>Login with Spotify</span>
            </>
          )}
        </button>

        {/* Cloud Sync Status badge */}
        <button
          onClick={onOpenSync}
          className="titlebar-nodrag flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors border border-white/5"
          title="Real-time Database Sync"
        >
          <Cloud size={11} className={isSyncing ? 'text-cyan-400 animate-spin' : 'text-cyan-400'} />
          <span className="text-zinc-300">{isSyncing ? 'Syncing...' : 'Synced'}</span>
        </button>
      </div>

      {/* Middle Interactive Spotify Search Bar with Live Suggestions */}
      <div className="flex-1 flex justify-center px-4 titlebar-nodrag max-w-xl">
        <SearchAutocomplete
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayTrack={onPlayTrack}
          onAddToQueue={onAddToQueue}
          onNavigateSearch={onNavigateSearch || (() => onSearchFocus())}
          placeholder="Search Spotify, YouTube, FLAC..."
          className="w-full max-w-md"
        />
      </div>

      {/* Window Controls or Cloud Web Badge */}
      <div className="titlebar-nodrag flex items-center h-full">
        {PlatformService.isElectron() ? (
          <>
            <button
              onClick={() => PlatformService.minimizeWindow()}
              className="w-10 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Minimize"
            >
              <Minus size={14} />
            </button>
            <button
              onClick={() => PlatformService.maximizeWindow()}
              className="w-10 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Maximize"
            >
              <Square size={12} />
            </button>
            <button
              onClick={() => PlatformService.closeWindow()}
              className="w-10 h-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-red-600 transition-colors"
              title="Close"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 pr-3">
            <span className="flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Cloud Run 24/7 Web
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
