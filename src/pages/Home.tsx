import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  Clock,
  Compass,
  Flame,
  Hourglass,
  Play,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FeedTab, VideoCategory } from '../types/video';
import { formatTime, fuzzyMatchVideo } from '../utils/formatters';
import { VideoCard } from '../components/VideoCard';

const FEED_TABS: {
  id: FeedTab;
  label: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'all',
    label: 'Chronological',
    description: 'Every video sorted strictly newest-first. Zero algorithmic boosting.',
    icon: <Flame className="w-3.5 h-3.5" />,
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions (Chronological)',
    description: '100% chronological uploads from channels you explicitly follow.',
    icon: <BookmarkCheck className="w-3.5 h-3.5" />,
  },
  {
    id: 'explore',
    label: 'Explore by Topic',
    description: 'Browse curated categories directly without behavioral profiling.',
    icon: <Compass className="w-3.5 h-3.5" />,
  },
  {
    id: 'deep-dives',
    label: 'Long-Form Deep Dives (>15 min)',
    description: 'Unrushed technical talks, lectures, and long-form essays over 15 minutes.',
    icon: <Hourglass className="w-3.5 h-3.5" />,
  },
  {
    id: 'watch-later',
    label: 'Watch Later Queue',
    description: 'Your personal distraction-free viewing queue stored locally.',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
];

const TOPICS: (VideoCategory | 'All')[] = [
  'All',
  'Tech',
  'Engineering',
  'Science',
  'Design',
  'Music',
  'Tutorials',
];

export const Home: React.FC = () => {
  const {
    videos,
    channels,
    subscriptions,
    watchLater,
    activeFeedTab,
    setActiveFeedTab,
    selectedTopic,
    setSelectedTopic,
    searchQuery,
    setSearchQuery,
    isLoading,
    setIsUploadModalOpen,
  } = useApp();

  const channelMap = useMemo(
    () => new Map(channels.map((c) => [c.id, c])),
    [channels]
  );

  const filteredVideos = useMemo(() => {
    let list = [...videos];

    if (activeFeedTab === 'subscriptions') {
      list = list.filter((v) => subscriptions.includes(v.channelId));
    } else if (activeFeedTab === 'deep-dives') {
      list = list.filter((v) => v.durationSeconds > 900 || v.isLongForm);
    } else if (activeFeedTab === 'watch-later') {
      const orderMap = new Map(watchLater.map((id, idx) => [id, idx]));
      list = list
        .filter((v) => orderMap.has(v.id))
        .sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
    }

    if (
      (activeFeedTab === 'explore' || activeFeedTab === 'all') &&
      selectedTopic !== 'All'
    ) {
      list = list.filter((v) => v.category === selectedTopic);
    }

    if (searchQuery.trim()) {
      list = list.filter((v) => {
        const chName = channelMap.get(v.channelId)?.name ?? '';
        return fuzzyMatchVideo(v, chName, searchQuery);
      });
    }

    // Strict chronological order for all feeds except explicit Watch Later Queue order
    if (activeFeedTab !== 'watch-later') {
      list.sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }

    return list;
  }, [
    videos,
    activeFeedTab,
    subscriptions,
    watchLater,
    selectedTopic,
    searchQuery,
    channelMap,
  ]);

  const activeTabMeta = FEED_TABS.find((t) => t.id === activeFeedTab) ?? FEED_TABS[0];

  const totalWatchLaterDuration = useMemo(
    () =>
      filteredVideos.reduce((acc, v) => acc + v.durationSeconds, 0),
    [filteredVideos]
  );

  return (
    <div className="max-w-[1600px] mx-auto space-y-5">
      {/* Algorithm-Free Feed Controls */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {FEED_TABS.map((tab) => {
              const active = activeFeedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeedTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/15'
                      : 'bg-[var(--sf-surface)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] border-[var(--sf-border)] hover:border-amber-500/40'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.id === 'watch-later' && watchLater.length > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-md font-mono text-[10px] ${
                        active
                          ? 'bg-black/20 text-black'
                          : 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text)]'
                      }`}
                    >
                      {watchLater.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeFeedTab === 'watch-later' && filteredVideos.length > 0 && (
            <Link
              to={`/watch/${filteredVideos[0].id}`}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Queue ({formatTime(totalWatchLaterDuration)})
            </Link>
          )}
        </div>

        {/* Topic Filter Pills (shown in Explore or All) */}
        {(activeFeedTab === 'explore' || activeFeedTab === 'all') && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sf-text-muted)] shrink-0 mr-1" />
            {TOPICS.map((topic) => {
              const selected = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                    selected
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/45 font-semibold'
                      : 'bg-[var(--sf-surface)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] border-[var(--sf-border)]'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        )}

        {/* Deterministic Feed Transparency Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] text-xs">
          <div className="flex items-center gap-2 text-[var(--sf-text-muted)]">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              <strong className="text-[var(--sf-text)]">{activeTabMeta.label}:</strong>{' '}
              {activeTabMeta.description}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--sf-text-muted)]">
            {filteredVideos.length} {filteredVideos.length === 1 ? 'video' : 'videos'}
          </span>
        </div>
      </section>

      {/* Video Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-[var(--sf-surface-elevated)]" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-[var(--sf-surface-elevated)] rounded w-4/5" />
                <div className="h-3 bg-[var(--sf-surface-elevated)] rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--sf-border)] bg-[var(--sf-surface)]/50 p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[var(--sf-text)]">
            No videos match this feed filter
          </p>
          <p className="text-sm text-[var(--sf-text-muted)] max-w-md mx-auto">
            {searchQuery
              ? `No results for "${searchQuery}". Try clearing your fuzzy search or switching topics.`
              : activeFeedTab === 'subscriptions'
              ? 'Follow a creator channel to see their chronological uploads here.'
              : activeFeedTab === 'watch-later'
              ? 'Click the clock icon on any video card to queue it for focused viewing later.'
              : 'Upload a video or reset filters to browse the library.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] text-xs font-semibold text-[var(--sf-text)]"
              >
                Clear Search
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveFeedTab('all');
                setSelectedTopic('All');
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-bold"
            >
              Show All Videos
            </button>
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] text-xs font-semibold text-[var(--sf-text)]"
            >
              Upload Video
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              channel={channelMap.get(video.channelId)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
