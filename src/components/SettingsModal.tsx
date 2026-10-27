import React, { useState, useEffect } from 'react';
import { AppSettings, SpotifySession } from '../types/music';
import { PlatformService } from '../services/platformService';
import { Settings, Disc, Key, Sliders, X, CheckCircle2, AlertCircle, Sparkles, ExternalLink, RefreshCw, Cloud, Radio } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (newSettings: AppSettings) => void;
  spotifySession: SpotifySession | null;
  onOpenSpotifyLogin: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
  spotifySession,
  onOpenSpotifyLogin,
}) => {
  if (!isOpen) return null;

  const [cloudToken, setCloudToken] = useState('');
  const [autoRadio, setAutoRadio] = useState(true);
  const [cloudStatus, setCloudStatus] = useState<any>(null);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudMsg, setCloudMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      PlatformService.getCloudDiscordStatus().then((status) => {
        setCloudStatus(status);
        if (status) {
          setAutoRadio(status.autoRadio ?? true);
        }
      });
    }
  }, [isOpen]);

  const handleSaveCloudDiscord = async () => {
    setSavingCloud(true);
    setCloudMsg(null);
    try {
      const res = await PlatformService.configureCloudDiscord(cloudToken, autoRadio);
      if (res?.success) {
        setCloudMsg('24/7 Cloud Discord Gateway configuration updated!');
        const updatedStatus = await PlatformService.getCloudDiscordStatus();
        setCloudStatus(updatedStatus);
      } else {
        setCloudMsg('Cloud server not reachable or update failed.');
      }
    } catch (e: any) {
      setCloudMsg(e?.message || 'Failed to update cloud configuration.');
    } finally {
      setSavingCloud(false);
    }
  };

  const handleResetToSpotifyId = () => {
    PlatformService.resetDiscordToSpotify();
    onChange({
      ...settings,
      discord: {
        ...settings.discord,
        customClientId: '463097721130188830',
        registerAsSpotify: true,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-zinc-900/95 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl text-white max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Settings size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Aetheria & Discord Configuration</h2>
              <p className="text-xs text-zinc-400">Spotify Registration, Discord Presence, and Lossless Audio Engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* SECTION 1: DISCORD RICH PRESENCE REGISTERED AS SPOTIFY */}
          <div className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#1db954]/20 text-[#1db954]">
                  <Disc size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    Discord Rich Presence (Registered as Spotify)
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        settings.discord.status === 'connected'
                          ? 'bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      <CheckCircle2 size={10} /> Active: Registered as Spotify
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Displays on your Discord profile as <strong>"Listening to Spotify"</strong> with album art and song progress bar
                  </p>
                </div>
              </div>

              <input
                type="checkbox"
                checked={settings.discord.enabled}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    discord: { ...settings.discord, enabled: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[#1db954] rounded cursor-pointer"
              />
            </div>

            {/* Discord Live Preview Card */}
            <div className="bg-[#1e1f22] p-4 rounded-xl border border-white/5 text-xs text-zinc-300">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] uppercase font-semibold text-zinc-400 tracking-wider">
                  Live Discord Profile Card Preview
                </p>
                <span className="text-[10px] text-[#1db954] font-mono font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1db954] animate-pulse" /> Spotify Mode
                </span>
              </div>
              <div className="flex items-start gap-3">
                <div className="relative">
                  <img
                    src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=100"
                    alt="Album Cover"
                    className="w-14 h-14 rounded-lg object-cover shadow-md"
                  />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#1db954] flex items-center justify-center text-black font-black text-[9px] border-2 border-[#1e1f22]">
                    S
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white text-sm truncate">Listening to Spotify</p>
                  <p className="text-zinc-200 font-semibold truncate">Blinding Lights (Master Hi-Res)</p>
                  <p className="text-zinc-400 text-[11px] truncate">by The Weeknd</p>
                  <div className="w-full bg-white/20 h-1 rounded-full mt-2 overflow-hidden">
                    <div className="bg-[#1db954] h-full w-2/3 rounded-full" />
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-400 font-mono mt-1">
                    <span>01:42</span>
                    <span>03:20</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Client ID reset */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-zinc-400">Verified Spotify Discord Protocol ID: <strong className="text-white font-mono">463097721130188830</strong></span>
              <button
                type="button"
                onClick={handleResetToSpotifyId}
                className="text-xs text-[#1db954] hover:underline flex items-center gap-1"
              >
                <RefreshCw size={11} /> Reset to Verified Spotify RPC
              </button>
            </div>
          </div>

          {/* SECTION 2: SPOTIFY ACCOUNT & REALTIME SYNC */}
          <div className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#1db954]/20 text-[#1db954]">
                  <Key size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Spotify Account & Cloud Sync</h3>
                  <p className="text-xs text-zinc-400">Connect your personal Spotify account to sync playlists and songs</p>
                </div>
              </div>

              <button
                onClick={onOpenSpotifyLogin}
                className="px-4 py-1.5 rounded-xl bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold transition-all shadow-md shadow-[#1db954]/20"
              >
                {spotifySession ? 'Manage Account' : 'Log in with Spotify'}
              </button>
            </div>

            {spotifySession && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-black/50 border border-[#1db954]/20">
                <img
                  src={spotifySession.user.avatar}
                  alt={spotifySession.user.displayName}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="text-xs font-bold text-white">{spotifySession.user.displayName}</p>
                  <p className="text-[11px] text-zinc-400">Account status: {spotifySession.user.product} &bull; Synced</p>
                </div>
              </div>
            )}
          </div>

          {/* SECTION 3: AUDIO FIDELITY & FLAC SETTINGS */}
          <div className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                <Sliders size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Lossless FLAC & DSP Audio Engine</h3>
                <p className="text-xs text-zinc-400">High-resolution audio streaming, bit-depth, and transitions</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 block mb-1 font-medium">Default Audio Resolution</label>
                <select
                  value={settings.audio.audioQuality}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      audio: { ...settings.audio, audioQuality: e.target.value as any },
                    })
                  }
                  className="w-full bg-zinc-800 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="lossless_flac">Hi-Res Lossless (FLAC 24-bit / 96kHz - Up to 4608 kbps)</option>
                  <option value="high_320">High Quality (320 kbps AAC / MP3)</option>
                  <option value="standard_192">Data Saver (192 kbps Opus / OGG)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-300 mb-1">
                    <span>Crossfade Transition</span>
                    <span className="font-mono text-cyan-400">{settings.audio.crossfadeSeconds}s</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={settings.audio.crossfadeSeconds}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        audio: { ...settings.audio, crossfadeSeconds: parseInt(e.target.value, 10) },
                      })
                    }
                    className="w-full accent-cyan-400 h-1.5 bg-zinc-700 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="flex flex-col justify-center gap-2">
                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.audio.gaplessPlayback}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          audio: { ...settings.audio, gaplessPlayback: e.target.checked },
                        })
                      }
                      className="rounded accent-cyan-400"
                    />
                    Gapless Playback (Bit-perfect continuity)
                  </label>

                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.audio.volumeNormalization}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          audio: { ...settings.audio, volumeNormalization: e.target.checked },
                        })
                      }
                      className="rounded accent-cyan-400"
                    />
                    Dynamic Volume Normalization (ReplayGain)
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: 24/7 CLOUD SUITE & DISCORD GATEWAY */}
          <div className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400">
                  <Cloud size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    24/7 Cloud Run Discord Gateway
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        cloudStatus?.connected
                          ? 'bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/30'
                          : 'bg-zinc-700/40 text-zinc-400 border border-white/10'
                      }`}
                    >
                      <Radio size={10} className={cloudStatus?.connected ? 'animate-pulse text-[#1db954]' : ''} />
                      {cloudStatus?.connected ? '24/7 Cloud Active' : 'Cloud Standby'}
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Runs on Google Cloud Run to keep "Listening to Spotify" active on Discord 24 hours a day even when PC is off
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
                  Discord Token (Bot or User Gateway Token for 24/7 Cloud Broadcast)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={cloudToken}
                    onChange={(e) => setCloudToken(e.target.value)}
                    placeholder="Enter Bot token or User gateway token to run 24/7 in the cloud..."
                    className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-1">
                  Prefix with <code className="text-cyan-300">Bot </code> if using a Discord Bot Application, or paste directly for personal account presence.
                </p>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900/60 border border-white/5">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-white">24/7 Continuous Radio Station</p>
                  <p className="text-[10px] text-zinc-400">
                    Automatically loops songs from the cloud database so your Discord status stays active 24/7 non-stop
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={autoRadio}
                  onChange={(e) => setAutoRadio(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
                />
              </div>

              {cloudMsg && (
                <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-300 flex items-center gap-2">
                  <CheckCircle2 size={14} />
                  <span>{cloudMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSaveCloudDiscord}
                disabled={savingCloud}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {savingCloud ? <RefreshCw size={14} className="animate-spin" /> : <Cloud size={14} />}
                Update 24/7 Cloud Discord Presence
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:shadow-lg hover:shadow-cyan-500/25 transition-all"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
