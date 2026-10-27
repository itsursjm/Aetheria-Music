const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window-minimize'),
    maximize: () => ipcRenderer.send('window-maximize'),
    close: () => ipcRenderer.send('window-close'),
    isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
  },

  // Discord Rich Presence (Configured to show as Spotify)
  discord: {
    updateActivity: (activity) => ipcRenderer.send('discord-update-activity', activity),
    clearActivity: () => ipcRenderer.send('discord-clear-activity'),
    setClientId: (clientId) => ipcRenderer.send('discord-set-client-id', clientId),
    resetToSpotifyId: () => ipcRenderer.send('discord-reset-spotify-id'),
    onStatus: (callback) => {
      const listener = (event, status) => callback(status);
      ipcRenderer.on('discord-status', listener);
      return () => ipcRenderer.removeListener('discord-status', listener);
    },
  },

  // Spotify Authentication & User Sync
  spotify: {
    loginExternal: (clientId, clientSecret) => ipcRenderer.invoke('spotify-login-external', { clientId, clientSecret }),
    loginEmbedded: (clientId, clientSecret) => ipcRenderer.invoke('spotify-login-embedded', { clientId, clientSecret }),
    loginCookie: (cookie) => ipcRenderer.invoke('spotify-login-cookie', { cookie }),
    exchangeCode: (input, clientId, clientSecret) => ipcRenderer.invoke('spotify-exchange-code', { input, clientId, clientSecret }),
    getAuthUrl: (clientId) => ipcRenderer.invoke('spotify-get-auth-url', { clientId }),
    login: (clientId, clientSecret) => ipcRenderer.invoke('spotify-login-external', { clientId, clientSecret }),
    logout: () => ipcRenderer.invoke('spotify-logout'),
    getSession: () => ipcRenderer.invoke('spotify-get-session'),
    getUserPlaylists: () => ipcRenderer.invoke('spotify-get-user-playlists'),
    getUserLikedTracks: () => ipcRenderer.invoke('spotify-get-user-liked-tracks'),
    saveSession: (session) => ipcRenderer.invoke('spotify-save-session', session),
    validateToken: (token) => ipcRenderer.invoke('spotify-validate-token', { token }),
  },

  // Persistent Database & Library Sync
  db: {
    getTracks: () => ipcRenderer.invoke('db-get-tracks'),
    getPlaylists: () => ipcRenderer.invoke('db-get-playlists'),
    savePlaylist: (playlist) => ipcRenderer.invoke('db-save-playlist', playlist),
    deletePlaylist: (playlistId) => ipcRenderer.invoke('db-delete-playlist', playlistId),
    fetchLiveCharts: () => ipcRenderer.invoke('db-fetch-live-charts'),
  },

  // Platform APIs (Worldwide Spotify, YouTube Music, Amazon Music)
  platforms: {
    search: (query, platform) => ipcRenderer.invoke('platform-search', { query, platform }),
    getCategoryTracks: (category) => ipcRenderer.invoke('platform-get-category-tracks', category),
    importPlaylist: (urlOrId, platform) => ipcRenderer.invoke('platform-import-playlist', { urlOrId, platform }),
    setSpotifyCredentials: (clientId, clientSecret) =>
      ipcRenderer.invoke('platform-set-spotify-creds', { clientId, clientSecret }),
  },

  // Real-time Cloud Sync
  sync: {
    registerPlaylist: (playlist) => ipcRenderer.invoke('sync-register', playlist),
    unregisterPlaylist: (playlistId) => ipcRenderer.invoke('sync-unregister', playlistId),
    syncAll: () => ipcRenderer.invoke('sync-all'),
    syncSingle: (playlistId) => ipcRenderer.invoke('sync-single', playlistId),
    onSyncEvent: (callback) => {
      const listener = (event, data) => callback(data);
      ipcRenderer.on('sync-event', listener);
      return () => ipcRenderer.removeListener('sync-event', listener);
    },
  },

  // Local Audio & FLAC Vault
  audio: {
    openFolderDialog: () => ipcRenderer.invoke('dialog-open-folder'),
    scanFolder: (path) => ipcRenderer.invoke('audio-scan-folder', path),
  },
});
