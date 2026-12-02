import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Clock,
  Download,
  Edit3,
  FileText,
  Pin,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { TimestampNote, Video } from '../types/video';
import { storageService } from '../services/storageService';
import { formatPaddedTime, formatRelativeTime, slugify } from '../utils/formatters';

interface NotesPanelProps {
  video: Video;
  channelName: string;
  currentTime: number;
  onSeek: (seconds: number) => void;
}

/**
 * Lightweight, XSS-safe Markdown inline renderer for study notes.
 * Supports **bold**, *italic*, `inline code`, and bullet lists.
 */
function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split(/\r?\n/);

  const renderInline = (text: string, keyPrefix: string) => {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
        return (
          <strong key={`${keyPrefix}-${idx}`} className="font-semibold text-[var(--sf-text)]">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
        return (
          <code
            key={`${keyPrefix}-${idx}`}
            className="px-1.5 py-0.5 rounded bg-[var(--sf-bg)] border border-[var(--sf-border)] font-mono text-[12px] text-amber-400"
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
        return (
          <em key={`${keyPrefix}-${idx}`} className="italic">
            {token.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${idx}`}>{token}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1 text-sm leading-relaxed text-[var(--sf-text)]/90">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-[var(--sf-accent)] mt-1.5 w-1.5 h-1.5 rounded-full bg-current shrink-0" />
              <span>{renderInline(trimmed.slice(2), `li-${i}`)}</span>
            </div>
          );
        }
        if (!trimmed) return <div key={i} className="h-1" />;
        return <p key={i}>{renderInline(line, `p-${i}`)}</p>;
      })}
    </div>
  );
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  video,
  channelName,
  currentTime,
  onSeek,
}) => {
  const [notes, setNotes] = useState<TimestampNote[]>([]);
  const [draft, setDraft] = useState('');
  const [pinnedTime, setPinnedTime] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [exportNotice, setExportNotice] = useState(false);

  useEffect(() => {
    let active = true;
    storageService.getNotes(video.id).then((loaded) => {
      if (active) setNotes(loaded);
    });
    return () => {
      active = false;
    };
  }, [video.id]);

  const effectiveTimestamp = pinnedTime !== null ? pinnedTime : Math.floor(currentTime);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const now = new Date().toISOString();
    const newNote: TimestampNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      videoId: video.id,
      timeSeconds: effectiveTimestamp,
      content: trimmed,
      createdAt: now,
      updatedAt: now,
    };

    await storageService.saveNote(newNote);
    setNotes((prev) =>
      [...prev, newNote].sort((a, b) => a.timeSeconds - b.timeSeconds)
    );
    setDraft('');
    setPinnedTime(null);
  };

  const handleSaveEdit = async (note: TimestampNote) => {
    const trimmed = editContent.trim();
    if (!trimmed) return;
    const updated: TimestampNote = {
      ...note,
      content: trimmed,
      updatedAt: new Date().toISOString(),
    };
    await storageService.saveNote(updated);
    setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    setEditingId(null);
  };

  const handleDeleteNote = async (noteId: string) => {
    await storageService.deleteNote(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleExportMarkdown = () => {
    const header = [
      `# ${video.title}`,
      '',
      `- **Channel:** ${channelName}`,
      `- **Category:** ${video.category}`,
      `- **Exported:** ${new Date().toLocaleString()}`,
      `- **Total Notes:** ${notes.length}`,
      '',
      '---',
      '',
      '## Timestamped Notes',
      '',
    ];

    const body = notes.map(
      (n) => `### @${formatPaddedTime(n.timeSeconds)}\n\n${n.content}\n`
    );

    const markdown = [...header, ...body].join('\n');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugify(video.title)}-notes.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    setExportNotice(true);
    window.setTimeout(() => setExportNotice(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Header + Export */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--sf-border)]">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[var(--sf-accent)]" />
          <span className="text-sm font-semibold text-[var(--sf-text)]">
            Markdown Study Notes ({notes.length})
          </span>
          <span className="hidden sm:inline text-xs text-[var(--sf-text-muted)]">
            • Stored locally in IndexedDB
          </span>
        </div>

        <button
          type="button"
          onClick={handleExportMarkdown}
          disabled={notes.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sf-surface-elevated)] hover:bg-amber-500/20 text-[var(--sf-text)] border border-[var(--sf-border)] disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <Download className="w-3.5 h-3.5 text-[var(--sf-accent)]" />
          {exportNotice ? 'Downloaded .md!' : 'Export .md'}
        </button>
      </div>

      {/* Note Composer */}
      <form
        onSubmit={handleAddNote}
        className="rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPinnedTime((prev) =>
                  prev === null ? Math.floor(currentTime) : null
                )
              }
              title="Click to lock/unlock current video timestamp"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs font-semibold border transition ${
                pinnedTime !== null
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-[var(--sf-surface)] text-emerald-400 border-[var(--sf-border)] hover:border-amber-500/40'
              }`}
            >
              <Pin className="w-3 h-3" />@{formatPaddedTime(effectiveTimestamp)}
            </button>
            <span className="text-[11px] text-[var(--sf-text-muted)]">
              {pinnedTime !== null
                ? 'Timestamp locked (click to follow playback)'
                : 'Tracking live playback'}
            </span>
          </div>

          <span className="hidden sm:inline text-[11px] font-mono text-[var(--sf-text-muted)]">
            **bold** `code` - list
          </span>
        </div>

        <textarea
          value={draft}
          onChange={(e) => {
            if (!draft && pinnedTime === null) {
              // Auto-pin the exact second the user starts typing!
              setPinnedTime(Math.floor(currentTime));
            }
            setDraft(e.target.value);
          }}
          rows={3}
          placeholder={`Capture a Markdown note pinned at @${formatPaddedTime(effectiveTimestamp)}...`}
          className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-3 py-2 text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-accent)] resize-y"
        />

        <div className="flex items-center justify-end gap-2">
          {pinnedTime !== null && (
            <button
              type="button"
              onClick={() => setPinnedTime(null)}
              className="px-2.5 py-1.5 rounded-lg text-xs text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
            >
              Reset timestamp
            </button>
          )}
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save Note at @{formatPaddedTime(effectiveTimestamp)}
          </button>
        </div>
      </form>

      {/* Notes Timeline List */}
      {notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--sf-border)] p-8 text-center">
          <Clock className="w-7 h-7 text-[var(--sf-text-muted)] mx-auto mb-2 opacity-60" />
          <p className="text-sm font-medium text-[var(--sf-text)]">
            No timestamped notes yet
          </p>
          <p className="text-xs text-[var(--sf-text-muted)] mt-1">
            Start typing above to capture a Markdown note anchored to the video timeline.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => {
            const isEditing = editingId === note.id;
            return (
              <div
                key={note.id}
                className="rounded-xl bg-[var(--sf-surface-elevated)]/70 border border-[var(--sf-border)] p-3.5 hover:border-amber-500/35 transition"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSeek(note.timeSeconds)}
                      title={`Jump to ${formatPaddedTime(note.timeSeconds)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 font-mono text-xs font-semibold transition cursor-pointer"
                    >
                      @{formatPaddedTime(note.timeSeconds)}
                    </button>
                    <span className="text-[11px] text-[var(--sf-text-muted)]">
                      {formatRelativeTime(note.updatedAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditContent(note.content);
                        }}
                        aria-label="Edit note"
                        className="p-1.5 rounded-lg text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface)] transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(note.id)}
                      aria-label="Delete note"
                      className="p-1.5 rounded-lg text-[var(--sf-text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg bg-[var(--sf-surface)] border border-[var(--sf-border)] px-3 py-2 text-sm text-[var(--sf-text)] focus:outline-none focus:border-[var(--sf-accent)]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEdit(note)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Update
                      </button>
                    </div>
                  </div>
                ) : (
                  renderMarkdownBlocks(note.content)
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
