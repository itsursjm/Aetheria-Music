const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const discordRpc = require('./discordRpc');
const spotifyAuth = require('./spotifyAuth');
const database = require('./database');
const streamServer = require('./streamServer');
const unifiedSearch = require('./platformBridges/unifiedSearch');
const spotifyBridge = require('./platformBridges/spotifyBridge');
const youtubeBridge = require('./platformBridges/youtubeBridge');
const amazonBridge = require('./platformBridges/amazonBridge');
const syncEngine = require('./platformBridges/syncEngine');
const audioCache = require('./audioCache');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 860,
    minWidth: 400,
    minHeight: 600,
    frame: false, // frameless window for modern custom titlebar
    backgroundColor: '#07070c',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // allow local file streaming & cross-origin previews
    },
    show: false,
  });

  const distPath = path.join(__dirname, '../dist/index.html');
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (fs.existsSync(distPath)) {
    mainWindow.loadFile(distPath);
  } else {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      setTimeout(() => mainWindow.loadURL('http://localhost:5173'), 1500);
    });
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Setup Discord events
  discordRpc.on('connected', (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('discord-status', { connected: true, user: data?.user });
    }
  });

  discordRpc.on('disconnected', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('discord-status', { connected: false });
    }
  });

  discordRpc.on('error', (err) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('discord-status', { connected: false, error: err });
    }
  });

  // Setup Sync Engine events
  syncEngine.on('playlist_synced', (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('sync-event', { type: 'playlist_synced', data });
    }
  });

  syncEngine.on('sync_completed', (data) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('sync-event', { type: 'sync_completed', data });
    }
  });
}

// App lifecycle
app.whenReady().then(() => {
  // Start local streaming audio engine (full unlocked songs with Range support)
  try {
    streamServer.start();
  } catch (err) {
    console.error('[StreamServer] Failed to start:', err);
  }

  audioCache.init();
  spotifyAuth.init();
  database.init();
  createWindow();

  // Connect to Discord RPC on startup (registered as Spotify with type 2 Listening)
  try {
    discordRpc.connect();
  } catch (err) {
    console.warn('[Discord] Initial connection failed:', err);
  }

  // Fetch fresh top charts asynchronously in background to expand songs collection
  database.fetchLiveTopCharts().catch(() => {});

  // Start periodic sync (every 15 mins)
  syncEngine.startPeriodicSync(15);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  discordRpc.disconnect();
  syncEngine.stopPeriodicSync();
  streamServer.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC: Window controls
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window-close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow ? mainWindow.isMaximized() : false;
});

// IPC: Discord RPC (Registered as Spotify)
ipcMain.on('discord-update-activity', (event, activity) => {
  try {
    discordRpc.updateActivity(activity);
  } catch (err) {
    console.error('Failed to update Discord presence:', err);
  }
});

ipcMain.on('discord-clear-activity', () => {
  try {
    discordRpc.clearActivity();
  } catch (err) {
    console.error('Failed to clear Discord presence:', err);
  }
});

ipcMain.on('discord-set-client-id', (event, clientId) => {
  discordRpc.setClientId(clientId);
});

ipcMain.on('discord-reset-spotify-id', () => {
  discordRpc.resetToDefaultSpotifyId();
});

// IPC: Spotify Authentication & User Sync
ipcMain.handle('spotify-login-external', async (event, { clientId, clientSecret }) => {
  return await spotifyAuth.loginExternal(clientId, clientSecret);
});

ipcMain.handle('spotify-login-embedded', async (event, { clientId, clientSecret }) => {
  return await spotifyAuth.loginEmbedded(mainWindow, clientId, clientSecret);
});

ipcMain.handle('spotify-login-cookie', async (event, { cookie }) => {
  return await spotifyAuth.loginWithCookie(cookie);
});

ipcMain.handle('spotify-validate-token', async (event, { token }) => {
  return await spotifyAuth.validateToken(token);
});

ipcMain.handle('spotify-exchange-code', async (event, { input, clientId, clientSecret }) => {
  return await spotifyAuth.exchangeCodeOrUrl(input, clientId, clientSecret);
});

ipcMain.handle('spotify-get-auth-url', (event, { clientId }) => {
  return spotifyAuth.getAuthUrl(clientId);
});

ipcMain.handle('spotify-login', async (event, { clientId, clientSecret }) => {
  return await spotifyAuth.loginExternal(clientId, clientSecret);
});

ipcMain.handle('spotify-logout', () => {
  return spotifyAuth.logout();
});

ipcMain.handle('spotify-get-session', () => {
  return spotifyAuth.getSession();
});

ipcMain.handle('spotify-get-user-playlists', async () => {
  return await spotifyAuth.getUserPlaylists();
});

ipcMain.handle('spotify-get-user-liked-tracks', async () => {
  return await spotifyAuth.getUserLikedTracks();
});

ipcMain.handle('spotify-save-session', (event, session) => {
  spotifyAuth.saveSession(session);
  return true;
});

// IPC: Persistent Database
ipcMain.handle('db-get-tracks', () => {
  return database.getTracks();
});

ipcMain.handle('db-get-playlists', () => {
  return database.getPlaylists();
});

ipcMain.handle('db-save-playlist', (event, playlist) => {
  return database.savePlaylist(playlist);
});

ipcMain.handle('db-delete-playlist', (event, playlistId) => {
  return database.deletePlaylist(playlistId);
});

ipcMain.handle('db-fetch-live-charts', async () => {
  return await database.fetchLiveTopCharts();
});

// IPC: Worldwide Multi-Platform Search & Categories
ipcMain.handle('platform-search', async (event, { query, platform }) => {
  return await unifiedSearch.searchWorldwide(query, platform);
});

ipcMain.handle('platform-get-category-tracks', async (event, category) => {
  return await unifiedSearch.getCategoryTracks(category);
});

ipcMain.handle('platform-import-playlist', async (event, { urlOrId, platform }) => {
  const normalizedPlatform = (platform || '').toLowerCase();
  let imported = null;

  if (normalizedPlatform === 'spotify' || urlOrId.includes('spotify.com')) {
    imported = await spotifyBridge.importPlaylist(urlOrId);
  } else if (normalizedPlatform === 'youtube' || urlOrId.includes('youtube.com') || urlOrId.includes('youtu.be')) {
    imported = await youtubeBridge.importPlaylist(urlOrId);
  } else if (normalizedPlatform === 'amazon' || urlOrId.includes('amazon.com')) {
    imported = await amazonBridge.importPlaylist(urlOrId);
  } else {
    imported = await youtubeBridge.importPlaylist(urlOrId);
  }

  // Persist imported playlist into local database
  if (imported) {
    database.savePlaylist(imported);
    syncEngine.registerPlaylist(imported);
  }
  return imported;
});

ipcMain.handle('platform-set-spotify-creds', (event, { clientId, clientSecret }) => {
  spotifyBridge.setCredentials(clientId, clientSecret);
  spotifyAuth.setCredentials(clientId, clientSecret);
  return true;
});

// IPC: Sync Engine
ipcMain.handle('sync-register', (event, playlist) => {
  syncEngine.registerPlaylist(playlist);
  database.savePlaylist(playlist);
  return true;
});

ipcMain.handle('sync-unregister', (event, playlistId) => {
  syncEngine.unregisterPlaylist(playlistId);
  database.deletePlaylist(playlistId);
  return true;
});

ipcMain.handle('sync-all', async () => {
  const results = await syncEngine.syncAll();
  return results;
});

ipcMain.handle('sync-single', async (event, playlistId) => {
  const res = await syncEngine.syncSinglePlaylist(playlistId);
  return res;
});

// IPC: Local Audio Scan & Folder Dialog
ipcMain.handle('dialog-open-folder', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Folder with FLAC / Audio Files',
  });
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('audio-scan-folder', async (event, folderPath) => {
  const tracks = await audioCache.scanLocalFolder(folderPath);
  database.addTracks(tracks);
  return tracks;
});
