import React, { useState, useEffect, useCallback } from 'react';
import { Track, Playlist, EqualizerSettings, AppSettings, LyricLine, SpotifySession } from './types/music';
import { INITIAL_TRACKS, INITIAL_PLAYLISTS, EQ_PRESETS } from './services/mockData';
import { globalAudioEngine } from './components/AudioEngine';
import { LyricsService } from './services/lyricsService';
import { PlatformService } from './services/platformService';

// Desktop Components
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
import { VibesCinemaView } from './views/VibesCinemaView';
import { RessoHomeSnapshot } from './views/RessoHomeSnapshot';
import { SearchView } from './views/SearchView';
import { CloudSyncView } from './views/CloudSyncView';
import { HiFiVaultView } from './views/HiFiVaultView';
import { PlaylistDetailView } from './views/PlaylistDetailView';

export const getSingerName = (track: Track): string => {
  if (track.title.includes(' - ')) {
    const parts = track.title.split(' - ').map((s) => s.trim());
    if (parts[0] && parts[0].length >= 2 && !/^(track|audio|vol|cd|disk)/i.test(parts[0])) {
      return parts[0].replace(/\s*(?:ft\.|feat\.|with).*$/i, '').trim();
    }
  }

  if (track.artist && track.artist.trim()) {
    let a = track.artist.trim();
    a = a.split(/\s*(?:ft\.|feat\.|with|,|&)\s*/i)[0].trim();
    if (a.startsWith('@')) a = a.slice(1);
    return a || track.artist;
  }

  return 'Popular';
};

export const App: React.FC = () => {
  // Navigation: 'explore' | 'vibes' | 'search' | 'sync' | 'hifi' | 'playlist'
  const [currentView, setCurrentView] = useState<'explore' | 'vibes' | 'search' | 'sync' | 'hifi' | 'playlist'>('explore');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);

  // Music Catalog & Persistent Database
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(INITIAL_PLAYLISTS);

  // Spotify Session State
  const [spotifySession, setSpotifySession] = useState<SpotifySession | null>(null);
  const [isSpotifyModalOpen, setIsSpotifyModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Playback state
  const [currentTrack, setCurrentTrack] = useState<Track | null>(INITIAL_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(INITIAL_TRACKS[0]?.duration || 200);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');

  // Queue & History
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS.slice(1));
  const [history, setHistory] = useState<Track[]>([]);
  const [queueContextTitle, setQueueContextTitle] = useState<string>('Up Next');

  // Modals & Panels
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(false);
  const [isQueueOpen, setIsQueueOpen] = useState<boolean>(false);
  const [isEqualizerOpen, setIsEqualizerOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [isMiniPlayer, setIsMiniPlayer] = useState<boolean>(false);

  // Discord & Cloud Status
  const [discordConnected, setDiscordConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Audio Equalizer Settings
  const [eqSettings, setEqSettings] = useState<EqualizerSettings>({
    isEnabled: true,
    preset: 'Lossless Hi-Fi Studio',
    preamp: 0,
    bassBoost: 16,
    bands: EQ_PRESETS['Lossless Hi-Fi Studio'].bands,
  });

  // App Settings
  const [appSettings, setAppSettings] = useState<AppSettings>({
    discord: {
      enabled: true,
      showAlbumArt: true,
      showTimeRemaining: true,
      showButtons: true,
      customClientId: '463097721130188830',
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
    },
  });

  // Load database on boot
  useEffect(() => {
    PlatformService.getDatabaseTracks().then((loaded) => {
      if (loaded && loaded.length > 0) setTracks(loaded);
    });

    PlatformService.getDatabasePlaylists().then((loaded) => {
      if (loaded && loaded.length > 0) setPlaylists(loaded);
    });

    PlatformService.getSpotifySession().then((session) => {
      if (session) setSpotifySession(session);
    });
  }, []);

  // Audio Engine Lifecycle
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

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => handleNextTrack();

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

  // Apply Equalizer
  useEffect(() => {
    globalAudioEngine.applyEqualizer(eqSettings);
  }, [eqSettings]);

  // Update Discord Presence
  useEffect(() => {
    if (appSettings.discord.enabled) {
      PlatformService.updateDiscordPresence(currentTrack, isPlaying, currentTime);
    } else {
      PlatformService.clearDiscordPresence();
    }
  }, [currentTrack, isPlaying, appSettings.discord.enabled]);

  // Discord status listener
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

  // Sync engine listener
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

  // Fetch Synchronized Karaoke Lyrics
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

  // Playback functions
  const playTrack = useCallback(
    async (track: Track, contextTracks?: Track[], contextTitle?: string) => {
      setCurrentTrack(track);
      globalAudioEngine.loadTrack(track.streamUrl);
      globalAudioEngine.setVolume(isMuted ? 0 : volume);
      globalAudioEngine
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn('Audio play notice:', err));

      if (contextTracks && contextTracks.length > 0) {
        // 1. Played from a Playlist or Collection Context
        const currentIndex = contextTracks.findIndex(
          (t) =>
            t.id === track.id ||
            (t.title.toLowerCase() === track.title.toLowerCase() &&
              t.artist.toLowerCase() === track.artist.toLowerCase())
        );
        const upNext =
          currentIndex >= 0
            ? contextTracks.slice(currentIndex + 1)
            : contextTracks.filter((t) => t.id !== track.id);
        const finalQueue = isShuffle ? [...upNext].sort(() => Math.random() - 0.5) : upNext;
        setQueue(finalQueue);
        setQueueContextTitle(contextTitle || 'From Playlist');
      } else {
        // 2. Standalone song played: Up next MUST be related to the singer of the current track!
        const singer = getSingerName(track);
        setQueueContextTitle(`More by ${singer}`);

        // A. Immediately find any matching tracks by singer in our local library
        const localMatches = tracks.filter(
          (t) =>
            t.id !== track.id &&
            (t.artist.toLowerCase().includes(singer.toLowerCase()) ||
              t.title.toLowerCase().includes(singer.toLowerCase()) ||
              singer.toLowerCase().includes(t.artist.toLowerCase()))
        );

        if (localMatches.length > 0) {
          setQueue(isShuffle ? [...localMatches].sort(() => Math.random() - 0.5) : localMatches);
        }

        // B. Asynchronously search catalog/platform for more tracks by this singer
        try {
          const liveResults = await PlatformService.searchTracks(singer);
          const filteredLive = liveResults.filter(
            (t) =>
              t.id !== track.id &&
              t.title.toLowerCase() !== track.title.toLowerCase()
          );

          const seen = new Set<string>([track.title.toLowerCase()]);
          const combined: Track[] = [];

          for (const item of [...localMatches, ...filteredLive]) {
            const key = `${item.title.toLowerCase()}_${item.artist.toLowerCase()}`;
            if (!seen.has(key)) {
              seen.add(key);
              combined.push(item);
            }
          }

          // If singer has few tracks, supplement with other catalog tracks
          if (combined.length < 5) {
            for (const item of tracks) {
              const key = `${item.title.toLowerCase()}_${item.artist.toLowerCase()}`;
              if (!seen.has(key) && item.id !== track.id) {
                seen.add(key);
                combined.push(item);
              }
              if (combined.length >= 10) break;
            }
          }

          const finalQueue = isShuffle ? [...combined].sort(() => Math.random() - 0.5) : combined;
          setQueue(finalQueue);
        } catch (e) {
          console.warn('[Queue] Singer auto-populate notice:', e);
        }
      }
    },
    [isMuted, volume, isShuffle, tracks]
  );

  const handleShuffleQueue = useCallback(() => {
    setQueue((prev) => {
      if (prev.length <= 1) return prev;
      return [...prev].sort(() => Math.random() - 0.5);
    });
  }, []);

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
    } else if (tracks.length > 0) {
      const currentIndex = tracks.findIndex((t) => t.id === currentTrack?.id);
      const nextIndex = (currentIndex + 1) % tracks.length;
      playTrack(tracks[nextIndex]);
    }
  }, [queue, repeatMode, currentTrack, isShuffle, history, tracks, playTrack]);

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
      const currentIndex = tracks.findIndex((t) => t.id === currentTrack?.id);
      const prevIndex = (currentIndex - 1 + tracks.length) % tracks.length;
      playTrack(tracks[prevIndex]);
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

  const handleToggleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  const handleToggleShuffle = () => {
    const next = !isShuffle;
    setIsShuffle(next);
    if (next && queue.length > 1) {
      handleShuffleQueue();
    }
  };

  const handleSelectPlaylist = (playlist: Playlist) => {
    setSelectedPlaylist(playlist);
    setCurrentView('playlist');
  };

  const handlePlayAll = (playlistTracks: Track[], title?: string) => {
    if (playlistTracks.length > 0) {
      playTrack(playlistTracks[0], playlistTracks, title ? `Playlist: ${title}` : 'From Playlist');
    }
  };

  const handleAddToQueue = (track: Track) => {
    setQueue((prev) => [...prev, track]);
  };

  const handleRefreshAllSync = async () => {
    setIsSyncing(true);
    try {
      await PlatformService.syncAllPlaylists();
      const updated = await PlatformService.getDatabasePlaylists();
      setPlaylists(updated);
    } catch (e) {
      console.warn('Sync notice:', e);
    } finally {
      setTimeout(() => setIsSyncing(false), 1000);
    }
  };

  const handleScanLocalFolder = async () => {
    const { path: folderPath, tracks: scanned } = await PlatformService.pickAndScanFolder();
    if (scanned.length > 0) {
      const newPlaylist: Playlist = {
        id: `local_folder_${Date.now()}`,
        platform: 'custom',
        title: folderPath ? folderPath.split('\\').pop() || 'Local Folder' : 'Local Music',
        description: `Imported from ${folderPath} • High-Res Lossless Audio`,
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600',
        owner: 'Local Storage',
        trackCount: scanned.length,
        tracks: scanned,
        autoSync: false,
        syncedAt: new Date().toISOString(),
        syncStatus: 'synced',
      };
      await PlatformService.savePlaylist(newPlaylist);
      setPlaylists((prev) => [newPlaylist, ...prev]);
      handlePlayAll(scanned);
    }
  };

  // Keyboard navigation for desktop ergonomics
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handlePrevTrack();
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleNextTrack();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(Math.min(duration, currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      } else if (e.key === 'v' || e.key === 'V') {
        setCurrentView((prev) => (prev === 'vibes' ? 'explore' : 'vibes'));
      } else if (e.key === 'l' || e.key === 'L') {
        setIsLyricsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentTime, duration, isPlaying, currentTrack]);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#07070c] text-white overflow-hidden font-sans select-none">
      {/* 1. Native Windows Frameless Title Bar */}
      <TitleBar
        discordConnected={discordConnected}
        isSyncing={isSyncing}
        spotifySession={spotifySession}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSync={() => setCurrentView('sync')}
        onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
        onSearchFocus={() => setCurrentView('search')}
        onPlayTrack={playTrack}
        onAddToQueue={handleAddToQueue}
        onNavigateSearch={(q) => {
          setSearchQuery(q);
          setCurrentView('search');
        }}
      />

      {/* 2. Main Desktop Layout (Collapsible Sidebar + Expansive Content View) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Modern Desktop Sidebar */}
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

        {/* View Content Area (Full Desktop Workspace) */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-b from-zinc-950/40 via-zinc-950/70 to-black/95 relative scrollbar-custom">
          {/* VIEW 1: Vibes Cinema (Resso Immersive Concept Optimized for Desktop) */}
          {currentView === 'vibes' && (
            <VibesCinemaView
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              lyrics={lyrics}
              lyricsLoading={lyricsLoading}
              spotifySession={spotifySession}
              discordConnected={discordConnected}
              repeatMode={repeatMode}
              isShuffle={isShuffle}
              onTogglePlay={togglePlay}
              onSeek={handleSeek}
              onNext={handleNextTrack}
              onPrev={handlePrevTrack}
              onToggleRepeat={handleToggleRepeat}
              onToggleShuffle={handleToggleShuffle}
              onOpenEqualizer={() => setIsEqualizerOpen(true)}
              onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
            />
          )}

          {/* VIEW 2: Resso Home Snapshot */}
          {currentView === 'explore' && (
            <RessoHomeSnapshot
              tracks={tracks}
              playlists={playlists}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onSelectPlaylist={(pl) => {
                setSelectedPlaylist(pl);
                setCurrentView('playlist');
              }}
              onOpenVibesCinema={() => setCurrentView('vibes')}
              onOpenImport={() => setIsImportOpen(true)}
              onAddToQueue={handleAddToQueue}
            />
          )}

          {/* VIEW 3: Worldwide Search */}
          {currentView === 'search' && (
            <SearchView
              initialQuery={searchQuery}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onAddToQueue={handleAddToQueue}
            />
          )}

          {/* VIEW 4: Cloud Sync Center */}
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

          {/* VIEW 5: Hi-Fi FLAC Vault */}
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

          {/* VIEW 6: Playlist Detail View */}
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

        {/* Synchronized Karaoke Lyrics Side Panel (Overlay when browsing other views) */}
        {isLyricsOpen && currentView !== 'vibes' && (
          <LyricsView
            currentTrack={currentTrack}
            currentTime={currentTime}
            lyrics={lyrics}
            isLoading={lyricsLoading}
            onClose={() => setIsLyricsOpen(false)}
            onSeek={handleSeek}
          />
        )}

        {/* Queue Drawer */}
        <QueueDrawer
          isOpen={isQueueOpen}
          onClose={() => setIsQueueOpen(false)}
          queue={queue}
          currentTrack={currentTrack}
          onPlayTrack={(track) => playTrack(track)}
          onRemoveFromQueue={(idx) => setQueue((prev) => prev.filter((_, i) => i !== idx))}
          onMoveQueueItem={(from, to) => {
            setQueue((prev) => {
              const copy = [...prev];
              const [moved] = copy.splice(from, 1);
              copy.splice(to, 0, moved);
              return copy;
            });
          }}
          onClearQueue={() => setQueue([])}
          onShuffleQueue={handleShuffleQueue}
          contextTitle={queueContextTitle}
        />
      </div>

      {/* 3. Persistent Desktop Player Dock */}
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
        isVibesOpen={currentView === 'vibes'}
        onTogglePlay={togglePlay}
        onSeek={handleSeek}
        onNext={handleNextTrack}
        onPrev={handlePrevTrack}
        onToggleShuffle={handleToggleShuffle}
        onCycleRepeat={handleToggleRepeat}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleLyrics={() => setIsLyricsOpen(!isLyricsOpen)}
        onToggleQueue={() => setIsQueueOpen(!isQueueOpen)}
        onToggleVibes={() => setCurrentView((prev) => (prev === 'vibes' ? 'explore' : 'vibes'))}
        onOpenEqualizer={() => setIsEqualizerOpen(true)}
        onOpenMiniPlayer={() => setIsMiniPlayer(true)}
      />

      {/* Mini Player Window Mode */}
      {isMiniPlayer && currentTrack && (
        <MiniPlayer
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          onTogglePlay={togglePlay}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          onSeek={handleSeek}
          onRestore={() => setIsMiniPlayer(false)}
        />
      )}

      {/* 4. Modals */}
      <SpotifyLoginModal
        isOpen={isSpotifyModalOpen}
        onClose={() => setIsSpotifyModalOpen(false)}
        session={spotifySession}
        onSessionChange={setSpotifySession}
        onPlaylistsImported={(newPlaylists) => {
          setPlaylists(newPlaylists);
          if (newPlaylists[0]?.tracks[0]) {
            playTrack(newPlaylists[0].tracks[0]);
          }
        }}
      />

      <EqualizerModal
        isOpen={isEqualizerOpen}
        onClose={() => setIsEqualizerOpen(false)}
        settings={eqSettings}
        onChange={setEqSettings}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={appSettings}
        onChange={setAppSettings}
        spotifySession={spotifySession}
        onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
      />

      <ImportSyncModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImportSuccess={(newPlaylist) => {
          setPlaylists((prev) => [newPlaylist, ...prev]);
          handlePlayAll(newPlaylist.tracks);
        }}
      />
    </div>
  );
};
