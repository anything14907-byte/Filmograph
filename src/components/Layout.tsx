import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookmarkCheck,
  Clock,
  Compass,
  Database,
  Flame,
  Hourglass,
  Keyboard,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FeedTab } from '../types/video';

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_TABS: { id: FeedTab; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'Chronological Feed', icon: <Flame className="w-4 h-4" /> },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    icon: <BookmarkCheck className="w-4 h-4" />,
  },
  { id: 'explore', label: 'Explore Topics', icon: <Compass className="w-4 h-4" /> },
  {
    id: 'deep-dives',
    label: 'Deep Dives (>15m)',
    icon: <Hourglass className="w-4 h-4" />,
  },
  { id: 'watch-later', label: 'Watch Later Queue', icon: <Clock className="w-4 h-4" /> },
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    channels,
    subscriptions,
    watchLater,
    preferences,
    storageMode,
    activeFeedTab,
    setActiveFeedTab,
    searchQuery,
    setSearchQuery,
    toggleTheme,
    toggleSidebar,
    setIsUploadModalOpen,
    setIsShortcutModalOpen,
    resetDemoLibrary,
    searchInputRef,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isWatchFocus =
    location.pathname.startsWith('/watch/') && preferences.focusMode;

  const subscribedChannels = channels.filter((c) => subscriptions.includes(c.id));

  const handleSelectFeedTab = (tab: FeedTab) => {
    setActiveFeedTab(tab);
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sf-bg)] text-[var(--sf-text)]">
      {/* Top Sticky Navigation Bar (hidden in Focus Mode on Watch page) */}
      {!isWatchFocus && (
        <header className="sticky top-0 z-40 h-16 px-3 sm:px-5 bg-[var(--sf-surface)]/92 backdrop-blur-md border-b border-[var(--sf-border)] flex items-center justify-between gap-3">
          {/* Left: Rail Toggle + Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  setMobileMenuOpen((v) => !v);
                } else {
                  toggleSidebar();
                }
              }}
              aria-label="Toggle navigation rail"
              className="p-2 rounded-xl hover:bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Link
              to="/"
              onClick={() => setActiveFeedTab('all')}
              className="flex items-center gap-2.5 group"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-md shadow-amber-500/20">
                <span className="font-display font-extrabold text-sm text-black">
                  SF
                </span>
              </div>
              <div className="hidden sm:block leading-tight">
                <span className="font-display font-bold text-base tracking-tight text-[var(--sf-text)] group-hover:text-[var(--sf-accent)] transition">
                  StreamForge
                </span>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Zero-Algorithm
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Instant Fuzzy Search Bar */}
          <div className="flex-1 max-w-xl">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[var(--sf-text-muted)] absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (location.pathname !== '/' && e.target.value.trim()) {
                    navigate('/');
                  }
                }}
                placeholder="Fuzzy filter by title, #tag, or channel... (Press /)"
                className="w-full rounded-xl bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] pl-10 pr-9 py-2 text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-accent)] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 rounded-md text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right: Storage Badge, Shortcuts, Theme Toggle, Upload */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              title={
                storageMode === 'cloud'
                  ? 'Connected to Supabase + Cloudflare R2'
                  : 'Running 100% locally via IndexedDB (zero server setup)'
              }
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sf-surface-elevated)] border border-[var(--sf-border)] text-[11px] font-mono text-[var(--sf-text-muted)]"
            >
              <Database className="w-3 h-3 text-emerald-400" />
              {storageMode === 'cloud' ? 'Cloud Sync' : 'Local IndexedDB'}
            </span>

            <button
              type="button"
              onClick={() => setIsShortcutModalOpen(true)}
              title="Keyboard Shortcuts (?)"
              className="hidden md:inline-flex p-2 rounded-xl hover:bg-[var(--sf-surface-elevated)] text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] transition"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={
                preferences.theme === 'night'
                  ? 'Switch to Paper Day Mode'
                  : 'Switch to Charcoal Night Mode'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--sf-surface-elevated)] hover:border-amber-500/40 border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition"
            >
              {preferences.theme === 'night' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden lg:inline">Day</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-amber-600" />
                  <span className="hidden lg:inline">Night</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs sm:text-sm font-bold transition shadow-md shadow-amber-500/15"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Upload</span>
            </button>
          </div>
        </header>
      )}

      {/* Mobile Slide-Over Navigation Drawer */}
      {!isWatchFocus && mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm md:hidden flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-68 max-w-[85vw] bg-[var(--sf-surface)] border-r border-[var(--sf-border)] p-4 flex flex-col justify-between h-full">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-base text-[var(--sf-text)]">
                  StreamForge
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="p-1.5 rounded-lg text-[var(--sf-text-muted)] hover:text-[var(--sf-text)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_TABS.map((tab) => {
                  const active = location.pathname === '/' && activeFeedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectFeedTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                        active
                          ? 'bg-amber-500/15 text-[var(--sf-accent)] border border-amber-500/35 font-semibold'
                          : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)]'
                      }`}
                    >
                      {tab.icon}
                      <span className="flex-1 text-left">{tab.label}</span>
                    </button>
                  );
                })}
                <Link
                  to="/upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)]"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Creator Studio (/upload)</span>
                </Link>
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                void resetDemoLibrary();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      )}

      {/* Body with Collapsible Left Navigation Rail */}
      <div className="flex flex-1 min-h-0">
        {!isWatchFocus && (
          <aside
            className={`hidden md:flex flex-col justify-between shrink-0 border-r border-[var(--sf-border)] bg-[var(--sf-surface)]/55 transition-all duration-200 ${
              preferences.sidebarCollapsed ? 'w-[72px]' : 'w-60'
            }`}
          >
            <div className="p-2.5 space-y-5 overflow-y-auto">
              {/* Feed Controls */}
              <nav className="space-y-1">
                {!preferences.sidebarCollapsed && (
                  <p className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-widest text-[var(--sf-text-muted)]">
                    Algorithm-Free Feeds
                  </p>
                )}
                {NAV_TABS.map((tab) => {
                  const active = location.pathname === '/' && activeFeedTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectFeedTab(tab.id)}
                      title={tab.label}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                        active
                          ? 'bg-amber-500/15 text-[var(--sf-accent)] border border-amber-500/35 font-semibold'
                          : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)] border border-transparent'
                      } ${preferences.sidebarCollapsed ? 'justify-center px-0' : ''}`}
                    >
                      <span className="shrink-0">{tab.icon}</span>
                      {!preferences.sidebarCollapsed && (
                        <span className="truncate flex-1 text-left">{tab.label}</span>
                      )}
                      {!preferences.sidebarCollapsed &&
                        tab.id === 'watch-later' &&
                        watchLater.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[var(--sf-surface-elevated)] font-mono text-[10px] text-[var(--sf-text)]">
                            {watchLater.length}
                          </span>
                        )}
                    </button>
                  );
                })}
              </nav>

              {/* Upload Studio Direct Link */}
              <div className="pt-2 border-t border-[var(--sf-border)]">
                <Link
                  to="/upload"
                  title="Creator Upload Studio (/upload)"
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                    location.pathname === '/upload'
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-semibold'
                      : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)]'
                  } ${preferences.sidebarCollapsed ? 'justify-center px-0' : ''}`}
                >
                  <UploadCloud className="w-4 h-4 shrink-0" />
                  {!preferences.sidebarCollapsed && <span>Creator Studio</span>}
                </Link>
              </div>

              {/* Chronological Subscriptions List */}
              {!preferences.sidebarCollapsed && (
                <div className="pt-2 border-t border-[var(--sf-border)] space-y-1.5">
                  <p className="px-2.5 text-[10px] font-mono uppercase tracking-widest text-[var(--sf-text-muted)]">
                    Subscriptions ({subscribedChannels.length})
                  </p>
                  {subscribedChannels.length === 0 ? (
                    <p className="px-2.5 text-xs text-[var(--sf-text-muted)]">
                      No channels followed yet.
                    </p>
                  ) : (
                    subscribedChannels.map((ch) => (
                      <Link
                        key={ch.id}
                        to={`/channel/${ch.id}`}
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--sf-surface-elevated)] transition"
                      >
                        <img
                          src={ch.avatarUrl}
                          alt={ch.name}
                          className="w-6 h-6 rounded-full object-cover border border-[var(--sf-border)]"
                        />
                        <span className="text-xs text-[var(--sf-text)] truncate">
                          {ch.name}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Bottom Utility */}
            <div className="p-2.5 border-t border-[var(--sf-border)]">
              <button
                type="button"
                onClick={() => void resetDemoLibrary()}
                title="Reset IndexedDB demo library"
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--sf-text-muted)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-surface-elevated)] transition ${
                  preferences.sidebarCollapsed ? 'justify-center px-0' : ''
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                {!preferences.sidebarCollapsed && <span>Reset Demo Data</span>}
              </button>
            </div>
          </aside>
        )}

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
