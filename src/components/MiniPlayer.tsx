import React, { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Maximize2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatTime } from '../utils/formatters';

/**
 * Persistent bottom-right floating Mini-Player.
 * Docks smoothly whenever the user navigates away from /watch/:id while a video is loaded,
 * preserving uninterrupted playback using the shared persistent <video> element.
 */
export const MiniPlayer: React.FC = () => {
  const {
    playback,
    channels,
    attachMediaHost,
    togglePlay,
    toggleMute,
    closeMiniPlayer,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();
  const miniHostRef = useRef<HTMLDivElement | null>(null);

  const isOnWatchPage = location.pathname.startsWith('/watch/');
  const shouldShow = Boolean(playback.activeVideo) && !isOnWatchPage;

  useEffect(() => {
    if (shouldShow) {
      attachMediaHost(miniHostRef.current);
    }
  }, [shouldShow, attachMediaHost]);

  if (!shouldShow || !playback.activeVideo) return null;

  const video = playback.activeVideo;
  const channel = channels.find((c) => c.id === video.channelId);
  const duration =
    Number.isFinite(playback.duration) && playback.duration > 0
      ? playback.duration
      : video.durationSeconds || 1;
  const pct = Math.min(100, Math.max(0, (playback.currentTime / duration) * 100));

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 sm:w-96 rounded-2xl overflow-hidden bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl transition-all duration-200">
      {/* Video Host */}
      <div className="relative aspect-video bg-black group">
        <div
          ref={miniHostRef}
          onClick={togglePlay}
          className="w-full h-full cursor-pointer"
        />

        {/* Overlay Actions */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2.5 pointer-events-none">
          <div className="flex items-center justify-between pointer-events-auto">
            <button
              type="button"
              onClick={() => navigate(`/watch/${video.id}`)}
              title="Expand to Watch Page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 hover:bg-black text-white text-xs font-medium transition"
            >
              <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
              Expand
            </button>
            <button
              type="button"
              onClick={closeMiniPlayer}
              title="Close Mini-Player"
              className="p-1 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-white transition"
              >
                {playback.isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-white transition"
              >
                {playback.muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>
            <span className="font-mono text-[11px] text-white/90 bg-black/65 px-2 py-0.5 rounded">
              {formatTime(playback.currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Thin bottom progress bar */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
          <div className="h-full bg-amber-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Info Footer */}
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(`/watch/${video.id}`)}
          className="text-left min-w-0 flex-1 group/title"
        >
          <p className="text-xs font-semibold text-[var(--sf-text)] truncate group-hover/title:text-[var(--sf-accent)] transition">
            {video.title}
          </p>
          <p className="text-[11px] text-[var(--sf-text-muted)] truncate">
            {channel?.name ?? 'StreamForge Creator'}
          </p>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playback.isPlaying ? 'Pause' : 'Play'}
            className="p-1.5 rounded-lg bg-[var(--sf-surface-elevated)] hover:bg-amber-500/20 text-[var(--sf-text)] transition"
          >
            {playback.isPlaying ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={closeMiniPlayer}
            aria-label="Close mini-player"
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-[var(--sf-text-muted)] hover:text-rose-400 transition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
