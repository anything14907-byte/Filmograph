import React, { useState } from 'react';
import { FastForward, Plus, Scissors, X } from 'lucide-react';
import { SegmentType, SponsorSegment } from '../types/video';
import { formatTime, parseTimeToSeconds } from '../utils/formatters';
import { SEGMENT_COLORS } from './VideoPlayer';

interface SponsorSegmentEditorProps {
  segments: SponsorSegment[];
  currentTime: number;
  autoSkip: boolean;
  onToggleAutoSkip: () => void;
  onSeek: (seconds: number) => void;
  onAddSegment: (segment: SponsorSegment) => Promise<void>;
}

export const SponsorSegmentEditor: React.FC<SponsorSegmentEditorProps> = ({
  segments,
  currentTime,
  autoSkip,
  onToggleAutoSkip,
  onSeek,
  onAddSegment,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [type, setType] = useState<SegmentType>('Sponsor');
  const [startStr, setStartStr] = useState(() => formatTime(currentTime));
  const [endStr, setEndStr] = useState(() => formatTime(currentTime + 15));
  const [label, setLabel] = useState('');

  const handleOpenAdd = () => {
    setStartStr(formatTime(currentTime));
    setEndStr(formatTime(currentTime + 15));
    setIsAdding(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseTimeToSeconds(startStr);
    const end = parseTimeToSeconds(endStr);
    if (s === null || end === null || end <= s) return;

    await onAddSegment({
      id: `seg-${Date.now()}`,
      startSeconds: s,
      endSeconds: end,
      type,
      label: label.trim() || undefined,
      votes: 1,
    });
    setLabel('');
    setIsAdding(false);
  };

  return (
    <div className="rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-[var(--sf-text)]">
            Community Sponsor & Filler Segments
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAutoSkip}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
              autoSkip
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                : 'bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)] border-[var(--sf-border)]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            Auto-Skip: {autoSkip ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => (isAdding ? setIsAdding(false) : handleOpenAdd())}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--sf-surface-elevated)] hover:bg-amber-500/15 text-[var(--sf-text)] border border-[var(--sf-border)] transition"
          >
            {isAdding ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {isAdding ? 'Close' : 'Mark Segment'}
          </button>
        </div>
      </div>

      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] p-3 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end"
        >
          <div>
            <label className="block text-[11px] text-[var(--sf-text-muted)] mb-1">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as SegmentType)}
              className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs text-[var(--sf-text)]"
            >
              <option value="Intro">Intro</option>
              <option value="Sponsor">Sponsor</option>
              <option value="Self-Promo">Self-Promo</option>
              <option value="Filler">Filler</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--sf-text-muted)] mb-1">
              Start (MM:SS)
            </label>
            <input
              type="text"
              value={startStr}
              onChange={(e) => setStartStr(e.target.value)}
              className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs font-mono text-[var(--sf-text)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--sf-text-muted)] mb-1">
              End (MM:SS)
            </label>
            <input
              type="text"
              value={endStr}
              onChange={(e) => setEndStr(e.target.value)}
              className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs font-mono text-[var(--sf-text)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--sf-text-muted)] mb-1">
              Label (optional)
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Ad read"
              className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-2.5 py-1.5 text-xs text-[var(--sf-text)]"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition"
          >
            Save Marker
          </button>
        </form>
      )}

      {segments.length === 0 ? (
        <p className="text-xs text-[var(--sf-text-muted)]">
          No sponsor or filler segments marked yet. Help viewers save time by marking non-content intervals.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {segments.map((seg) => {
            const palette = SEGMENT_COLORS[seg.type];
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => onSeek(seg.endSeconds)}
                title={`Click to jump past this ${seg.type} (${formatTime(seg.endSeconds)})`}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition hover:brightness-110 ${palette.badge}`}
              >
                <span className={`w-2 h-2 rounded-full ${palette.dot}`} />
                <span className="font-semibold">{seg.type}</span>
                <span className="font-mono opacity-85">
                  {formatTime(seg.startSeconds)}–{formatTime(seg.endSeconds)}
                </span>
                {seg.label && <span className="opacity-75">• {seg.label}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
