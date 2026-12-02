import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Cpu,
  Film,
  Image as ImageIcon,
  Layers,
  ListTree,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SegmentType,
  SponsorSegment,
  TranscodeProfile,
  Video,
  VideoCategory,
} from '../types/video';
import {
  formatTime,
  parseChaptersFromDescription,
  parseTimeToSeconds,
} from '../utils/formatters';

interface UploadModalProps {
  mode?: 'modal' | 'page';
  isOpen?: boolean;
  onClose?: () => void;
}

const CATEGORIES: VideoCategory[] = [
  'Tech',
  'Engineering',
  'Science',
  'Design',
  'Music',
  'Tutorials',
];

const INITIAL_PIPELINE: TranscodeProfile[] = [
  { label: '1080p', bitrateKbps: 5200, resolution: '1920×1080', status: 'queued', progress: 0 },
  { label: '720p', bitrateKbps: 2800, resolution: '1280×720', status: 'queued', progress: 0 },
  { label: '480p', bitrateKbps: 1200, resolution: '854×480', status: 'queued', progress: 0 },
  { label: 'Audio-Only', bitrateKbps: 160, resolution: 'AAC 160k', status: 'queued', progress: 0 },
];

const ACCEPTED_EXTENSIONS = ['.mp4', '.webm', '.mov'];

export const UploadModal: React.FC<UploadModalProps> = ({
  mode = 'modal',
  isOpen = true,
  onClose,
}) => {
  const { channels, saveUploadedVideo, loadVideo } = useApp();
  const navigate = useNavigate();

  const [dragActive, setDragActive] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<VideoCategory>('Tech');
  const [channelId, setChannelId] = useState<string>(
    channels[0]?.id ?? 'ch-systems-craft'
  );
  const [tagsInput, setTagsInput] = useState('engineering, architecture, local-first');
  const [description, setDescription] = useState(
    '00:00 Introduction & Goals\n00:15 Core Architecture\n00:35 Live Walkthrough & Benchmark'
  );

  // Thumbnail Studio state
  const [thumbMode, setThumbMode] = useState<'frame' | 'upload'>('frame');
  const [frameTime, setFrameTime] = useState<number>(0);
  const [capturedThumbUrl, setCapturedThumbUrl] = useState<string | null>(null);
  const [capturedThumbBlob, setCapturedThumbBlob] = useState<Blob | null>(null);

  // Sponsor / Filler segments state
  const [segments, setSegments] = useState<SponsorSegment[]>([]);
  const [segType, setSegType] = useState<SegmentType>('Sponsor');
  const [segStart, setSegStart] = useState('00:05');
  const [segEnd, setSegEnd] = useState('00:12');

  // Upload + Simulated HLS Transcoding Pipeline state
  const [isPublishing, setIsPublishing] = useState(false);
  const [ingestProgress, setIngestProgress] = useState(0);
  const [pipeline, setPipeline] = useState<TranscodeProfile[]>(INITIAL_PIPELINE);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const probeVideoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (channels.length > 0 && !channels.some((c) => c.id === channelId)) {
      setChannelId(channels[0].id);
    }
  }, [channels, channelId]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const parsedChapters = useMemo(
    () => parseChaptersFromDescription(description),
    [description]
  );

  const drawFrameToCanvas = (videoEl: HTMLVideoElement) => {
    const canvas = canvasRef.current;
    if (!canvas || videoEl.videoWidth === 0) return;
    canvas.width = 640;
    canvas.height = Math.round((videoEl.videoHeight / videoEl.videoWidth) * 640) || 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  };

  const captureCurrentCanvasFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedThumbUrl(dataUrl);
    canvas.toBlob(
      (blob) => {
        if (blob) setCapturedThumbBlob(blob);
      },
      'image/jpeg',
      0.9
    );
  };

  const handleVideoFileSelect = (file: File) => {
    setFileError(null);
    const lowerName = file.name.toLowerCase();
    const validExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const validMime =
      file.type.startsWith('video/') ||
      ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type);

    if (!validExt && !validMime) {
      setFileError('Unsupported file format. Please upload an .mp4, .webm, or .mov file.');
      return;
    }

    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    const objectUrl = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoPreviewUrl(objectUrl);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
    }
    setCapturedThumbUrl(null);
    setCapturedThumbBlob(null);
    setFrameTime(0);
  };

  const handleCustomThumbSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFileError('Thumbnail must be an image file (.png, .jpg, .webp).');
      return;
    }
    const url = URL.createObjectURL(file);
    setCapturedThumbUrl(url);
    setCapturedThumbBlob(file);
    setThumbMode('upload');
  };

  const handleAddSegment = () => {
    const start = parseTimeToSeconds(segStart);
    const end = parseTimeToSeconds(segEnd);
    if (start === null || end === null || end <= start) return;
    setSegments((prev) => [
      ...prev,
      {
        id: `seg-${Date.now()}`,
        startSeconds: start,
        endSeconds: end,
        type: segType,
        votes: 1,
      },
    ]);
  };

  const runSimulatedPipeline = async () => {
    setIngestProgress(0);
    setPipeline(INITIAL_PIPELINE.map((p) => ({ ...p, status: 'queued', progress: 0 })));

    // Stage 1: Ingest progress
    for (let pct = 15; pct <= 100; pct += 17) {
      setIngestProgress(Math.min(100, pct));
      await new Promise((r) => setTimeout(r, 85));
    }

    // Stage 2: Simulated multi-quality HLS ladder transcoding
    const profiles = INITIAL_PIPELINE.map((p) => ({ ...p }));
    for (let idx = 0; idx < profiles.length; idx++) {
      profiles[idx].status = 'processing';
      setPipeline([...profiles]);
      for (const step of [35, 75, 100]) {
        profiles[idx].progress = step;
        setPipeline([...profiles]);
        await new Promise((r) => setTimeout(r, 75));
      }
      profiles[idx].status = 'ready';
      setPipeline([...profiles]);
    }
    return profiles;
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile || !title.trim()) {
      setFileError('Please select a video file and enter a title.');
      return;
    }

    setIsPublishing(true);
    setFileError(null);

    try {
      // Ensure we have a thumbnail blob if user didn't click Capture yet
      let finalThumbBlob = capturedThumbBlob;
      let finalThumbUrl = capturedThumbUrl;
      if (!finalThumbBlob && canvasRef.current && thumbMode === 'frame') {
        finalThumbUrl = canvasRef.current.toDataURL('image/jpeg', 0.9);
        finalThumbBlob = await new Promise<Blob | null>((resolve) =>
          canvasRef.current?.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
        );
      }

      const finalPipeline = await runSimulatedPipeline();

      const tags = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const newVideo: Video = {
        id: `vid-local-${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        category,
        tags: tags.length ? tags : ['creator-upload'],
        channelId,
        streamUrl: videoPreviewUrl ?? '',
        streamType: 'local',
        thumbnailUrl: finalThumbUrl ?? '',
        durationSeconds: Math.max(1, Math.round(durationSeconds || 30)),
        publishedAt: new Date().toISOString(),
        views: 1,
        likes: 1,
        dislikes: 0,
        userReaction: 'like',
        helpfulnessTags: [
          { label: 'Original Creator', count: 1, userVoted: true },
          ...(parsedChapters.length > 0 ? [{ label: 'Timestamped', count: 1 }] : []),
        ],
        chapters: parsedChapters,
        sponsorSegments: segments,
        availableQualities: ['Auto', '1080p', '720p', '480p', 'Audio-Only'],
        transcodeProfiles: finalPipeline,
        isLongForm: durationSeconds > 900,
      };

      const saved = await saveUploadedVideo(
        newVideo,
        videoFile,
        finalThumbBlob ?? undefined
      );

      loadVideo(saved, true);
      onClose?.();
      navigate(`/watch/${saved.id}`);
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : 'Failed to persist video in IndexedDB.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  if (mode === 'modal' && !isOpen) return null;

  const content = (
    <div
      className={`${
        mode === 'modal'
          ? 'w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl'
          : 'w-full max-w-5xl mx-auto rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-xl'
      }`}
    >
      {/* Header */}
      <div className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 bg-[var(--sf-surface)]/95 backdrop-blur-md border-b border-[var(--sf-border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
            <Film className="w-5 h-5 text-[var(--sf-accent)]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--sf-text)]">
              Creator Upload & Processing Studio
            </h2>
            <p className="text-xs text-[var(--sf-text-muted)]">
              Local-first IndexedDB ingest • Canvas frame-grabber • Auto-chapter parser
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload studio"
            className="p-2 rounded-xl hover:bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <form onSubmit={handlePublish} className="p-6 space-y-6">
        {fileError && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-sm text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {/* Step 1: Drag-and-Drop Video Ingest */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) handleVideoFileSelect(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition ${
            dragActive
              ? 'border-amber-400 bg-amber-500/10'
              : videoFile
              ? 'border-emerald-500/50 bg-emerald-500/5'
              : 'border-[var(--sf-border)] hover:border-amber-500/50 bg-[var(--sf-surface-elevated)]/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) handleVideoFileSelect(picked);
            }}
            className="hidden"
          />

          {videoFile ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <CheckCircle2 className="w-9 h-9 text-emerald-400 shrink-0" />
              <div className="text-left">
                <p className="text-sm font-semibold text-[var(--sf-text)]">
                  {videoFile.name}
                </p>
                <p className="text-xs text-[var(--sf-text-muted)] font-mono mt-0.5">
                  {(videoFile.size / (1024 * 1024)).toFixed(2)} MB •{' '}
                  {durationSeconds > 0
                    ? `Duration: ${formatTime(durationSeconds)}`
                    : 'Extracting metadata...'}
                </p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)]">
                Replace File
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
                <UploadCloud className="w-6 h-6 text-[var(--sf-accent)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--sf-text)]">
                Drag & drop your video file here, or click to browse
              </p>
              <p className="text-xs text-[var(--sf-text-muted)]">
                Supports <span className="font-mono">.mp4</span>,{' '}
                <span className="font-mono">.webm</span>, and{' '}
                <span className="font-mono">.mov</span> • Saved directly in browser IndexedDB
              </p>
            </div>
          )}
        </div>

        {/* Hidden Probe Video for Duration & Canvas Frame Grabbing */}
        {videoPreviewUrl && (
          <video
            ref={probeVideoRef}
            src={videoPreviewUrl}
            muted
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) {
                setDurationSeconds(v.duration);
                const initialSeek = Math.min(1, v.duration * 0.15);
                v.currentTime = initialSeek;
                setFrameTime(initialSeek);
              }
            }}
            onSeeked={(e) => {
              drawFrameToCanvas(e.currentTarget);
            }}
            className="hidden"
          />
        )}

        {/* Two-Column Metadata + Interactive Frame-Grabber Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Metadata & Auto-Chapter Parser */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)] mb-1.5">
                Video Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Zero-Copy Video Decoders in TypeScript"
                className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3.5 py-2.5 text-sm text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)] mb-1.5">
                  Topic Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VideoCategory)}
                  className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3 py-2.5 text-sm text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)] mb-1.5">
                  Creator Channel
                </label>
                <select
                  value={channelId}
                  onChange={(e) => setChannelId(e.target.value)}
                  className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3 py-2.5 text-sm text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
                >
                  {channels.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)] mb-1.5">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="rust, hls, design-systems"
                className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3.5 py-2 text-sm text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
                  Description & Auto-Chapter Timestamps
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                  <ListTree className="w-3.5 h-3.5" />
                  {parsedChapters.length} chapters detected
                </span>
              </div>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={'00:00 Introduction\n02:45 Architecture\n08:10 Benchmarks'}
                className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] px-3.5 py-2.5 text-sm font-mono text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
              />

              {/* Live Auto-Chapter Preview */}
              {parsedChapters.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {parsedChapters.map((ch) => (
                    <span
                      key={ch.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] text-xs"
                    >
                      <span className="font-mono text-[var(--sf-accent)] font-semibold">
                        {formatTime(ch.timeSeconds)}
                      </span>
                      <span className="text-[var(--sf-text)] truncate max-w-[160px]">
                        {ch.title}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Frame-Grabber Thumbnail Studio & Segments */}
          <div className="space-y-4">
            <div className="rounded-2xl bg-[var(--sf-surface-elevated)]/60 border border-[var(--sf-border)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sf-text)] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[var(--sf-accent)]" />
                  Thumbnail Studio
                </span>
                <div className="flex items-center gap-1 bg-[var(--sf-surface)] p-1 rounded-lg border border-[var(--sf-border)]">
                  <button
                    type="button"
                    onClick={() => setThumbMode('frame')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      thumbMode === 'frame'
                        ? 'bg-amber-500 text-black font-semibold'
                        : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                    }`}
                  >
                    Frame Grabber
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setThumbMode('upload');
                      thumbInputRef.current?.click();
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      thumbMode === 'upload'
                        ? 'bg-amber-500 text-black font-semibold'
                        : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]'
                    }`}
                  >
                    Custom Image
                  </button>
                </div>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const img = e.target.files?.[0];
                    if (img) handleCustomThumbSelect(img);
                  }}
                  className="hidden"
                />
              </div>

              {/* Canvas / Thumbnail Preview */}
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black border border-[var(--sf-border)] flex items-center justify-center">
                {thumbMode === 'upload' && capturedThumbUrl ? (
                  <img
                    src={capturedThumbUrl}
                    alt="Uploaded thumbnail preview"
                    className="w-full h-full object-cover"
                  />
                ) : videoPreviewUrl ? (
                  <canvas
                    ref={canvasRef}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-4">
                    <ImageIcon className="w-8 h-8 text-[var(--sf-text-muted)] mx-auto mb-1.5 opacity-50" />
                    <p className="text-xs text-[var(--sf-text-muted)]">
                      Upload a video to scrub & grab any exact frame on HTML5 Canvas
                    </p>
                  </div>
                )}

                {capturedThumbUrl && (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-emerald-500/90 text-black text-[11px] font-bold">
                    Thumbnail Ready
                  </span>
                )}
              </div>

              {/* Frame Scrubber Slider */}
              {thumbMode === 'frame' && videoPreviewUrl && durationSeconds > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--sf-text-muted)]">
                      Scrub Frame:{' '}
                      <span className="font-mono text-[var(--sf-accent)] font-semibold">
                        {formatTime(frameTime)}
                      </span>{' '}
                      / {formatTime(durationSeconds)}
                    </span>
                    <button
                      type="button"
                      onClick={captureCurrentCanvasFrame}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 font-semibold transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Capture Frame
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={durationSeconds}
                    step={0.1}
                    value={frameTime}
                    onChange={(e) => {
                      const t = parseFloat(e.target.value);
                      setFrameTime(t);
                      if (probeVideoRef.current) {
                        probeVideoRef.current.currentTime = t;
                      }
                    }}
                    className="w-full sf-range cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Sponsor & Filler Segment Marker */}
            <div className="rounded-2xl bg-[var(--sf-surface-elevated)]/60 border border-[var(--sf-border)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sf-text)] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  Mark Intro / Sponsor Intervals
                </span>
                <span className="text-[11px] text-[var(--sf-text-muted)]">
                  Optional • Auto-skippable
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <select
                  value={segType}
                  onChange={(e) => setSegType(e.target.value as SegmentType)}
                  className="rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2 py-1.5 text-xs text-[var(--sf-text)]"
                >
                  <option value="Intro">Intro</option>
                  <option value="Sponsor">Sponsor</option>
                  <option value="Self-Promo">Self-Promo</option>
                  <option value="Filler">Filler</option>
                </select>
                <input
                  type="text"
                  value={segStart}
                  onChange={(e) => setSegStart(e.target.value)}
                  placeholder="00:05"
                  className="rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs font-mono text-[var(--sf-text)]"
                />
                <input
                  type="text"
                  value={segEnd}
                  onChange={(e) => setSegEnd(e.target.value)}
                  placeholder="00:12"
                  className="rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs font-mono text-[var(--sf-text)]"
                />
                <button
                  type="button"
                  onClick={handleAddSegment}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--sf-surface)] hover:bg-emerald-500/20 border border-[var(--sf-border)] text-xs font-semibold text-emerald-400 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {segments.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {segments.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] text-xs"
                    >
                      <span className="font-semibold text-emerald-400">{s.type}</span>
                      <span className="font-mono text-[var(--sf-text-muted)]">
                        {formatTime(s.startSeconds)}–{formatTime(s.endSeconds)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSegments((prev) => prev.filter((item) => item.id !== s.id))
                        }
                        className="text-[var(--sf-text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Simulated Multi-Quality HLS Transcoding Pipeline */}
        <div className="rounded-2xl bg-[var(--sf-surface-elevated)]/60 border border-[var(--sf-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[var(--sf-accent)]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sf-text)]">
                Multi-Quality HLS Transcoding Pipeline
              </span>
            </div>
            <span className="text-xs font-mono text-[var(--sf-text-muted)]">
              {isPublishing
                ? `Ingesting Blob (${ingestProgress}%)...`
                : 'Ready to package 1080p / 720p / 480p / Audio-Only'}
            </span>
          </div>

          {isPublishing && (
            <div className="w-full h-1.5 rounded-full bg-[var(--sf-surface)] overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-150"
                style={{ width: `${ingestProgress}%` }}
              />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {pipeline.map((stage) => (
              <div
                key={stage.label}
                className="rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] p-3"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--sf-text)]">{stage.label}</span>
                  <span
                    className={`font-mono text-[11px] ${
                      stage.status === 'ready'
                        ? 'text-emerald-400'
                        : stage.status === 'processing'
                        ? 'text-amber-400'
                        : 'text-[var(--sf-text-muted)]'
                    }`}
                  >
                    {stage.status === 'ready'
                      ? 'READY'
                      : stage.status === 'processing'
                      ? `${stage.progress}%`
                      : 'QUEUED'}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-[var(--sf-text-muted)] mt-0.5">
                  {stage.resolution} • {stage.bitrateKbps} kbps
                </p>
                <div className="mt-2 h-1 rounded-full bg-[var(--sf-surface-elevated)] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      stage.status === 'ready' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{ width: `${stage.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Submit */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--sf-border)]">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              disabled={isPublishing}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!videoFile || !title.trim() || isPublishing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold disabled:opacity-45 disabled:cursor-not-allowed transition shadow-lg shadow-amber-500/15"
          >
            <Sparkles className="w-4 h-4" />
            {isPublishing ? 'Transcoding & Publishing...' : 'Publish to StreamForge'}
          </button>
        </div>
      </form>
    </div>
  );

  if (mode === 'page') {
    return <div className="py-2">{content}</div>;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPublishing) onClose?.();
      }}
    >
      {content}
    </div>
  );
};
