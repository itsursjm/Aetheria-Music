const EventEmitter = require('events');
const spotifyBridge = require('./spotifyBridge');
const youtubeBridge = require('./youtubeBridge');
const amazonBridge = require('./amazonBridge');

class SyncEngine extends EventEmitter {
  constructor() {
    super();
    this.playlists = new Map();
    this.syncInterval = null;
    this.intervalMinutes = 15;
    this.isSyncing = false;
  }

  registerPlaylist(playlist) {
    if (!playlist || !playlist.id) return;
    this.playlists.set(playlist.id, {
      ...playlist,
      lastSyncAttempt: new Date().toISOString(),
      syncStatus: 'active',
    });
    this.emit('playlists_updated', Array.from(this.playlists.values()));
  }

  unregisterPlaylist(playlistId) {
    if (this.playlists.has(playlistId)) {
      this.playlists.delete(playlistId);
      this.emit('playlists_updated', Array.from(this.playlists.values()));
    }
  }

  startPeriodicSync(intervalMinutes = 15) {
    this.intervalMinutes = intervalMinutes;
    if (this.syncInterval) clearInterval(this.syncInterval);
    this.syncInterval = setInterval(() => {
      this.syncAll();
    }, intervalMinutes * 60 * 1000);
  }

  stopPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async syncAll() {
    if (this.isSyncing) return;
    this.isSyncing = true;
    this.emit('sync_started', { total: this.playlists.size });

    const results = [];
    for (const [id, pl] of this.playlists.entries()) {
      try {
        const result = await this.syncSinglePlaylist(id);
        results.push(result);
      } catch (err) {
        results.push({ id, success: false, error: err.message });
      }
    }

    this.isSyncing = false;
    this.emit('sync_completed', results);
    return results;
  }

  async syncSinglePlaylist(playlistId) {
    const existing = this.playlists.get(playlistId);
    if (!existing) throw new Error(`Playlist ${playlistId} not registered for sync`);

    let freshPlaylist = null;
    if (existing.platform === 'spotify') {
      freshPlaylist = await spotifyBridge.importPlaylist(existing.platformId || existing.id);
    } else if (existing.platform === 'youtube') {
      freshPlaylist = await youtubeBridge.importPlaylist(existing.platformId || existing.id);
    } else if (existing.platform === 'amazon') {
      freshPlaylist = await amazonBridge.importPlaylist(existing.platformId || existing.id);
    }

    if (!freshPlaylist) {
      throw new Error(`Failed to refresh playlist ${playlistId}`);
    }

    // Perform Diffing
    const oldTrackIds = new Set(existing.tracks.map((t) => t.platformId || t.title));
    const newTrackIds = new Set(freshPlaylist.tracks.map((t) => t.platformId || t.title));

    const addedTracks = freshPlaylist.tracks.filter((t) => !oldTrackIds.has(t.platformId || t.title));
    const removedTracks = existing.tracks.filter((t) => !newTrackIds.has(t.platformId || t.title));

    const updated = {
      ...existing,
      title: freshPlaylist.title || existing.title,
      description: freshPlaylist.description || existing.description,
      coverUrl: freshPlaylist.coverUrl || existing.coverUrl,
      tracks: freshPlaylist.tracks,
      trackCount: freshPlaylist.tracks.length,
      snapshotId: freshPlaylist.snapshotId,
      syncedAt: new Date().toISOString(),
      lastSyncDiff: {
        added: addedTracks.length,
        removed: removedTracks.length,
        timestamp: new Date().toISOString(),
      },
      syncStatus: 'synced',
    };

    this.playlists.set(playlistId, updated);
    this.emit('playlist_synced', {
      playlistId,
      addedCount: addedTracks.length,
      removedCount: removedTracks.length,
      updatedPlaylist: updated,
    });

    return {
      playlistId,
      success: true,
      added: addedTracks.length,
      removed: removedTracks.length,
    };
  }
}

module.exports = new SyncEngine();
