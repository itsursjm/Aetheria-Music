const net = require('net');
const EventEmitter = require('events');

// Verified Discord Client ID that allows setting name: 'Spotify' and type: 2 (LISTENING)
const VERIFIED_SPOTIFY_RPC_ID = '463097721130188830';

const OPCODES = {
  HANDSHAKE: 0,
  FRAME: 1,
  CLOSE: 2,
  PING: 3,
  PONG: 4,
};

class DiscordRpcManager extends EventEmitter {
  constructor() {
    super();
    this.clientId = VERIFIED_SPOTIFY_RPC_ID;
    this.socket = null;
    this.isConnected = false;
    this.currentActivity = null;
    this.reconnectTimer = null;
    this.pipeIndex = 0;
  }

  setClientId(clientId) {
    if (clientId && clientId.trim() && clientId !== this.clientId) {
      this.clientId = clientId.trim();
      if (this.isConnected) {
        this.disconnect();
        this.connect();
      }
    }
  }

  resetToDefaultSpotifyId() {
    this.setClientId(VERIFIED_SPOTIFY_RPC_ID);
  }

  connect() {
    if (this.socket && !this.socket.destroyed) return;

    const tryConnect = (index) => {
      if (index > 9) {
        this.isConnected = false;
        this.emit('disconnected');
        this.scheduleReconnect();
        return;
      }

      const pipePath = `\\\\?\\pipe\\discord-ipc-${index}`;
      const socket = net.createConnection(pipePath);

      socket.once('connect', () => {
        this.socket = socket;
        this.pipeIndex = index;
        this.sendHandshake();
        this.setupSocketEvents();
      });

      socket.once('error', () => {
        socket.destroy();
        tryConnect(index + 1);
      });
    };

    tryConnect(0);
  }

  scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, 10000);
  }

  sendHandshake() {
    const payload = JSON.stringify({
      v: 1,
      client_id: this.clientId,
    });
    this.send(OPCODES.HANDSHAKE, payload);
  }

  send(opcode, payloadStr) {
    if (!this.socket || this.socket.destroyed) return;
    const jsonBuf = Buffer.from(payloadStr, 'utf-8');
    const header = Buffer.alloc(8);
    header.writeInt32LE(opcode, 0);
    header.writeInt32LE(jsonBuf.length, 4);

    try {
      this.socket.write(Buffer.concat([header, jsonBuf]));
    } catch (err) {
      console.error('[Discord RPC] Write error:', err);
    }
  }

  setupSocketEvents() {
    let incomingBuffer = Buffer.alloc(0);

    this.socket.on('data', (chunk) => {
      incomingBuffer = Buffer.concat([incomingBuffer, chunk]);

      while (incomingBuffer.length >= 8) {
        const opcode = incomingBuffer.readInt32LE(0);
        const length = incomingBuffer.readInt32LE(4);

        if (incomingBuffer.length < 8 + length) {
          break;
        }

        const dataBuffer = incomingBuffer.slice(8, 8 + length);
        incomingBuffer = incomingBuffer.slice(8 + length);

        try {
          const message = JSON.parse(dataBuffer.toString('utf-8'));
          this.handleMessage(opcode, message);
        } catch (err) {
          console.error('[Discord RPC] Parse error:', err);
        }
      }
    });

    this.socket.on('close', () => {
      this.isConnected = false;
      this.socket = null;
      this.emit('disconnected');
      this.scheduleReconnect();
    });

    this.socket.on('error', (err) => {
      this.isConnected = false;
      this.emit('error', err.message);
    });
  }

  handleMessage(opcode, message) {
    if (message.cmd === 'DISPATCH' && message.evt === 'READY') {
      this.isConnected = true;
      console.log('[Discord RPC] Connected and registered with Discord client!');
      this.emit('connected', message.data);
      if (this.currentActivity) {
        this.updateActivity(this.currentActivity);
      }
    }
  }

  /**
   * Set activity payload registering as Spotify
   * @param {Object} activity
   */
  updateActivity(activity) {
    this.currentActivity = activity;
    if (!this.isConnected || !this.socket) {
      this.connect();
      return;
    }

    if (!activity) {
      this.clearActivity();
      return;
    }

    const now = Math.floor(Date.now() / 1000);
    const startMs = activity.startTimestamp ? Math.floor(activity.startTimestamp * 1000) : now * 1000;
    const endMs = activity.endTimestamp ? Math.floor(activity.endTimestamp * 1000) : undefined;

    // Discord rich presence format registering as Spotify with Type 2 (LISTENING)
    const payloadActivity = {
      name: 'Spotify',
      type: 2, // 2 = LISTENING in Discord Protocol
      details: activity.details ? String(activity.details).slice(0, 128) : 'Listening to Music',
      state: activity.state ? String(activity.state).slice(0, 128) : 'Spotify Hi-Fi',
      assets: {
        large_image: activity.largeImageKey || 'https://i.scdn.co/image/ab67616d0000b2734718e2b124f79258be7bc452',
        large_text: activity.largeImageText ? String(activity.largeImageText).slice(0, 128) : 'Spotify Cloud Master',
      },
    };

    if (activity.smallImageKey) {
      payloadActivity.assets.small_image = activity.smallImageKey;
      payloadActivity.assets.small_text = activity.smallImageText || 'Spotify Lossless Audio';
    }

    if (!activity.isPaused) {
      payloadActivity.timestamps = {
        start: startMs,
      };
      if (endMs && endMs > startMs) {
        payloadActivity.timestamps.end = endMs;
      }
    }

    // Add buttons if track link available
    const trackUrl = activity.trackUrl || 'https://open.spotify.com';
    payloadActivity.buttons = [
      { label: 'Play on Spotify', url: trackUrl.startsWith('http') ? trackUrl : 'https://open.spotify.com' },
      { label: 'Listen on Aetheria', url: 'https://open.spotify.com' },
    ];

    const payload = JSON.stringify({
      cmd: 'SET_ACTIVITY',
      args: {
        pid: process.pid,
        activity: payloadActivity,
      },
      nonce: Math.random().toString(36).substring(2),
    });

    this.send(OPCODES.FRAME, payload);
    this.emit('activity_updated', activity);
  }

  clearActivity() {
    this.currentActivity = null;
    if (!this.isConnected || !this.socket) return;

    const payload = JSON.stringify({
      cmd: 'SET_ACTIVITY',
      args: {
        pid: process.pid,
        activity: null,
      },
      nonce: Math.random().toString(36).substring(2),
    });

    this.send(OPCODES.FRAME, payload);
    this.emit('activity_cleared');
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      try {
        this.socket.destroy();
      } catch (e) {}
      this.socket = null;
    }
    this.isConnected = false;
  }
}

module.exports = new DiscordRpcManager();
