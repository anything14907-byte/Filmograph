import React from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Clock, Plus, ThumbsUp } from 'lucide-react';
import { Channel, Video } from '../types/video';
import { useApp } from '../context/AppContext';
import {
  formatCompactNumber,
  formatRelativeTime,
  formatTime,
  getSentimentPercent,
} from '../utils/formatters';

interface VideoCardProps {
  video: Video;
  channel?: Channel;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, channel }) => {
  const { watchLater, toggleWatchLater } = useApp();
  const isInQueue = watchLater.includes(video.id);
  const sentiment = getSentimentPercent(video.likes, video.dislikes);

  return (
    <article className="group flex flex-col rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] overflow-hidden hover:border-amber-500/45 transition-all duration-200 hover:-translate-y-0.5 shadow-sm">
      {/* Thumbnail */}
      <Link
        to={`/watch/${video.id}`}
        className="relative aspect-video bg-black overflow-hidden block"
      >
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />

        {/* Top-left Category & Stream Type */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-sm text-[11px] font-semibold text-amber-300 border border-white/10">
            {video.category}
          </span>
          {video.streamType === 'hls' && (
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 backdrop-blur-sm text-[10px] font-mono font-semibold text-emerald-300 border border-emerald-500/30">
              ABR HLS
            </span>
          )}
        </div>

        {/* Bottom-right Duration Badge */}
        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/85 font-mono text-xs font-semibold text-white">
          {formatTime(video.durationSeconds)}
        </span>

        {/* Watch Later Quick Action */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void toggleWatchLater(video.id);
          }}
          title={isInQueue ? 'Remove from Watch Later Queue' : 'Add to Watch Later Queue'}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg backdrop-blur-md border transition ${
            isInQueue
              ? 'bg-amber-500 text-black border-amber-400 opacity-100'
              : 'bg-black/70 text-white border-white/15 opacity-0 group-hover:opacity-100 hover:bg-black'
          }`}
        >
          {isInQueue ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
        </button>
      </Link>

      {/* Card Body */}
      <div className="p-3.5 flex gap-3 flex-1">
        {channel && (
          <Link to={`/channel/${channel.id}`} className="shrink-0 mt-0.5">
            <img
              src={channel.avatarUrl}
              alt={channel.name}
              className="w-9 h-9 rounded-full border border-[var(--sf-border)] object-cover"
            />
          </Link>
        )}

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
          <div>
            <Link
              to={`/watch/${video.id}`}
              className="text-sm font-semibold leading-snug text-[var(--sf-text)] group-hover:text-[var(--sf-accent)] line-clamp-2 transition"
            >
              {video.title}
            </Link>

            {channel && (
              <Link
                to={`/channel/${channel.id}`}
                className="inline-flex items-center gap-1 mt-1 text-xs text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
              >
                <span className="truncate">{channel.name}</span>
                {channel.verified && (
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                )}
              </Link>
            )}
          </div>

          {/* Transparent Metrics Footer */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-[var(--sf-text-muted)]">
              <span>
                {formatCompactNumber(video.views)} views •{' '}
                {formatRelativeTime(video.publishedAt)}
              </span>
              <span
                title={`${video.likes.toLocaleString()} likes / ${video.dislikes.toLocaleString()} dislikes`}
                className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400"
              >
                <ThumbsUp className="w-3 h-3" />
                {sentiment}%
              </span>
            </div>

            {/* Mini Sentiment Bar */}
            <div className="w-full h-1 rounded-full bg-rose-500/35 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full"
                style={{ width: `${sentiment}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Watch Later inline button for touch devices */}
      <div className="px-3.5 pb-3 pt-0 sm:hidden">
        <button
          type="button"
          onClick={() => void toggleWatchLater(video.id)}
          className="w-full py-1.5 rounded-lg bg-[var(--sf-surface-elevated)] text-xs font-medium text-[var(--sf-text)] inline-flex items-center justify-center gap-1.5"
        >
          {isInQueue ? <Check className="w-3.5 h-3.5 text-amber-400" /> : <Plus className="w-3.5 h-3.5" />}
          {isInQueue ? 'In Watch Later' : 'Watch Later'}
        </button>
      </div>
    </article>
  );
};
