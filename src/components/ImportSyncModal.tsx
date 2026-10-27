import React, { useState } from 'react';
import { PlatformType, Playlist } from '../types/music';
import { PlatformService } from '../services/platformService';
import { DownloadCloud, Sparkles, X, Check, AlertCircle, RefreshCw } from 'lucide-react';

interface ImportSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (playlist: Playlist) => void;
}

export const ImportSyncModal: React.FC<ImportSyncModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformType>('spotify');
  const [urlInput, setUrlInput] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setError('Please enter a valid playlist URL or ID');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let imported: Playlist;
      if (PlatformService.isElectron()) {
        imported = await PlatformService.importPlaylist(urlInput.trim(), selectedPlatform);
      } else {
        // Browser demo mock import
        imported = {
          id: `pl_imported_${Date.now()}`,
          platform: selectedPlatform,
          title: `${selectedPlatform.toUpperCase()} Cloud Playlist`,
          description: `Imported from ${urlInput.slice(0, 30)}...`,
          coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600',
          owner: 'Cloud Sync Engine',
          trackCount: 3,
          tracks: [
            {
              id: `imp_1_${Date.now()}`,
              title: 'Midnight Sun (Hi-Fi Stream)',
              artist: 'Aura Collective',
              album: 'Cloud Melodies',
              duration: 215,
              coverUrl: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600',
              streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
              audioQuality: 'FLAC 24-bit / 96kHz Lossless',
              isFlac: true,
              platform: selectedPlatform,
              sourceUrl: urlInput,
            },
            {
              id: `imp_2_${Date.now()}`,
              title: 'Neon Odyssey (Master Mix)',
              artist: 'Daft Horizon',
              album: 'Starlight Voyage',
              duration: 240,
              coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600',
              streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
              audioQuality: 'FLAC 24-bit / 96kHz Lossless',
              isFlac: true,
              platform: selectedPlatform,
              sourceUrl: urlInput,
            },
          ],
          autoSync: autoSync,
          syncedAt: new Date().toISOString(),
          syncStatus: 'synced',
        };
      }

      imported.autoSync = autoSync;
      onImportSuccess(imported);
      setUrlInput('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to import playlist. Please check the URL.');
    } finally {
      setLoading(false);
    }
  };

  const setSampleUrl = (type: PlatformType) => {
    setSelectedPlatform(type);
    if (type === 'spotify') {
      setUrlInput('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M');
    } else if (type === 'youtube') {
      setUrlInput('https://music.youtube.com/playlist?list=RDCLAK5uy_kfdxDZotxPaG');
    } else if (type === 'amazon') {
      setUrlInput('https://music.amazon.com/playlists/B07WNR3QY2');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-xl bg-zinc-900/95 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-2xl text-white p-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-purple-600 to-cyan-500 text-white shadow-lg shadow-purple-500/20">
              <DownloadCloud size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Import & Real-Time Sync Playlist</h2>
              <p className="text-xs text-zinc-400">
                Connect Spotify, YouTube Music, or Amazon Music playlists for 24/7 cloud sync
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleImport} className="mt-5 space-y-5">
          {/* Platform Selector Buttons */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2 block">
              Choose Streaming Source
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSampleUrl('spotify')}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                  selectedPlatform === 'spotify'
                    ? 'bg-[#1db954]/20 border-[#1db954] text-[#1db954] shadow-sm shadow-[#1db954]/20'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20 hover:text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#1db954]" />
                Spotify
              </button>

              <button
                type="button"
                onClick={() => setSampleUrl('youtube')}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                  selectedPlatform === 'youtube'
                    ? 'bg-red-500/20 border-red-500 text-red-400 shadow-sm shadow-red-500/20'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20 hover:text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                YouTube Music
              </button>

              <button
                type="button"
                onClick={() => setSampleUrl('amazon')}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-medium transition-all ${
                  selectedPlatform === 'amazon'
                    ? 'bg-[#00a8e1]/20 border-[#00a8e1] text-[#00a8e1] shadow-sm shadow-[#00a8e1]/20'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20 hover:text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#00a8e1]" />
                Amazon Music
              </button>
            </div>
          </div>

          {/* URL Input */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Playlist Share Link or ID
              </label>
              <button
                type="button"
                onClick={() => setSampleUrl(selectedPlatform)}
                className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1"
              >
                <Sparkles size={11} /> Load Example URL
              </button>
            </div>
            <input
              type="text"
              placeholder={`Paste ${selectedPlatform === 'spotify' ? 'https://open.spotify.com/playlist/...' : selectedPlatform === 'youtube' ? 'https://music.youtube.com/playlist?list=...' : 'https://music.amazon.com/playlists/...'} here`}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
            />
          </div>

          {/* Real-time Sync Option */}
          <div className="bg-black/40 border border-white/5 p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400">
                <RefreshCw size={16} />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Enable Real-Time Cloud Sync</p>
                <p className="text-[11px] text-zinc-400">
                  Automatically check for newly added tracks and mirror changes periodically
                </p>
              </div>
            </div>

            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
              className="w-4 h-4 accent-cyan-400 rounded cursor-pointer"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-xl">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white rounded-xl hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Synchronizing Stream...
                </>
              ) : (
                <>
                  <Check size={14} /> Import & Start Sync
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
