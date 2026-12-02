import { Channel, Comment, TimestampNote, Video, VideoCategory } from '../types/video';

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createThumbnailSvg(
  title: string,
  subtitle: string,
  category: VideoCategory,
  accentA: string,
  accentB: string,
  badge: string
): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').slice(0, 38);
  const safeSub = subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#141416"/>
          <stop offset="55%" stop-color="#1b1c20"/>
          <stop offset="100%" stop-color="#111214"/>
        </linearGradient>
        <radialGradient id="glowA" cx="22%" cy="28%" r="55%">
          <stop offset="0%" stop-color="${accentA}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${accentA}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="glowB" cx="84%" cy="78%" r="50%">
          <stop offset="0%" stop-color="${accentB}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${accentB}" stop-opacity="0"/>
        </radialGradient>
        <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="1280" height="720" fill="url(#bg)"/>
      <rect width="1280" height="720" fill="url(#grid)"/>
      <rect width="1280" height="720" fill="url(#glowA)"/>
      <rect width="1280" height="720" fill="url(#glowB)"/>

      <!-- Geometric signal waves -->
      <circle cx="990" cy="300" r="190" fill="none" stroke="${accentA}" stroke-opacity="0.18" stroke-width="2"/>
      <circle cx="990" cy="300" r="135" fill="none" stroke="${accentB}" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="10 8"/>
      <circle cx="990" cy="300" r="76" fill="${accentA}" fill-opacity="0.12" stroke="${accentA}" stroke-opacity="0.55" stroke-width="2"/>
      <path d="M972 268 L1024 300 L972 332 Z" fill="${accentA}" fill-opacity="0.9"/>

      <!-- Category Pill -->
      <rect x="72" y="76" width="180" height="42" rx="21" fill="${accentA}" fill-opacity="0.18" stroke="${accentA}" stroke-opacity="0.5"/>
      <text x="162" y="103" text-anchor="middle" fill="${accentA}" font-family="system-ui, sans-serif" font-size="18" font-weight="700" letter-spacing="1.5">${category.toUpperCase()}</text>

      <!-- Codec / Format Badge -->
      <rect x="270" y="76" width="144" height="42" rx="21" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.16)"/>
      <text x="342" y="103" text-anchor="middle" fill="#EAEAEA" font-family="monospace" font-size="17" font-weight="600">${badge}</text>

      <!-- Main Title -->
      <text x="72" y="455" fill="#F5F5F5" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="800" letter-spacing="-1">${safeTitle}</text>
      <text x="72" y="512" fill="#A8A8B3" font-family="system-ui, -apple-system, sans-serif" font-size="27" font-weight="500">${safeSub}</text>

      <!-- Bottom editorial bar -->
      <rect x="72" y="592" width="1136" height="2" fill="rgba(255,255,255,0.1)"/>
      <text x="72" y="638" fill="${accentB}" font-family="monospace" font-size="18" font-weight="600">STREAMFORGE // ZERO-ALGORITHM ARCHIVE</text>
    </svg>
  `);
}

function createAvatarSvg(initials: string, bgA: string, bgB: string): string {
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
      <defs>
        <linearGradient id="av" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${bgA}"/>
          <stop offset="100%" stop-color="${bgB}"/>
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="64" fill="url(#av)"/>
      <text x="64" y="76" text-anchor="middle" fill="#121212" font-family="system-ui, sans-serif" font-size="46" font-weight="800">${initials}</text>
    </svg>
  `);
}

function createBannerSvg(accentA: string, accentB: string, label: string): string {
  return svgToDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 320" width="1400" height="320">
      <defs>
        <linearGradient id="bn" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#151518"/>
          <stop offset="50%" stop-color="#1E1F24"/>
          <stop offset="100%" stop-color="#141416"/>
        </linearGradient>
      </defs>
      <rect width="1400" height="320" fill="url(#bn)"/>
      <circle cx="1180" cy="140" r="240" fill="${accentA}" fill-opacity="0.14"/>
      <circle cx="240" cy="280" r="200" fill="${accentB}" fill-opacity="0.12"/>
      <text x="80" y="185" fill="rgba(255,255,255,0.08)" font-family="system-ui, sans-serif" font-size="96" font-weight="900" letter-spacing="6">${label.toUpperCase()}</text>
    </svg>
  `);
}

export const SEED_CHANNELS: Channel[] = [
  {
    id: 'ch-systems-craft',
    name: 'Systems & Craft',
    handle: '@systemscraft',
    avatarUrl: createAvatarSvg('SC', '#F59E0B', '#D97706'),
    bannerUrl: createBannerSvg('#F59E0B', '#10B981', 'Systems & Craft'),
    bio: 'Deep architectural breakdowns of distributed systems, media pipelines, and local-first software without sensationalist thumbnails.',
    subscriberCount: 184200,
    verified: true,
    joinedAt: '2023-03-14T10:00:00Z',
    location: 'Zurich, CH',
    links: [{ label: 'Architecture Notes', url: 'https://example.com/notes' }],
  },
  {
    id: 'ch-kernel-lab',
    name: 'Kernel Lab',
    handle: '@kernellab',
    avatarUrl: createAvatarSvg('KL', '#10B981', '#059669'),
    bannerUrl: createBannerSvg('#10B981', '#3B82F6', 'Kernel Lab'),
    bio: 'Low-level engineering, Rust internals, WebAssembly runtimes, and deterministic performance benchmarking.',
    subscriberCount: 92400,
    verified: true,
    joinedAt: '2023-07-02T10:00:00Z',
    location: 'Berlin, DE',
  },
  {
    id: 'ch-orbital-science',
    name: 'Orbital Mechanics',
    handle: '@orbitalscience',
    avatarUrl: createAvatarSvg('OM', '#38BDF8', '#0284C7'),
    bannerUrl: createBannerSvg('#38BDF8', '#A855F7', 'Orbital Mechanics'),
    bio: 'Physics simulations, optical telemetry, and open-data astrophysics visualizations.',
    subscriberCount: 310500,
    verified: true,
    joinedAt: '2022-11-18T10:00:00Z',
    location: 'Pasadena, US',
  },
  {
    id: 'ch-atelier-grid',
    name: 'Atelier Grid',
    handle: '@ateliergrid',
    avatarUrl: createAvatarSvg('AG', '#FB923C', '#EA580C'),
    bannerUrl: createBannerSvg('#FB923C', '#F59E0B', 'Atelier Grid'),
    bio: 'Ergonomic typography, zero-glare dark UI palettes, spatial design systems, and tactile web interactions.',
    subscriberCount: 74900,
    verified: true,
    joinedAt: '2024-01-09T10:00:00Z',
    location: 'Kyoto, JP',
  },
  {
    id: 'ch-modular-waves',
    name: 'Modular Waves',
    handle: '@modularwaves',
    avatarUrl: createAvatarSvg('MW', '#A78BFA', '#7C3AED'),
    bannerUrl: createBannerSvg('#A78BFA', '#EC4899', 'Modular Waves'),
    bio: 'Hardware synthesis, ambient live sessions, and spatial acoustics recorded in lossless master chains.',
    subscriberCount: 51200,
    verified: false,
    joinedAt: '2024-04-22T10:00:00Z',
    location: 'Montreal, CA',
  },
  {
    id: 'ch-forge-academy',
    name: 'Forge Academy',
    handle: '@forgeacademy',
    avatarUrl: createAvatarSvg('FA', '#34D399', '#10B981'),
    bannerUrl: createBannerSvg('#34D399', '#F59E0B', 'Forge Academy'),
    bio: 'Hands-on coding tutorials with zero fluff, full Git diffs, and timestamped reference chapters.',
    subscriberCount: 128600,
    verified: true,
    joinedAt: '2023-09-05T10:00:00Z',
    location: 'Toronto, CA',
  },
];

export const SEED_VIDEOS: Video[] = [
  {
    id: 'vid-hls-abr-architecture',
    title: 'Zero-Cost Adaptive HLS Streaming Architecture Explained',
    description: `How modern adaptive bitrate (ABR) streaming works under the hood using segmented MPEG-TS / fMP4 manifests, client-side bandwidth estimation, and zero-egress edge caching.

00:00 Introduction & Why ABR Matters
00:42 Master Manifests vs Media Playlists
02:15 Buffer Target & Bandwidth Estimation
04:30 Client-Side Codec Switching with hls.js
07:10 Local-First IndexedDB Persistence`,
    category: 'Tech',
    tags: ['hls', 'streaming', 'architecture', 'abr', 'indexeddb'],
    channelId: 'ch-systems-craft',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    streamType: 'hls',
    thumbnailUrl: createThumbnailSvg(
      'Adaptive HLS Architecture',
      'Zero-egress edge caching, manifests & ABR switching',
      'Tech',
      '#F59E0B',
      '#10B981',
      'HLS .M3U8'
    ),
    durationSeconds: 1122, // 18:42 (Deep Dive > 15m)
    publishedAt: '2026-11-29T16:30:00Z',
    views: 84210,
    likes: 6412,
    dislikes: 118,
    helpfulnessTags: [
      { label: 'No Fluff', count: 842 },
      { label: 'Accurate Diagrams', count: 615 },
      { label: 'Timestamped', count: 403 },
    ],
    chapters: [
      { id: 'c1-1', timeSeconds: 0, title: 'Introduction & Why ABR Matters' },
      { id: 'c1-2', timeSeconds: 42, title: 'Master Manifests vs Media Playlists' },
      { id: 'c1-3', timeSeconds: 135, title: 'Buffer Target & Bandwidth Estimation' },
      { id: 'c1-4', timeSeconds: 270, title: 'Client-Side Codec Switching with hls.js' },
      { id: 'c1-5', timeSeconds: 430, title: 'Local-First IndexedDB Persistence' },
    ],
    sponsorSegments: [
      {
        id: 'sp-1-intro',
        startSeconds: 0,
        endSeconds: 14,
        type: 'Intro',
        label: 'Channel title card',
        votes: 48,
      },
      {
        id: 'sp-1-sponsor',
        startSeconds: 88,
        endSeconds: 118,
        type: 'Sponsor',
        label: 'Cloud edge host sponsor read',
        votes: 134,
      },
    ],
    subtitles: [
      { start: 0, end: 6, text: 'Welcome to Systems & Craft. Today we dissect adaptive bitrate HLS streaming.' },
      { start: 6, end: 14, text: 'Instead of serving one monolithic MP4, HLS splits media into short 4-to-6 second segments.' },
      { start: 14, end: 24, text: 'The player fetches a master .m3u8 playlist listing every available resolution ladder.' },
      { start: 24, end: 36, text: 'When network throughput drops, hls.js smoothly steps down to 720p or 480p without stalling.' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: true,
  },
  {
    id: 'vid-deterministic-engines',
    title: 'Building Deterministic Video Pipelines in WebAssembly',
    description: `A deep engineering walkthrough of compiling C/Rust media filters to WASM, zero-copy SharedArrayBuffer rings, and frame-accurate canvas extraction.

00:00 Problem Statement: Frame Jitter
01:10 Memory Ownership Across JS & WASM
03:20 Hardware Decode vs Software Filters
05:45 Real-Time Benchmark Results`,
    category: 'Engineering',
    tags: ['webassembly', 'rust', 'video-engine', 'performance', 'ffmpeg'],
    channelId: 'ch-kernel-lab',
    streamUrl: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    streamType: 'hls',
    thumbnailUrl: createThumbnailSvg(
      'Deterministic WASM Pipelines',
      'Zero-copy buffers & frame-accurate decoding',
      'Engineering',
      '#10B981',
      '#38BDF8',
      'HLS ABR'
    ),
    durationSeconds: 1455, // 24:15 (Deep Dive > 15m)
    publishedAt: '2026-11-27T11:00:00Z',
    views: 53900,
    likes: 4920,
    dislikes: 84,
    helpfulnessTags: [
      { label: 'Production Benchmarks', count: 521 },
      { label: 'Zero Clickbait', count: 478 },
      { label: 'Well-Paced', count: 312 },
    ],
    chapters: [
      { id: 'c2-1', timeSeconds: 0, title: 'Problem Statement: Frame Jitter' },
      { id: 'c2-2', timeSeconds: 70, title: 'Memory Ownership Across JS & WASM' },
      { id: 'c2-3', timeSeconds: 200, title: 'Hardware Decode vs Software Filters' },
      { id: 'c2-4', timeSeconds: 345, title: 'Real-Time Benchmark Results' },
    ],
    sponsorSegments: [
      {
        id: 'sp-2-self',
        startSeconds: 165,
        endSeconds: 192,
        type: 'Self-Promo',
        label: 'WASM handbook plug',
        votes: 76,
      },
    ],
    subtitles: [
      { start: 0, end: 8, text: 'Frame accuracy in the browser starts with understanding presentation timestamps.' },
      { start: 8, end: 18, text: 'By pinning decode workers off the main UI thread, scrubbing stays locked at 60fps.' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: true,
  },
  {
    id: 'vid-timecode-telemetry',
    title: 'Optical Timecodes & Deep-Space Signal Synchronization',
    description: `How optical telemetry links maintain sub-millisecond phase lock across millions of kilometers using error-correcting frame headers.

00:00 Signal Attenuation at Scale
00:25 Frame Sync & Reed-Solomon Coding
00:55 Doppler Drift Compensation
01:25 Live Telemetry Demo`,
    category: 'Science',
    tags: ['telemetry', 'signal-processing', 'physics', 'aerospace'],
    channelId: 'ch-orbital-science',
    streamUrl: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    streamType: 'hls',
    thumbnailUrl: createThumbnailSvg(
      'Optical Timecode Telemetry',
      'Sub-millisecond phase lock & Reed-Solomon ECC',
      'Science',
      '#38BDF8',
      '#A78BFA',
      'fMP4 HLS'
    ),
    durationSeconds: 754, // 12:34
    publishedAt: '2026-11-24T19:15:00Z',
    views: 142800,
    likes: 11240,
    dislikes: 215,
    helpfulnessTags: [
      { label: 'Cite Sources', count: 930 },
      { label: 'Clear Math', count: 688 },
      { label: 'High Signal', count: 540 },
    ],
    chapters: [
      { id: 'c3-1', timeSeconds: 0, title: 'Signal Attenuation at Scale' },
      { id: 'c3-2', timeSeconds: 25, title: 'Frame Sync & Reed-Solomon Coding' },
      { id: 'c3-3', timeSeconds: 55, title: 'Doppler Drift Compensation' },
      { id: 'c3-4', timeSeconds: 85, title: 'Live Telemetry Demo' },
    ],
    sponsorSegments: [
      {
        id: 'sp-3-filler',
        startSeconds: 40,
        endSeconds: 52,
        type: 'Filler',
        label: 'Brief equipment transition',
        votes: 29,
      },
    ],
    subtitles: [
      { start: 0, end: 7, text: 'Every telemetry frame carries an embedded monotonic timecode for drift recovery.' },
      { start: 7, end: 15, text: 'Notice how the visual test pattern validates packet ordering in real time.' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: false,
  },
  {
    id: 'vid-ergonomic-dark-ui',
    title: 'Designing Zero-Glare Dark Interfaces for Long Study Sessions',
    description: `Why pure #000000 black causes halation on OLED and LCD screens, and how #121212 charcoal surfaces with warm amber accents protect visual comfort.

00:00 The Halation Problem with Pure Black
00:22 Contrast Ratios & Paper White (#FAFAFA)
00:48 Semantic Color Tokens for Focus
01:15 Motion & Cognitive Calm`,
    category: 'Design',
    tags: ['ui-ux', 'ergonomics', 'typography', 'dark-mode', 'accessibility'],
    channelId: 'ch-atelier-grid',
    streamUrl: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4',
    streamType: 'mp4',
    thumbnailUrl: createThumbnailSvg(
      'Zero-Glare Ergonomic UI',
      'Charcoal surfaces, paper whites & visual calm',
      'Design',
      '#FB923C',
      '#F59E0B',
      '720P MP4'
    ),
    durationSeconds: 968, // 16:08 (Deep Dive > 15m)
    publishedAt: '2026-11-21T09:45:00Z',
    views: 67320,
    likes: 5890,
    dislikes: 92,
    helpfulnessTags: [
      { label: 'Actionable Tokens', count: 710 },
      { label: 'WCAG Verified', count: 492 },
      { label: 'Calm Pacing', count: 388 },
    ],
    chapters: [
      { id: 'c4-1', timeSeconds: 0, title: 'The Halation Problem with Pure Black' },
      { id: 'c4-2', timeSeconds: 22, title: 'Contrast Ratios & Paper White (#FAFAFA)' },
      { id: 'c4-3', timeSeconds: 48, title: 'Semantic Color Tokens for Focus' },
      { id: 'c4-4', timeSeconds: 75, title: 'Motion & Cognitive Calm' },
    ],
    sponsorSegments: [
      {
        id: 'sp-4-sponsor',
        startSeconds: 12,
        endSeconds: 21,
        type: 'Sponsor',
        label: 'Type foundry partner',
        votes: 64,
      },
    ],
    subtitles: [
      { start: 0, end: 8, text: 'Reducing eye fatigue starts by replacing harsh #000000 with neutral #121212 charcoal.' },
      { start: 8, end: 18, text: 'Warm amber accents guide attention without triggering peripheral glare.' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: true,
  },
  {
    id: 'vid-spatial-analog-synth',
    title: 'Generative Tape Loops & Modular Polyphony — Live Session',
    description: `An uninterrupted studio performance blending analog tape saturation, granular resonators, and binaural room microphones.

00:00 Tape Loop Initialization
00:14 Harmonic Drone Layer
00:28 Polyphonic Sequence Entry
00:41 Analog Fade Out`,
    category: 'Music',
    tags: ['synth', 'ambient', 'modular', 'live-session', 'acoustics'],
    channelId: 'ch-modular-waves',
    streamUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    streamType: 'mp4',
    thumbnailUrl: createThumbnailSvg(
      'Generative Tape & Synth',
      'Analog saturation & live binaural acoustics',
      'Music',
      '#A78BFA',
      '#EC4899',
      'LOSSLESS'
    ),
    durationSeconds: 288, // 4:48
    publishedAt: '2026-11-18T21:10:00Z',
    views: 31450,
    likes: 2890,
    dislikes: 34,
    helpfulnessTags: [
      { label: 'Clear Audio', count: 612 },
      { label: 'Uninterrupted', count: 405 },
    ],
    chapters: [
      { id: 'c5-1', timeSeconds: 0, title: 'Tape Loop Initialization' },
      { id: 'c5-2', timeSeconds: 14, title: 'Harmonic Drone Layer' },
      { id: 'c5-3', timeSeconds: 28, title: 'Polyphonic Sequence Entry' },
      { id: 'c5-4', timeSeconds: 41, title: 'Analog Fade Out' },
    ],
    sponsorSegments: [
      {
        id: 'sp-5-intro',
        startSeconds: 0,
        endSeconds: 6,
        type: 'Intro',
        label: 'Studio title card',
        votes: 22,
      },
    ],
    subtitles: [
      { start: 0, end: 10, text: '[Warm analog tape hiss and harmonic overtones fade in]' },
      { start: 10, end: 22, text: '[Resonant low-pass filter sweep across stereo field]' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: false,
  },
  {
    id: 'vid-indexeddb-storage-tutorial',
    title: 'Local-First Storage Adapters: IndexedDB to Cloud R2 in 10 Minutes',
    description: `Step-by-step React 19 + TypeScript tutorial on building a clean StorageService interface that persists Blobs locally in IndexedDB and switches to S3/R2 via env vars.

00:00 Designing the StorageAdapter Interface
00:10 Storing Video Blobs in IndexedDB
00:20 Generating Canvas Frame Thumbnails
00:28 Wiring Environment Variable Hooks`,
    category: 'Tutorials',
    tags: ['react', 'typescript', 'indexeddb', 'tutorial', 'architecture'],
    channelId: 'ch-forge-academy',
    streamUrl: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
    streamType: 'mp4',
    thumbnailUrl: createThumbnailSvg(
      'Local-First Storage Tutorial',
      'IndexedDB blobs + seamless R2/Supabase hooks',
      'Tutorials',
      '#34D399',
      '#F59E0B',
      'REACT 19'
    ),
    durationSeconds: 502, // 8:22
    publishedAt: '2026-11-15T14:20:00Z',
    views: 98400,
    likes: 8740,
    dislikes: 142,
    helpfulnessTags: [
      { label: 'Accurate Code', count: 1120 },
      { label: 'No Fluff', count: 890 },
      { label: 'Copy-Paste Ready', count: 645 },
    ],
    chapters: [
      { id: 'c6-1', timeSeconds: 0, title: 'Designing the StorageAdapter Interface' },
      { id: 'c6-2', timeSeconds: 10, title: 'Storing Video Blobs in IndexedDB' },
      { id: 'c6-3', timeSeconds: 20, title: 'Generating Canvas Frame Thumbnails' },
      { id: 'c6-4', timeSeconds: 28, title: 'Wiring Environment Variable Hooks' },
    ],
    sponsorSegments: [
      {
        id: 'sp-6-sponsor',
        startSeconds: 6,
        endSeconds: 13,
        type: 'Sponsor',
        label: 'Dev tool sponsor',
        votes: 91,
      },
    ],
    subtitles: [
      { start: 0, end: 8, text: 'Let us define a clean StorageAdapter interface so our UI stays storage-agnostic.' },
      { start: 8, end: 18, text: 'IndexedDB lets us persist multi-megabyte video blobs locally with zero server costs.' },
    ],
    availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
    isLongForm: false,
  },
];

export const SEED_NOTES: TimestampNote[] = [
  {
    id: 'note-seed-1',
    videoId: 'vid-hls-abr-architecture',
    timeSeconds: 42,
    content: '**Master vs Media Playlist**: Master `.m3u8` declares bandwidth tiers; media playlists list exact `.ts` or `.m4s` segment URLs.',
    createdAt: '2026-11-30T10:15:00Z',
    updatedAt: '2026-11-30T10:15:00Z',
  },
  {
    id: 'note-seed-2',
    videoId: 'vid-hls-abr-architecture',
    timeSeconds: 135,
    content: 'Keep `maxBufferLength` balanced (e.g. 30s) so ABR reacts fast without wasting mobile bandwidth.',
    createdAt: '2026-11-30T10:19:00Z',
    updatedAt: '2026-11-30T10:19:00Z',
  },
  {
    id: 'note-seed-3',
    videoId: 'vid-indexeddb-storage-tutorial',
    timeSeconds: 10,
    content: 'Use `URL.createObjectURL(blob)` for IndexedDB playback and revoke object URLs on unmount to avoid memory leaks.',
    createdAt: '2026-11-28T15:05:00Z',
    updatedAt: '2026-11-28T15:05:00Z',
  },
];

export const SEED_COMMENTS: Comment[] = [
  {
    id: 'cmt-1',
    videoId: 'vid-hls-abr-architecture',
    authorName: 'Elena Vance',
    authorHandle: '@elenavance',
    authorAvatarColor: '#F59E0B',
    content: 'Having the public dislike ratio and chapters right on the scrub bar makes studying technical talks 10x faster. Appreciate the clean manifest diagram at @00:42!',
    createdAt: '2026-11-30T08:12:00Z',
    likes: 184,
    pinned: true,
    timestampRef: 42,
  },
  {
    id: 'cmt-2',
    videoId: 'vid-hls-abr-architecture',
    authorName: 'Marcus Chen',
    authorHandle: '@mchen_dev',
    authorAvatarColor: '#10B981',
    content: 'Tested the Auto-Skip toggle on the sponsor segment — jumped cleanly from 1:28 to 1:58 without audio pops.',
    createdAt: '2026-11-30T11:45:00Z',
    likes: 73,
    timestampRef: 88,
  },
  {
    id: 'cmt-3',
    videoId: 'vid-deterministic-engines',
    authorName: 'Priya Nair',
    authorHandle: '@priya_systems',
    authorAvatarColor: '#38BDF8',
    content: 'The SharedArrayBuffer ring explanation at @01:10 saved us from an entire sprint of trial-and-error.',
    createdAt: '2026-11-28T14:20:00Z',
    likes: 96,
    pinned: true,
    timestampRef: 70,
  },
  {
    id: 'cmt-4',
    videoId: 'vid-indexeddb-storage-tutorial',
    authorName: 'Liam O’Connor',
    authorHandle: '@liam_ui',
    authorAvatarColor: '#A78BFA',
    content: 'Local-first IndexedDB storage + optional R2 env vars is the cleanest zero-cost architecture I have seen for an MVP.',
    createdAt: '2026-11-20T17:30:00Z',
    likes: 142,
  },
];
