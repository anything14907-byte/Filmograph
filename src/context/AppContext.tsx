import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Hls from 'hls.js';
import {
  Channel,
  FeedTab,
  QualityPreset,
  SponsorSegment,
  UserPreferences,
  Video,
  VideoCategory,
} from '../types/video';
import { DEFAULT_PREFERENCES, storageService } from '../services/storageService';

interface PlaybackState {
  activeVideo: Video | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  quality: QualityPreset;
  availableHlsHeights: number[];
  error: string | null;
}

interface AppContextValue {
  videos: Video[];
  channels: Channel[];
  subscriptions: string[];
  watchLater: string[];
  preferences: UserPreferences;
  isLoading: boolean;
  storageMode: 'indexeddb' | 'cloud';

  // Feed & search UI state
  activeFeedTab: FeedTab;
  setActiveFeedTab: (tab: FeedTab) => void;
  selectedTopic: VideoCategory | 'All';
  setSelectedTopic: (topic: VideoCategory | 'All') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isUploadModalOpen: boolean;
  setIsUploadModalOpen: (open: boolean) => void;
  isShortcutModalOpen: boolean;
  setIsShortcutModalOpen: (open: boolean) => void;

  // Preferences mutators
  toggleTheme: () => void;
  toggleFocusMode: () => void;
  toggleAutoSkip: () => void;
  toggleCaptions: () => void;
  toggleSidebar: () => void;

  // Data mutators
  refreshData: () => Promise<void>;
  toggleSubscribe: (channelId: string) => Promise<void>;
  toggleWatchLater: (videoId: string) => Promise<void>;
  reactToVideo: (videoId: string, reaction: 'like' | 'dislike') => Promise<void>;
  voteHelpfulnessTag: (videoId: string, tagLabel: string) => Promise<void>;
  addSponsorSegment: (videoId: string, segment: SponsorSegment) => Promise<void>;
  incrementVideoView: (videoId: string) => Promise<void>;
  saveUploadedVideo: (
    video: Video,
    videoBlob?: Blob,
    thumbnailBlob?: Blob
  ) => Promise<Video>;
  resetDemoLibrary: () => Promise<void>;

  // Persistent Global Media Engine
  playback: PlaybackState;
  attachMediaHost: (host: HTMLElement | null) => void;
  loadVideo: (video: Video, autoPlay?: boolean) => void;
  closeMiniPlayer: () => void;
  togglePlay: () => void;
  seekTo: (seconds: number) => void;
  seekBy: (delta: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  setQuality: (quality: QualityPreset) => void;
  toggleNativePiP: () => Promise<void>;
  lastSkippedNotice: { label: string; from: number; to: number } | null;
  dismissSkipNotice: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [subscriptions, setSubscriptions] = useState<string[]>([]);
  const [watchLater, setWatchLater] = useState<string[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);

  const [activeFeedTab, setActiveFeedTab] = useState<FeedTab>('all');
  const [selectedTopic, setSelectedTopic] = useState<VideoCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Persistent HTMLVideoElement + hls.js instance for seamless Watch <-> MiniPlayer docking
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const loadedVideoIdRef = useRef<string | null>(null);
  const lastAutoSkippedIdRef = useRef<string | null>(null);

  const [playback, setPlayback] = useState<PlaybackState>({
    activeVideo: null,
    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 0,
    volume: 0.9,
    muted: false,
    playbackRate: 1,
    quality: 'Auto',
    availableHlsHeights: [],
    error: null,
  });

  const [lastSkippedNotice, setLastSkippedNotice] = useState<{
    label: string;
    from: number;
    to: number;
  } | null>(null);

  // Initialize single persistent <video> element once
  if (!videoElRef.current && typeof document !== 'undefined') {
    const el = document.createElement('video');
    el.playsInline = true;
    el.preload = 'metadata';
    el.crossOrigin = 'anonymous';
    el.className = 'w-full h-full object-contain bg-black select-none';
    el.volume = 0.9;
    videoElRef.current = el;
  }

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'day') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [preferences.theme]);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      await storageService.init();
      const [vids, chs, subs, wl, prefs] = await Promise.all([
        storageService.getVideos(),
        storageService.getChannels(),
        storageService.getSubscriptions(),
        storageService.getWatchLater(),
        storageService.getPreferences(),
      ]);
      setVideos(vids);
      setChannels(chs);
      setSubscriptions(subs);
      setWatchLater(wl);
      setPreferences(prefs);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  // Keep activeVideo synced when videos array updates (likes, segments, etc.)
  useEffect(() => {
    setPlayback((prev) => {
      if (!prev.activeVideo) return prev;
      const fresh = videos.find((v) => v.id === prev.activeVideo?.id);
      if (!fresh) return prev;
      return { ...prev, activeVideo: fresh };
    });
  }, [videos]);

  // Wire <video> events to playback state
  useEffect(() => {
    const el = videoElRef.current;
    if (!el) return;

    const onPlay = () => setPlayback((p) => ({ ...p, isPlaying: true, error: null }));
    const onPause = () => setPlayback((p) => ({ ...p, isPlaying: false }));
    const onWaiting = () => setPlayback((p) => ({ ...p, isBuffering: true }));
    const onPlaying = () =>
      setPlayback((p) => ({ ...p, isBuffering: false, isPlaying: true }));
    const onCanPlay = () => setPlayback((p) => ({ ...p, isBuffering: false }));
    const onLoadedMetadata = () =>
      setPlayback((p) => ({
        ...p,
        duration: Number.isFinite(el.duration) ? el.duration : p.duration,
      }));
    const onDurationChange = () =>
      setPlayback((p) => ({
        ...p,
        duration: Number.isFinite(el.duration) ? el.duration : p.duration,
      }));
    const onTimeUpdate = () =>
      setPlayback((p) => ({ ...p, currentTime: el.currentTime }));
    const onVolumeChange = () =>
      setPlayback((p) => ({ ...p, volume: el.volume, muted: el.muted }));
    const onRateChange = () =>
      setPlayback((p) => ({ ...p, playbackRate: el.playbackRate }));
    const onError = () =>
      setPlayback((p) => ({
        ...p,
        isBuffering: false,
        isPlaying: false,
        error: 'Unable to decode media stream. Check network or try another stream.',
      }));

    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('waiting', onWaiting);
    el.addEventListener('playing', onPlaying);
    el.addEventListener('canplay', onCanPlay);
    el.addEventListener('loadedmetadata', onLoadedMetadata);
    el.addEventListener('durationchange', onDurationChange);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('volumechange', onVolumeChange);
    el.addEventListener('ratechange', onRateChange);
    el.addEventListener('error', onError);

    return () => {
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('waiting', onWaiting);
      el.removeEventListener('playing', onPlaying);
      el.removeEventListener('canplay', onCanPlay);
      el.removeEventListener('loadedmetadata', onLoadedMetadata);
      el.removeEventListener('durationchange', onDurationChange);
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('volumechange', onVolumeChange);
      el.removeEventListener('ratechange', onRateChange);
      el.removeEventListener('error', onError);
    };
  }, []);

  // Auto-skip sponsor & filler segments when enabled
  useEffect(() => {
    if (!preferences.autoSkipSegments || !playback.activeVideo) return;
    const el = videoElRef.current;
    if (!el) return;

    const current = playback.currentTime;
    const match = playback.activeVideo.sponsorSegments.find(
      (seg) => current >= seg.startSeconds && current < seg.endSeconds - 0.35
    );

    if (match && lastAutoSkippedIdRef.current !== `${playback.activeVideo.id}:${match.id}`) {
      lastAutoSkippedIdRef.current = `${playback.activeVideo.id}:${match.id}`;
      const mediaMax = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : match.endSeconds;
      const target = Math.min(match.endSeconds, Math.max(0, mediaMax - 0.25));
      el.currentTime = target;
      setLastSkippedNotice({
        label: `${match.type}${match.label ? `: ${match.label}` : ''}`,
        from: match.startSeconds,
        to: target,
      });
    } else if (!match) {
      // Allow re-skipping if user intentionally scrubbed earlier
      if (lastAutoSkippedIdRef.current) {
        const activeId = lastAutoSkippedIdRef.current.split(':')[1];
        const seg = playback.activeVideo.sponsorSegments.find((s) => s.id === activeId);
        if (seg && (current < seg.startSeconds - 1 || current > seg.endSeconds + 1)) {
          lastAutoSkippedIdRef.current = null;
        }
      }
    }
  }, [playback.currentTime, playback.activeVideo, preferences.autoSkipSegments]);

  useEffect(() => {
    if (!lastSkippedNotice) return;
    const timer = window.setTimeout(() => setLastSkippedNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [lastSkippedNotice]);

  const attachMediaHost = useCallback((host: HTMLElement | null) => {
    const el = videoElRef.current;
    if (!el || !host) return;
    if (el.parentElement !== host) {
      const wasPlaying = !el.paused;
      host.appendChild(el);
      if (wasPlaying && el.paused) {
        el.play().catch(() => {});
      }
    }
  }, []);

  const loadVideo = useCallback(
    (video: Video, autoPlay = true) => {
      const el = videoElRef.current;
      if (!el) return;

      if (loadedVideoIdRef.current === video.id) {
        setPlayback((p) => ({ ...p, activeVideo: video }));
        if (autoPlay && el.paused) {
          el.play().catch(() => {});
        }
        return;
      }

      loadedVideoIdRef.current = video.id;
      lastAutoSkippedIdRef.current = null;
      setLastSkippedNotice(null);

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      el.pause();
      el.removeAttribute('src');
      el.load();

      setPlayback((p) => ({
        ...p,
        activeVideo: video,
        isPlaying: false,
        isBuffering: true,
        currentTime: 0,
        duration: video.durationSeconds,
        quality: 'Auto',
        availableHlsHeights: [],
        error: null,
      }));

      const isHlsSource =
        video.streamType === 'hls' || video.streamUrl.toLowerCase().includes('.m3u8');

      if (isHlsSource && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 30,
        });
        hlsRef.current = hls;
        hls.loadSource(video.streamUrl);
        hls.attachMedia(el);

        hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
          const heights = Array.from(
            new Set(
              data.levels
                .map((lvl) => lvl.height)
                .filter((h): h is number => typeof h === 'number' && h > 0)
            )
          ).sort((a, b) => b - a);
          setPlayback((p) => ({ ...p, availableHlsHeights: heights, isBuffering: false }));
          el.playbackRate = preferences.defaultPlaybackRate || 1;
          if (autoPlay) {
            el.play().catch(() => {});
          }
        });

        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              hls.startLoad();
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              hls.recoverMediaError();
            } else {
              setPlayback((p) => ({
                ...p,
                isBuffering: false,
                error: 'HLS playback encountered a fatal stream error.',
              }));
            }
          }
        });
      } else {
        // Native HTML5 video fallback (Safari native HLS, MP4, WebM, MOV, or local IndexedDB Blob URL)
        el.src = video.streamUrl;
        el.playbackRate = preferences.defaultPlaybackRate || 1;
        if (autoPlay) {
          el.play().catch(() => {
            setPlayback((p) => ({ ...p, isBuffering: false }));
          });
        }
      }
    },
    [preferences.defaultPlaybackRate]
  );

  const closeMiniPlayer = useCallback(() => {
    const el = videoElRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    loadedVideoIdRef.current = null;
    setPlayback((p) => ({
      ...p,
      activeVideo: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
    }));
  }, []);

  const togglePlay = useCallback(() => {
    const el = videoElRef.current;
    if (!el || !playback.activeVideo) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [playback.activeVideo]);

  const seekTo = useCallback((seconds: number) => {
    const el = videoElRef.current;
    if (!el) return;
    const maxTime =
      Number.isFinite(el.duration) && el.duration > 0 ? el.duration : seconds;
    const clamped = Math.max(0, Math.min(seconds, Math.max(0, maxTime - 0.1)));
    el.currentTime = clamped;
    setPlayback((p) => ({ ...p, currentTime: clamped }));
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const el = videoElRef.current;
      if (!el) return;
      seekTo(el.currentTime + delta);
    },
    [seekTo]
  );

  const setVolume = useCallback((vol: number) => {
    const el = videoElRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, vol));
    el.volume = clamped;
    if (clamped > 0 && el.muted) {
      el.muted = false;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const el = videoElRef.current;
    if (!el) return;
    el.muted = !el.muted;
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    const el = videoElRef.current;
    if (!el) return;
    el.playbackRate = rate;
  }, []);

  const setQuality = useCallback((quality: QualityPreset) => {
    const hls = hlsRef.current;
    if (hls && hls.levels.length > 0) {
      if (quality === 'Auto') {
        hls.currentLevel = -1;
      } else if (quality === 'Audio-Only') {
        // Drop to lowest bitrate stream for audio-first bandwidth savings
        hls.currentLevel = 0;
      } else {
        const targetHeight = parseInt(quality.replace('p', ''), 10);
        let bestIdx = 0;
        let bestDiff = Infinity;
        hls.levels.forEach((lvl, idx) => {
          const diff = Math.abs((lvl.height || 0) - targetHeight);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = idx;
          }
        });
        hls.currentLevel = bestIdx;
      }
    }
    setPlayback((p) => ({ ...p, quality }));
  }, []);

  const toggleNativePiP = useCallback(async () => {
    const el = videoElRef.current;
    if (!el) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await el.requestPictureInPicture();
      }
    } catch {
      // Browser may block PiP if stream isn't ready
    }
  }, []);

  const updatePrefs = useCallback((updater: (prev: UserPreferences) => UserPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      void storageService.savePreferences(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    updatePrefs((p) => ({ ...p, theme: p.theme === 'night' ? 'day' : 'night' }));
  }, [updatePrefs]);

  const toggleFocusMode = useCallback(() => {
    updatePrefs((p) => ({ ...p, focusMode: !p.focusMode }));
  }, [updatePrefs]);

  const toggleAutoSkip = useCallback(() => {
    updatePrefs((p) => ({ ...p, autoSkipSegments: !p.autoSkipSegments }));
  }, [updatePrefs]);

  const toggleCaptions = useCallback(() => {
    updatePrefs((p) => ({ ...p, captionsEnabled: !p.captionsEnabled }));
  }, [updatePrefs]);

  const toggleSidebar = useCallback(() => {
    updatePrefs((p) => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }));
  }, [updatePrefs]);

  const toggleSubscribe = useCallback(async (channelId: string) => {
    const nextSubs = await storageService.toggleSubscription(channelId);
    setSubscriptions(nextSubs);
    const updatedChannels = await storageService.getChannels();
    setChannels(updatedChannels);
  }, []);

  const toggleWatchLater = useCallback(async (videoId: string) => {
    const nextList = await storageService.toggleWatchLater(videoId);
    setWatchLater(nextList);
  }, []);

  const reactToVideo = useCallback(
    async (videoId: string, reaction: 'like' | 'dislike') => {
      const target = videos.find((v) => v.id === videoId);
      if (!target) return;

      let likes = target.likes;
      let dislikes = target.dislikes;
      let nextReaction: 'like' | 'dislike' | null = reaction;

      if (target.userReaction === reaction) {
        nextReaction = null;
        if (reaction === 'like') likes = Math.max(0, likes - 1);
        else dislikes = Math.max(0, dislikes - 1);
      } else {
        if (target.userReaction === 'like') likes = Math.max(0, likes - 1);
        if (target.userReaction === 'dislike') dislikes = Math.max(0, dislikes - 1);
        if (reaction === 'like') likes += 1;
        else dislikes += 1;
      }

      const updated = await storageService.updateVideo({
        ...target,
        likes,
        dislikes,
        userReaction: nextReaction,
      });
      setVideos((prev) => prev.map((v) => (v.id === videoId ? updated : v)));
    },
    [videos]
  );

  const voteHelpfulnessTag = useCallback(
    async (videoId: string, tagLabel: string) => {
      const target = videos.find((v) => v.id === videoId);
      if (!target) return;
      const nextTags = target.helpfulnessTags.map((t) => {
        if (t.label !== tagLabel) return t;
        const voted = !t.userVoted;
        return {
          ...t,
          userVoted: voted,
          count: Math.max(0, t.count + (voted ? 1 : -1)),
        };
      });
      const updated = await storageService.updateVideo({
        ...target,
        helpfulnessTags: nextTags,
      });
      setVideos((prev) => prev.map((v) => (v.id === videoId ? updated : v)));
    },
    [videos]
  );

  const addSponsorSegment = useCallback(
    async (videoId: string, segment: SponsorSegment) => {
      const updated = await storageService.addSponsorSegment(videoId, segment);
      if (updated) {
        setVideos((prev) => prev.map((v) => (v.id === videoId ? updated : v)));
      }
    },
    []
  );

  const incrementVideoView = useCallback(async (videoId: string) => {
    const existing = await storageService.getVideoById(videoId);
    if (!existing) return;
    const updated = await storageService.updateVideo({
      ...existing,
      views: existing.views + 1,
    });
    setVideos((prev) => prev.map((v) => (v.id === videoId ? updated : v)));
  }, []);

  const saveUploadedVideo = useCallback(
    async (video: Video, videoBlob?: Blob, thumbnailBlob?: Blob) => {
      const saved = await storageService.saveVideo(video, videoBlob, thumbnailBlob);
      setVideos((prev) => [saved, ...prev.filter((v) => v.id !== saved.id)]);
      return saved;
    },
    []
  );

  const resetDemoLibrary = useCallback(async () => {
    closeMiniPlayer();
    await storageService.resetDemoData();
    await refreshData();
  }, [closeMiniPlayer, refreshData]);

  // Global `/` search shortcut and `?` cheat-sheet shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (e.target as HTMLElement | null)?.isContentEditable;

      if (e.key === '?' && !isEditable) {
        e.preventDefault();
        setIsShortcutModalOpen((open) => !open);
      } else if (e.key === '/' && !isEditable) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setIsShortcutModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      videos,
      channels,
      subscriptions,
      watchLater,
      preferences,
      isLoading,
      storageMode: storageService.config.mode,
      activeFeedTab,
      setActiveFeedTab,
      selectedTopic,
      setSelectedTopic,
      searchQuery,
      setSearchQuery,
      isUploadModalOpen,
      setIsUploadModalOpen,
      isShortcutModalOpen,
      setIsShortcutModalOpen,
      toggleTheme,
      toggleFocusMode,
      toggleAutoSkip,
      toggleCaptions,
      toggleSidebar,
      refreshData,
      toggleSubscribe,
      toggleWatchLater,
      reactToVideo,
      voteHelpfulnessTag,
      addSponsorSegment,
      incrementVideoView,
      saveUploadedVideo,
      resetDemoLibrary,
      playback,
      attachMediaHost,
      loadVideo,
      closeMiniPlayer,
      togglePlay,
      seekTo,
      seekBy,
      setVolume,
      toggleMute,
      setPlaybackRate,
      setQuality,
      toggleNativePiP,
      lastSkippedNotice,
      dismissSkipNotice: () => setLastSkippedNotice(null),
      searchInputRef,
    }),
    [
      videos,
      channels,
      subscriptions,
      watchLater,
      preferences,
      isLoading,
      activeFeedTab,
      selectedTopic,
      searchQuery,
      isUploadModalOpen,
      isShortcutModalOpen,
      toggleTheme,
      toggleFocusMode,
      toggleAutoSkip,
      toggleCaptions,
      toggleSidebar,
      refreshData,
      toggleSubscribe,
      toggleWatchLater,
      reactToVideo,
      voteHelpfulnessTag,
      addSponsorSegment,
      incrementVideoView,
      saveUploadedVideo,
      resetDemoLibrary,
      playback,
      attachMediaHost,
      loadVideo,
      closeMiniPlayer,
      togglePlay,
      seekTo,
      seekBy,
      setVolume,
      toggleMute,
      setPlaybackRate,
      setQuality,
      toggleNativePiP,
      lastSkippedNotice,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
