export type VideoCategory =
  | 'Tech'
  | 'Engineering'
  | 'Science'
  | 'Design'
  | 'Music'
  | 'Tutorials';

export type SegmentType = 'Intro' | 'Sponsor' | 'Self-Promo' | 'Filler';

export type QualityPreset = 'Auto' | '1080p' | '720p' | '480p' | 'Audio-Only';

export type TranscodeStageStatus = 'queued' | 'processing' | 'ready';

export interface TranscodeProfile {
  label: Exclude<QualityPreset, 'Auto'>;
  bitrateKbps: number;
  resolution: string;
  status: TranscodeStageStatus;
  progress: number;
}

export interface Chapter {
  id: string;
  timeSeconds: number;
  title: string;
}

export interface SponsorSegment {
  id: string;
  startSeconds: number;
  endSeconds: number;
  type: SegmentType;
  label?: string;
  votes: number;
}

export interface HelpfulnessTag {
  label: string;
  count: number;
  userVoted?: boolean;
}

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

export interface Channel {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  subscriberCount: number;
  verified: boolean;
  joinedAt: string;
  location?: string;
  links?: { label: string; url: string }[];
}

export interface Video {
  id: string;
  title: string;
  description: string;
  category: VideoCategory;
  tags: string[];
  channelId: string;
  streamUrl: string;
  streamType: 'hls' | 'mp4' | 'local';
  localBlobId?: string;
  thumbnailUrl: string;
  localThumbnailBlobId?: string;
  durationSeconds: number;
  publishedAt: string;
  views: number;
  likes: number;
  dislikes: number;
  userReaction?: 'like' | 'dislike' | null;
  helpfulnessTags: HelpfulnessTag[];
  chapters: Chapter[];
  sponsorSegments: SponsorSegment[];
  subtitles?: SubtitleCue[];
  availableQualities: QualityPreset[];
  transcodeProfiles?: TranscodeProfile[];
  isLongForm?: boolean;
}

export interface TimestampNote {
  id: string;
  videoId: string;
  timeSeconds: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  videoId: string;
  authorName: string;
  authorHandle: string;
  authorAvatarColor: string;
  content: string;
  createdAt: string;
  likes: number;
  pinned?: boolean;
  timestampRef?: number;
}

export type FeedTab =
  | 'all'
  | 'subscriptions'
  | 'explore'
  | 'deep-dives'
  | 'watch-later';

export type ThemeMode = 'night' | 'day';

export interface UserPreferences {
  theme: ThemeMode;
  autoSkipSegments: boolean;
  defaultPlaybackRate: number;
  focusMode: boolean;
  captionsEnabled: boolean;
  sidebarCollapsed: boolean;
}

export interface StorageConfig {
  mode: 'indexeddb' | 'cloud';
  supabaseUrl?: string;
  r2BucketUrl?: string;
}
