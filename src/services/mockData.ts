import { Playlist, Track } from '../types/music';

const createUnlockedTrack = (
  id: string,
  title: string,
  artist: string,
  album: string,
  duration: number,
  coverUrl: string,
  platform: 'spotify' | 'youtube' | 'amazon' | 'cloud' = 'spotify',
  audioQuality = 'FLAC 24-bit / 96kHz Lossless',
  sourceUrl = 'https://open.spotify.com'
): Track => ({
  id,
  title,
  artist,
  album,
  duration,
  coverUrl,
  // Unlocked full-length direct audio stream through local or cloud engine
  streamUrl:
    typeof window !== 'undefined' && !window.api
      ? `/api/stream?q=${encodeURIComponent(artist + ' ' + title)}`
      : `http://127.0.0.1:4545/stream?q=${encodeURIComponent(artist + ' ' + title)}`,
  audioQuality,
  isFlac: true,
  platform,
  bitDepth: 24,
  sampleRate: 96000,
  sourceUrl,
});

export const INITIAL_TRACKS: Track[] = [
  createUnlockedTrack(
    'sp_top_1',
    'Blinding Lights (Master Edition)',
    'The Weeknd',
    'After Hours',
    200,
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless',
    'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b'
  ),
  createUnlockedTrack(
    'sp_top_2',
    'Starboy (Studio FLAC Master)',
    'The Weeknd ft. Daft Punk',
    'Starboy',
    230,
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
    'spotify',
    'FLAC 24-bit / 192kHz Ultra HD',
    'https://open.spotify.com/track/7MXVkk9YM5IZxh0WSlVI1q'
  ),
  createUnlockedTrack(
    'sp_top_3',
    'Levitating (Spatial Lossless)',
    'Dua Lipa',
    'Future Nostalgia',
    203,
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless',
    'https://open.spotify.com/track/463CkQjx2Zk1yXoBuierM9'
  ),
  createUnlockedTrack(
    'sp_top_4',
    'As It Was (Hi-Res Master)',
    'Harry Styles',
    'Harry\'s House',
    167,
    'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_5',
    'Bad Guy (Sub-Bass Studio Mix)',
    'Billie Eilish',
    'When We All Fall Asleep',
    194,
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_6',
    'Get Lucky (24-bit Studio Session)',
    'Daft Punk ft. Pharrell Williams',
    'Random Access Memories',
    248,
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
    'spotify',
    'FLAC 24-bit / 192kHz Studio Master'
  ),
  createUnlockedTrack(
    'sp_top_7',
    'Save Your Tears (Remix HD)',
    'The Weeknd & Ariana Grande',
    'After Hours (Deluxe)',
    191,
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_8',
    'Resonance (Hi-Res Remaster)',
    'HOME',
    'Odyssey',
    212,
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
    'youtube',
    'FLAC 24-bit / 96kHz Lossless',
    'https://music.youtube.com'
  ),
  createUnlockedTrack(
    'sp_top_9',
    'Memory Reboot (Cyberpunk Edition)',
    'VOJ & Narvent',
    'Memory Reboot',
    184,
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
    'youtube',
    'FLAC 24-bit / 96kHz Lossless',
    'https://music.youtube.com'
  ),
  createUnlockedTrack(
    'sp_top_10',
    'Daylight (Lossless Atmospheric)',
    'David Kushner',
    'Daylight Singles',
    212,
    'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
    'youtube',
    'FLAC 24-bit / 96kHz Lossless',
    'https://music.youtube.com'
  ),
  createUnlockedTrack(
    'sp_top_11',
    'Heat Waves (Ultra HD)',
    'Glass Animals',
    'Dreamland',
    238,
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
    'amazon',
    'FLAC 24-bit / 192kHz Ultra HD',
    'https://music.amazon.com'
  ),
  createUnlockedTrack(
    'sp_top_12',
    'Flowers (Master Audio Edition)',
    'Miley Cyrus',
    'Endless Summer Vacation',
    200,
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_13',
    'Numb (20th Anniversary Lossless)',
    'Linkin Park',
    'Meteora',
    187,
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_14',
    'In the End (Hi-Fi Studio Mix)',
    'Linkin Park',
    'Hybrid Theory',
    216,
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_15',
    'Midnight City (Cyber Edition)',
    'M83',
    'Hurry Up, We\'re Dreaming',
    243,
    'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
    'spotify',
    'FLAC 24-bit / 96kHz Lossless'
  ),
  createUnlockedTrack(
    'sp_top_16',
    'Experience (Hi-Res Strings Master)',
    'Ludovico Einaudi',
    'In a Time Lapse',
    315,
    'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
    'cloud',
    'FLAC 24-bit / 192kHz Studio Master'
  ),
  createUnlockedTrack(
    'sp_top_17',
    'Time (Inception Master Soundtrack)',
    'Hans Zimmer',
    'Inception (Original Soundtrack)',
    275,
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
    'cloud',
    'FLAC 24-bit / 192kHz Studio Master'
  ),
  createUnlockedTrack(
    'sp_top_18',
    'Hotel California (2024 Remaster)',
    'Eagles',
    'Hotel California',
    391,
    'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
    'cloud',
    'FLAC 24-bit / 192kHz Studio Master'
  ),
];

export const INITIAL_PLAYLISTS: Playlist[] = [
  {
    id: 'pl_spotify_hits',
    platformId: '37i9dQZF1DXcBWIGoYBM5M',
    platform: 'spotify',
    title: 'Today\'s Top Spotify Hits',
    description: 'Real-time synchronized with Spotify Global Top 50 & Unlocked Full-Length Audio',
    coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
    owner: 'Spotify Cloud Sync',
    trackCount: 7,
    tracks: INITIAL_TRACKS.slice(0, 7),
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
    description: 'Retrowave, Outrun, and High-Definition Unlocked Electronica',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
    owner: 'YouTube Music HD',
    trackCount: 5,
    tracks: [INITIAL_TRACKS[7], INITIAL_TRACKS[8], INITIAL_TRACKS[9], INITIAL_TRACKS[14], INITIAL_TRACKS[1]],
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
    description: '24-bit / 192kHz Lossless Studio Master Series Unlocked',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600',
    owner: 'Amazon HD Cloud',
    trackCount: 6,
    tracks: [INITIAL_TRACKS[1], INITIAL_TRACKS[5], INITIAL_TRACKS[10], INITIAL_TRACKS[14], INITIAL_TRACKS[15], INITIAL_TRACKS[17]],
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
    description: 'Meteora, Hybrid Theory, and Guitar Titans Unlocked',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
    owner: 'Aetheria Curators',
    trackCount: 4,
    tracks: [INITIAL_TRACKS[12], INITIAL_TRACKS[13], INITIAL_TRACKS[17], INITIAL_TRACKS[0]],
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
    tracks: [INITIAL_TRACKS[15], INITIAL_TRACKS[7], INITIAL_TRACKS[9]],
    autoSync: true,
    syncStatus: 'synced',
  },
];

export const EQ_PRESETS: Record<string, { preamp: number; bassBoost: number; bands: number[] }> = {
  'Lossless Hi-Fi Studio': {
    preamp: 0,
    bassBoost: 15,
    bands: [1.5, 1.0, 0.5, 0, 0, 0.5, 1.0, 1.5, 2.0, 2.5],
  },
  'Deep Bass Boost': {
    preamp: -1.5,
    bassBoost: 75,
    bands: [6.5, 5.0, 3.5, 1.5, 0, -1.0, 0, 1.0, 2.0, 1.5],
  },
  'Cyber Electronic': {
    preamp: -1.0,
    bassBoost: 50,
    bands: [4.5, 3.5, 1.0, 0, -1.5, 1.5, 3.0, 4.0, 4.5, 5.0],
  },
  'Vocal Clarity': {
    preamp: 0,
    bassBoost: 0,
    bands: [-2.0, -1.5, 0, 2.0, 4.0, 4.5, 3.0, 1.5, 0.5, -1.0],
  },
  'Rock & Live': {
    preamp: -1.0,
    bassBoost: 30,
    bands: [4.0, 2.5, 1.0, -0.5, -1.0, 1.0, 2.5, 3.5, 4.0, 4.5],
  },
  'Acoustic Warmth': {
    preamp: 0,
    bassBoost: 20,
    bands: [2.5, 2.0, 1.5, 1.0, 0.5, 0.5, 1.0, 1.5, 2.0, 1.5],
  },
  'Flat / Pure Reference': {
    preamp: 0,
    bassBoost: 0,
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
};
