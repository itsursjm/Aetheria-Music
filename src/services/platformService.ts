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

  // Spotify Authentication
  public static async spotifyLoginExternal(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.loginExternal(clientId, clientSecret);
    }
    return null;
  }

  public static async spotifyLoginEmbedded(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.loginEmbedded(clientId, clientSecret);
    }
    return null;
  }

  public static async spotifyExchangeCode(input: string, clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.exchangeCode(input, clientId, clientSecret);
    }
    return null;
  }

  public static async spotifyGetAuthUrl(clientId?: string): Promise<string> {
    if (window.api?.spotify) {
      return await window.api.spotify.getAuthUrl(clientId);
    }
    return '';
  }

  public static async spotifyLogin(clientId?: string, clientSecret?: string): Promise<SpotifySession | null> {
    return this.spotifyLoginExternal(clientId, clientSecret);
  }

  public static async spotifyLogout(): Promise<boolean> {
    if (window.api?.spotify) {
      return await window.api.spotify.logout();
    }
    return true;
  }

  public static async getSpotifySession(): Promise<SpotifySession | null> {
    if (window.api?.spotify) {
      return await window.api.spotify.getSession();
    }
    return null;
  }

  public static async getSpotifyUserPlaylists(): Promise<Playlist[]> {
    if (window.api?.spotify) {
      return await window.api.spotify.getUserPlaylists();
    }
    return [];
  }

  public static async getSpotifyLikedTracks(): Promise<Track[]> {
    if (window.api?.spotify) {
      return await window.api.spotify.getUserLikedTracks();
    }
    return [];
  }

  // Persistent Database & Collections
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

  // Worldwide Multi-Platform Search & Categories
  public static async searchTracks(query: string, platform?: string): Promise<Track[]> {
    if (window.api?.platforms) {
      return await window.api.platforms.search(query, platform);
    }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&filter=${platform || 'all'}`);
      if (res.ok) return await res.json();
    } catch (e) {}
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
