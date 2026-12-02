import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  ThumbsUp,
  UserCheck,
  UserPlus,
  Video as VideoIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactNumber, getSentimentPercent } from '../utils/formatters';
import { VideoCard } from '../components/VideoCard';

export const Channel: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { channels, videos, subscriptions, toggleSubscribe } = useApp();

  const channel = useMemo(
    () => channels.find((c) => c.id === id),
    [channels, id]
  );

  const channelVideos = useMemo(
    () =>
      videos
        .filter((v) => v.channelId === id)
        .sort(
          (a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        ),
    [videos, id]
  );

  if (!channel) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-3">
        <p className="text-lg font-semibold text-[var(--sf-text)]">
          Channel not found
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-black text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Feed
        </Link>
      </div>
    );
  }

  const isSubscribed = subscriptions.includes(channel.id);

  const totalViews = channelVideos.reduce((acc, v) => acc + v.views, 0);
  const totalLikes = channelVideos.reduce((acc, v) => acc + v.likes, 0);
  const totalDislikes = channelVideos.reduce((acc, v) => acc + v.dislikes, 0);
  const avgSentiment = getSentimentPercent(totalLikes, totalDislikes);

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Banner & Profile Card */}
      <div className="rounded-2xl overflow-hidden bg-[var(--sf-surface)] border border-[var(--sf-border)]">
        <div className="h-36 sm:h-52 bg-black overflow-hidden">
          <img
            src={channel.bannerUrl}
            alt={`${channel.name} banner`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <img
              src={channel.avatarUrl}
              alt={channel.name}
              className="w-20 h-20 rounded-2xl border-4 border-[var(--sf-surface)] -mt-12 sm:-mt-14 bg-[var(--sf-surface)] object-cover shadow-xl"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[var(--sf-text)]">
                  {channel.name}
                </h1>
                {channel.verified && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                )}
                <span className="font-mono text-xs text-[var(--sf-text-muted)]">
                  {channel.handle}
                </span>
              </div>

              <p className="text-sm text-[var(--sf-text-muted)] max-w-2xl leading-relaxed">
                {channel.bio}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--sf-text-muted)] pt-1">
                {channel.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {channel.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Joined {new Date(channel.joinedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void toggleSubscribe(channel.id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition ${
                isSubscribed
                  ? 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text)] border border-[var(--sf-border)]'
                  : 'bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/15'
              }`}
            >
              {isSubscribed ? (
                <>
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  Subscribed
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Subscribe
                </>
              )}
            </button>
          </div>
        </div>

        {/* Transparent Channel-Wide Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]/40 divide-y sm:divide-y-0 sm:divide-x divide-[var(--sf-border)]">
          <div className="p-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sf-text-muted)]">
              Subscribers
            </span>
            <p className="text-lg font-bold font-mono text-[var(--sf-text)] mt-0.5">
              {channel.subscriberCount.toLocaleString()}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sf-text-muted)]">
              Published Videos
            </span>
            <p className="text-lg font-bold font-mono text-[var(--sf-text)] mt-0.5 flex items-center gap-1.5">
              <VideoIcon className="w-4 h-4 text-[var(--sf-accent)]" />
              {channelVideos.length}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sf-text-muted)]">
              Total Views
            </span>
            <p className="text-lg font-bold font-mono text-[var(--sf-text)] mt-0.5">
              {formatCompactNumber(totalViews)}
            </p>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--sf-text-muted)]">
              Channel Sentiment
            </span>
            <p className="text-lg font-bold font-mono text-emerald-400 mt-0.5 flex items-center gap-1.5">
              <ThumbsUp className="w-4 h-4" />
              {avgSentiment}% Positive
            </p>
          </div>
        </div>
      </div>

      {/* Chronological Video Catalog */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--sf-text)]">
            Chronological Uploads ({channelVideos.length})
          </h2>
          <span className="text-xs font-mono text-[var(--sf-text-muted)]">
            Newest First
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {channelVideos.map((vid) => (
            <VideoCard key={vid.id} video={vid} channel={channel} />
          ))}
        </div>
      </section>
    </div>
  );
};
