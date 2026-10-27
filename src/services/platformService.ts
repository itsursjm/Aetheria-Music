import { Playlist, Track, SpotifySession } from '../types/music';

declare global {
  interface Window {
    api?: {
      window: {
        minimize: () => void;
        maximize: () => void;
        close: () => void;
        isMaximized: () => Promise<boolean>;
      };
      discord: {
        updateActivity: (activity: any) => void;
        clearActivity: () => void;
        setClientId: (clientId: string) => void;
        resetToSpotifyId: () => void;
        onStatus: (cb: (status: any) => void) => () => void;
      };
      spotify: {
        loginExternal: (clientId?: string, clientSecret?: string) => Promise<SpotifySession>;
        loginEmbedded: (clientId?: string, clientSecret?: string) => Promise<SpotifySession>;
        exchangeCode: (input: string, clientId?: string, clientSecret?: string) => Promise<SpotifySession>;
        getAuthUrl: (clientId?: string) => Promise<string>;
        login: (clientId?: string, clientSecret?: string) => Promise<SpotifySession>;
        logout: () => Promise<boolean>;
        getSession: () => Promise<SpotifySession | null>;
        getUserPlaylists: () => Promise<Playlist[]>;
        getUserLikedTracks: () => Promise<Track[]>;
        loginCookie?: (cookie: string) => Promise<SpotifySession>;
        saveSession?: (session: SpotifySession) => Promise<boolean>;
        validateToken?: (token: string) => Promise<SpotifySession>;
      };
      db: {
        getTracks: () => Promise<Track[]>;
        getPlaylists: () => Promise<Playlist[]>;
        savePlaylist: (playlist: Playlist) => Promise<Playlist[]>;
        deletePlaylist: (playlistId: string) => Promise<Playlist[]>;
        fetchLiveCharts: () => Promise<Track[]>;
      };
      platforms: {
        search: (query: string, platform?: string) => Promise<Track[]>;
        getCategoryTracks: (category: string) => Promise<Track[]>;
        importPlaylist: (urlOrId: string, platform?: string) => Promise<Playlist>;
        setSpotifyCredentials: (clientId: string, clientSecret: string) => Promise<boolean>;
      };
      sync: {
        registerPlaylist: (playlist: Playlist) => Promise<boolean>;
        unregisterPlaylist: (playlistId: string) => Promise<boolean>;
        syncAll: () => Promise<any[]>;
        syncSingle: (playlistId: string) => Promise<any>;
        onSyncEvent: (cb: (data: any) => void) => () => void;
      };
      audio: {
        openFolderDialog: () => Promise<string | null>;
        scanFolder: (path: string) => Promise<Track[]>;
      };
    };
  }
}

export class PlatformService {
  public static isElectron(): boolean {
    return typeof window !== 'undefined' && !!window.api;
  }

  // Window Controls
  public static minimizeWindow() {
    window.api?.window.minimize();
  }

  public static maximizeWindow() {
    window.api?.window.maximize();
  }

  public static closeWindow() {
    window.api?.window.close();
  }

  // Discord Rich Presence (Registered as Spotify)
  public static updateDiscordPresence(track: Track | null, isPlaying: boolean, currentTime: number) {
    if (window.api?.discord) {
      if (!track) {
        window.api.discord.clearActivity();
      } else {
        const now = Math.floor(Date.now() / 1000);
        const startTimestamp = isPlaying ? now - Math.floor(currentTime) : undefined;
        const endTimestamp = isPlaying && track.duration ? startTimestamp! + Math.floor(track.duration) : undefined;

        window.api.discord.updateActivity({
          name: 'Spotify',
          type: 2, // LISTENING
          details: track.title,
          state: `${track.artist}`,
          largeImageKey: track.coverUrl,
          largeImageText: `${track.album} • FLAC Lossless Audio`,
          smallImageKey: 'spotify',
          smallImageText: 'Listening to Spotify',
          startTimestamp: startTimestamp,
          endTimestamp: endTimestamp,
          isPaused: !isPlaying,
          trackUrl: track.sourceUrl || 'https://open.spotify.com',
        });
      }
    }

    // Always push to 24/7 Cloud Discord Gateway if reachable
    try {
      fetch('/api/discord/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track, isPlaying, currentTime }),
      }).catch(() => {});
    } catch (e) {}
  }

  public static clearDiscordPresence() {
    window.api?.discord?.clearActivity();
    try {
      fetch('/api/discord/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: null, isPlaying: false, currentTime: 0 }),
      }).catch(() => {});
    } catch (e) {}
  }

  public static async getCloudDiscordStatus(): Promise<any> {
    try {
      const res = await fetch('/api/discord/status');
      if (res.ok) return await res.json();
    } catch (e) {}
    return { connected: false, hasToken: false, autoRadio: false };
  }

  public static async configureCloudDiscord(token: string, autoRadio: boolean = true): Promise<any> {
    try {
      const res = await fetch('/api/discord/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, autoRadio }),
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return { success: false };
  }

  public static setDiscordClientId(id: string) {
    window.api?.discord?.setClientId(id);
  }

  public static resetDiscordToSpotify() {
    window.api?.discord?.resetToSpotifyId();
  }

  public static onDiscordStatus(cb: (status: any) => void) {
    return window.api?.discord?.onStatus(cb);
  }

  // -------------------------------------------------------------
  // Spotify Authentication & User Sync (Desktop + Web Cloud)
  // -------------------------------------------------------------

  public static async saveSpotifySession(session: SpotifySession): Promise<void> {
    try {
      localStorage.setItem('aetheria_spotify_session', JSON.stringify(session));
    } catch (e) {}

    if (window.api?.spotify?.saveSession) {
      try {
        await window.api.spotify.saveSession(session);
      } catch (e) {}
    }
  }

  public static async validateSpotifyToken(token: string): Promise<SpotifySession> {
    let cleanToken = token.trim().replace(/^Bearer\s+/i, '');
    cleanToken = cleanToken.replace(/^["']|["']$/g, '');
    cleanToken = cleanToken.replace(/[\r\n\t]/g, '');

    if (!cleanToken) throw new Error('Spotify Access Token is empty.');

    // 1. In Electron, validate through native bridge (avoids CORS & network sandbox)
    if (window.api?.spotify?.validateToken) {
      try {
        const session = await window.api.spotify.validateToken(cleanToken);
        if (session) {
          await this.saveSpotifySession(session);
          return session;
        }
      } catch (e: any) {
        throw new Error(e?.message || 'Token validation failed in desktop engine.');
      }
    }

    // 2. Direct Web API validation
    const res = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${cleanToken}` },
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData?.error?.message || `Spotify API responded with status ${res.status}`;
      throw new Error(`Token validation failed: ${msg}`);
    }

    const profile = await res.json();
    const session: SpotifySession = {
      accessToken: cleanToken,
      expiresAt: Date.now() + 3600 * 1000,
      user: {
        id: profile.id,
        displayName: profile.display_name || profile.id,
        email: profile.email || '',
        avatar: profile.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        product: profile.product || 'free',
        country: profile.country || '',
      },
    };

    await this.saveSpotifySession(session);
    return session;
  }

  public static async spotifyLoginWithToken(token: string): Promise<SpotifySession> {
    let clean = token.trim().replace(/^Bearer\s+/i, '');
    clean = clean.replace(/^["']|["']$/g, '');
    clean = clean.replace(/[\r\n\t]/g, '');

    if (!clean) throw new Error('Spotify Access Token or Cookie is empty.');

    // 1. If it looks like an sp_dc cookie (not starting with BQ)
    if (!clean.startsWith('BQ')) {
      if (window.api?.spotify?.loginCookie) {
        return await window.api.spotify.loginCookie(clean);
      }
      throw new Error(
        'The input looks like an sp_dc cookie rather than an Access Token. Spotify Web API requires an Access Token starting with "BQ...". Use "1-Click Spotify Sign-In" on desktop, or click the Developer Console link to copy your active BQ... token in 1 click!'
      );
    }

    // 2. Validate standard Bearer Access Token (starts with BQ...)
    return await this.validateSpotifyToken(clean);
  }

  public static async spotifyLoginExternal(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    // 1. Electron Native Desktop Authentication
    if (window.api?.spotify) {
      return await window.api.spotify.loginExternal(clientId, clientSecret);
    }

    // 2. Web Browser OAuth PKCE Flow
    const effectiveClientId = clientId?.trim() || localStorage.getItem('aetheria_spotify_client_id') || '';
    if (!effectiveClientId) {
      throw new Error('Spotify Client ID required. Please enter your Spotify Client ID in the Developer App tab or connect using the Instant Token tab.');
    }

    const redirectUri = window.location.origin + window.location.pathname;
    
    // Generate PKCE code verifier and challenge
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    const verifier = Array.from(array, (dec) => dec.toString(36)).join('').slice(0, 43);
    localStorage.setItem('aetheria_sp_verifier', verifier);
    localStorage.setItem('aetheria_spotify_client_id', effectiveClientId);

    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const scopes = [
      'user-read-private',
      'user-read-email',
      'user-top-read',
      'user-library-read',
      'playlist-read-private',
      'playlist-read-collaborative',
    ].join('%20');

    const authUrl = `https://accounts.spotify.com/authorize?client_id=${effectiveClientId}&response_type=code&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${scopes}&code_challenge_method=S256&code_challenge=${challenge}&show_dialog=true`;

    // Open Spotify in popup or tab
    const popup = window.open(authUrl, 'spotify_login_popup', 'width=540,height=720');
    if (!popup || popup.closed) {
      window.location.href = authUrl;
    }
    return null;
  }

  public static async spotifyLoginEmbedded(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.loginEmbedded(clientId, clientSecret);
    }
    return this.spotifyLoginExternal(clientId, clientSecret);
  }

  public static async spotifyExchangeCode(input: string, clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.exchangeCode(input, clientId, clientSecret);
    }

    let code = input.trim();
    if (input.includes('code=')) {
      const match = input.match(/[?&]code=([a-zA-Z0-9_-]+)/);
      if (match) code = match[1];
    }

    const verifier = localStorage.getItem('aetheria_sp_verifier') || '';
    const cid = clientId || localStorage.getItem('aetheria_spotify_client_id') || '';
    const redirectUri = window.location.origin + window.location.pathname;

    const res = await fetch('/api/spotify/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        redirectUri,
        clientId: cid,
        clientSecret,
        codeVerifier: verifier,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to exchange authorization code.');
    }

    const session: SpotifySession = await res.json();
    await this.saveSpotifySession(session);
    return session;
  }

  public static async spotifyGetAuthUrl(clientId?: string): Promise<string> {
    if (window.api?.spotify) {
      return await window.api.spotify.getAuthUrl(clientId);
    }
    const cid = clientId || localStorage.getItem('aetheria_spotify_client_id') || '';
    return `https://accounts.spotify.com/authorize?client_id=${cid}&response_type=code`;
  }

  public static async spotifyLogin(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    return this.spotifyLoginExternal(clientId, clientSecret);
  }

  public static async spotifyLogout(): Promise<boolean> {
    if (window.api?.spotify) {
      try {
        await window.api.spotify.logout();
      } catch (e) {}
    }
    try {
      localStorage.removeItem('aetheria_spotify_session');
    } catch (e) {}
    return true;
  }

  public static async getSpotifySession(): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      try {
        const session = await window.api.spotify.getSession();
        if (session) return session;
      } catch (e) {}
    }
    try {
      const saved = localStorage.getItem('aetheria_spotify_session');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return null;
  }

  public static async getSpotifyUserPlaylists(): Promise<Playlist[]> {
    if (window.api?.spotify) {
      try {
        const playlists = await window.api.spotify.getUserPlaylists();
        if (playlists && playlists.length > 0) return playlists;
      } catch (e) {}
    }

    const session = await this.getSpotifySession();
    if (!session?.accessToken) return [];

    try {
      const res = await fetch('https://api.spotify.com/v1/me/playlists?limit=50', {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const items = data.items || [];
        return items.map((p: any) => ({
          id: `sp_user_${p.id}`,
          platformId: p.id,
          platform: 'spotify' as const,
          title: p.name,
          description: p.description || 'Spotify User Playlist',
          coverUrl: p.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
          owner: p.owner?.display_name || 'You',
          trackCount: p.tracks?.total || 0,
          tracks: [],
          snapshotId: p.snapshot_id,
          syncedAt: new Date().toISOString(),
          autoSync: true,
          syncStatus: 'synced' as const,
        }));
      }
    } catch (e) {
      console.warn('[Spotify] Failed to fetch user playlists via Web API:', e);
    }
    return [];
  }

  public static async getSpotifyLikedTracks(): Promise<Track[]> {
    if (window.api?.spotify) {
      try {
        const tracks = await window.api.spotify.getUserLikedTracks();
        if (tracks && tracks.length > 0) return tracks;
      } catch (e) {}
    }

    const session = await this.getSpotifySession();
    if (!session?.accessToken) return [];

    try {
      const res = await fetch('https://api.spotify.com/v1/me/tracks?limit=50', {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const items = data.items || [];
        return items.map((item: any) => {
          const t = item.track;
          const artist = t.artists?.map((a: any) => a.name).join(', ') || 'Unknown Artist';
          const title = t.name;
          return {
            id: `sp_liked_${t.id}`,
            platformId: t.id,
            platform: 'spotify' as const,
            title: title,
            artist: artist,
            album: t.album?.name || 'Liked Songs',
            duration: Math.round((t.duration_ms || 210000) / 1000),
            coverUrl: t.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
            streamUrl: `/api/stream?q=${encodeURIComponent(artist + ' ' + title)}`,
            audioQuality: 'FLAC 24-bit / 96kHz Lossless',
            isFlac: true,
            sourceUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
          };
        });
      }
    } catch (e) {
      console.warn('[Spotify] Failed to fetch user liked tracks via Web API:', e);
    }
    return [];
  }

  public static async importSpotifyPlaylistUrl(urlOrId: string): Promise<Playlist> {
    const match = urlOrId.match(/playlist\/([a-zA-Z0-9]+)/);
    const playlistId = match ? match[1] : urlOrId.trim();

    if (window.api?.platforms) {
      try {
        return await window.api.platforms.importPlaylist(urlOrId, 'spotify');
      } catch (e) {}
    }

    const session = await this.getSpotifySession();
    if (session?.accessToken) {
      try {
        const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          const tracks: Track[] = (data.tracks?.items || []).map((item: any, idx: number) => {
            const t = item.track || item;
            const artist = t.artists?.map((a: any) => a.name).join(', ') || 'Unknown Artist';
            const title = t.name;
            return {
              id: `sp_${t.id || idx}_${Date.now()}`,
              platformId: t.id,
              platform: 'spotify' as const,
              title: title,
              artist: artist,
              album: t.album?.name || data.name,
              duration: Math.round((t.duration_ms || 210000) / 1000),
              coverUrl: t.album?.images?.[0]?.url || data.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
              streamUrl: `/api/stream?q=${encodeURIComponent(artist + ' ' + title)}`,
              audioQuality: 'FLAC 24-bit / 96kHz Lossless',
              isFlac: true,
              sourceUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
            };
          });

          return {
            id: `sp_pl_${playlistId}`,
            platformId: playlistId,
            platform: 'spotify' as const,
            title: data.name || 'Spotify Playlist',
            description: data.description || 'Imported from Spotify',
            coverUrl: data.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
            owner: data.owner?.display_name || 'Spotify',
            trackCount: tracks.length,
            tracks,
            snapshotId: data.snapshot_id,
            syncedAt: new Date().toISOString(),
            autoSync: true,
            syncStatus: 'synced' as const,
          };
        }
      } catch (e) {}
    }

    // Fallback: oEmbed metadata + query search
    const oembedRes = await fetch(`https://open.spotify.com/oembed?url=https://open.spotify.com/playlist/${playlistId}`).catch(() => null);
    let title = 'Spotify Playlist';
    let coverUrl = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500';
    if (oembedRes && oembedRes.ok) {
      const oembed = await oembedRes.json();
      title = oembed.title || title;
      coverUrl = oembed.thumbnail_url || coverUrl;
    }

    const playlist: Playlist = {
      id: `sp_pl_${playlistId}`,
      platformId: playlistId,
      platform: 'spotify' as const,
      title,
      description: 'Imported Spotify Playlist (Audio Unlocked)',
      coverUrl,
      owner: 'Spotify',
      trackCount: 0,
      tracks: [],
      syncedAt: new Date().toISOString(),
      autoSync: true,
      syncStatus: 'synced' as const,
    };

    return playlist;
  }

  // -------------------------------------------------------------
  // Persistent Database & Collections
  // -------------------------------------------------------------
  public static async getDatabaseTracks(): Promise<Track[]> {
    if (window.api?.db) {
      return await window.api.db.getTracks();
    }
    try {
      const res = await fetch('/api/tracks');
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }

  public static async getDatabasePlaylists(): Promise<Playlist[]> {
    if (window.api?.db) {
      return await window.api.db.getPlaylists();
    }
    try {
      const res = await fetch('/api/playlists');
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }

  public static async savePlaylist(playlist: Playlist): Promise<Playlist[]> {
    if (window.api?.db) {
      return await window.api.db.savePlaylist(playlist);
    }
    try {
      const res = await fetch('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(playlist),
      });
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }

  public static async deletePlaylist(playlistId: string): Promise<Playlist[]> {
    if (window.api?.db) {
      return await window.api.db.deletePlaylist(playlistId);
    }
    try {
      const res = await fetch(`/api/playlists/${playlistId}`, { method: 'DELETE' });
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }

  public static async fetchLiveTopCharts(): Promise<Track[]> {
    if (window.api?.db) {
      return await window.api.db.fetchLiveCharts();
    }
    return this.getDatabaseTracks();
  }

  // -------------------------------------------------------------
  // Worldwide Multi-Platform Search & Live Suggestions
  // -------------------------------------------------------------
  public static async searchTracks(query: string, platform?: string): Promise<Track[]> {
    if (!query || !query.trim()) return [];

    // 1. Electron Native Search
    if (window.api?.platforms) {
      try {
        const results = await window.api.platforms.search(query, platform);
        if (results && results.length > 0) return results;
      } catch (e) {
        console.warn('[PlatformService] Electron search error:', e);
      }
    }

    // 2. Cloud Server Catalog Search (/api/search)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&filter=${platform || 'all'}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) return data;
      }
    } catch (e) {}

    // 3. Instant Global Fallback: Studio iTunes API (Free, 0-latency, CORS enabled)
    try {
      const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=15`;
      const res = await fetch(itunesUrl);
      if (res.ok) {
        const json = await res.json();
        if (json.results && json.results.length > 0) {
          return json.results.map((item: any) => ({
            id: `sp_${item.trackId}`,
            platformId: String(item.trackId),
            platform: 'spotify' as const,
            title: item.trackName,
            artist: item.artistName,
            album: item.collectionName || 'Studio Master',
            duration: Math.round((item.trackTimeMillis || 210000) / 1000),
            coverUrl: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
            streamUrl: `/api/stream?q=${encodeURIComponent(item.artistName + ' ' + item.trackName)}`,
            audioQuality: 'FLAC 24-bit / 96kHz Lossless',
            isFlac: true,
            sourceUrl: item.trackViewUrl || `https://open.spotify.com/search/${encodeURIComponent(item.trackName)}`,
          }));
        }
      }
    } catch (e) {
      console.warn('[PlatformService] Direct studio search error:', e);
    }

    return [];
  }

  public static async getCategoryTracks(category: string): Promise<Track[]> {
    if (window.api?.platforms) {
      return await window.api.platforms.getCategoryTracks(category);
    }
    try {
      const res = await fetch(`/api/category?id=${encodeURIComponent(category)}`);
      if (res.ok) return await res.json();
    } catch (e) {}
    return [];
  }

  // Import Playlist
  public static async importPlaylist(urlOrId: string, platform?: string): Promise<Playlist> {
    if (window.api?.platforms) {
      return await window.api.platforms.importPlaylist(urlOrId, platform);
    }
    throw new Error('Electron API bridge not available in browser mode');
  }

  // Real-time Sync
  public static async syncAllPlaylists(): Promise<any[]> {
    if (window.api?.sync) {
      return await window.api.sync.syncAll();
    }
    return [];
  }

  public static async syncSinglePlaylist(playlistId: string): Promise<any> {
    if (window.api?.sync) {
      return await window.api.sync.syncSingle(playlistId);
    }
    return null;
  }

  public static onSyncEvent(cb: (data: any) => void) {
    return window.api?.sync?.onSyncEvent(cb);
  }

  // Local Audio
  public static async pickAndScanFolder(): Promise<{ path: string | null; tracks: Track[] }> {
    if (!window.api?.audio) return { path: null, tracks: [] };
    const folder = await window.api.audio.openFolderDialog();
    if (!folder) return { path: null, tracks: [] };
    const tracks = await window.api.audio.scanFolder(folder);
    return { path: folder, tracks };
  }
}
