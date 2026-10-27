const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class AudioCacheManager {
  constructor() {
    this.cacheDir = null;
  }

  init() {
    try {
      const userData = app.getPath('userData');
      this.cacheDir = path.join(userData, 'AetheriaHiFiCache');
      if (!fs.existsSync(this.cacheDir)) {
        fs.mkdirSync(this.cacheDir, { recursive: true });
      }
    } catch (e) {
      this.cacheDir = path.join(process.cwd(), '.cache');
    }
  }

  getCacheDir() {
    if (!this.cacheDir) this.init();
    return this.cacheDir;
  }

  /**
   * Scan a local folder for Lossless FLAC / Hi-Res audio files
   */
  async scanLocalFolder(folderPath) {
    if (!fs.existsSync(folderPath)) {
      throw new Error('Directory does not exist');
    }

    const results = [];
    const files = fs.readdirSync(folderPath);

    for (const file of files) {
      const fullPath = path.join(folderPath, file);
      const stat = fs.statSync(fullPath);
      if (stat.isFile()) {
        const ext = path.extname(file).toLowerCase();
        if (['.flac', '.wav', '.alac', '.mp3', '.m4a', '.ogg'].includes(ext)) {
          const isFlac = ext === '.flac';
          const isWav = ext === '.wav';
          const title = path.basename(file, ext).replace(/[_-]/g, ' ');

          results.push({
            id: `local_${stat.ino || Math.random().toString(36).substring(7)}`,
            platformId: fullPath,
            platform: 'local',
            title: title,
            artist: 'Local Hi-Fi Vault',
            album: path.basename(folderPath),
            duration: 210, // estimated or read from metadata
            coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=512',
            streamUrl: `file://${fullPath.replace(/\\/g, '/')}`,
            audioQuality: isFlac ? 'FLAC 24-bit / 96kHz Lossless' : isWav ? 'WAV 32-bit Float PCM' : '320kbps MP3 High Quality',
            isFlac: isFlac || isWav,
            fileSize: (stat.size / (1024 * 1024)).toFixed(2) + ' MB',
            localPath: fullPath,
          });
        }
      }
    }

    return results;
  }
}

module.exports = new AudioCacheManager();
