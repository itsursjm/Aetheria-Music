const WebSocket = require('ws');
const cloudDb = require('./cloudDatabase');

class DiscordGatewayService {
  constructor() {
    this.ws = null;
    this.token = process.env.DISCORD_TOKEN || '';
    this.heartbeatInterval = null;
    this.heartbeatTimer = null;
    this.sequence = null;
    this.sessionId = null;
    this.isConnected = false;
    this.isConnecting = false;
    this.currentActivity = null;
    this.reconnectAttempts = 0;
    this.radioTimer = null;
    this.radioPlaylistIndex = 0;
    this.autoRadio = true; // 24/7 continuous stream
  }

  init() {
    const settings = cloudDb.getSettings();
    if (settings.discordToken) {
      this.token = settings.discordToken.trim();
    }
    if (typeof settings.autoRadioEnabled === 'boolean') {
      this.autoRadio = settings.autoRadioEnabled;
    }

    if (this.token) {
      console.log('[DiscordGateway] Token found, initiating 24/7 Discord Gateway connection...');
      this.connect();
    } else {
      console.log('[DiscordGateway] No Discord token configured yet. Ready for configuration via /api/discord/config.');
    }

    // Start 24/7 Auto Radio if enabled
    if (this.autoRadio) {
      this.startAutoRadio();
    }
  }

  setToken(token, autoRadio = true) {
    this.token = token ? token.trim() : '';
    this.autoRadio = autoRadio;
    cloudDb.saveSettings({ discordToken: this.token, autoRadioEnabled: this.autoRadio });

    if (this.ws) {
      try {
        this.ws.close();
      } catch (e) {}
    }

    if (this.token) {
      this.connect();
    }
    if (this.autoRadio) {
      this.startAutoRadio();
    }
    return this.getStatus();
  }

  connect() {
    if (!this.token) return;
    if (this.isConnecting || this.isConnected) return;

    this.isConnecting = true;
    console.log('[DiscordGateway] Connecting to Discord Gateway wss://gateway.discord.gg/?v=10&encoding=json ...');

    try {
      this.ws = new WebSocket('wss://gateway.discord.gg/?v=10&encoding=json');

      this.ws.on('open', () => {
        console.log('[DiscordGateway] Gateway WebSocket socket opened.');
        this.reconnectAttempts = 0;
      });

      this.ws.on('message', (data) => {
        try {
          const payload = JSON.parse(data.toString());
          this.handlePayload(payload);
        } catch (err) {
          console.warn('[DiscordGateway] Failed to parse gateway message:', err.message);
        }
      });

      this.ws.on('close', (code, reason) => {
        console.warn(`[DiscordGateway] Gateway disconnected (Code ${code}: ${reason.toString()})`);
        this.cleanup();
        this.scheduleReconnect();
      });

      this.ws.on('error', (err) => {
        console.error('[DiscordGateway] Gateway error:', err.message);
      });
    } catch (e) {
      console.error('[DiscordGateway] Connection attempt failed:', e.message);
      this.cleanup();
      this.scheduleReconnect();
    }
  }

  handlePayload(payload) {
    const { op, d, s, t } = payload;
    if (s !== null && s !== undefined) {
      this.sequence = s;
    }

    switch (op) {
      case 10: // HELLO
        this.heartbeatInterval = d.heartbeat_interval;
        console.log(`[DiscordGateway] Received HELLO. Heartbeat interval: ${this.heartbeatInterval}ms`);
        this.startHeartbeat();
        this.identify();
        break;

      case 11: // HEARTBEAT ACK
        // Heartbeat acknowledged
        break;

      case 0: // DISPATCH
        if (t === 'READY') {
          this.isConnected = true;
          this.isConnecting = false;
          this.sessionId = d.session_id;
          const userTag = d.user ? `${d.user.username}#${d.user.discriminator || '0'}` : 'Unknown';
          console.log(`[DiscordGateway] Ready! Authenticated as ${userTag}. Session ID: ${this.sessionId}`);

          // Broadcast initial activity if available
          if (this.currentActivity) {
            this.sendPresence(this.currentActivity);
          } else if (this.autoRadio) {
            this.broadcastCurrentRadioTrack();
          }
        }
        break;

      case 1: // HEARTBEAT REQUEST
        this.sendHeartbeat();
        break;

      case 7: // RECONNECT
        console.log('[DiscordGateway] Server requested reconnect.');
        this.cleanup();
        this.connect();
        break;

      case 9: // INVALID SESSION
        console.log('[DiscordGateway] Invalid session. Re-identifying...');
        setTimeout(() => this.identify(), 2000);
        break;
    }
  }

  startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    // Add jitter to first heartbeat
    const firstInterval = Math.floor(this.heartbeatInterval * Math.random());
    setTimeout(() => {
      this.sendHeartbeat();
      this.heartbeatTimer = setInterval(() => this.sendHeartbeat(), this.heartbeatInterval);
    }, firstInterval);
  }

  sendHeartbeat() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ op: 1, d: this.sequence }));
    }
  }

  identify() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    // Determine if bot token or user token
    const isBot = this.token.startsWith('Bot ');
    const authToken = isBot ? this.token.replace(/^Bot\s+/, '') : this.token;

    const identifyPayload = {
      op: 2,
      d: {
        token: authToken,
        capabilities: 16381,
        properties: {
          os: 'Windows',
          browser: 'Discord Client',
          device: 'desktop',
          system_locale: 'en-US',
          client_version: '1.0.9000',
        },
        presence: this.buildPresencePayload(this.currentActivity),
        compress: false,
      },
    };

    if (isBot) {
      identifyPayload.d.intents = 513;
    }

    console.log('[DiscordGateway] Sending IDENTIFY payload to Discord...');
    this.ws.send(JSON.stringify(identifyPayload));
  }

  buildPresencePayload(activity) {
    if (!activity) {
      return {
        status: 'online',
        since: null,
        activities: [],
        afk: false,
      };
    }

    const now = Date.now();
    const durationMs = (activity.duration || 210) * 1000;
    const start = activity.startTimestamp || now;
    const end = activity.endTimestamp || start + durationMs;

    return {
      status: 'online',
      since: null,
      activities: [
        {
          name: 'Spotify',
          type: 2, // 2 = LISTENING
          details: activity.title || 'Playing Cloud Music',
          state: activity.artist || 'Aetheria Cloud Hi-Fi',
          timestamps: {
            start: start,
            end: end,
          },
          assets: {
            large_image: activity.coverUrl || 'spotify:ab67616d0000b273',
            large_text: `${activity.album || 'Lossless Album'} • 24/7 Cloud`,
            small_image: 'spotify',
            small_text: 'Spotify',
          },
          flags: 48,
        },
      ],
      afk: false,
    };
  }

  sendPresence(activity) {
    this.currentActivity = activity;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isConnected) {
      return;
    }

    const payload = {
      op: 3,
      d: this.buildPresencePayload(activity),
    };

    try {
      this.ws.send(JSON.stringify(payload));
      console.log(`[DiscordGateway] 24/7 Presence updated: "${activity.title}" by ${activity.artist}`);
    } catch (e) {
      console.warn('[DiscordGateway] Failed to send presence update:', e.message);
    }
  }

  /**
   * Called by Web Player or Desktop App via POST /api/discord/presence
   */
  updateActivity(track, isPlaying = true, currentTime = 0) {
    if (!track || !isPlaying) {
      if (this.autoRadio) {
        this.broadcastCurrentRadioTrack();
      } else {
        this.clearActivity();
      }
      return;
    }

    const now = Date.now();
    const startTimestamp = now - Math.floor(currentTime * 1000);
    const endTimestamp = startTimestamp + Math.floor((track.duration || 210) * 1000);

    const activity = {
      title: track.title,
      artist: track.artist,
      album: track.album,
      coverUrl: track.coverUrl,
      duration: track.duration,
      startTimestamp,
      endTimestamp,
    };

    this.sendPresence(activity);
  }

  clearActivity() {
    this.currentActivity = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isConnected) {
      this.ws.send(JSON.stringify({
        op: 3,
        d: {
          status: 'online',
          since: null,
          activities: [],
          afk: false,
        },
      }));
    }
  }

  /**
   * 24/7 Continuous Radio Station: loops songs automatically in Discord presence
   */
  startAutoRadio() {
    if (this.radioTimer) clearInterval(this.radioTimer);

    console.log('[DiscordGateway] 24/7 Cloud Radio worker active.');
    this.broadcastCurrentRadioTrack();

    this.radioTimer = setInterval(() => {
      if (this.autoRadio && this.isConnected) {
        this.radioPlaylistIndex++;
        this.broadcastCurrentRadioTrack();
      }
    }, 210000); // 3.5 minutes per track cycle
  }

  broadcastCurrentRadioTrack() {
    const tracks = cloudDb.getTracks();
    if (!tracks || tracks.length === 0) return;

    const track = tracks[this.radioPlaylistIndex % tracks.length];
    const duration = track.duration || 210;
    const now = Date.now();

    this.sendPresence({
      title: track.title,
      artist: track.artist,
      album: track.album,
      coverUrl: track.coverUrl,
      duration: duration,
      startTimestamp: now,
      endTimestamp: now + duration * 1000,
    });
  }

  scheduleReconnect() {
    this.cleanup();
    if (!this.token) return;

    this.reconnectAttempts++;
    const delay = Math.min(30000, 2000 * Math.pow(1.5, this.reconnectAttempts));
    console.log(`[DiscordGateway] Scheduling reconnect in ${Math.round(delay / 1000)}s...`);
    setTimeout(() => this.connect(), delay);
  }

  cleanup() {
    this.isConnected = false;
    this.isConnecting = false;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  getStatus() {
    return {
      connected: this.isConnected,
      hasToken: Boolean(this.token),
      autoRadio: this.autoRadio,
      currentActivity: this.currentActivity,
      uptime: process.uptime(),
    };
  }
}

module.exports = new DiscordGatewayService();
