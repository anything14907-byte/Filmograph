import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  EyeOff,
  FileText,
  ListTree,
  MessageSquare,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Comment } from '../types/video';
import { storageService } from '../services/storageService';
import {
  formatCompactNumber,
  formatPaddedTime,
  formatRelativeTime,
  formatTime,
  getSentimentPercent,
} from '../utils/formatters';
import { VideoPlayer } from '../components/VideoPlayer';
import { NotesPanel } from '../components/NotesPanel';
import { SponsorSegmentEditor } from '../components/SponsorSegmentEditor';

export const Watch: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    videos,
    channels,
    subscriptions,
    watchLater,
    preferences,
    playback,
    loadVideo,
    seekTo,
    toggleFocusMode,
    toggleAutoSkip,
    toggleSubscribe,
    toggleWatchLater,
    reactToVideo,
    voteHelpfulnessTag,
    addSponsorSegment,
    incrementVideoView,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'comments' | 'notes'>('notes');
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [focusNotesOpen, setFocusNotesOpen] = useState(false);

  const countedViewForIdRef = useRef<string | null>(null);

  const video = useMemo(
    () => videos.find((v) => v.id === id),
    [videos, id]
  );

  const channel = useMemo(
    () => channels.find((c) => c.id === video?.channelId),
    [channels, video?.channelId]
  );

  // Load video into persistent global player
  useEffect(() => {
    if (!video) return;
    loadVideo(video, true);

    if (countedViewForIdRef.current !== video.id) {
      countedViewForIdRef.current = video.id;
      void incrementVideoView(video.id);
    }
  }, [video?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load comments from StorageService
  useEffect(() => {
    if (!video) return;
    let active = true;
    storageService.getComments(video.id).then((list) => {
      if (active) setComments(list);
    });
    return () => {
      active = false;
    };
  }, [video?.id]);

  const relatedVideos = useMemo(() => {
    if (!video) return [];
    return videos
      .filter((v) => v.id !== video.id)
      .sort((a, b) => {
        const aSameCat = a.category === video.category ? 1 : 0;
        const bSameCat = b.category === video.category ? 1 : 0;
        if (aSameCat !== bSameCat) return bSameCat - aSameCat;
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      });
  }, [videos, video]);

  if (!video) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-3">
        <p className="text-lg font-semibold text-[var(--sf-text)]">
          Video not found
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

  const isSubscribed = subscriptions.includes(video.channelId);
  const isInQueue = watchLater.includes(video.id);
  const sentiment = getSentimentPercent(video.likes, video.dislikes);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentInput.trim();
    if (!trimmed) return;
    const newComment: Comment = {
      id: `cmt-${Date.now()}`,
      videoId: video.id,
      authorName: 'You (Local Viewer)',
      authorHandle: '@viewer',
      authorAvatarColor: '#F59E0B',
      content: trimmed,
      createdAt: new Date().toISOString(),
      likes: 0,
      timestampRef: Math.floor(playback.currentTime),
    };
    await storageService.addComment(newComment);
    setComments((prev) => [newComment, ...prev]);
    setCommentInput('');
  };

  // Focus / Distraction-Free Watch Mode
  if (preferences.focusMode) {
    return (
      <div className="min-h-[calc(100vh-3rem)] max-w-6xl mx-auto flex flex-col justify-center gap-4 py-2">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400">
              <EyeOff className="w-3.5 h-3.5" />
              Focus Mode • Distractions Hidden
            </span>
            <h1 className="text-base sm:text-lg font-bold text-[var(--sf-text)] truncate">
              {video.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusNotesOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                focusNotesOpen
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-[var(--sf-surface)] text-[var(--sf-text)] border-[var(--sf-border)]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              {focusNotesOpen ? 'Hide Notes' : 'Study Notes'}
            </button>
            <button
              type="button"
              onClick={toggleFocusMode}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition"
            >
              Exit Focus Mode (Z)
            </button>
          </div>
        </div>

        <div
          className={`grid gap-5 ${
            focusNotesOpen ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'
          }`}
        >
          <div className={focusNotesOpen ? 'lg:col-span-2' : ''}>
            <VideoPlayer video={video} />
          </div>
          {focusNotesOpen && (
            <div className="rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] p-4 max-h-[75vh] overflow-y-auto">
              <NotesPanel
                video={video}
                channelName={channel?.name ?? 'StreamForge Creator'}
                currentTime={playback.currentTime}
                onSeek={seekTo}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Primary Column: Player + Transparency Metrics + Chapters + Comments/Notes */}
      <div className="xl:col-span-8 space-y-4">
        <VideoPlayer video={video} />

        {/* Title & Transparency Card */}
        <div className="rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-[240px]">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-[var(--sf-accent)] font-semibold border border-amber-500/30">
                  {video.category}
                </span>
                <span className="font-mono text-[var(--sf-text-muted)]">
                  {video.views.toLocaleString()} views •{' '}
                  {formatRelativeTime(video.publishedAt)}
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-[var(--sf-text)] leading-snug">
                {video.title}
              </h1>
            </div>

            {/* Watch Later & Focus Mode Quick Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void toggleWatchLater(video.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  isInQueue
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                    : 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text)] border-[var(--sf-border)] hover:border-amber-500/40'
                }`}
              >
                {isInQueue ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                {isInQueue ? 'In Queue' : 'Watch Later'}
              </button>

              <button
                type="button"
                onClick={toggleFocusMode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--sf-surface-elevated)] hover:border-amber-500/40 border border-[var(--sf-border)] text-xs font-semibold text-[var(--sf-text)] transition"
              >
                <EyeOff className="w-3.5 h-3.5 text-[var(--sf-accent)]" />
                Focus Mode
              </button>
            </div>
          </div>

          {/* Channel + Public Like/Dislike Transparency Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--sf-border)]">
            {channel && (
              <div className="flex items-center gap-3">
                <Link to={`/channel/${channel.id}`}>
                  <img
                    src={channel.avatarUrl}
                    alt={channel.name}
                    className="w-11 h-11 rounded-full border border-[var(--sf-border)] object-cover"
                  />
                </Link>
                <div>
                  <Link
                    to={`/channel/${channel.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--sf-text)] hover:text-[var(--sf-accent)] transition"
                  >
                    {channel.name}
                    {channel.verified && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </Link>
                  <p className="text-xs text-[var(--sf-text-muted)]">
                    {formatCompactNumber(channel.subscriberCount)} subscribers
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleSubscribe(channel.id)}
                  className={`ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    isSubscribed
                      ? 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text)] border border-[var(--sf-border)] hover:border-rose-500/40'
                      : 'bg-amber-500 hover:bg-amber-400 text-black'
                  }`}
                >
                  {isSubscribed ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Subscribed
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Subscribe
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Exact Public Like / Dislike Counts + Visual Sentiment Ratio */}
            <div className="flex flex-col sm:items-end gap-1.5">
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl overflow-hidden border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]">
                  <button
                    type="button"
                    onClick={() => void reactToVideo(video.id, 'like')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition ${
                      video.userReaction === 'like'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'text-[var(--sf-text)] hover:bg-white/5'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="font-mono">{video.likes.toLocaleString()}</span>
                  </button>
                  <div className="w-px bg-[var(--sf-border)]" />
                  <button
                    type="button"
                    onClick={() => void reactToVideo(video.id, 'dislike')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition ${
                      video.userReaction === 'dislike'
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-white/5'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span className="font-mono">{video.dislikes.toLocaleString()}</span>
                  </button>
                </div>

                <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 font-mono text-xs font-bold text-emerald-400">
                  {sentiment}% Positive
                </span>
              </div>

              <div className="w-full sm:w-56 h-1.5 rounded-full bg-rose-500/40 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${sentiment}%` }}
                />
              </div>
            </div>
          </div>

          {/* Community-Verified Helpfulness Tags */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[var(--sf-text-muted)] mr-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Community Verified:
            </span>
            {video.helpfulnessTags.map((tag) => (
              <button
                key={tag.label}
                type="button"
                onClick={() => void voteHelpfulnessTag(video.id, tag.label)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                  tag.userVoted
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
                    : 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text)] border-[var(--sf-border)] hover:border-emerald-500/40'
                }`}
              >
                <span>{tag.label}</span>
                <span className="font-mono text-[11px] text-[var(--sf-text-muted)]">
                  {tag.count}
                </span>
              </button>
            ))}
          </div>

          {/* Description & Auto-Parsed Clickable Chapters */}
          <div className="pt-3 border-t border-[var(--sf-border)] grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
                Description
              </h3>
              <p className="text-sm text-[var(--sf-text)]/90 whitespace-pre-line leading-relaxed">
                {video.description}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {video.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded-md bg-[var(--sf-surface-elevated)] font-mono text-[11px] text-[var(--sf-text-muted)]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>

            {video.chapters.length > 0 && (
              <div className="lg:col-span-2 rounded-xl bg-[var(--sf-surface-elevated)]/70 border border-[var(--sf-border)] p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sf-accent)]">
                  <ListTree className="w-3.5 h-3.5" />
                  Chapters ({video.chapters.length})
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  {video.chapters.map((ch) => {
                    const isActive =
                      playback.currentTime >= ch.timeSeconds &&
                      !video.chapters.some(
                        (other) =>
                          other.timeSeconds > ch.timeSeconds &&
                          playback.currentTime >= other.timeSeconds
                      );
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => seekTo(ch.timeSeconds)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition ${
                          isActive
                            ? 'bg-amber-500/20 text-amber-400 font-semibold border border-amber-500/40'
                            : 'hover:bg-[var(--sf-surface)] text-[var(--sf-text)]'
                        }`}
                      >
                        <span className="truncate">{ch.title}</span>
                        <span className="font-mono text-[11px] text-[var(--sf-text-muted)] shrink-0">
                          {formatTime(ch.timeSeconds)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sponsor & Filler Segment Skipper Editor */}
        <SponsorSegmentEditor
          segments={video.sponsorSegments}
          currentTime={playback.currentTime}
          autoSkip={preferences.autoSkipSegments}
          onToggleAutoSkip={toggleAutoSkip}
          onSeek={seekTo}
          onAddSegment={(seg) => addSponsorSegment(video.id, seg)}
        />

        {/* Interactive Notes vs Comments Tabs */}
        <div className="rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] overflow-hidden">
          <div className="flex border-b border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]/40">
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition ${
                activeTab === 'notes'
                  ? 'border-[var(--sf-accent)] text-[var(--sf-accent)] bg-[var(--sf-surface)]'
                  : 'border-transparent text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
              }`}
            >
              <FileText className="w-4 h-4" />
              Timestamped Notes
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('comments')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition ${
                activeTab === 'comments'
                  ? 'border-[var(--sf-accent)] text-[var(--sf-accent)] bg-[var(--sf-surface)]'
                  : 'border-transparent text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Community Discussion ({comments.length})
            </button>
          </div>

          <div className="p-4 sm:p-5">
            {activeTab === 'notes' ? (
              <NotesPanel
                video={video}
                channelName={channel?.name ?? 'StreamForge Creator'}
                currentTime={playback.currentTime}
                onSeek={seekTo}
              />
            ) : (
              <div className="space-y-4">
                {/* Comment Composer */}
                <form onSubmit={handlePostComment} className="flex gap-2.5">
                  <input
                    type="text"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder={`Add a constructive comment (refs @${formatPaddedTime(playback.currentTime)})...`}
                    className="flex-1 rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3.5 py-2.5 text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={!commentInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold disabled:opacity-40 transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Post
                  </button>
                </form>

                {/* Comment List */}
                <div className="space-y-3">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[var(--sf-surface-elevated)]/55 border border-[var(--sf-border)] p-3.5 flex gap-3"
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-black shrink-0"
                        style={{ backgroundColor: c.authorAvatarColor }}
                      >
                        {c.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[var(--sf-text)]">
                            {c.authorName}
                          </span>
                          <span className="text-[var(--sf-text-muted)]">
                            {c.authorHandle}
                          </span>
                          <span className="text-[var(--sf-text-muted)]">
                            • {formatRelativeTime(c.createdAt)}
                          </span>
                          {c.pinned && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-semibold">
                              Pinned
                            </span>
                          )}
                          {c.timestampRef !== undefined && (
                            <button
                              type="button"
                              onClick={() => seekTo(c.timestampRef!)}
                              className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-mono text-[11px] font-semibold hover:bg-emerald-500/25 transition"
                            >
                              @{formatPaddedTime(c.timestampRef)}
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-[var(--sf-text)]/90 leading-relaxed">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar: Chronological Topic Queue */}
      <aside className="xl:col-span-4 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--sf-text)]">
            Up Next (Topic Chronological)
          </h2>
          <span className="text-[11px] font-mono text-[var(--sf-text-muted)]">
            No Algorithm
          </span>
        </div>

        <div className="space-y-3">
          {relatedVideos.map((rel) => {
            const relCh = channels.find((c) => c.id === rel.channelId);
            const relSentiment = getSentimentPercent(rel.likes, rel.dislikes);
            return (
              <Link
                key={rel.id}
                to={`/watch/${rel.id}`}
                className="group flex gap-3 p-2.5 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] hover:border-amber-500/45 transition"
              >
                <div className="relative w-40 aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                  <img
                    src={rel.thumbnailUrl}
                    alt={rel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 font-mono text-[10px] font-semibold text-white">
                    {formatTime(rel.durationSeconds)}
                  </span>
                </div>

                <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                  <div>
                    <h3 className="text-xs sm:text-sm font-semibold text-[var(--sf-text)] group-hover:text-[var(--sf-accent)] line-clamp-2 leading-snug transition">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-[var(--sf-text-muted)] mt-1 truncate">
                      {relCh?.name}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--sf-text-muted)]">
                    <span>{formatCompactNumber(rel.views)} views</span>
                    <span className="font-mono text-emerald-400 font-semibold">
                      {relSentiment}% 👍
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
