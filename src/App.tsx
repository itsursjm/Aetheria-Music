import React, { useState, useEffect, useCallback } from 'react';
import { Track, Playlist, EqualizerSettings, AppSettings, LyricLine, SpotifySession } from './types/music';
import { INITIAL_TRACKS, INITIAL_PLAYLISTS, EQ_PRESETS } from './services/mockData';
import { globalAudioEngine } from './components/AudioEngine';
import { LyricsService } from './services/lyricsService';
import { PlatformService } from './services/platformService';

// Components
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { PlayerBar } from './components/PlayerBar';
import { LyricsView } from './components/LyricsView';
import { QueueDrawer } from './components/QueueDrawer';
import { MiniPlayer } from './components/MiniPlayer';
import { EqualizerModal } from './components/EqualizerModal';
import { ImportSyncModal } from './components/ImportSyncModal';
import { SettingsModal } from './components/SettingsModal';
import { SpotifyLoginModal } from './components/SpotifyLoginModal';

// Views
import { ExploreView } from './views/ExploreView';
import { SearchView } from './views/SearchView';
import { CloudSyncView } from './views/CloudSyncView';
import { HiFiVaultView } from './views/HiFiVaultView';
import { PlaylistDetailView } from './views/PlaylistDetailView';

export const App: React.FC = () => {
  // Navigation & View state
  const [currentView, setCurrentView] = useState<'explore' | 'search' | 'sync' | 'hifi' | 'playlist'>('explore');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);

  // Music Catalog & Persistent Database
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);

  // Spotify Session State
  const [spotifySession, setSpotifySession] = useState<SpotifySession | null>(null);
  const [isSpotifyModalOpen, setIsSpotifyModalOpen] = useState<boolean>(false);

  // Playback state
  const [currentTrack, setCurrentTrack] = useState<Track | null>(INITIAL_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(INITIAL_TRACKS[0]?.duration || 0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');

  // Queue & History
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS.slice(1));
  const [history, setHistory] = useState<Track[]>([]);

  // Modals & Drawers
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(false);
  const [isQueueOpen, setIsQueueOpen] = useState<boolean>(false);
  const [isEqualizerOpen, setIsEqualizerOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [isMiniPlayer, setIsMiniPlayer] = useState<boolean>(false);

  // Discord & Sync Status
  const [discordConnected, setDiscordConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Audio Equalizer Settings
  const [eqSettings, setEqSettings] = useState<EqualizerSettings>({
    isEnabled: true,
    preset: 'Lossless Hi-Fi Studio',
    preamp: 0,
    bassBoost: 15,
    bands: EQ_PRESETS['Lossless Hi-Fi Studio'].bands,
  });

  // App Settings (Configured to register on Discord as Spotify)
  const [appSettings, setAppSettings] = useState<AppSettings>({
    discord: {
      enabled: true,
      showAlbumArt: true,
      showTimeRemaining: true,
      showButtons: true,
      customClientId: '463097721130188830', // Verified working Spotify Discord Client ID
      registerAsSpotify: true,
      status: 'connected',
    },
    audio: {
      audioQuality: 'lossless_flac',
      gaplessPlayback: true,
      crossfadeSeconds: 2,
      volumeNormalization: true,
      outputDeviceId: 'default',
    },
    sync: {
      autoSyncEnabled: true,
      syncIntervalMinutes: 15,
    },
    apiKeys: {
      spotifyClientId: '',
      spotifyClientSecret: '',
      youtubeApiKey: '',
    },
  });

  // Initial Database & Spotify Session Load
  useEffect(() => {
    if (PlatformService.isElectron()) {
      // Load persistent database
      PlatformService.getDatabaseTracks().then((dbTracks) => {
        if (dbTracks && dbTracks.length > 0) {
          setTracks(dbTracks);
          setQueue(dbTracks.slice(1));
        }
      });

      PlatformService.getDatabasePlaylists().then((dbPlaylists) => {
        if (dbPlaylists && dbPlaylists.length > 0) {
          setPlaylists(dbPlaylists);
        }
      });

      // Load saved Spotify session
      PlatformService.getSpotifySession().then((session) => {
        if (session) {
          setSpotifySession(session);
        }
      });

      // Asynchronously fetch live top charts to populate library with real fresh songs
      PlatformService.fetchLiveTopCharts().then((freshTracks) => {
        if (freshTracks && freshTracks.length > 0) {
          setTracks((prev) => {
            const seen = new Set(prev.map((t) => t.id));
            const added = freshTracks.filter((t) => !seen.has(t.id));
            return [...prev, ...added];
          });
        }
      });
    }
  }, []);

  // Sync Audio Element Events
  useEffect(() => {
    const audio = globalAudioEngine.getAudioElement();

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const handleDurationChange = () => {
      if (audio.duration && !isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
    };

    const handlePause = () => {
      setIsPlaying(false);
    };

    const handleEnded = () => {
      handleNextTrack();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [queue, repeatMode, isShuffle, currentTrack]);

  // Apply Equalizer changes
  useEffect(() => {
    globalAudioEngine.applyEqualizer(eqSettings);
  }, [eqSettings]);

  // Update Discord Presence (Registered as Spotify)
  useEffect(() => {
    if (appSettings.discord.enabled) {
      PlatformService.updateDiscordPresence(currentTrack, isPlaying, currentTime);
    } else {
      PlatformService.clearDiscordPresence();
    }
  }, [currentTrack, isPlaying, appSettings.discord.enabled]);

  // Setup Discord Status Listener
  useEffect(() => {
    if (PlatformService.isElectron()) {
      const unsub = PlatformService.onDiscordStatus((status) => {
        setDiscordConnected(status.connected);
      });
      return () => {
        if (unsub) unsub();
      };
    }
  }, []);

  // Setup Sync Engine Listener
  useEffect(() => {
    if (PlatformService.isElectron()) {
      const unsub = PlatformService.onSyncEvent((event) => {
        if (event.type === 'playlist_synced') {
          const { updatedPlaylist } = event.data;
          setPlaylists((prev) =>
            prev.map((p) => (p.id === updatedPlaylist.id ? updatedPlaylist : p))
          );
        }
      });
      return () => {
        if (unsub) unsub();
      };
    }
  }, []);

  // Fetch Synchronized Lyrics when track changes
  useEffect(() => {
    if (!currentTrack) {
      setLyrics([]);
      return;
    }

    let isMounted = true;
    setLyricsLoading(true);

    LyricsService.fetchLyrics(currentTrack.title, currentTrack.artist, currentTrack.duration)
      .then((lines) => {
        if (isMounted) {
          setLyrics(lines);
          setLyricsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLyricsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [currentTrack?.id]);

  // Playback control functions
  const playTrack = useCallback((track: Track) => {
    setCurrentTrack(track);
    globalAudioEngine.loadTrack(track.streamUrl);
    globalAudioEngine.setVolume(isMuted ? 0 : volume);
    globalAudioEngine
      .play()
      .then(() => setIsPlaying(true))
      .catch((err) => console.warn('Audio play prevented or format loading:', err));
  }, [isMuted, volume]);

  const togglePlay = () => {
    if (!currentTrack) {
      if (tracks.length > 0) playTrack(tracks[0]);
      return;
    }

    if (isPlaying) {
      globalAudioEngine.pause();
      setIsPlaying(false);
    } else {
      globalAudioEngine
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn(err));
    }
  };

  const handleSeek = (seconds: number) => {
    globalAudioEngine.seek(seconds);
    setCurrentTime(seconds);
    if (appSettings.discord.enabled) {
      PlatformService.updateDiscordPresence(currentTrack, isPlaying, seconds);
    }
  };

  const handleNextTrack = useCallback(() => {
    if (repeatMode === 'one' && currentTrack) {
      handleSeek(0);
      globalAudioEngine.play();
      return;
    }

    if (queue.length > 0) {
      let nextTrack: Track;
      let updatedQueue = [...queue];

      if (isShuffle) {
        const randomIndex = Math.floor(Math.random() * updatedQueue.length);
        nextTrack = updatedQueue[randomIndex];
        updatedQueue.splice(randomIndex, 1);
      } else {
        nextTrack = updatedQueue.shift()!;
      }

      if (currentTrack) {
        setHistory((prev) => [currentTrack, ...prev]);
      }
      setQueue(updatedQueue);
      playTrack(nextTrack);
    } else if (repeatMode === 'all' && history.length > 0) {
      const allTracks = [...history.reverse(), currentTrack!].filter(Boolean);
      const first = allTracks.shift();
      if (first) {
        setQueue(allTracks);
        playTrack(first);
      }
    } else {
      setIsPlaying(false);
    }
  }, [queue, repeatMode, currentTrack, isShuffle, history, playTrack]);

  const handlePrevTrack = () => {
    if (currentTime > 3) {
      handleSeek(0);
      return;
    }

    if (history.length > 0) {
      const prevTrack = history[0];
      setHistory((prev) => prev.slice(1));
      if (currentTrack) {
        setQueue((prev) => [currentTrack, ...prev]);
      }
      playTrack(prevTrack);
    } else {
      handleSeek(0);
    }
  };

  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    setIsMuted(false);
    globalAudioEngine.setVolume(vol);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      globalAudioEngine.setVolume(volume);
    } else {
      setIsMuted(true);
      globalAudioEngine.setVolume(0);
    }
  };

  const handleCycleRepeat = () => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  const handleAddToQueue = (track: Track) => {
    setQueue((prev) => [...prev, track]);
  };

  const handlePlayAll = (playlistTracks: Track[]) => {
    if (playlistTracks.length === 0) return;
    const [first, ...rest] = playlistTracks;
    playTrack(first);
    setQueue(rest);
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(duration, currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handleVolumeChange(Math.min(1, volume + 0.05));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleVolumeChange(Math.max(0, volume - 0.05));
      } else if (e.ctrlKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCurrentView('search');
      } else if (e.ctrlKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsEqualizerOpen((prev) => !prev);
      } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setIsLyricsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime, duration, volume, isPlaying, currentTrack]);

  // Local Folder Scan
  const handleScanLocalFolder = async () => {
    try {
      const { path: folderPath, tracks: scanned } = await PlatformService.pickAndScanFolder();
      if (scanned && scanned.length > 0) {
        setTracks((prev) => [...scanned, ...prev]);
        const newLocalPlaylist: Playlist = {
          id: `local_folder_${Date.now()}`,
          platform: 'local',
          title: folderPath ? `Local: ${folderPath.split(/[\\/]/).pop()}` : 'Local FLAC Vault',
          description: `Imported from ${folderPath}`,
          coverUrl: scanned[0]?.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
          owner: 'Local Storage',
          trackCount: scanned.length,
          tracks: scanned,
          autoSync: false,
          syncStatus: 'active',
        };
        await PlatformService.savePlaylist(newLocalPlaylist);
        setPlaylists((prev) => [newLocalPlaylist, ...prev]);
        setSelectedPlaylist(newLocalPlaylist);
        setCurrentView('playlist');
      }
    } catch (e) {
      console.error('Scan folder error:', e);
    }
  };

  const handleRefreshAllSync = async () => {
    setIsSyncing(true);
    try {
      await PlatformService.syncAllPlaylists();
      // Reload playlists from database
      const fresh = await PlatformService.getDatabasePlaylists();
      if (fresh && fresh.length > 0) setPlaylists(fresh);
    } catch (e) {
      console.error(e);
    } finally {
      setTimeout(() => setIsSyncing(false), 1200);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#07070c] text-white overflow-hidden font-sans select-none">
      {/* Windows Frameless Title Bar with Spotify Status */}
      <TitleBar
        discordConnected={discordConnected}
        isSyncing={isSyncing}
        spotifySession={spotifySession}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSync={() => setCurrentView('sync')}
        onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
        onSearchFocus={() => setCurrentView('search')}
      />

      {/* Main Body Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar
          currentView={currentView}
          onSelectView={(v) => setCurrentView(v as any)}
          playlists={playlists}
          onSelectPlaylist={(pl) => {
            setSelectedPlaylist(pl);
            setCurrentView('playlist');
          }}
          selectedPlaylistId={selectedPlaylist?.id || null}
          spotifySession={spotifySession}
          onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
          onOpenImport={() => setIsImportOpen(true)}
          onOpenEqualizer={() => setIsEqualizerOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onScanLocalFolder={handleScanLocalFolder}
        />

        {/* View Content Area */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-b from-zinc-950/40 via-zinc-950/70 to-black/90 relative scrollbar-custom">
          {/* Main views */}
          {currentView === 'explore' && (
            <ExploreView
              tracks={tracks}
              playlists={playlists}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onSelectPlaylist={(pl) => {
                setSelectedPlaylist(pl);
                setCurrentView('playlist');
              }}
              onOpenImport={() => setIsImportOpen(true)}
            />
          )}

          {currentView === 'search' && (
            <SearchView
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onAddToQueue={handleAddToQueue}
            />
          )}

          {currentView === 'sync' && (
            <CloudSyncView
              playlists={playlists}
              onSelectPlaylist={(pl) => {
                setSelectedPlaylist(pl);
                setCurrentView('playlist');
              }}
              onOpenImport={() => setIsImportOpen(true)}
              onRefreshAllSync={handleRefreshAllSync}
              isSyncing={isSyncing}
            />
          )}

          {currentView === 'hifi' && (
            <HiFiVaultView
              tracks={tracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onAddToQueue={handleAddToQueue}
              onScanFolder={handleScanLocalFolder}
            />
          )}

          {currentView === 'playlist' && selectedPlaylist && (
            <PlaylistDetailView
              playlist={selectedPlaylist}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onPlayAll={handlePlayAll}
              onAddToQueue={handleAddToQueue}
              onRefreshSync={handleRefreshAllSync}
            />
          )}
        </main>

        {/* Synchronized Karaoke Lyrics Overlay Side Panel */}
        {isLyricsOpen && (
          <div className="w-80 md:w-96 border-l border-white/10 bg-zinc-950/95 p-4 z-30 flex flex-col animate-slideLeft">
            <LyricsView
              track={currentTrack}
              lyrics={lyrics}
              currentTime={currentTime}
              onSeek={handleSeek}
              isLoading={lyricsLoading}
            />
          </div>
        )}

        {/* Up Next Play Queue Drawer */}
        <QueueDrawer
          isOpen={isQueueOpen}
          onClose={() => setIsQueueOpen(false)}
          currentTrack={currentTrack}
          queue={queue}
          onPlayTrack={playTrack}
          onRemoveFromQueue={(idx) => setQueue((prev) => prev.filter((_, i) => i !== idx))}
          onMoveQueueItem={(from, to) => {
            const copy = [...queue];
            const [item] = copy.splice(from, 1);
            copy.splice(to, 0, item);
            setQueue(copy);
          }}
          onClearQueue={() => setQueue([])}
        />
      </div>

      {/* Bottom Hi-Fi Persistent Player Bar */}
      <PlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isShuffle={isShuffle}
        repeatMode={repeatMode}
        isLyricsOpen={isLyricsOpen}
        isQueueOpen={isQueueOpen}
        onTogglePlay={togglePlay}
        onSeek={handleSeek}
        onNext={handleNextTrack}
        onPrev={handlePrevTrack}
        onToggleShuffle={() => setIsShuffle((prev) => !prev)}
        onCycleRepeat={handleCycleRepeat}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleLyrics={() => setIsLyricsOpen((prev) => !prev)}
        onToggleQueue={() => setIsQueueOpen((prev) => !prev)}
        onOpenEqualizer={() => setIsEqualizerOpen(true)}
        onOpenMiniPlayer={() => setIsMiniPlayer(true)}
      />

      {/* Mini Player Popup */}
      {isMiniPlayer && (
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          onTogglePlay={togglePlay}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          onExpand={() => setIsMiniPlayer(false)}
          currentTime={currentTime}
        />
      )}

      {/* 10-Band Graphic Equalizer Modal */}
      <EqualizerModal
        isOpen={isEqualizerOpen}
        onClose={() => setIsEqualizerOpen(false)}
        settings={eqSettings}
        onChange={setEqSettings}
      />

      {/* Import & Sync Playlist Modal */}
      <ImportSyncModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportSuccess={async (newPlaylist) => {
          await PlatformService.savePlaylist(newPlaylist);
          setPlaylists((prev) => [newPlaylist, ...prev]);
          setSelectedPlaylist(newPlaylist);
          setCurrentView('playlist');
        }}
      />

      {/* Spotify Login & Account Modal */}
      <SpotifyLoginModal
        isOpen={isSpotifyModalOpen}
        onClose={() => setIsSpotifyModalOpen(false)}
        session={spotifySession}
        onSessionChange={(s) => setSpotifySession(s)}
        onPlaylistsImported={(pls) => {
          setPlaylists((prev) => [...pls, ...prev]);
        }}
      />

      {/* Settings & Discord RPC Configuration Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={appSettings}
        onChange={setAppSettings}
        spotifySession={spotifySession}
        onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
      />
    </div>
  );
};
