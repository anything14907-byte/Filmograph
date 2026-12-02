import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SHORTCUTS = [
  { keys: ['Space', 'K'], desc: 'Play / Pause video' },
  { keys: ['J', 'L'], desc: 'Seek backward / forward 10 seconds' },
  { keys: ['←', '→'], desc: 'Seek backward / forward 5 seconds' },
  { keys: ['↑', '↓'], desc: 'Increase / decrease volume by 5%' },
  { keys: ['0 – 9'], desc: 'Jump to 0% – 90% of video duration' },
  { keys: ['M'], desc: 'Mute / Unmute audio' },
  { keys: ['F'], desc: 'Toggle Fullscreen' },
  { keys: ['C'], desc: 'Toggle Captions / Subtitles' },
  { keys: ['Z'], desc: 'Toggle Focus (Distraction-Free) Mode' },
  { keys: ['/'], desc: 'Focus global search bar' },
  { keys: ['?'], desc: 'Open / close this shortcut cheat-sheet' },
];

export const ShortcutModal: React.FC = () => {
  const { isShortcutModalOpen, setIsShortcutModalOpen } = useApp();

  if (!isShortcutModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsShortcutModalOpen(false);
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--sf-border)]">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-[var(--sf-accent)]" />
            <h2 className="text-base font-bold text-[var(--sf-text)]">
              Keyboard-First Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsShortcutModalOpen(false)}
            aria-label="Close shortcuts"
            className="p-1.5 rounded-lg hover:bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 divide-y divide-[var(--sf-border)] max-h-[70vh] overflow-y-auto">
          {SHORTCUTS.map((item) => (
            <div
              key={item.desc}
              className="py-2.5 flex items-center justify-between gap-4"
            >
              <span className="text-sm text-[var(--sf-text)]">{item.desc}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] font-mono text-xs font-semibold text-[var(--sf-accent)] shadow-sm"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
