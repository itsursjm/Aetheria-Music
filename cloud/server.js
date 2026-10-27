const express = require('express');
const cors = require('cors');
const path = require('path');
const axios = require('axios');
const play = require('play-dl');
const { Ytdl } = require('@distube/ytdl-core');

const cloudDb = require('./cloudDatabase');
const catalogEngine = require('./unifiedSearch');
const discordGateway = require('./discordGateway');

const app = express();
const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';

const ytdlClient = new Ytdl();
const streamUrlCache = new Map(); // id -> { url, mimeType, expiresAt }
const queryToIdCache = new Map(); // query -> id

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// -------------------------------------------------------------
// 24/7 Anti-Sleep Keep-Alive Engine for Free Cloud Hosts (Render, Koyeb)
// -------------------------------------------------------------
let knownPublicUrl = process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL || null;
let keepAliveTimer = null;

function startSelfPing() {
  if (keepAliveTimer || !knownPublicUrl) return;
  console.log(`[KeepAlive] 24/7 Anti-Sleep worker activated for: ${knownPublicUrl}`);
  
  // Send first ping after 1 minute, then every 10 minutes
  setTimeout(() => {
    pingNow();
    keepAliveTimer = setInterval(pingNow, 10 * 60 * 1000);
  }, 60 * 1000);
}

async function pingNow() {
  if (!knownPublicUrl) return;
  try {
    const pingEndpoint = `${knownPublicUrl.replace(/\/$/, '')}/health`;
    const res = await axios.get(pingEndpoint, { timeout: 15000 });
    console.log(`[KeepAlive] 24/7 Ping successful (${res.status}). Idle timeout reset.`);
  } catch (err) {
    console.warn(`[KeepAlive] Ping attempt notice:`, err.message);
  }
}

app.use((req, res, next) => {
  if (!knownPublicUrl && req.headers.host && !req.headers.host.includes('localhost') && !req.headers.host.includes('127.0.0.1')) {
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    knownPublicUrl = `${proto}://${req.headers.host}`;
    console.log(`[KeepAlive] Detected public cloud domain: ${knownPublicUrl}`);
    startSelfPing();
  }
  next();
});

// Init Cloud Services
cloudDb.init();
discordGateway.init();

// -------------------------------------------------------------
// 1. Healthcheck & Diagnostics
// -------------------------------------------------------------
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'Aetheria Cloud Music & 24/7 Stream Suite',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    discord: discordGateway.getStatus(),
    tracksCount: cloudDb.getTracks().length,
    playlistsCount: cloudDb.getPlaylists().length,
  });
});

// -------------------------------------------------------------
// 2. High-Fidelity Audio Streaming Engine (Unlocked 206 Partial Content)
// -------------------------------------------------------------
async function resolveQueryToId(query) {
  const clean = query.trim().toLowerCase();
  if (queryToIdCache.has(clean)) {
    return queryToIdCache.get(clean);
  }

  try {
    const searchRes = await play.search(query, { limit: 1 });
    if (searchRes && searchRes.length > 0) {
      const id = searchRes[0].id;
      queryToIdCache.set(clean, id);
      return id;
    }
  } catch (err) {
    console.warn('[StreamServer] Query search error:', err.message);
  }
  return null;
}

async function getAudioFormat(videoId) {
  const cached = streamUrlCache.get(videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  try {
    const info = await ytdlClient.getInfo(`https://www.youtube.com/watch?v=${videoId}`);
    const audioFormats = info.formats.filter(
      (f) => f.hasAudio && (!f.hasVideo || f.mimeType.includes('audio/'))
    );

    audioFormats.sort((a, b) => (b.audioBitrate || 0) - (a.audioBitrate || 0));

    if (audioFormats.length > 0) {
      const chosen = audioFormats[0];
      const entry = {
        url: chosen.url,
        mimeType: chosen.mimeType,
        bitrate: chosen.audioBitrate,
        expiresAt: Date.now() + 5 * 3600 * 1000,
      };
      streamUrlCache.set(videoId, entry);
      return entry;
    }
  } catch (err) {
    console.warn(`[StreamServer] ytdl info failed for ${videoId}:`, err.message);
  }

  // Fallback via play-dl stream
  try {
    const stream = await play.stream(`https://www.youtube.com/watch?v=${videoId}`, { quality: 2 });
    if (stream && stream.url) {
      const entry = {
        url: stream.url,
        mimeType: stream.type || 'audio/webm',
        expiresAt: Date.now() + 3 * 3600 * 1000,
      };
      streamUrlCache.set(videoId, entry);
      return entry;
    }
  } catch (e) {
    console.warn(`[StreamServer] play-dl stream fallback failed for ${videoId}:`, e.message);
  }

  return null;
}

app.get('/api/stream', async (req, res) => {
  let videoId = req.query.id;
  const query = req.query.q;

  try {
    if (!videoId && query) {
      videoId = await resolveQueryToId(query);
    }

    if (!videoId) {
      return res.status(400).send('Missing id or query parameter');
    }

    const streamFormat = await getAudioFormat(videoId);
    if (!streamFormat || !streamFormat.url) {
      return res.status(404).send('Audio stream not available for this track');
    }

    const reqHeaders = {};
    if (req.headers.range) {
      reqHeaders['Range'] = req.headers.range;
    }

    const streamRes = await axios({
      method: 'get',
      url: streamFormat.url,
      responseType: 'stream',
      headers: reqHeaders,
      timeout: 15000,
    });

    const resHeaders = {
      'Content-Type': streamFormat.mimeType ? streamFormat.mimeType.split(';')[0] : 'audio/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
    };

    if (streamRes.headers['content-range']) {
      resHeaders['Content-Range'] = streamRes.headers['content-range'];
    }
    if (streamRes.headers['content-length']) {
      resHeaders['Content-Length'] = streamRes.headers['content-length'];
    }

    res.writeHead(streamRes.status || 200, resHeaders);
    streamRes.data.pipe(res);
  } catch (err) {
    console.error('[StreamServer] Streaming error:', err.message);
    if (!res.headersSent) {
      res.status(502).send('Error proxying audio stream: ' + err.message);
    }
  }
});

// -------------------------------------------------------------
// 3. Worldwide Search & Catalog APIs
// -------------------------------------------------------------
app.get('/api/search', async (req, res) => {
  const query = req.query.q || '';
  const filter = req.query.filter || 'all';
  try {
    const results = await catalogEngine.searchWorldwide(query, filter);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/category', async (req, res) => {
  const categoryId = req.query.id || 'all';
  try {
    const results = await catalogEngine.getCategoryTracks(categoryId);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 4. Database & Playlist Cloud Persistence
// -------------------------------------------------------------
app.get('/api/tracks', (req, res) => {
  res.json(cloudDb.getTracks());
});

app.get('/api/playlists', (req, res) => {
  res.json(cloudDb.getPlaylists());
});

app.post('/api/playlists', (req, res) => {
  const playlist = req.body;
  const updated = cloudDb.savePlaylist(playlist);
  res.json(updated);
});

app.delete('/api/playlists/:id', (req, res) => {
  const updated = cloudDb.deletePlaylist(req.params.id);
  res.json(updated);
});

// -------------------------------------------------------------
// 5. 24/7 Discord Presence Gateway Endpoints
// -------------------------------------------------------------
app.get('/api/discord/status', (req, res) => {
  res.json(discordGateway.getStatus());
});

app.post('/api/discord/presence', (req, res) => {
  const { track, isPlaying, currentTime } = req.body;
  discordGateway.updateActivity(track, isPlaying, currentTime || 0);
  res.json({ success: true, activity: discordGateway.currentActivity });
});

app.post('/api/discord/config', (req, res) => {
  const { token, autoRadio } = req.body;
  const status = discordGateway.setToken(token, autoRadio);
  res.json({ success: true, status });
});

// -------------------------------------------------------------
// 6. Spotify OAuth Cloud Relay
// -------------------------------------------------------------
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || '37d45f3408544d6dbdc3e198bf95155f';

app.get('/api/spotify/config', (req, res) => {
  res.json({ clientId: SPOTIFY_CLIENT_ID });
});

app.post('/api/spotify/exchange', async (req, res) => {
  const { code, redirectUri, clientId, clientSecret, codeVerifier } = req.body;
  try {
    const params = new URLSearchParams();
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', redirectUri);
    params.append('client_id', clientId || SPOTIFY_CLIENT_ID);
    if (codeVerifier) params.append('code_verifier', codeVerifier);
    if (clientSecret) params.append('client_secret', clientSecret);

    const tokenRes = await axios.post('https://accounts.spotify.com/api/token', params.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000,
    });

    const accessToken = tokenRes.data.access_token;
    const profileRes = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const profile = profileRes.data;
    res.json({
      accessToken,
      refreshToken: tokenRes.data.refresh_token,
      expiresAt: Date.now() + tokenRes.data.expires_in * 1000,
      user: {
        id: profile.id,
        displayName: profile.display_name || profile.id,
        email: profile.email || '',
        avatar: profile.images?.[0]?.url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        product: profile.product || 'free',
      },
    });
  } catch (err) {
    const msg = err.response?.data ? JSON.stringify(err.response.data) : err.message;
    res.status(400).json({ error: msg });
  }
});

// -------------------------------------------------------------
// 7. Static Web Player Delivery (SPA)
// -------------------------------------------------------------
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// Fallback to index.html for SPA routes
app.use((req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  res.sendFile(indexPath);
});

// -------------------------------------------------------------
// Start Server
// -------------------------------------------------------------
// Start Server
// -------------------------------------------------------------
const server = app.listen(PORT, HOST, () => {
  console.log(`=======================================================`);
  console.log(`  Aetheria Cloud Music & 24/7 Presence Suite Active   `);
  console.log(`=======================================================`);
  console.log(` Listening on: http://${HOST}:${PORT}`);
  console.log(` Healthcheck:  http://${HOST}:${PORT}/health`);
  console.log(` Discord 24/7: ${discordGateway.isConnected ? 'Connected' : 'Standby'}`);
  console.log(` Web Player:   Served from ${distPath}`);
  if (knownPublicUrl) {
    console.log(` Anti-Sleep:   Active (${knownPublicUrl})`);
    startSelfPing();
  } else {
    console.log(` Anti-Sleep:   Auto-activates on first public request`);
  }
  console.log(`=======================================================`);
});

// Graceful shutdown for Cloud Run
const shutdown = () => {
  console.log('[Server] Graceful shutdown initiated...');
  server.close(() => {
    console.log('[Server] HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
