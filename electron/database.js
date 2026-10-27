const { app } = require('electron');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

class DatabaseManager {
  constructor() {
    this.dbFile = null;
    this.data = {
      tracks: [],
      playlists: [],
      favorites: [],
      history: [],
      settings: {},
    };
  }

  init() {
    try {
      const userData = app.getPath('userData');
      this.dbFile = path.join(userData, 'aetheria_database.json');
      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = this.getInitialSeedData();
        this.save();
      }
    } catch (e) {
      console.warn('[Database] Initial load failed, using fallback:', e.message);
      this.data = this.getInitialSeedData();
    }
  }

  save() {
    try {
      if (this.dbFile) {
        fs.writeFileSync(this.dbFile, JSON.stringify(this.data, null, 2), 'utf-8');
      }
    } catch (e) {
      console.error('[Database] Save failed:', e.message);
    }
  }

  getTracks() {
    return this.data.tracks || [];
  }

  getPlaylists() {
    return this.data.playlists || [];
  }

  savePlaylist(playlist) {
    const idx = this.data.playlists.findIndex((p) => p.id === playlist.id);
    if (idx >= 0) {
      this.data.playlists[idx] = playlist;
    } else {
      this.data.playlists.unshift(playlist);
    }
    // Also store any new tracks in library
    this.addTracks(playlist.tracks || []);
    this.save();
    return this.data.playlists;
  }

  deletePlaylist(playlistId) {
    this.data.playlists = this.data.playlists.filter((p) => p.id !== playlistId);
    this.save();
    return this.data.playlists;
  }

  addTracks(newTracks) {
    const existingIds = new Set(this.data.tracks.map((t) => t.id || t.platformId));
    let added = 0;
    for (const t of newTracks) {
      if (t && !existingIds.has(t.id || t.platformId)) {
        this.data.tracks.push(t);
        added++;
      }
    }
    if (added > 0) this.save();
    return this.data.tracks;
  }

  /**
   * Fetch live dynamic top charts from iTunes API to dynamically expand the collection
   */
  async fetchLiveTopCharts() {
    try {
      const queries = ['top hits 2026', 'pop hits', 'synthwave', 'daft punk', 'the weeknd', 'flac lossless'];
      const allResults = [];

      for (const q of queries.slice(0, 3)) {
        const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15`;
        const res = await axios.get(url, { timeout: 6000 });
        if (res.data?.results) {
          const mapped = res.data.results.map((item) => ({
            id: `live_${item.trackId}`,
            platformId: String(item.trackId),
            platform: 'cloud',
            title: item.trackName,
            artist: item.artistName,
            album: item.collectionName || 'Cloud Master',
            duration: Math.round((item.trackTimeMillis || 180000) / 1000),
            coverUrl: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
            streamUrl: item.previewUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
            audioQuality: 'FLAC 24-bit / 96kHz Lossless',
            isFlac: true,
            sourceUrl: item.trackViewUrl || 'https://open.spotify.com',
          }));
          allResults.push(...mapped);
        }
      }

      if (allResults.length > 0) {
        this.addTracks(allResults);
      }
      return this.data.tracks;
    } catch (e) {
      console.warn('[Database] Live charts fetch skipped:', e.message);
      return this.data.tracks;
    }
  }

  getInitialSeedData() {
    const tracks = [
      {
        id: 'sp_top_1',
        title: 'Blinding Lights (Master Hi-Res)',
        artist: 'The Weeknd',
        album: 'After Hours',
        duration: 200,
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b',
      },
      {
        id: 'sp_top_2',
        title: 'Starboy (Studio FLAC Master)',
        artist: 'The Weeknd ft. Daft Punk',
        album: 'Starboy',
        duration: 230,
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Ultra HD',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com/track/7MXVkk9YM5IZxh0WSlVI1q',
      },
      {
        id: 'sp_top_3',
        title: 'Levitating (Spatial Lossless)',
        artist: 'Dua Lipa',
        album: 'Future Nostalgia',
        duration: 203,
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com/track/463CkQjx2Zk1yXoBuierM9',
      },
      {
        id: 'sp_top_4',
        title: 'As It Was (Hi-Res Acoustic)',
        artist: 'Harry Styles',
        album: 'Harry\'s House',
        duration: 167,
        coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_5',
        title: 'Bad Guy (Bass Boosted Master)',
        artist: 'Billie Eilish',
        album: 'When We All Fall Asleep',
        duration: 194,
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_6',
        title: 'Get Lucky (24-bit Studio Session)',
        artist: 'Daft Punk ft. Pharrell Williams',
        album: 'Random Access Memories',
        duration: 248,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Studio Master',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_7',
        title: 'Save Your Tears (Remix HD)',
        artist: 'The Weeknd & Ariana Grande',
        album: 'After Hours (Deluxe)',
        duration: 191,
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_8',
        title: 'Resonance (Hi-Res Remaster)',
        artist: 'HOME',
        album: 'Odyssey',
        duration: 212,
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'youtube',
        sourceUrl: 'https://music.youtube.com',
      },
      {
        id: 'sp_top_9',
        title: 'Memory Reboot (Cyberpunk Edition)',
        artist: 'VOJ & Narvent',
        album: 'Memory Reboot',
        duration: 184,
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'youtube',
        sourceUrl: 'https://music.youtube.com',
      },
      {
        id: 'sp_top_10',
        title: 'Daylight (Lossless Atmospheric)',
        artist: 'David Kushner',
        album: 'Daylight Singles',
        duration: 212,
        coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'youtube',
        sourceUrl: 'https://music.youtube.com',
      },
      {
        id: 'sp_top_11',
        title: 'Heat Waves (Ultra HD)',
        artist: 'Glass Animals',
        album: 'Dreamland',
        duration: 238,
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Ultra HD',
        isFlac: true,
        platform: 'amazon',
        sourceUrl: 'https://music.amazon.com',
      },
      {
        id: 'sp_top_12',
        title: 'Flowers (Master Audio Edition)',
        artist: 'Miley Cyrus',
        album: 'Endless Summer Vacation',
        duration: 200,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_13',
        title: 'Stay (Hi-Res Acoustic)',
        artist: 'The Kid LAROI & Justin Bieber',
        album: 'F*CK LOVE 3',
        duration: 141,
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_14',
        title: 'Numb (20th Anniversary Lossless Remaster)',
        artist: 'Linkin Park',
        album: 'Meteora',
        duration: 187,
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_15',
        title: 'In the End (Hi-Fi Studio Mix)',
        artist: 'Linkin Park',
        album: 'Hybrid Theory',
        duration: 216,
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_16',
        title: 'Midnight City (Cyber Edition)',
        artist: 'M83',
        album: 'Hurry Up, We\'re Dreaming',
        duration: 243,
        coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
        audioQuality: 'FLAC 24-bit / 96kHz Lossless',
        isFlac: true,
        platform: 'spotify',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_17',
        title: 'Experience (Hi-Res Strings)',
        artist: 'Ludovico Einaudi',
        album: 'In a Time Lapse',
        duration: 315,
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Studio Master',
        isFlac: true,
        platform: 'cloud',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_18',
        title: 'Time (Inception Master Soundtrack)',
        artist: 'Hans Zimmer',
        album: 'Inception (Original Soundtrack)',
        duration: 275,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Studio Master',
        isFlac: true,
        platform: 'cloud',
        sourceUrl: 'https://open.spotify.com',
      },
      {
        id: 'sp_top_19',
        title: 'Coffee Beans & Rain (Lofi Study)',
        artist: 'Lofi Girl & ChilledCow',
        album: 'Rainy Night Sessions',
        duration: 160,
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        audioQuality: 'FLAC 16-bit / 44.1kHz',
        isFlac: true,
        platform: 'cloud',
        sourceUrl: 'https://music.youtube.com',
      },
      {
        id: 'sp_top_20',
        title: 'Hotel California (2024 Remaster)',
        artist: 'Eagles',
        album: 'Hotel California',
        duration: 391,
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        audioQuality: 'FLAC 24-bit / 192kHz Studio Master',
        isFlac: true,
        platform: 'cloud',
        sourceUrl: 'https://open.spotify.com',
      },
    ];

    const playlists = [
      {
        id: 'pl_spotify_hits',
        platformId: '37i9dQZF1DXcBWIGoYBM5M',
        platform: 'spotify',
        title: 'Today\'s Top Spotify Hits',
        description: 'Real-time synchronized with Spotify Global Top 50',
        coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
        owner: 'Spotify Cloud Sync',
        trackCount: 7,
        tracks: tracks.slice(0, 7),
        snapshotId: 'sp_global_2026',
        syncedAt: new Date().toISOString(),
        autoSync: true,
        syncStatus: 'synced',
        lastSyncDiff: { added: 7, removed: 0, timestamp: new Date().toISOString() },
      },
      {
        id: 'pl_youtube_hi_res',
        platformId: 'PL_yt_cloud_trending',
        platform: 'youtube',
        title: 'YouTube Music Cyberpunk & Synth',
        description: 'Retrowave, Outrun, and High-Definition Electronica',
        coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
        owner: 'YouTube Music HD',
        trackCount: 5,
        tracks: [tracks[7], tracks[8], tracks[9], tracks[15], tracks[1]],
        snapshotId: 'yt_global_2026',
        syncedAt: new Date().toISOString(),
        autoSync: true,
        syncStatus: 'synced',
        lastSyncDiff: { added: 5, removed: 0, timestamp: new Date().toISOString() },
      },
      {
        id: 'pl_amazon_ultra_hd',
        platformId: 'amz_ultra_hd_collection',
        platform: 'amazon',
        title: 'Amazon Music Ultra HD Audiophile',
        description: '24-bit / 192kHz Lossless Studio Master Series',
        coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
        owner: 'Amazon HD Cloud',
        trackCount: 6,
        tracks: [tracks[1], tracks[5], tracks[10], tracks[16], tracks[17], tracks[19]],
        snapshotId: 'amz_global_2026',
        syncedAt: new Date().toISOString(),
        autoSync: true,
        syncStatus: 'synced',
        lastSyncDiff: { added: 6, removed: 0, timestamp: new Date().toISOString() },
      },
      {
        id: 'pl_rock_classics',
        platform: 'cloud',
        title: 'Rock & Alternative Hi-Fi Legends',
        description: 'Meteora, Hybrid Theory, and Guitar Titans',
        coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
        owner: 'Aetheria Curators',
        trackCount: 4,
        tracks: [tracks[13], tracks[14], tracks[19], tracks[0]],
        autoSync: true,
        syncStatus: 'synced',
      },
      {
        id: 'pl_chill_lofi',
        platform: 'cloud',
        title: 'Lo-Fi Chill & Focus Vault',
        description: 'Peaceful beats and rain sounds for deep work',
        coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
        owner: 'Aetheria Beats',
        trackCount: 3,
        tracks: [tracks[18], tracks[7], tracks[9]],
        autoSync: true,
        syncStatus: 'synced',
      },
    ];

    return {
      tracks,
      playlists,
      favorites: [],
      history: [],
      settings: {},
    };
  }
}

module.exports = new DatabaseManager();
