export type PlatformType = 'spotify' | 'youtube' | 'amazon' | 'local' | 'cloud' | 'custom';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  streamUrl: string;
  audioQuality: string;
  isFlac: boolean;
  platform: PlatformType;
  platformId?: string;
  sourceUrl?: string;
  localPath?: string;
  fileSize?: string;
  bitDepth?: number;
  sampleRate?: number;
}

export interface Playlist {
  id: string;
  platformId?: string;
  platform: PlatformType;
  title: string;
  description: string;
  coverUrl: string;
  owner: string;
  trackCount: number;
  tracks: Track[];
  snapshotId?: string;
  syncedAt?: string;
  autoSync: boolean;
  syncStatus?: 'active' | 'synced' | 'syncing' | 'error';
  lastSyncDiff?: {
    added: number;
    removed: number;
    timestamp: string;
  };
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface EqualizerSettings {
  isEnabled: boolean;
  preset: string;
  preamp: number; // dB (-12 to +12)
  bassBoost: number; // 0 to 100
  bands: number[]; // 10 bands: 32, 64, 125, 250, 500, 1k, 2k, 4k, 8k, 16k
}

export interface DiscordSettings {
  enabled: boolean;
  showAlbumArt: boolean;
  showTimeRemaining: boolean;
  showButtons: boolean;
  customClientId: string;
  status: 'connected' | 'disconnected' | 'connecting';
  registerAsSpotify: boolean;
  user?: {
    username: string;
    discriminator: string;
    avatar: string;
  };
}

export interface SpotifyUser {
  id: string;
  displayName: string;
  email?: string;
  avatar: string;
  product?: string;
  country?: string;
}

export interface SpotifySession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  user: SpotifyUser;
}

export interface AppSettings {
  discord: DiscordSettings;
  audio: {
    audioQuality: 'lossless_flac' | 'high_320' | 'standard_192';
    gaplessPlayback: boolean;
    crossfadeSeconds: number;
    volumeNormalization: boolean;
    outputDeviceId: string;
  };
  sync: {
    autoSyncEnabled: boolean;
    syncIntervalMinutes: number;
  };
  apiKeys: {
    spotifyClientId: string;
    spotifyClientSecret: string;
    youtubeApiKey: string;
  };
}
