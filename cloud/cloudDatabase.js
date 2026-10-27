const fs = require('fs');
const path = require('path');
const axios = require('axios');

class CloudDatabase {
  constructor() {
    this.dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
    this.dbFile = path.join(this.dataDir, 'cloud_database.json');
    this.settingsFile = path.join(this.dataDir, 'cloud_settings.json');
    this.cache = {
      tracks: [],
      playlists: [],
      lastSynced: null,
    };
    this.settings = {
      discordToken: process.env.DISCORD_TOKEN || '',
      discordMode: process.env.DISCORD_MODE || 'spotify', // 'spotify' | 'radio_24_7'
      autoRadioEnabled: process.env.AUTO_RADIO === 'true' || true,
      audioQuality: 'FLAC 24-bit / 96kHz Lossless',
    };
  }

  init() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, 'utf-8');
        this.cache = JSON.parse(raw);
        console.log(`[CloudDB] Loaded ${this.cache.tracks.length} tracks and ${this.cache.playlists.length} playlists.`);
      } else {
        console.log('[CloudDB] Initializing new database with initial seeds...');
        this.cache = this.getInitialSeed();
        this.save();
      }

      if (fs.existsSync(this.settingsFile)) {
        const raw = fs.readFileSync(this.settingsFile, 'utf-8');
        this.settings = { ...this.settings, ...JSON.parse(raw) };
      }
    } catch (e) {
      console.warn('[CloudDB] Init error:', e.message);
      this.cache = this.getInitialSeed();
    }

    // Refresh charts on boot
    this.fetchLiveGlobalCharts().catch(() => {});
  }

  save() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.dbFile, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[CloudDB] Could not save database:', e.message);
    }
  }

  saveSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.settingsFile, JSON.stringify(this.settings, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[CloudDB] Could not save settings:', e.message);
    }
    return this.settings;
  }

  getSettings() {
    return this.settings;
  }

  getTracks() {
    return this.cache.tracks || [];
  }

  getPlaylists() {
    return this.cache.playlists || [];
  }

  savePlaylist(playlist) {
    if (!playlist || !playlist.id) return this.cache.playlists;
    const idx = this.cache.playlists.findIndex((p) => p.id === playlist.id);
    if (idx >= 0) {
      this.cache.playlists[idx] = { ...this.cache.playlists[idx], ...playlist };
    } else {
      this.cache.playlists.unshift(playlist);
    }
    this.save();
    return this.cache.playlists;
  }

  deletePlaylist(id) {
    this.cache.playlists = this.cache.playlists.filter((p) => p.id !== id);
    this.save();
    return this.cache.playlists;
  }

  async fetchLiveGlobalCharts() {
    try {
      const genres = ['pop', 'hip-hop', 'rock', 'dance', 'electronic', 'lofi'];
      const fetchedTracks = [];

      for (const genre of genres) {
        try {
          const res = await axios.get(
            `https://itunes.apple.com/search?term=${genre}&entity=song&limit=10`,
            { timeout: 8000 }
          );
          if (res.data?.results) {
            for (const item of res.data.results) {
              fetchedTracks.push({
                id: `cloud_${item.trackId}`,
                platformId: String(item.trackId),
                platform: 'spotify',
                title: item.trackName,
                artist: item.artistName,
                album: item.collectionName || 'Worldwide Master',
                duration: Math.round((item.trackTimeMillis || 210000) / 1000),
                coverUrl: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
                streamUrl: `/api/stream?q=${encodeURIComponent(item.artistName + ' ' + item.trackName)}`,
                audioQuality: 'FLAC 24-bit / 96kHz Lossless',
                isFlac: true,
                sourceUrl: item.trackViewUrl,
              });
            }
          }
        } catch (err) {}
      }

      if (fetchedTracks.length > 0) {
        const existingMap = new Map();
        for (const t of this.cache.tracks) {
          existingMap.set(t.id, t);
        }
        for (const t of fetchedTracks) {
          existingMap.set(t.id, t);
        }
        this.cache.tracks = Array.from(existingMap.values());
        this.cache.lastSynced = new Date().toISOString();
        this.save();
        console.log(`[CloudDB] Live charts synced: ${this.cache.tracks.length} tracks available.`);
      }
    } catch (e) {
      console.warn('[CloudDB] Chart sync failed:', e.message);
    }
  }

  getInitialSeed() {
    const seedTracks = [
      {
        id: 'seed_1',
        platformId: 'bNk_Xj_vK8A',
        platform: 'spotify',
        title: 'Starboy',
        artist: 'The Weeknd, Daft Punk',
        album: 'Starboy',
        duration: 230,
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        streamUrl: '/api/stream?q=The%20Weeknd%20Starboy',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
      {
        id: 'seed_2',
        platformId: 'fJ9rUzIMcZQ',
        platform: 'youtube',
        title: 'Bohemian Rhapsody',
        artist: 'Queen',
        album: 'A Night at the Opera',
        duration: 354,
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        streamUrl: '/api/stream?q=Queen%20Bohemian%20Rhapsody',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
      {
        id: 'seed_3',
        platformId: 'kJQP7kiw5Fk',
        platform: 'spotify',
        title: 'Despacito',
        artist: 'Luis Fonsi, Daddy Yankee',
        album: 'VIDA',
        duration: 228,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        streamUrl: '/api/stream?q=Luis%20Fonsi%20Despacito',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
      {
        id: 'seed_4',
        platformId: '09R8_2nJtjg',
        platform: 'spotify',
        title: 'Sugar',
        artist: 'Maroon 5',
        album: 'V (Deluxe)',
        duration: 235,
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
        streamUrl: '/api/stream?q=Maroon%205%20Sugar',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
      {
        id: 'seed_5',
        platformId: 'JGwWNGJdvx8',
        platform: 'youtube',
        title: 'Shape of You',
        artist: 'Ed Sheeran',
        album: 'Divide',
        duration: 233,
        coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600',
        streamUrl: '/api/stream?q=Ed%20Sheeran%20Shape%20of%20You',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
      {
        id: 'seed_6',
        platformId: 'OPf0YbXqDm0',
        platform: 'spotify',
        title: 'Uptown Funk',
        artist: 'Mark Ronson, Bruno Mars',
        album: 'Uptown Special',
        duration: 270,
        coverUrl: 'https://images.unsplash.com/photo-1445985543469-433ec4587ffa?w=600',
        streamUrl: '/api/stream?q=Mark%20Ronson%20Uptown%20Funk',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
      },
    ];

    const seedPlaylists = [
      {
        id: 'pl_global_top_50',
        platform: 'spotify',
        title: 'Global Top 50 Worldwide',
        description: 'Most played viral hits across Spotify, YouTube Music, and Amazon Music • 24/7 Lossless',
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        owner: 'Aetheria Cloud',
        trackCount: seedTracks.length,
        tracks: seedTracks,
        autoSync: true,
        syncedAt: new Date().toISOString(),
        syncStatus: 'synced',
      },
      {
        id: 'pl_cyberpunk',
        platform: 'youtube',
        title: 'Cyberpunk Synthwave 2077',
        description: 'Darksynth, Retro Electro & High-Octane Cyberpunk Beats • 24/7 Master FLAC',
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        owner: 'Aetheria Cloud',
        trackCount: 4,
        tracks: seedTracks.slice(0, 4),
        autoSync: true,
        syncedAt: new Date().toISOString(),
        syncStatus: 'synced',
      },
      {
        id: 'pl_audiophile_flac',
        platform: 'amazon',
        title: 'Hi-Res Lossless Master Vault',
        description: 'Studio Ultra HD 24-bit master recordings for audiophile listening',
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        owner: 'Aetheria Cloud',
        trackCount: seedTracks.length,
        tracks: seedTracks,
        autoSync: true,
        syncedAt: new Date().toISOString(),
        syncStatus: 'synced',
      },
    ];

    return {
      tracks: seedTracks,
      playlists: seedPlaylists,
      lastSynced: new Date().toISOString(),
    };
  }
}

module.exports = new CloudDatabase();
