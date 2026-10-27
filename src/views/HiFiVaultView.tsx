import React from 'react';
import { Track } from '../types/music';
import { Disc3, FolderOpen, Play, Plus, Sparkles, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

interface HiFiVaultViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onScanFolder: () => void;
}

export const HiFiVaultView: React.FC<HiFiVaultViewProps> = ({
  tracks,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onAddToQueue,
  onScanFolder,
}) => {
  const flacTracks = tracks.filter((t) => t.isFlac);

  return (
    <div className="p-8 space-y-8 select-none text-white max-w-5xl">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-r from-purple-950/40 via-zinc-900/40 to-black/70 p-7 backdrop-blur-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <ShieldCheck size={12} /> Audiophile Pure Master
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                24-bit / 192kHz Direct Output
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Lossless FLAC & Hi-Res Vault
            </h1>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Experience bit-perfect playback with zero compression artifacts. Aetheria decodes FLAC, WAV, and high-resolution master streams with dynamic 10-band equalization and real-time FFT spectrum visualizer.
            </p>
          </div>

          <button
            onClick={onScanFolder}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-purple-500/30 hover:scale-105 transition-all shrink-0"
          >
            <FolderOpen size={16} /> Scan Local Music Folder
          </button>
        </div>
      </div>

      {/* Stats Counter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5">
          <p className="text-[11px] text-zinc-400 uppercase font-mono">Lossless Tracks</p>
          <p className="text-2xl font-bold text-white mt-1">{flacTracks.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5">
          <p className="text-[11px] text-zinc-400 uppercase font-mono">Max Sample Rate</p>
          <p className="text-2xl font-bold text-cyan-400 mt-1">192 kHz</p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5">
          <p className="text-[11px] text-zinc-400 uppercase font-mono">Max Bit Depth</p>
          <p className="text-2xl font-bold text-purple-400 mt-1">24-Bit Studio</p>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5">
          <p className="text-[11px] text-zinc-400 uppercase font-mono">Audio Engine</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">WebAudio Hi-Fi</p>
        </div>
      </div>

      {/* FLAC Tracks Table */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-white">Lossless Library Catalog</h2>

        <div className="space-y-2">
          {flacTracks.map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;

            return (
              <div
                key={track.id}
                className={`group flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                  isCurrent
                    ? 'bg-purple-950/30 border-purple-500/40 shadow-lg'
                    : 'bg-zinc-900/40 border-white/5 hover:bg-white/10 hover:border-white/15'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <span className="text-xs font-mono text-zinc-500 w-5 text-center">{idx + 1}</span>

                  <div
                    onClick={() => onPlayTrack(track)}
                    className="relative shrink-0 cursor-pointer"
                  >
                    <img
                      src={track.coverUrl}
                      alt={track.title}
                      className="w-12 h-12 rounded-xl object-cover shadow"
                    />
                    <div
                      className={`absolute inset-0 rounded-xl bg-black/40 flex items-center justify-center transition-opacity ${
                        isCurrent && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Play size={16} fill="white" className="text-white" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      onClick={() => onPlayTrack(track)}
                      className="text-xs font-semibold text-white truncate cursor-pointer group-hover:text-cyan-400 transition-colors"
                    >
                      {track.title}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">{track.artist}</p>
                    <p className="text-[10px] text-zinc-500 truncate mt-0.5">{track.album}</p>
                  </div>
                </div>

                {/* Audiophile Specs */}
                <div className="flex items-center gap-6">
                  <div className="text-right hidden sm:block">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {track.audioQuality}
                    </span>
                    <p className="text-[10px] text-zinc-500 font-mono mt-1">
                      {track.bitDepth ? `${track.bitDepth}-bit` : '24-bit'} /{' '}
                      {track.sampleRate ? `${track.sampleRate / 1000}kHz` : '96kHz'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAddToQueue(track)}
                      className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                      title="Add to Queue"
                    >
                      <Plus size={16} />
                    </button>

                    <button
                      onClick={() => onPlayTrack(track)}
                      className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold hover:shadow-md transition-all"
                    >
                      Play
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
