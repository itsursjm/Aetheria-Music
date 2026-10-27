import React, { useState, useEffect } from 'react';
import { SpotifySession, Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import {
  Globe,
  ExternalLink,
  KeyRound,
  Check,
  LogOut,
  RefreshCw,
  Sparkles,
  X,
  AlertCircle,
  ShieldCheck,
  Disc,
  Copy,
  Link,
  Laptop,
  HelpCircle,
  FolderDown,
  Info,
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
  const [authMethod, setAuthMethod] = useState<'token' | 'oauth' | 'link' | 'manual'>('token');
  const [tokenInput, setTokenInput] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState(false);

  // Load saved developer credentials from localStorage
  useEffect(() => {
    try {
      const savedCid = localStorage.getItem('aetheria_spotify_client_id') || '37d45f3408544d6dbdc3e198bf95155f';
      const savedSecret = localStorage.getItem('aetheria_spotify_client_secret') || '';
      if (savedCid) setClientId(savedCid);
      if (savedSecret) setClientSecret(savedSecret);
    } catch (e) {}
  }, []);

  if (!isOpen) return null;

  const desktopRedirectUri = 'http://127.0.0.1:8888/callback';

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 2000);
  };

  // 1. In-App Direct Spotify Sign-In (Recommended)
  const handleEmbeddedLogin = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg('Launching Spotify login window... Sign in to link your account.');

    try {
      const newSession = await PlatformService.spotifyLoginEmbedded();
      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Welcome, ${newSession.user.displayName}! Connected to Spotify.`);
        await handleSyncUserLibrary(newSession);
      }
    } catch (err: any) {
      setError(err?.message || 'Spotify login window was closed before completing sign-in.');
      setSuccessMsg(null);
    } finally {
      setLoading(false);
    }
  };

  // 2. Instant Token / Cookie Login
  const handleTokenLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) {
      setError('Please paste your Spotify Access Token or sp_dc cookie value.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg('Connecting to Spotify Web Services & validating credentials...');

    try {
      const newSession = await PlatformService.spotifyLoginWithToken(tokenInput.trim());
      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Welcome, ${newSession.user.displayName}! Connected to Spotify.`);
        await handleSyncUserLibrary(newSession);
      }
    } catch (err: any) {
      setError(
        err?.message ||
          'Failed to validate token. Ensure your token is active, or use the Developer App / Import Link tab.'
      );
      setSuccessMsg(null);
    } finally {
      setLoading(false);
    }
  };

  // 2. Import Public Playlist by Link (Zero Auth Required)
  const handleImportByLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistUrl.trim()) {
      setError('Please enter a Spotify playlist or user URL.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg('Fetching Spotify playlist data and matching high-res audio...');

    try {
      const playlist = await PlatformService.importSpotifyPlaylistUrl(playlistUrl.trim());
      await PlatformService.savePlaylist(playlist);
      onPlaylistsImported([playlist]);
      setSuccessMsg(`Imported "${playlist.title}" successfully into your library!`);
      setPlaylistUrl('');
    } catch (err: any) {
      setError(err?.message || 'Could not import Spotify URL. Ensure the playlist is public.');
      setSuccessMsg(null);
    } finally {
      setLoading(false);
    }
  };

  // 3. Developer OAuth Authorization (Browser PKCE)
  const handleOAuthLogin = async () => {
    if (!clientId.trim()) {
      setError('Spotify Client ID is required for OAuth. Enter your Client ID below or use the Instant Token tab.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg('Launching Spotify Authorization... Check your browser window.');

    try {
      // Save for subsequent launches
      localStorage.setItem('aetheria_spotify_client_id', clientId.trim());
      if (clientSecret.trim()) {
        localStorage.setItem('aetheria_spotify_client_secret', clientSecret.trim());
      }

      const newSession = await PlatformService.spotifyLoginExternal(
        clientId.trim(),
        clientSecret.trim() || undefined
      );

      if (newSession) {
        onSessionChange(newSession);
        setSuccessMsg(`Welcome, ${newSession.user.displayName}! Connected via Spotify OAuth.`);
        await handleSyncUserLibrary(newSession);
      }
    } catch (err: any) {
      setError(err?.message || 'OAuth authorization failed or was dismissed.');
      setSuccessMsg(null);
    } finally {
      setLoading(false);
    }
  };

  // 4. Manual Code Exchange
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
        await handleSyncUserLibrary(newSession);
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

  const handleSyncUserLibrary = async (activeSession?: SpotifySession) => {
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
          owner: activeSession?.user.displayName || session?.user.displayName || 'You',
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
                    Studio Audio Unlocked
                  </span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Synchronize your library, playlists & register your Discord profile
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
        <div className="p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar">
          {session ? (
            /* Logged in View */
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-zinc-900/60 border border-[#1db954]/30 flex items-center gap-4 relative overflow-hidden shadow-lg">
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
                    <ShieldCheck size={13} /> Active Spotify Authorization Connected
                  </p>
                </div>
              </div>

              {/* Sync actions */}
              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => handleSyncUserLibrary()}
                  disabled={syncing}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1db954] text-black text-xs font-bold hover:bg-[#1ed760] hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-[#1db954]/25 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
                  {syncing ? 'Syncing Library & Playlists...' : 'Sync All Playlists & Liked Songs'}
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 text-xs text-zinc-400 hover:text-red-400 hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
                >
                  <LogOut size={14} /> Disconnect Spotify Account
                </button>
              </div>
            </div>
          ) : (
            /* Login Methods Tabs */
            <div className="space-y-4">
              {/* Method Switcher */}
              <div className="grid grid-cols-4 gap-1 bg-black/50 p-1 rounded-2xl border border-white/5 text-center">
                <button
                  type="button"
                  onClick={() => setAuthMethod('token')}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-[11px] font-semibold transition-all ${
                    authMethod === 'token'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <KeyRound size={13} className="text-[#1db954]" />
                  <span>Instant Token</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMethod('link')}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-[11px] font-semibold transition-all ${
                    authMethod === 'link'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Link size={13} className="text-cyan-400" />
                  <span>Import Link</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMethod('oauth')}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-[11px] font-semibold transition-all ${
                    authMethod === 'oauth'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Globe size={13} className="text-purple-400" />
                  <span>Developer App</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMethod('manual')}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-[11px] font-semibold transition-all ${
                    authMethod === 'manual'
                      ? 'bg-zinc-800 text-white shadow-md'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Laptop size={13} className="text-amber-400" />
                  <span>Manual Code</span>
                </button>
              </div>

              {/* METHOD 1: INSTANT SIGN-IN / TOKEN (RECOMMENDED) */}
              {authMethod === 'token' && (
                <div className="space-y-4">
                  {/* Primary 1-Click Desktop Login */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-[#1db954]/20 via-zinc-900/60 to-zinc-900 border border-[#1db954]/30 space-y-2.5 shadow-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles size={14} className="text-[#1db954]" />
                        1-Click Spotify Sign-In
                      </span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#1db954]/20 text-[#1db954] font-bold">
                        Fastest • Zero Setup
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Opens official Spotify login window directly inside Aetheria. Sign in with Google, Apple, or email — zero tokens or cookies needed!
                    </p>
                    <button
                      type="button"
                      onClick={handleEmbeddedLogin}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold transition-all shadow-md shadow-[#1db954]/25 hover:scale-[1.01] active:scale-[0.99] cursor-pointer disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                          Awaiting Spotify Sign-In...
                        </>
                      ) : (
                        <>
                          <ExternalLink size={14} /> Launch In-App Spotify Sign-In
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-zinc-600 text-[10px] uppercase font-bold tracking-wider">
                    <div className="h-px bg-white/10 flex-1" />
                    <span>Or Connect with Access Token / Cookie</span>
                    <div className="h-px bg-white/10 flex-1" />
                  </div>

                  <form onSubmit={handleTokenLogin} className="space-y-3.5 p-4 rounded-2xl bg-zinc-900/40 border border-white/5">
                    <div>
                      <label className="text-[11px] text-zinc-400 block mb-1.5 font-medium">
                        Spotify Access Token (starts with BQ...) or sp_dc Cookie:
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Paste BQ... Access Token or sp_dc cookie string here"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#1db954] font-mono"
                      />
                    </div>

                    {/* How to get Token Help */}
                    <div className="p-3 bg-black/30 border border-white/5 rounded-xl space-y-2 text-[11px] text-zinc-400">
                      <div className="flex items-center justify-between text-zinc-300 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <HelpCircle size={13} className="text-[#1db954]" />
                          Get an official Access Token (starts with BQ...):
                        </span>
                        <a
                          href="https://developer.spotify.com/documentation/web-api/reference/get-current-users-profile"
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#1db954] hover:underline flex items-center gap-1 text-[10px]"
                        >
                          Developer Console <ExternalLink size={10} />
                        </a>
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-relaxed">
                        1. Click green <strong>"Get Token"</strong> on developer.spotify.com or run in open.spotify.com Console:
                      </p>
                      <div className="flex items-center justify-between bg-zinc-900/80 p-2 rounded-lg font-mono text-[10px] text-cyan-300">
                        <span className="truncate pr-2">fetch('/get_access_token?...').then(d =&gt; token)</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(`(async () => { const res = await fetch('/get_access_token?reason=transport&productType=web_player', {credentials: 'include'}); const d = await res.json(); await navigator.clipboard.writeText(d.accessToken); alert('Token copied to clipboard: ' + d.accessToken.slice(0, 20) + '...'); })();`)}
                          className="text-[#1db954] hover:underline shrink-0 text-[10px] font-sans font-semibold flex items-center gap-1"
                        >
                          {copiedUri ? <Check size={11} /> : <Copy size={11} />}
                          {copiedUri ? 'Copied Script!' : 'Copy Script'}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !tokenInput.trim()}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Validating Token...
                        </>
                      ) : (
                        <>
                          <KeyRound size={13} /> Connect with Token / Cookie
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* METHOD 2: IMPORT BY SPOTIFY LINK */}
              {authMethod === 'link' && (
                <form onSubmit={handleImportByLink} className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 shrink-0 mt-0.5">
                      <Link size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Import by Spotify Link</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Don't want to log in? Paste any public Spotify playlist, album, or user link and Aetheria will immediately import and unlock the tracks.
                      </p>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      placeholder="https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
                      value={playlistUrl}
                      onChange={(e) => setPlaylistUrl(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !playlistUrl.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-cyan-500/25 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Importing Playlist...' : 'Import Playlist to Library'}
                  </button>
                </form>
              )}

              {/* METHOD 3: DEVELOPER APP (OAUTH 2.0 PKCE) */}
              {authMethod === 'oauth' && (
                <div className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 shrink-0 mt-0.5">
                      <Globe size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Custom Spotify Developer App</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Connect using your own Spotify Developer App credentials. This gives you permanent, uninterrupted automated OAuth synchronization.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[11px] text-zinc-400 block mb-1">Spotify Client ID</label>
                      <input
                        type="text"
                        placeholder="Paste your Spotify Client ID"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-purple-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] text-zinc-400 block mb-1">Spotify Client Secret (Optional)</label>
                      <input
                        type="password"
                        placeholder="Optional"
                        value={clientSecret}
                        onChange={(e) => setClientSecret(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-purple-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Required Redirect URIs with 1-click Copy */}
                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between text-zinc-300">
                      <span className="font-semibold text-zinc-400">Add to Spotify Dashboard Redirect URIs:</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(desktopRedirectUri)}
                        className="flex items-center gap-1 text-[#1db954] hover:underline"
                      >
                        {copiedUri ? <Check size={11} /> : <Copy size={11} />}
                        {copiedUri ? 'Copied!' : 'Copy Desktop URI'}
                      </button>
                    </div>
                    <div className="font-mono text-zinc-400 bg-zinc-900/60 p-1.5 rounded-lg text-[10px] break-all">
                      {desktopRedirectUri}
                    </div>
                  </div>

                  <button
                    onClick={handleOAuthLogin}
                    disabled={loading || !clientId.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold hover:scale-[1.01] active:scale-[0.99] transition-all shadow-lg shadow-[#1db954]/25 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        Awaiting Browser Authorization...
                      </>
                    ) : (
                      <>
                        <ExternalLink size={14} /> Open in Browser to Authorize
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* METHOD 4: MANUAL CODE PASTE */}
              {authMethod === 'manual' && (
                <form onSubmit={handleManualCodeSubmit} className="space-y-4 p-5 rounded-2xl bg-zinc-900/40 border border-white/5">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                      <Laptop size={18} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white">Paste Authorization Code or Callback URL</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        If firewall or local loopback blocked the callback, paste the full URL containing <code className="text-cyan-300">code=...</code> here.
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
                    disabled={loading || !manualCode.trim()}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Validating Token...' : 'Complete Authentication'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Feedback Alerts */}
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 animate-fadeIn">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-semibold block">Authorization Notice</span>
                <span className="leading-relaxed block">{error}</span>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 animate-fadeIn">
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
            className="px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
