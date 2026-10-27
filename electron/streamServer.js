const http = require('http');
const url = require('url');
const axios = require('axios');
const play = require('play-dl');
const { Ytdl } = require('@distube/ytdl-core');

const ytdlClient = new Ytdl();

// In-memory cache for resolved format URLs to avoid repeated info fetches
const streamUrlCache = new Map(); // id -> { url, mimeType, expiresAt }
const queryToIdCache = new Map(); // query -> videoId

class StreamServer {
  constructor() {
    this.server = null;
    this.port = 4545;
  }

  start() {
    if (this.server) return;

    this.server = http.createServer(async (req, res) => {
      // CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const parsedUrl = url.parse(req.url, true);

      if (parsedUrl.pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', server: 'Aetheria Hi-Fi Stream Engine' }));
        return;
      }

      if (parsedUrl.pathname === '/stream') {
        let videoId = parsedUrl.query.id;
        const query = parsedUrl.query.q;

        try {
          // If no videoId provided, search query
          if (!videoId && query) {
            videoId = await this.resolveQueryToId(query);
          }

          if (!videoId) {
            res.writeHead(400, { 'Content-Type': 'text/plain' });
            res.end('Missing id or query parameter');
            return;
          }

          const streamFormat = await this.getAudioFormat(videoId);
          if (!streamFormat || !streamFormat.url) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Audio stream format not available for this track');
            return;
          }

          // Forward Range request to Google Video stream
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

          res.writeHead(streamRes.status, resHeaders);
          streamRes.data.pipe(res);

          req.on('close', () => {
            if (streamRes.data && !streamRes.data.destroyed) {
              streamRes.data.destroy();
            }
          });
        } catch (err) {
          console.error('[StreamServer] Streaming error:', err.message);
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end(`Stream Error: ${err.message}`);
          }
        }
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    });

    this.server.listen(this.port, '127.0.0.1', () => {
      console.log(`[StreamServer] Unlocked audio streaming engine active on http://127.0.0.1:${this.port}`);
    });

    this.server.on('error', (err) => {
      console.error('[StreamServer] Server error:', err.message);
    });
  }

  async resolveQueryToId(query) {
    const cleanQuery = query.trim();
    if (queryToIdCache.has(cleanQuery)) {
      return queryToIdCache.get(cleanQuery);
    }

    try {
      // Search with play-dl
      const results = await play.search(`${cleanQuery} audio`, { limit: 3 });
      if (results && results.length > 0) {
        const id = results[0].id;
        queryToIdCache.set(cleanQuery, id);
        return id;
      }
    } catch (e) {
      console.warn('[StreamServer] play.search fallback:', e.message);
    }
    return null;
  }

  async getAudioFormat(videoId) {
    const now = Date.now();
    if (streamUrlCache.has(videoId)) {
      const cached = streamUrlCache.get(videoId);
      if (now < cached.expiresAt) {
        return cached;
      }
      streamUrlCache.delete(videoId);
    }

    try {
      const info = await ytdlClient.getInfo(videoId);
      // Prefer highest bitrate audio-only format
      const audioFormats = info.formats.filter((f) => f.hasAudio && !f.hasVideo);
      audioFormats.sort((a, b) => (b.audioBitrate || 0) - (a.audioBitrate || 0));

      if (audioFormats.length > 0) {
        const best = audioFormats[0];
        const result = {
          url: best.url,
          mimeType: best.mimeType,
          audioBitrate: best.audioBitrate,
          duration: parseInt(info.videoDetails.lengthSeconds, 10) || 210,
          title: info.videoDetails.title,
          expiresAt: now + 3 * 3600 * 1000, // 3 hours cache
        };
        streamUrlCache.set(videoId, result);
        return result;
      }
    } catch (err) {
      console.warn(`[StreamServer] Failed ytdl resolution for ${videoId}:`, err.message);
    }

    return null;
  }

  stop() {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }
}

module.exports = new StreamServer();
