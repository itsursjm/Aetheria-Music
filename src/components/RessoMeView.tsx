import React from 'react';
import { Playlist, Track, SpotifySession, EqualizerSettings, AppSettings } from '../types/music';
import {
  Heart,
  ListMusic,
  Sliders,
  Settings,
  Disc,
  ExternalLink,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Sparkles,
  Cloud,
  Radio,
  Play,
} from 'lucide-react';

interface RessoMeViewProps {
  playlists: Playlist[];
  spotifySession: SpotifySession | null;
  appSettings: AppSettings;
  eqSettings: EqualizerSettings;
  onSelectPlaylist: (playlist: Playlist) => void;
  onOpenSpotifyLogin: () => void;
  onOpenEqualizer: () => void;
  onOpenSettings: () => void;
}

export const RessoMeView: React.FC<RessoMeViewProps> = ({
  playlists,
  spotifySession,
  appSettings,
  eqSettings,
  onSelectPlaylist,
  onOpenSpotifyLogin,
  onOpenEqualizer,
  onOpenSettings,
}) => {
  const totalLiked = playlists.find((p) => p.id === 'sp_liked_songs_collection')?.trackCount || 12;

  return (
    <div className="w-full h-full overflow-y-auto no-scrollbar bg-zinc-950 text-white p-4 space-y-6 select-none pb-24">
      {/* 1. Android Profile Header */}
      <div className="flex items-center gap-4 p-4 rounded-3xl bg-zinc-900/60 border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-pink-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative">
          <img
            src={
              spotifySession?.user?.avatar ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'
            }
            alt="User Avatar"
            className="w-16 h-16 rounded-full object-cover border-2 border-pink-500 shadow-lg shadow-pink-500/20"
          />
          <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-[#1db954] border-2 border-zinc-900" />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-extrabold truncate text-white">
              {spotifySession ? spotifySession.user.displayName : 'Aetheria Resso User'}
            </h3>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 font-bold uppercase">
              VIP FLAC
            </span>
          </div>

          <p className="text-[11px] text-zinc-400 truncate">
            {spotifySession ? spotifySession.user.email : 'Spotify & Cloud Synchronized'}
          </p>

          <div className="flex items-center gap-3 pt-1 text-[11px] text-zinc-400">
            <span><strong>{playlists.length}</strong> Playlists</span>
            <span>•</span>
            <span><strong>{totalLiked}</strong> Liked</span>
          </div>
        </div>
      </div>

      {/* 2. Quick Action Grid (Spotify, Discord 24/7, Equalizer) */}
      <div className="grid grid-cols-3 gap-2">
        {/* Spotify Account */}
        <button
          onClick={onOpenSpotifyLogin}
          className="p-3 rounded-2xl bg-zinc-900/80 border border-white/5 flex flex-col items-center justify-center gap-1.5 hover:border-[#1db954]/40 transition-all text-center group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#1db954]/20 text-[#1db954] flex items-center justify-center group-hover:scale-105 transition-transform">
            <Disc size={18} />
          </div>
          <span className="text-[11px] font-bold text-white">Spotify</span>
          <span className="text-[9px] text-[#1db954]">
            {spotifySession ? 'Connected' : 'Connect'}
          </span>
        </button>

        {/* 24/7 Discord Streamer */}
        <button
          onClick={onOpenSettings}
          className="p-3 rounded-2xl bg-zinc-900/80 border border-white/5 flex flex-col items-center justify-center gap-1.5 hover:border-pink-500/40 transition-all text-center group"
        >
          <div className="w-9 h-9 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Radio size={18} />
          </div>
          <span className="text-[11px] font-bold text-white">Discord 24/7</span>
          <span className="text-[9px] text-pink-400">Spotify Presence</span>
        </button>

        {/* 10-Band EQ */}
        <button
          onClick={onOpenEqualizer}
          className="p-3 rounded-2xl bg-zinc-900/80 border border-white/5 flex flex-col items-center justify-center gap-1.5 hover:border-purple-500/40 transition-all text-center group"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Sliders size={18} />
          </div>
          <span className="text-[11px] font-bold text-white">DSP Audio</span>
          <span className="text-[9px] text-purple-400">10-Band EQ</span>
        </button>
      </div>

      {/* 3. My Playlists Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
            <ListMusic size={16} className="text-pink-500" />
            My Playlists ({playlists.length})
          </h4>
          <button
            onClick={onOpenSpotifyLogin}
            className="text-[11px] text-pink-400 hover:text-pink-300 font-semibold"
          >
            + Sync Spotify
          </button>
        </div>

        <div className="space-y-2">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => onSelectPlaylist(pl)}
              className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900/60 hover:bg-zinc-800/80 border border-white/5 cursor-pointer transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <img
                  src={pl.coverUrl}
                  alt={pl.title}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate group-hover:text-pink-400 transition-colors">
                    {pl.title}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {pl.trackCount} tracks • {pl.platform === 'spotify' ? 'Spotify' : 'Lossless Vault'}
                  </p>
                </div>
              </div>

              <div className="p-2 rounded-full hover:bg-white/10 text-zinc-400 group-hover:text-white transition-colors">
                <Play size={14} className="fill-current translate-x-0.5" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Audio Quality Specs Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-900/30 via-zinc-900 to-black border border-white/5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-pink-500" />
            Audiophile Lossless Engine
          </span>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-400 font-mono font-bold">
            24-Bit / 96kHz
          </span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Dynamic bass boost (+{eqSettings.bassBoost}dB), gapless audio buffer, and real-time Discord Rich Presence active.
        </p>
      </div>

      {/* 5. General Settings Button */}
      <button
        onClick={onOpenSettings}
        className="w-full py-3 rounded-2xl bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
      >
        <Settings size={15} />
        Open Full App & Discord Settings
      </button>
    </div>
  );
};
