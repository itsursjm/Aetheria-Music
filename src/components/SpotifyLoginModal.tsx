import React, { useState } from 'react';
import { SpotifySession, Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import {
  Globe,
  ExternalLink,
  Laptop,
  KeyRound,
  Check,
  LogOut,
  RefreshCw,
  Sparkles,
  X,
  AlertCircle,
  ShieldCheck,
  Disc,
} from 'lucide-react';

interface SpotifyLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: SpotifySession | null;
  onSessionChange: (newSession: SpotifySession | null) => void;
  onPlaylistsImported: (playlists: Playlist[]) => void;
}

export const SpotifyLoginModal: React.FC<SpotifyLoginModalProps> = ({
  isOpen,
  onClose,
  session,
  onSessionChange,
  onPlaylistsImported,
}) => {
  const [authMethod, setAuthMethod] = useState<'external' | 'embedded' | 'manual'>('external');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExternalLogin = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg('Opening default browser (Chrome / Edge)... Check your browser to authorize.');

    try {
      const newSession = await PlatformService.spotifyLoginExternal(
        clientId.trim() || undefined,
        clientSecret.trim() || undefined
      );
      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Welcome, ${newSession.user.displayName}! Connected via default browser.`);
        handleSyncUserLibrary();
      }
    } catch (err: any) {
      setError(err?.message || 'External browser authorization failed or timed out.');
      setSuccessMsg(null);
    } finally {
      setLoading(false);
    }
  };

  const handleEmbeddedLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      const newSession = await PlatformService.spotifyLoginEmbedded(
        clientId.trim() || undefined,
        clientSecret.trim() || undefined
      );
      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Welcome, ${newSession.user.displayName}! Connected via in-app window.`);
        handleSyncUserLibrary();
      }
    } catch (err: any) {
      setError(err?.message || 'In-app login window failed or was closed.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      setError('Please paste the authorization code or full callback URL.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const newSession = await PlatformService.spotifyExchangeCode(
        manualCode.trim(),
        clientId.trim() || undefined,
        clientSecret.trim() || undefined
      );
      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Authenticated as ${newSession.user.displayName}!`);
        handleSyncUserLibrary();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to exchange code. Ensure the code is valid.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await PlatformService.spotifyLogout();
    onSessionChange(null);
    setSuccessMsg('Logged out from Spotify.');
  };

  const handleSyncUserLibrary = async () => {
    setSyncing(true);
    setError(null);
    try {
      const playlists = await PlatformService.getSpotifyUserPlaylists();
      const likedTracks = await PlatformService.getSpotifyLikedTracks();

      if (likedTracks.length > 0) {
        const likedPlaylist: Playlist = {
          id: 'sp_liked_songs_collection',
          platform: 'spotify',
          title: 'Spotify Liked Songs',
          description: 'Your favorite liked tracks on Spotify • Unlocked Full Audio',
          coverUrl: likedTracks[0]?.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
          owner: session?.user.displayName || 'You',
          trackCount: likedTracks.length,
          tracks: likedTracks,
          autoSync: true,
          syncedAt: new Date().toISOString(),
          syncStatus: 'synced',
        };
        playlists.unshift(likedPlaylist);
      }

      for (const pl of playlists) {
        await PlatformService.savePlaylist(pl);
      }

      onPlaylistsImported(playlists);
      setSuccessMsg(`Successfully synced ${playlists.length} Spotify playlists & Liked Songs!`);
    } catch (err: any) {
      setError(err?.message || 'Failed to sync Spotify library.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4 animate-fadeIn">
      <div className="relative w-full max-w-xl bg-zinc-950/95 border border-white/10 rounded-3xl shadow-2xl overflow-hidden backdrop-blur-2xl text-white flex flex-col max-h-[92vh]">
        {/* Ambient Gradient Header */}
        <div className="relative bg-gradient-to-b from-[#1db954]/25 via-zinc-900/60 to-transparent p-6 pb-4 border-b border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#1db954] text-black font-black flex items-center justify-center text-2xl shadow-lg shadow-[#1db954]/30">
                S
              </div>
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  Connect Spotify
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#1db954]/20 text-[#1db954] border border-[#1db954]/30 font-semibold">
                    OAuth 2.0
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Synchronize your library & register your Discord profile as Spotify
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {session ? (
            /* Logged in View */
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-[#1db954]/30 flex items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-[#1db954]/10 rounded-full blur-2xl pointer-events-none" />

                <img
                  src={session.user.avatar}
                  alt={session.user.displayName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#1db954] shadow-lg shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-base font-bold text-white truncate">{session.user.displayName}</p>
                    <span className="text-[10px] px-2 py-0.2 rounded-full bg-[#1db954]/20 text-[#1db954] font-bold uppercase font-mono">
                      {session.user.product}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate">{session.user.email || session.user.id}</p>
                  <p className="text-[11px] text-emerald-400 flex items-center gap-1.5 mt-1 font-medium">
                    <ShieldCheck size={13} /> Active Spotify Cloud Authorization
                  </p>
                </div>
              </div>

              {/* Sync actions */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={handleSyncUserLibrary}
                  disabled={syncing}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1db954] text-black text-xs font-bold hover:bg-[#1ed760] hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-[#1db954]/25 disabled:opacity-50"
                >
                  <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
                  {syncing ? 'Syncing Library & Playlists...' : 'Sync All Playlists & Liked Songs'}
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs text-zinc-400 hover:text-red-400 hover:bg-white/5 rounded-xl transition-colors"
                >
                  <LogOut size={14} /> Disconnect Spotify Account
                </button>
              </div>
            </div>
          ) : (
            /* Login Methods Tabs */
            <div className="space-y-4">
              {/* Method Switcher */}
              <div className="grid grid-cols-3 gap-1.5 bg-black/50 p-1 rounded-2xl border border-white/5">
                <button
                  type="button"
                  onClick={() => setAuthMethod('external')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
                    authMethod === 'external'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Globe size={13} className="text-[#1db954]" />
                  <span>External Browser</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMethod('embedded')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
                    authMethod === 'embedded'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Laptop size={13} className="text-cyan-400" />
                  <span>In-App Window</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMethod('manual')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all ${
                    authMethod === 'manual'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <KeyRound size={13} className="text-purple-400" />
                  <span>Manual Code</span>
                </button>
              </div>

              {/* METHOD 1: EXTERNAL BROWSER (RECOMMENDED) */}
              {authMethod === 'external' && (
                <div className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-[#1db954]/20 text-[#1db954] shrink-0 mt-0.5">
                      <ExternalLink size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Authorize through External Browser</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Opens your default web browser (Chrome, Edge, Firefox, Brave) where you are already signed in to Spotify. One click to grant access with zero re-typing of passwords.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-[11px] text-zinc-400 space-y-1 font-mono">
                    <div className="flex items-center justify-between text-zinc-300">
                      <span>Local Redirect Port:</span>
                      <span className="text-[#1db954]">http://127.0.0.1:8888/callback</span>
                    </div>
                  </div>

                  <button
                    onClick={handleExternalLogin}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-[#1db954]/30 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        Listening for Browser Callback...
                      </>
                    ) : (
                      <>
                        <ExternalLink size={14} /> Open in Browser to Authorize
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* METHOD 2: IN-APP WINDOW */}
              {authMethod === 'embedded' && (
                <div className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 shrink-0 mt-0.5">
                      <Laptop size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Sign In with In-App Modal</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Opens a dedicated login popup directly inside Aetheria Desktop. Enter your Spotify email/password or log in with Google/Apple.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleEmbeddedLogin}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-bold hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Laptop size={14} /> Launch In-App Login Window
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* METHOD 3: MANUAL CODE PASTE */}
              {authMethod === 'manual' && (
                <form onSubmit={handleManualCodeSubmit} className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 shrink-0 mt-0.5">
                      <KeyRound size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Paste Authorization Code or Redirect URL</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        If firewall or local loopback is blocked, paste the full redirect URL (containing <code className="text-cyan-300">code=...</code>) here to complete sign-in.
                      </p>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="Paste http://127.0.0.1:8888/callback?code=... or authorization code"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1db954]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all disabled:opacity-50"
                  >
                    {loading ? 'Validating Token...' : 'Complete Authentication'}
                  </button>
                </form>
              )}

              {/* Custom Developer Credentials (Optional accordion) */}
              <details className="text-xs text-zinc-400 bg-black/30 border border-white/5 rounded-2xl p-3.5 cursor-pointer">
                <summary className="font-semibold text-zinc-300 hover:text-white select-none">
                  Advanced: Custom Spotify Developer Credentials (Optional)
                </summary>
                <div className="space-y-3 pt-3">
                  <p className="text-[11px] text-zinc-500">
                    By default, Aetheria uses its pre-configured Spotify client. You can optionally supply your own Client ID / Secret from the Spotify Developer Dashboard.
                  </p>
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">Spotify Client ID</label>
                    <input
                      type="text"
                      placeholder="Default pre-configured client"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">Spotify Client Secret (Optional)</label>
                    <input
                      type="password"
                      placeholder="Optional"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
              <Check size={15} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between text-xs text-zinc-400 bg-zinc-950/80">
          <a
            href="https://developer.spotify.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 hover:text-white transition-colors"
          >
            Spotify Developer Portal <ExternalLink size={11} />
          </a>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
