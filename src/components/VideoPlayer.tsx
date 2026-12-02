import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Check,
  Eye,
  EyeOff,
  FastForward,
  Headphones,
  HelpCircle,
  Keyboard,
  ListTree,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipForward,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { QualityPreset, SegmentType, Video } from '../types/video';
import { formatTime } from '../utils/formatters';

interface VideoPlayerProps {
  video: Video;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5];

export const SEGMENT_COLORS: Record<
  SegmentType,
  { bar: string; badge: string; dot: string }
> = {
  Intro: {
    bar: 'bg-cyan-400/90',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    dot: 'bg-cyan-400',
  },
  Sponsor: {
    bar: 'bg-emerald-400/90',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-400',
  },
  'Self-Promo': {
    bar: 'bg-purple-400/90',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    dot: 'bg-purple-400',
  },
  Filler: {
    bar: 'bg-rose-400/90',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    dot: 'bg-rose-400',
  },
};

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ video }) => {
  const {
    playback,
    preferences,
    attachMediaHost,
    togglePlay,
    seekTo,
    seekBy,
    setVolume,
    toggleMute,
    setPlaybackRate,
    setQuality,
    toggleFocusMode,
    toggleAutoSkip,
    toggleCaptions,
    toggleNativePiP,
    lastSkippedNotice,
    dismissSkipNotice,
    setIsShortcutModalOpen,
  } = useApp();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mediaHostRef = useRef<HTMLDivElement | null>(null);
  const scrubRef = useRef<HTMLDivElement | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [openMenu, setOpenMenu] = useState<'none' | 'settings' | 'chapters'>('none');
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);
  const [isDraggingScrub, setIsDraggingScrub] = useState(false);
  const [hudFeedback, setHudFeedback] = useState<{ text: string; key: number } | null>(
    null
  );

  const hideTimerRef = useRef<number | null>(null);

  // Attach persistent <video> element into player slot
  useEffect(() => {
    attachMediaHost(mediaHostRef.current);
  }, [attachMediaHost, video.id]);

  // Listen to fullscreen state changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const flashHud = useCallback((text: string) => {
    setHudFeedback({ text, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!hudFeedback) return;
    const t = window.setTimeout(() => setHudFeedback(null), 850);
    return () => window.clearTimeout(t);
  }, [hudFeedback]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    if (playback.isPlaying && openMenu === 'none') {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2800);
    }
  }, [playback.isPlaying, openMenu]);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [playback.isPlaying, openMenu, scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  // Effective timeline duration (real decoded media duration if available, else metadata)
  const effectiveDuration = useMemo(() => {
    if (Number.isFinite(playback.duration) && playback.duration > 0) {
      return playback.duration;
    }
    return video.durationSeconds || 1;
  }, [playback.duration, video.durationSeconds]);

  const progressPercent = Math.min(
    100,
    Math.max(0, (playback.currentTime / effectiveDuration) * 100)
  );

  // Determine current chapter
  const currentChapter = useMemo(() => {
    if (!video.chapters.length) return null;
    let active = video.chapters[0];
    for (const ch of video.chapters) {
      if (playback.currentTime >= ch.timeSeconds) {
        active = ch;
      } else {
        break;
      }
    }
    return active;
  }, [video.chapters, playback.currentTime]);

  // Active sponsor/filler segment when Auto-Skip is OFF
  const activeManualSegment = useMemo(() => {
    if (preferences.autoSkipSegments) return null;
    return (
      video.sponsorSegments.find(
        (seg) =>
          playback.currentTime >= seg.startSeconds &&
          playback.currentTime < seg.endSeconds - 0.25
      ) ?? null
    );
  }, [video.sponsorSegments, playback.currentTime, preferences.autoSkipSegments]);

  // Active subtitle cue when Captions are ON
  const activeSubtitle = useMemo(() => {
    if (!preferences.captionsEnabled) return null;
    const cue = video.subtitles?.find(
      (c) => playback.currentTime >= c.start && playback.currentTime <= c.end
    );
    if (cue) return cue.text;
    if (currentChapter) {
      return `Chapter: ${currentChapter.title}`;
    }
    return null;
  }, [preferences.captionsEnabled, video.subtitles, playback.currentTime, currentChapter]);

  // Keyboard-first shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();

      if (e.code === 'Space' || key === 'k') {
        e.preventDefault();
        togglePlay();
        flashHud(playback.isPlaying ? 'Paused' : 'Playing');
      } else if (key === 'j') {
        e.preventDefault();
        seekBy(-10);
        flashHud('-10s');
      } else if (key === 'l') {
        e.preventDefault();
        seekBy(10);
        flashHud('+10s');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-5);
        flashHud('-5s');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(5);
        flashHud('+5s');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const nextVol = Math.min(1, playback.volume + 0.05);
        setVolume(nextVol);
        flashHud(`Volume ${Math.round(nextVol * 100)}%`);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextVol = Math.max(0, playback.volume - 0.05);
        setVolume(nextVol);
        flashHud(`Volume ${Math.round(nextVol * 100)}%`);
      } else if (key === 'm') {
        e.preventDefault();
        toggleMute();
        flashHud(playback.muted ? 'Unmuted' : 'Muted');
      } else if (key === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      } else if (key === 'c') {
        e.preventDefault();
        toggleCaptions();
        flashHud(preferences.captionsEnabled ? 'Captions Off' : 'Captions On');
      } else if (key === 'z') {
        e.preventDefault();
        toggleFocusMode();
        flashHud(preferences.focusMode ? 'Standard View' : 'Focus Mode');
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        const pct = parseInt(e.key, 10) * 0.1;
        seekTo(effectiveDuration * pct);
        flashHud(`${pct * 100}%`);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    togglePlay,
    seekBy,
    seekTo,
    setVolume,
    toggleMute,
    toggleFullscreen,
    toggleCaptions,
    toggleFocusMode,
    flashHud,
    playback.isPlaying,
    playback.volume,
    playback.muted,
    preferences.captionsEnabled,
    preferences.focusMode,
    effectiveDuration,
  ]);

  const computeTimeFromPointer = useCallback(
    (clientX: number) => {
      const bar = scrubRef.current;
      if (!bar) return { time: 0, pct: 0 };
      const rect = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return { time: ratio * effectiveDuration, pct: ratio * 100 };
    },
    [effectiveDuration]
  );

  useEffect(() => {
    if (!isDraggingScrub) return;
    const onMove = (e: PointerEvent) => {
      const { time, pct } = computeTimeFromPointer(e.clientX);
      setHoverTime(time);
      setHoverPercent(pct);
      seekTo(time);
    };
    const onUp = () => {
      setIsDraggingScrub(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDraggingScrub, computeTimeFromPointer, seekTo]);

  const hoveredChapter = useMemo(() => {
    if (hoverTime === null || !video.chapters.length) return null;
    let found = video.chapters[0];
    for (const ch of video.chapters) {
      if (hoverTime >= ch.timeSeconds) found = ch;
    }
    return found;
  }, [hoverTime, video.chapters]);

  const hoveredSegment = useMemo(() => {
    if (hoverTime === null) return null;
    return (
      video.sponsorSegments.find(
        (s) => hoverTime >= s.startSeconds && hoverTime <= s.endSeconds
      ) ?? null
    );
  }, [hoverTime, video.sponsorSegments]);

  const qualityChoices: QualityPreset[] = useMemo(() => {
    if (playback.availableHlsHeights.length > 0) {
      const dynamic = playback.availableHlsHeights
        .map((h) => `${h}p` as QualityPreset)
        .filter((q) => ['1080p', '720p', '480p'].includes(q));
      return Array.from(new Set<QualityPreset>(['Auto', ...dynamic, 'Audio-Only']));
    }
    return video.availableQualities.length
      ? video.availableQualities
      : ['Auto', '1080p', '720p', '480p', 'Audio-Only'];
  }, [playback.availableHlsHeights, video.availableQualities]);

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (playback.isPlaying && openMenu === 'none') setControlsVisible(false);
      }}
      className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-[var(--sf-border)] shadow-2xl group"
    >
      {/* Persistent Media Host */}
      <div
        ref={mediaHostRef}
        onClick={() => {
          setOpenMenu('none');
          togglePlay();
        }}
        onDoubleClick={() => void toggleFullscreen()}
        className="w-full h-full cursor-pointer"
      />

      {/* Audio-Only Mode Studio Overlay */}
      {playback.quality === 'Audio-Only' && (
        <div
          onClick={togglePlay}
          className="absolute inset-0 bg-gradient-to-br from-[#141417] via-[#1C1C22] to-[#121212] flex flex-col items-center justify-center p-6 text-center cursor-pointer z-10"
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center mb-4">
            <Headphones className="w-8 h-8 text-amber-400" />
          </div>
          <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full mb-3">
            Audio-Only Mode • Low Bandwidth
          </span>
          <h3 className="text-lg font-semibold text-[#EAEAEA] max-w-md line-clamp-1">
            {video.title}
          </h3>
          {currentChapter && (
            <p className="text-sm text-[#A0A0A0] mt-1">
              Current Chapter: <span className="text-amber-400">{currentChapter.title}</span>
            </p>
          )}
          <div className="flex items-end gap-1.5 h-10 mt-5">
            {[0.4, 0.85, 0.6, 1, 0.75, 0.5, 0.9, 0.65].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-full bg-amber-400/80 transition-all duration-300 ${
                  playback.isPlaying ? 'animate-pulse' : 'opacity-40'
                }`}
                style={{
                  height: playback.isPlaying ? `${Math.round(h * 100)}%` : '25%',
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Buffering Indicator */}
      {playback.isBuffering && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
          <div className="w-11 h-11 rounded-full border-3 border-amber-400/30 border-t-amber-400 animate-spin" />
        </div>
      )}

      {/* Stream Error Banner */}
      {playback.error && (
        <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-30">
          <p className="text-sm text-rose-300 font-medium max-w-md">{playback.error}</p>
          <button
            type="button"
            onClick={() => togglePlay()}
            className="mt-3 px-4 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-semibold hover:bg-amber-400 transition"
          >
            Retry Playback
          </button>
        </div>
      )}

      {/* Center Keyboard/Click HUD Feedback */}
      {hudFeedback && (
        <div
          key={hudFeedback.key}
          className="pointer-events-none absolute inset-0 flex items-center justify-center z-25"
        >
          <div className="px-4 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 text-sm font-semibold text-white shadow-lg">
            {hudFeedback.text}
          </div>
        </div>
      )}

      {/* Captions / Subtitles Overlay */}
      {activeSubtitle && (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 transition-all duration-200 max-w-[85%] ${
            controlsVisible ? 'bottom-20' : 'bottom-6'
          }`}
        >
          <div className="px-4 py-1.5 rounded-lg bg-black/80 text-[#F5F5F5] text-sm sm:text-base font-medium text-center shadow-lg border border-white/10">
            {activeSubtitle}
          </div>
        </div>
      )}

      {/* Auto-Skip Notification Toast */}
      {lastSkippedNotice && (
        <div className="absolute top-4 right-4 z-30 flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#18181B]/95 backdrop-blur-md border border-emerald-500/40 text-xs text-white shadow-xl">
          <FastForward className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <p className="font-semibold text-emerald-300">Auto-skipped segment</p>
            <p className="text-[#A0A0A0]">{lastSkippedNotice.label}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              seekTo(lastSkippedNotice.from);
              dismissSkipNotice();
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-medium transition"
          >
            <Undo2 className="w-3 h-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={dismissSkipNotice}
            aria-label="Dismiss skip notice"
            className="text-white/60 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Manual Segment Skip Floating Button (when Auto-Skip is OFF) */}
      {activeManualSegment && (
        <button
          type="button"
          onClick={() => seekTo(activeManualSegment.endSeconds)}
          className={`absolute right-4 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18181B]/95 hover:bg-[#242429] border border-emerald-500/50 text-xs sm:text-sm font-semibold text-white shadow-xl transition-all ${
            controlsVisible ? 'bottom-20' : 'bottom-5'
          }`}
        >
          <SkipForward className="w-4 h-4 text-emerald-400" />
          Skip {activeManualSegment.type}
        </button>
      )}

      {/* Chapter Drawer Overlay */}
      {openMenu === 'chapters' && (
        <div className="absolute bottom-16 left-4 z-30 w-80 max-w-[90vw] max-h-64 overflow-y-auto rounded-xl bg-[#18181B]/95 backdrop-blur-md border border-white/15 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-white/10">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Chapters ({video.chapters.length})
            </span>
            <button
              type="button"
              onClick={() => setOpenMenu('none')}
              className="text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {video.chapters.length === 0 ? (
            <p className="text-xs text-[#A0A0A0] py-2">
              No chapters parsed for this video yet.
            </p>
          ) : (
            <div className="space-y-1">
              {video.chapters.map((ch) => {
                const isActive = currentChapter?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      seekTo(ch.timeSeconds);
                      setOpenMenu('none');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition ${
                      isActive
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-[#EAEAEA] hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate font-medium">{ch.title}</span>
                    <span className="font-mono text-[11px] text-[#A0A0A0] shrink-0">
                      {formatTime(ch.timeSeconds)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quality & Playback Speed Settings Popover */}
      {openMenu === 'settings' && (
        <div className="absolute bottom-16 right-4 z-30 w-64 rounded-xl bg-[#18181B]/95 backdrop-blur-md border border-white/15 p-3 shadow-2xl text-xs text-[#EAEAEA]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <span className="font-semibold text-white">Playback & Quality</span>
            <button
              type="button"
              onClick={() => setOpenMenu('none')}
              className="text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mb-3">
            <div className="text-[11px] uppercase tracking-wider text-[#A0A0A0] mb-1.5">
              Stream Resolution
            </div>
            <div className="grid grid-cols-2 gap-1">
              {qualityChoices.map((q) => {
                const selected = playback.quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setQuality(q);
                      setOpenMenu('none');
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition ${
                      selected
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 font-semibold'
                        : 'bg-white/5 border-transparent hover:bg-white/10 text-[#EAEAEA]'
                    }`}
                  >
                    <span>{q}</span>
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#A0A0A0] mb-1.5">
              Speed ({playback.playbackRate}x)
            </div>
            <div className="grid grid-cols-4 gap-1">
              {SPEED_OPTIONS.map((rate) => {
                const selected = Math.abs(playback.playbackRate - rate) < 0.01;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setPlaybackRate(rate);
                      setOpenMenu('none');
                    }}
                    className={`py-1.5 rounded-lg font-mono text-[11px] transition ${
                      selected
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/50 font-semibold'
                        : 'bg-white/5 hover:bg-white/10 text-[#EAEAEA]'
                    }`}
                  >
                    {rate}x
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Gradient + Custom Player Controls */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/60 to-transparent pt-10 pb-2.5 px-3 sm:px-4 transition-opacity duration-200 ${
          controlsVisible || !playback.isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Scrub Bar with Sponsor Segments & Chapter Notches */}
        <div
          ref={scrubRef}
          onPointerDown={(e) => {
            setIsDraggingScrub(true);
            const { time } = computeTimeFromPointer(e.clientX);
            seekTo(time);
          }}
          onMouseMove={(e) => {
            const { time, pct } = computeTimeFromPointer(e.clientX);
            setHoverTime(time);
            setHoverPercent(pct);
          }}
          onMouseLeave={() => setHoverTime(null)}
          className="relative h-5 flex items-center cursor-pointer group/scrub select-none"
        >
          {/* Hover Tooltip */}
          {hoverTime !== null && (
            <div
              className="pointer-events-none absolute bottom-6 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#18181B]/95 border border-white/15 text-[11px] text-white whitespace-nowrap shadow-xl z-30"
              style={{ left: `${Math.max(6, Math.min(94, hoverPercent))}%` }}
            >
              <span className="font-mono font-semibold text-amber-400">
                {formatTime(hoverTime)}
              </span>
              {hoveredChapter && (
                <span className="ml-1.5 text-[#EAEAEA]">• {hoveredChapter.title}</span>
              )}
              {hoveredSegment && (
                <span className="ml-1.5 text-emerald-300 font-medium">
                  [{hoveredSegment.type}]
                </span>
              )}
            </div>
          )}

          {/* Track Background */}
          <div className="relative w-full h-1.5 group-hover/scrub:h-2.5 transition-all rounded-full bg-white/25 overflow-hidden">
            {/* Played Progress */}
            <div
              className="absolute inset-y-0 left-0 bg-amber-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />

            {/* Sponsor & Filler Color-Coded Segments */}
            {video.sponsorSegments.map((seg) => {
              if (seg.startSeconds >= effectiveDuration) return null;
              const leftPct = Math.max(0, (seg.startSeconds / effectiveDuration) * 100);
              const rightPct = Math.min(100, (seg.endSeconds / effectiveDuration) * 100);
              const widthPct = Math.max(0.8, rightPct - leftPct);
              return (
                <div
                  key={seg.id}
                  title={`${seg.type}: ${formatTime(seg.startSeconds)} – ${formatTime(seg.endSeconds)}`}
                  className={`absolute inset-y-0 ${SEGMENT_COLORS[seg.type].bar}`}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                />
              );
            })}

            {/* Chapter Divider Notches */}
            {video.chapters.map((ch) => {
              if (ch.timeSeconds <= 0 || ch.timeSeconds >= effectiveDuration) return null;
              const pct = (ch.timeSeconds / effectiveDuration) * 100;
              return (
                <div
                  key={ch.id}
                  className="absolute inset-y-0 w-0.5 bg-black/85 z-10"
                  style={{ left: `${pct}%` }}
                />
              );
            })}
          </div>

          {/* Scrub Thumb */}
          <div
            className="absolute w-3.5 h-3.5 rounded-full bg-amber-400 shadow-md ring-2 ring-black/50 -translate-x-1/2 scale-0 group-hover/scrub:scale-100 transition-transform pointer-events-none"
            style={{ left: `${progressPercent}%` }}
          />
        </div>

        {/* Control Bar Buttons */}
        <div className="flex items-center justify-between gap-2 mt-1 text-white">
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playback.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              {playback.isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              title="Rewind 10s (J)"
              className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              title="Forward 10s (L)"
              className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                title="Mute (M)"
                className="p-1.5 rounded-lg hover:bg-white/15 transition"
              >
                {playback.muted || playback.volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={playback.muted ? 0 : playback.volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                aria-label="Volume"
                className="w-0 group-hover/vol:w-16 sm:w-16 transition-all duration-200 sf-range cursor-pointer h-1"
              />
            </div>

            {/* Timecode */}
            <span className="font-mono text-xs text-white/90 whitespace-nowrap ml-1">
              {formatTime(playback.currentTime)}{' '}
              <span className="text-white/50">/ {formatTime(effectiveDuration)}</span>
            </span>

            {/* Current Chapter Trigger */}
            {video.chapters.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((m) => (m === 'chapters' ? 'none' : 'chapters'))
                }
                className="hidden md:inline-flex items-center gap-1.5 ml-2 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-[#EAEAEA] max-w-[200px] truncate transition"
                title="Open chapter drawer"
              >
                <ListTree className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">
                  {currentChapter?.title ?? 'Chapters'}
                </span>
              </button>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Auto-Skip Non-Content Toggle */}
            <button
              type="button"
              onClick={toggleAutoSkip}
              title="Auto-Skip Sponsor & Filler Segments"
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                preferences.autoSkipSegments
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/10 text-white/75 border-transparent hover:bg-white/20'
              }`}
            >
              <FastForward className="w-3 h-3" />
              Auto-Skip {preferences.autoSkipSegments ? 'ON' : 'OFF'}
            </button>

            {/* Captions */}
            <button
              type="button"
              onClick={toggleCaptions}
              title="Toggle Captions (C)"
              className={`p-1.5 rounded-lg transition ${
                preferences.captionsEnabled
                  ? 'bg-amber-500/25 text-amber-300'
                  : 'hover:bg-white/15 text-white/85'
              }`}
            >
              <Captions className="w-4 h-4" />
            </button>

            {/* Quality & Speed Settings */}
            <button
              type="button"
              onClick={() =>
                setOpenMenu((m) => (m === 'settings' ? 'none' : 'settings'))
              }
              title="Quality & Playback Speed"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/15 text-xs font-mono transition"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">
                {playback.quality}
                {playback.playbackRate !== 1 ? ` · ${playback.playbackRate}x` : ''}
              </span>
            </button>

            {/* Focus Mode Toggle */}
            <button
              type="button"
              onClick={toggleFocusMode}
              title="Focus / Distraction-Free Mode (Z)"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition ${
                preferences.focusMode
                  ? 'bg-amber-500 text-black font-semibold'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {preferences.focusMode ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span className="hidden lg:inline">Focus</span>
            </button>

            {/* Native Picture-in-Picture */}
            <button
              type="button"
              onClick={() => void toggleNativePiP()}
              title="Browser Picture-in-Picture"
              className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            {/* Keyboard Shortcuts Cheat-Sheet */}
            <button
              type="button"
              onClick={() => setIsShortcutModalOpen(true)}
              title="Keyboard Shortcuts (?)"
              className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title="Fullscreen (F)"
              className="p-1.5 rounded-lg hover:bg-white/15 transition"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Subtle shortcut hint button when paused */}
      {!playback.isPlaying && !playback.isBuffering && (
        <button
          type="button"
          onClick={() => setIsShortcutModalOpen(true)}
          title="Keyboard Shortcuts (?)"
          className="absolute top-3 left-3 z-20 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/60 hover:bg-black/80 text-[11px] text-white/80 border border-white/10 transition"
        >
          <HelpCircle className="w-3 h-3 text-amber-400" />
          Shortcuts (?)
        </button>
      )}
    </div>
  );
};
