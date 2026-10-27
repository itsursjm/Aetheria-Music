import React, { useState, useEffect, useCallback } from 'react';
import { Track, Playlist, EqualizerSettings, AppSettings, LyricLine, SpotifySession } from './types/music';
import { INITIAL_TRACKS, INITIAL_PLAYLISTS, EQ_PRESETS } from './services/mockData';
import { globalAudioEngine } from './components/AudioEngine';
import { LyricsService } from './services/lyricsService';
import { PlatformService } from './services/platformService';

// Resso Android App Components
import { RessoAndroidFrame } from './components/RessoAndroidFrame';
import { RessoVibesPlayer } from './components/RessoVibesPlayer';
import { RessoNavBar } from './components/RessoNavBar';
import { RessoExploreView } from './components/RessoExploreView';
import { RessoMeView } from './components/RessoMeView';
import { PlaylistDetailView } from './views/PlaylistDetailView';

// Modals
import { EqualizerModal } from './components/EqualizerModal';
import { SettingsModal } from './components/SettingsModal';
import { SpotifyLoginModal } from './components/SpotifyLoginModal';
import { ArrowLeft } from 'lucide-react';

export const App: React.FC = () => {
  // Navigation & Resso Android Tabs: 'vibes' (For You player), 'explore', 'me', 'playlist'
  const [activeTab, setActiveTab] = useState<'vibes' | 'explore' | 'me' | 'playlist'>('vibes');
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
  const [duration, setDuration] = useState<number>(INITIAL_TRACKS[0]?.duration || 200);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');

  // Queue & History
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS.slice(1));
  const [history, setHistory] = useState<Track[]>([]);

  // Synchronized Karaoke Lyrics
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState<boolean>(false);

  // Modals
  const [isEqualizerOpen, setIsEqualizerOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Discord & Cloud Status
  const [discordConnected, setDiscordConnected] = useState<boolean>(true);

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

  // Initialize Catalog and Database on boot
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

  // Update Discord Presence (Desktop & 24/7 Cloud)
  useEffect(() => {
    if (appSettings.discord.enabled) {
      PlatformService.updateDiscordPresence(currentTrack, isPlaying, currentTime);
    } else {
      PlatformService.clearDiscordPresence();
    }
  }, [currentTrack, isPlaying, appSettings.discord.enabled]);

  // Fetch Synchronized Karaoke Lyrics when track changes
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
  const playTrack = useCallback(
    (track: Track) => {
      setCurrentTrack(track);
      globalAudioEngine.loadTrack(track.streamUrl);
      globalAudioEngine.setVolume(isMuted ? 0 : volume);
      globalAudioEngine
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn('Audio play notice:', err));
    },
    [isMuted, volume]
  );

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
      // Loop around tracks in catalog for seamless infinite play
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

  const handleToggleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  const handleToggleShuffle = () => {
    setIsShuffle(!isShuffle);
  };

  const handleSelectPlaylist = (playlist: Playlist) => {
    setSelectedPlaylist(playlist);
    setActiveTab('playlist');
  };

  const handlePlayAll = (playlistTracks: Track[]) => {
    if (playlistTracks.length > 0) {
      playTrack(playlistTracks[0]);
      setQueue(playlistTracks.slice(1));
    }
  };

  return (
    <RessoAndroidFrame>
      {/* View Router */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* TAB 1: Resso Full-Screen Vibes Player (TikTok-style Vertical Swipe) */}
        {activeTab === 'vibes' && (
          <RessoVibesPlayer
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
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {/* TAB 2: Resso Explore & Discover Tab */}
        {activeTab === 'explore' && (
          <RessoExploreView
            tracks={tracks}
            playlists={playlists}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayTrack={(t) => {
              playTrack(t);
              setActiveTab('vibes');
            }}
            onSelectPlaylist={handleSelectPlaylist}
          />
        )}

        {/* TAB 3: Resso Me (Profile, Playlists, Spotify, Settings) */}
        {activeTab === 'me' && (
          <RessoMeView
            playlists={playlists}
            spotifySession={spotifySession}
            appSettings={appSettings}
            eqSettings={eqSettings}
            onSelectPlaylist={handleSelectPlaylist}
            onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
            onOpenEqualizer={() => setIsEqualizerOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {/* SUBVIEW: Playlist Detail View */}
        {activeTab === 'playlist' && selectedPlaylist && (
          <div className="w-full h-full overflow-y-auto no-scrollbar bg-zinc-950 p-4 space-y-4">
            <button
              onClick={() => setActiveTab('explore')}
              className="flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white mb-2"
            >
              <ArrowLeft size={16} />
              <span>Back</span>
            </button>
            <PlaylistDetailView
              playlist={selectedPlaylist}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={(t) => {
                playTrack(t);
                setActiveTab('vibes');
              }}
              onPlayAll={(trks) => {
                handlePlayAll(trks);
                setActiveTab('vibes');
              }}
              onAddToQueue={(t) => setQueue((prev) => [...prev, t])}
              onRefreshSync={() => {}}
            />
          </div>
        )}
      </div>

      {/* Resso Android Bottom Navigation Bar */}
      <RessoNavBar
        currentTab={activeTab === 'playlist' ? 'explore' : activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onTogglePlay={togglePlay}
        onNext={handleNextTrack}
      />

      {/* Spotify OAuth Modal */}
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

      {/* 10-Band Graphic Equalizer Modal */}
      <EqualizerModal
        isOpen={isEqualizerOpen}
        onClose={() => setIsEqualizerOpen(false)}
        settings={eqSettings}
        onChange={setEqSettings}
      />

      {/* 24/7 Discord & App Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={appSettings}
        onChange={setAppSettings}
        spotifySession={spotifySession}
        onOpenSpotifyLogin={() => setIsSpotifyModalOpen(true)}
      />
    </RessoAndroidFrame>
  );
};
