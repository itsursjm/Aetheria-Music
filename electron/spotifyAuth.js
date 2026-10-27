const { BrowserWindow, app, shell, session } = require('electron');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const http = require('http');
const url = require('url');
const crypto = require('crypto');

const DEFAULT_CLIENT_ID = '37d45f3408544d6dbdc3e198bf95155f';
const REDIRECT_URI = 'http://127.0.0.1:8888/callback';

class SpotifyAuthManager {
  constructor() {
    this.sessionFile = null;
    this.session = null;
    this.server = null;
    this.clientId = DEFAULT_CLIENT_ID;
    this.clientSecret = '';
    this.codeVerifier = null;
    this.activeAuthPromise = null;
  }

  generatePKCE() {
    this.codeVerifier = crypto.randomBytes(32).toString('base64url');
    return crypto.createHash('sha256').update(this.codeVerifier).digest('base64url');
  }

  init() {
    try {
      const userData = app.getPath('userData');
      this.sessionFile = path.join(userData, 'spotify_session.json');
      if (fs.existsSync(this.sessionFile)) {
        this.session = JSON.parse(fs.readFileSync(this.sessionFile, 'utf-8'));
      }
    } catch (e) {
      console.warn('[SpotifyAuth] Could not load saved session:', e.message);
    }
  }

  saveSession(sessionData) {
    this.session = sessionData;
    try {
      if (this.sessionFile) {
        fs.writeFileSync(this.sessionFile, JSON.stringify(sessionData, null, 2), 'utf-8');
      }
    } catch (e) {
      console.warn('[SpotifyAuth] Could not persist session:', e.message);
    }
  }

  getSession() {
    return this.session;
  }

  logout() {
    this.session = null;
    try {
      if (this.sessionFile && fs.existsSync(this.sessionFile)) {
        fs.unlinkSync(this.sessionFile);
      }
    } catch (e) {}
    return true;
  }

  setCredentials(clientId, clientSecret) {
    if (clientId) this.clientId = clientId.trim();
    if (clientSecret) this.clientSecret = clientSecret.trim();
  }

  getAuthUrl(customClientId) {
    const cid = customClientId ? customClientId.trim() : this.clientId;
    const challenge = this.generatePKCE();
    const scopes = [
      'user-read-private',
      'user-read-email',
      'user-top-read',
      'user-library-read',
      'playlist-read-private',
      'playlist-read-collaborative',
      'user-read-playback-state',
      'user-modify-playback-state',
      'user-read-currently-playing',
    ].join('%20');

    return `https://accounts.spotify.com/authorize?client_id=${cid}&response_type=code&redirect_uri=${encodeURIComponent(
      REDIRECT_URI
    )}&scope=${scopes}&code_challenge_method=S256&code_challenge=${challenge}&show_dialog=true`;
  }

  /**
   * Authorize through system's external browser (Chrome, Edge, Firefox, Brave)
   */
  async loginExternal(customClientId, customClientSecret) {
    if (customClientId) this.clientId = customClientId.trim();
    if (customClientSecret) this.clientSecret = customClientSecret.trim();

    return new Promise((resolve, reject) => {
      // Close any previous lingering server
      if (this.server) {
        try { this.server.close(); } catch (e) {}
        this.server = null;
      }

      const server = http.createServer(async (req, res) => {
        const parsedUrl = url.parse(req.url, true);
        if (parsedUrl.pathname === '/callback') {
          const code = parsedUrl.query.code;
          const error = parsedUrl.query.error;

          if (error) {
            res.writeHead(400, { 'Content-Type': 'text/html' });
            res.end(`
              <!DOCTYPE html>
              <html>
              <head><title>Aetheria Music - Spotify Login</title></head>
              <body style="font-family:system-ui,sans-serif;background:#09090e;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;height:90vh;">
                <h1 style="color:#ef4444;">Spotify Authentication Denied</h1>
                <p style="color:#a1a1aa;">${error}</p>
                <p>You can close this tab and try again in Aetheria Music.</p>
              </body>
              </html>
            `);
            cleanup();
            reject(new Error(error));
            return;
          }

          if (code) {
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(`
              <!DOCTYPE html>
              <html>
              <head>
                <title>Aetheria Music - Connected</title>
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #09090e; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 90vh; margin: 0; }
                  .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 40px; border-radius: 24px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); max-width: 400px; }
                  .icon { width: 64px; height: 64px; background: #1db954; color: #000; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; font-size: 32px; font-weight: bold; }
                  h1 { margin: 0 0 10px; font-size: 24px; }
                  p { color: #a1a1aa; font-size: 14px; margin: 0 0 20px; }
                </style>
              </head>
              <body>
                <div class="card">
                  <div class="icon">✓</div>
                  <h1>Connected to Spotify!</h1>
                  <p>Authentication was successful. Your library and playlists are now syncing with Aetheria Music.</p>
                  <p style="color:#1db954; font-weight:600;">You can close this tab now.</p>
                </div>
              </body>
              </html>
            `);

            try {
              const session = await this.exchangeCodeForToken(code);
              cleanup();
              resolve(session);
            } catch (err) {
              cleanup();
              reject(err);
            }
          }
        }
      });

      const cleanup = () => {
        try {
          server.close();
        } catch (e) {}
        this.server = null;
      };

      this.server = server;

      server.listen(8888, '127.0.0.1', () => {
        const authUrl = this.getAuthUrl(this.clientId);
        console.log('[SpotifyAuth] Opening external browser for authorization:', authUrl);
        shell.openExternal(authUrl);
      });

      server.on('error', (err) => {
        cleanup();
        reject(new Error(`Port 8888 is in use. Please ensure no other Spotify auth process is running: ${err.message}`));
      });
    });
  }

  /**
   * Embedded in-app browser window authorization (Official Spotify Web Sign-In)
   * Automatically intercepts the user's active session token without developer app setup.
   */
  async loginEmbedded(parentWindow, customClientId, customClientSecret) {
    if (customClientId) this.clientId = customClientId.trim();
    if (customClientSecret) this.clientSecret = customClientSecret.trim();

    return new Promise((resolve, reject) => {
      let resolved = false;
      const customSession = session.fromPartition('persist:spotify_auth');

      const authWindow = new BrowserWindow({
        width: 540,
        height: 740,
        parent: parentWindow || undefined,
        modal: true,
        title: 'Sign in to Spotify',
        backgroundColor: '#121212',
        autoHideMenuBar: true,
        webPreferences: {
          session: customSession,
        },
      });

      // Standard desktop Chrome user agent so Google login & Spotify web player work seamlessly
      authWindow.webContents.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      );

      const handleToken = async (accessToken) => {
        if (!accessToken || resolved) return;
        try {
          const profileRes = await axios.get('https://api.spotify.com/v1/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 8000,
          });

          if (profileRes.data && profileRes.data.id) {
            resolved = true;
            const user = profileRes.data;
            const sessionData = {
              accessToken,
              expiresAt: Date.now() + 3600 * 1000,
              user: {
                id: user.id,
                displayName: user.display_name || user.id,
                email: user.email || '',
                avatar: user.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
                product: user.product || 'free',
                country: user.country || '',
              },
            };

            this.saveSession(sessionData);

            if (authWindow && !authWindow.isDestroyed()) {
              authWindow.close();
            }
            resolve(sessionData);
          }
        } catch (e) {
          // Token might not be ready yet or temporary network glitch
        }
      };

      // 1. Intercept ANY request on *.spotify.com carrying a Bearer token
      const filter = {
        urls: ['*://*.spotify.com/*'],
      };

      customSession.webRequest.onBeforeSendHeaders(filter, (details, callback) => {
        const auth = details.requestHeaders['authorization'] || details.requestHeaders['Authorization'];
        if (auth && auth.startsWith('Bearer ') && !resolved) {
          const token = auth.replace('Bearer ', '').trim();
          handleToken(token);
        }
        callback({ requestHeaders: details.requestHeaders });
      });

      // 2. Poll for token once page navigates to open.spotify.com
      const checkPageToken = async () => {
        if (resolved) return;
        try {
          const token = await authWindow.webContents.executeJavaScript(`
            (async () => {
              try {
                const res = await fetch('/get_access_token?reason=transport&productType=web_player');
                if (res.ok) {
                  const data = await res.json();
                  if (data && data.accessToken && !data.isAnonymous) return data.accessToken;
                }
              } catch(e) {}
              try {
                for (let i = 0; i < localStorage.length; i++) {
                  const val = localStorage.getItem(localStorage.key(i));
                  if (val && val.includes('BQ')) {
                    const match = val.match(/BQ[a-zA-Z0-9_-]{50,}/);
                    if (match) return match[0];
                  }
                }
              } catch(e) {}
              return null;
            })()
          `);
          if (token && !resolved) {
            await handleToken(token);
          }
        } catch (e) {}
      };

      authWindow.webContents.on('did-finish-load', () => {
        const currentUrl = authWindow.webContents.getURL();
        if (currentUrl.includes('open.spotify.com')) {
          checkPageToken();
          setTimeout(checkPageToken, 1500);
          setTimeout(checkPageToken, 3000);
        }
      });

      authWindow.loadURL('https://accounts.spotify.com/en/login?continue=https%3A%2F%2Fopen.spotify.com%2F');

      authWindow.on('closed', () => {
        if (!resolved) {
          reject(new Error('Spotify sign-in window was closed before completing sign-in.'));
        }
      });
    });
  }

  /**
   * Log in using an sp_dc cookie string by setting it in session and loading open.spotify.com
   */
  async loginWithCookie(spDcCookie) {
    if (!spDcCookie || !spDcCookie.trim()) {
      throw new Error('Please enter a valid Spotify sp_dc cookie or access token.');
    }

    const cleanCookie = spDcCookie.trim();
    const customSession = session.fromPartition('persist:spotify_auth');

    await customSession.clearStorageData({ storages: ['cookies'] });

    await customSession.cookies.set({
      url: 'https://open.spotify.com',
      name: 'sp_dc',
      value: cleanCookie,
      domain: '.spotify.com',
      path: '/',
      secure: true,
      httpOnly: true,
      sameSite: 'no_restriction',
    });

    const hiddenWin = new BrowserWindow({
      show: false,
      width: 800,
      height: 600,
      webPreferences: { session: customSession },
    });

    hiddenWin.webContents.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    return new Promise((resolve, reject) => {
      let resolved = false;

      const timer = setTimeout(() => {
        if (!resolved) {
          if (!hiddenWin.isDestroyed()) hiddenWin.close();
          reject(new Error('The provided sp_dc cookie has expired or was rejected by Spotify. Please use the 1-Click Spotify Sign-In button or get a fresh token.'));
        }
      }, 12000);

      const handleToken = async (accessToken) => {
        if (!accessToken || resolved) return;
        try {
          const profileRes = await axios.get('https://api.spotify.com/v1/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 8000,
          });

          if (profileRes.data && profileRes.data.id) {
            resolved = true;
            clearTimeout(timer);
            const user = profileRes.data;
            const sessionData = {
              accessToken,
              expiresAt: Date.now() + 3600 * 1000,
              user: {
                id: user.id,
                displayName: user.display_name || user.id,
                email: user.email || '',
                avatar: user.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
                product: user.product || 'free',
                country: user.country || '',
              },
            };

            this.saveSession(sessionData);
            if (!hiddenWin.isDestroyed()) hiddenWin.close();
            resolve(sessionData);
          }
        } catch (e) {}
      };

      const filter = { urls: ['*://*.spotify.com/*'] };

      customSession.webRequest.onBeforeSendHeaders(filter, async (details, callback) => {
        const auth = details.requestHeaders['authorization'] || details.requestHeaders['Authorization'];
        if (auth && auth.startsWith('Bearer ') && !resolved) {
          const accessToken = auth.replace('Bearer ', '').trim();
          handleToken(accessToken);
        }
        callback({ requestHeaders: details.requestHeaders });
      });

      hiddenWin.webContents.on('did-finish-load', async () => {
        try {
          const token = await hiddenWin.webContents.executeJavaScript(`
            (async () => {
              try {
                const res = await fetch('/get_access_token?reason=transport&productType=web_player');
                if (res.ok) {
                  const data = await res.json();
                  if (data && data.accessToken && !data.isAnonymous) return data.accessToken;
                }
              } catch(e) {}
              return null;
            })()
          `);
          if (token && !resolved) {
            handleToken(token);
          }
        } catch (e) {}
      });

      hiddenWin.loadURL('https://open.spotify.com');
    });
  }

  /**
   * Exchange code or pasted redirect URL manually
   */
  async exchangeCodeOrUrl(input, customClientId, customClientSecret) {
    if (customClientId) this.clientId = customClientId.trim();
    if (customClientSecret) this.clientSecret = customClientSecret.trim();

    let code = input.trim();
    if (input.includes('code=')) {
      const match = input.match(/[?&]code=([a-zA-Z0-9_-]+)/);
      if (match) code = match[1];
    }

    return await this.exchangeCodeForToken(code);
  }

  async exchangeCodeForToken(code) {
    const params = new URLSearchParams();
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', REDIRECT_URI);
    params.append('client_id', this.clientId);
    if (this.codeVerifier) {
      params.append('code_verifier', this.codeVerifier);
    }
    if (this.clientSecret) {
      params.append('client_secret', this.clientSecret);
    }

    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    if (this.clientId && this.clientSecret) {
      const basic = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      headers['Authorization'] = `Basic ${basic}`;
    }

    const tokenRes = await axios.post('https://accounts.spotify.com/api/token', params.toString(), {
      headers,
      timeout: 10000,
    });

    const tokenData = tokenRes.data;
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token;

    // Fetch User Profile
    const profileRes = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
      timeout: 8000,
    });

    const user = profileRes.data;
    const session = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + (tokenData.expires_in - 60) * 1000,
      user: {
        id: user.id,
        displayName: user.display_name || user.id,
        email: user.email,
        avatar: user.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        product: user.product || 'free',
        country: user.country,
      },
    };

    this.saveSession(session);
    return session;
  }

  async getUserPlaylists() {
    if (!this.session?.accessToken) throw new Error('Not logged in with Spotify');

    const res = await axios.get('https://api.spotify.com/v1/me/playlists?limit=50', {
      headers: { Authorization: `Bearer ${this.session.accessToken}` },
      timeout: 10000,
    });

    const items = res.data.items || [];
    return items.map((p) => ({
      id: `sp_user_${p.id}`,
      platformId: p.id,
      platform: 'spotify',
      title: p.name,
      description: p.description || 'Spotify User Playlist',
      coverUrl: p.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
      owner: p.owner?.display_name || 'You',
      trackCount: p.tracks?.total || 0,
      tracks: [],
      snapshotId: p.snapshot_id,
      syncedAt: new Date().toISOString(),
      autoSync: true,
      syncStatus: 'synced',
    }));
  }

  async getUserLikedTracks() {
    if (!this.session?.accessToken) throw new Error('Not logged in with Spotify');

    const res = await axios.get('https://api.spotify.com/v1/me/tracks?limit=50', {
      headers: { Authorization: `Bearer ${this.session.accessToken}` },
      timeout: 10000,
    });

    return (res.data.items || []).map((item) => {
      const t = item.track;
      const artist = t.artists?.map((a) => a.name).join(', ') || 'Unknown Artist';
      const title = t.name;

      return {
        id: `sp_liked_${t.id}`,
        platformId: t.id,
        platform: 'spotify',
        title: title,
        artist: artist,
        album: t.album?.name || 'Liked Songs',
        duration: Math.round((t.duration_ms || 210000) / 1000),
        coverUrl: t.album?.images?.[0]?.url || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=500',
        streamUrl: `http://127.0.0.1:4545/stream?q=${encodeURIComponent(artist + ' ' + title)}`,
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        sourceUrl: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
      };
    });
  }

  async validateToken(token) {
    const cleanToken = token.trim().replace(/^Bearer\s+/i, '');
    const profileRes = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${cleanToken}` },
      timeout: 8000,
    });

    const user = profileRes.data;
    const session = {
      accessToken: cleanToken,
      expiresAt: Date.now() + 3600 * 1000,
      user: {
        id: user.id,
        displayName: user.display_name || user.id,
        email: user.email || '',
        avatar: user.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        product: user.product || 'free',
        country: user.country || '',
      },
    };

    this.saveSession(session);
    return session;
  }
}

module.exports = new SpotifyAuthManager();
