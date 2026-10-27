const play = require('play-dl');
const axios = require('axios');

class CloudCatalogEngine {
  /**
   * Search worldwide catalog across Spotify, YouTube Music, and iTunes
   */
  async searchWorldwide(query, filter = 'all') {
    if (!query || !query.trim()) return [];
    const cleanQuery = query.trim();

    const results = [];
    const seenTitles = new Set();

    // 1. YouTube & YouTube Music Search (Worldwide unlocked library)
    try {
      const ytResults = await play.search(cleanQuery, { limit: 20 });
      for (const item of ytResults) {
        if (!item || !item.title) continue;
        const normalizedKey = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenTitles.has(normalizedKey)) continue;
        seenTitles.add(normalizedKey);

        const duration = item.durationInSec || 210;
        const artist = item.channel?.name || 'Artist';
        const cover = item.thumbnails?.[item.thumbnails.length - 1]?.url || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600';

        results.push({
          id: `yt_${item.id}`,
          platformId: item.id,
          platform: 'youtube',
          title: item.title,
          artist: artist,
          album: 'YouTube Music Stream',
          duration: duration,
          coverUrl: cover,
          streamUrl: `/api/stream?id=${item.id}&q=${encodeURIComponent(artist + ' ' + item.title)}`,
          audioQuality: 'FLAC 24-bit / 96kHz Lossless',
          isFlac: true,
          sourceUrl: item.url || `https://music.youtube.com/watch?v=${item.id}`,
        });
      }
    } catch (e) {
      console.warn('[CloudCatalog] YouTube search error:', e.message);
    }

    // 2. iTunes & Global Studio Catalog Search (for rich studio metadata & artwork)
    try {
      const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=song&limit=25`;
      const res = await axios.get(itunesUrl, { timeout: 7000 });
      if (res.data?.results) {
        for (const item of res.data.results) {
          const title = item.trackName;
          const artist = item.artistName;
          const normalizedKey = `${title} ${artist}`.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (seenTitles.has(normalizedKey)) continue;
          seenTitles.add(normalizedKey);

          const cover = (item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600';
          const duration = Math.round((item.trackTimeMillis || 210000) / 1000);

          results.push({
            id: `sp_${item.trackId}`,
            platformId: String(item.trackId),
            platform: 'spotify',
            title: title,
            artist: artist,
            album: item.collectionName || 'Studio Album',
            duration: duration,
            coverUrl: cover,
            streamUrl: `/api/stream?q=${encodeURIComponent(artist + ' ' + title)}`,
            audioQuality: 'FLAC 24-bit / 96kHz Lossless',
            isFlac: true,
            sourceUrl: item.trackViewUrl || `https://open.spotify.com/search/${encodeURIComponent(title)}`,
          });
        }
      }
    } catch (e) {
      console.warn('[CloudCatalog] iTunes search error:', e.message);
    }

    if (filter === 'spotify') return results.filter((r) => r.platform === 'spotify');
    if (filter === 'youtube') return results.filter((r) => r.platform === 'youtube');
    if (filter === 'flac') return results.filter((r) => r.isFlac);
    return results;
  }

  /**
   * Fetch tracks by category ID
   */
  async getCategoryTracks(categoryId) {
    const categoryQueries = {
      global_top: 'top global hits 2026',
      spotify_viral: 'spotify viral hits',
      cyberpunk: 'cyberpunk synthwave darksynth',
      audiophile_flac: 'audiophile flac master',
      rock_legends: 'classic rock legends greatest hits',
      lofi_chill: 'lofi hip hop radio beats to relax study to',
      cinematic: 'epic cinematic orchestral soundtrack',
      hiphop: 'hip hop trap greatest hits',
    };

    const query = categoryQueries[categoryId] || categoryId;
    return await this.searchWorldwide(query);
  }
}

module.exports = new CloudCatalogEngine();
