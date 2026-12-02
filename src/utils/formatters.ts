import { Chapter, Video } from '../types/video';

/**
 * Formats seconds into HH:MM:SS or MM:SS timestamp strings.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Formats seconds with leading zero minutes (e.g., 04:12) for notes and chapter lists.
 */
export function formatPaddedTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Parses timestamp string (MM:SS or HH:MM:SS) to total seconds.
 */
export function parseTimeToSeconds(timestamp: string): number | null {
  const parts = timestamp.trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

/**
 * Extracts clickable chapters from video description lines like:
 * "00:00 Introduction" or "1:23:45 - Closing Remarks"
 */
export function parseChaptersFromDescription(description: string): Chapter[] {
  const lines = description.split(/\r?\n/);
  const chapters: Chapter[] = [];
  const regex = /^(?:\[?((?:\d{1,2}:)?\d{1,2}:\d{2})\]?)\s*[-–—|]?\s*(.+)$/;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const match = trimmed.match(regex);
    if (!match) continue;
    const seconds = parseTimeToSeconds(match[1]);
    const title = match[2].trim();
    if (seconds !== null && title.length > 0) {
      chapters.push({
        id: `ch-${seconds}-${i}`,
        timeSeconds: seconds,
        title,
      });
    }
  }

  return chapters
    .sort((a, b) => a.timeSeconds - b.timeSeconds)
    .filter((ch, idx, arr) => idx === 0 || ch.timeSeconds !== arr[idx - 1].timeSeconds);
}

/**
 * Formats large numbers compactly (e.g., 14.8K, 1.2M) while preserving exact numbers on hover.
 */
export function formatCompactNumber(num: number): string {
  if (num < 1000) return num.toLocaleString();
  if (num < 1_000_000) {
    const val = num / 1000;
    return `${val >= 100 ? Math.round(val) : val.toFixed(1).replace(/\.0$/, '')}K`;
  }
  const val = num / 1_000_000;
  return `${val >= 100 ? Math.round(val) : val.toFixed(1).replace(/\.0$/, '')}M`;
}

/**
 * Computes positive sentiment percentage (0–100) from likes and dislikes.
 */
export function getSentimentPercent(likes: number, dislikes: number): number {
  const total = likes + dislikes;
  if (total === 0) return 100;
  return Math.round((likes / total) * 1000) / 10;
}

/**
 * Returns human-friendly relative date string.
 */
export function formatRelativeTime(isoDate: string): string {
  const then = new Date(isoDate).getTime();
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));

  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}mo ago`;
  return `${Math.floor(diffMonth / 12)}y ago`;
}

/**
 * Fuzzy filters a video against a search query by title, tags, category, and channel name.
 */
export function fuzzyMatchVideo(
  video: Video,
  channelName: string,
  query: string
): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const haystack = [
    video.title,
    video.category,
    channelName,
    ...video.tags,
  ]
    .join(' ')
    .toLowerCase();

  // Direct substring match
  const terms = normalized.split(/\s+/).filter(Boolean);
  if (terms.every((term) => haystack.includes(term))) {
    return true;
  }

  // Fallback character-order fuzzy match on title + channel
  const compactTarget = `${video.title} ${channelName}`.toLowerCase();
  let tIdx = 0;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === ' ') continue;
    tIdx = compactTarget.indexOf(ch, tIdx);
    if (tIdx === -1) return false;
    tIdx++;
  }
  return true;
}

/**
 * Creates a clean URL-safe filename slug.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60) || 'streamforge-notes';
}
