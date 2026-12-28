import {
  Flame,
  Music,
  Palette,
  User,
  Volume2,
  VolumeX,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { ARENA_THEMES } from '../data/games';
import {
  AccentPreference,
  ArenaThemeId,
  LevelInfo,
  NavTab,
  UserState,
} from '../types/vocab';

interface HeaderAndToolbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenDailySession: () => void;
  state: UserState;
  levelInfo: LevelInfo;
  onToggleAccent: (accent: AccentPreference) => void;
  onToggleSound: () => void;
  onToggleAmbient: () => void;
  onSelectTheme: (theme: ArenaThemeId) => void;
  onOpenProfile: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'games', label: 'Games' },
  { id: 'learn', label: 'Learn' },
  { id: 'notebook', label: 'Notebook' },
  { id: 'analytics', label: 'Analytics' },
];

export function HeaderAndToolbar({
  activeTab,
  onSelectTab,
  onOpenDailySession,
  state,
  levelInfo,
  onToggleAccent,
  onToggleSound,
  onToggleAmbient,
  onSelectTheme,
  onOpenProfile,
}: HeaderAndToolbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const dailyPct = state.dailySession
    ? Math.round(
        ((state.dailySession.newDoneIds.length +
          state.dailySession.reviewDoneIds.length +
          state.dailySession.miniGamesDone.length +
          (state.dailySession.pronunciationDone ? 1 : 0) +
          (state.dailySession.contextDone ? 1 : 0)) /
          (state.dailySession.newWordIds.length +
            state.dailySession.reviewWordIds.length +
            state.dailySession.miniGamesTarget.length +
            2)) *
          100,
      )
    : 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--arena-bg)]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-white transition hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lexicon Arena
          </button>

          {/* Zone 2: Single-line navigation links */}
          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 rounded-full bg-gradient-to-r from-[var(--arena-accent-1)] via-[var(--arena-accent-2)] to-[var(--arena-accent-3)]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenDailySession}
              className="arena-gradient-btn rounded-xl px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Daily Session
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-slate-200 md:hidden cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <div className="border-t border-white/10 bg-[var(--arena-surface)] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMobileOpen(false);
                    }}
                    className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition cursor-pointer ${
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Workspace Utility Toolbar (below header) */}
      <div className="border-b border-white/[0.07] bg-black/20">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <span className="font-medium text-white tabular-nums">
              Lv.{levelInfo.level} · {levelInfo.title}
            </span>
            <span className="text-slate-500">·</span>
            <span className="tabular-nums text-cyan-300">{state.xp.toLocaleString()} XP</span>
            <span className="text-slate-500">·</span>
            <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
              <Flame className="h-3.5 w-3.5" />
              {state.streak} day streak
            </span>
            {dailyPct > 0 && (
              <>
                <span className="hidden text-slate-500 sm:inline">·</span>
                <span className="hidden text-slate-300 tabular-nums sm:inline">
                  Daily {dailyPct}%
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Accent switcher */}
            <div className="inline-flex rounded-lg border border-white/12 bg-white/[0.04] p-0.5">
              {(['en-GB', 'en-US'] as AccentPreference[]).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => onToggleAccent(acc)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    state.accent === acc
                      ? 'bg-white/15 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {acc === 'en-GB' ? 'UK' : 'US'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              title={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 transition cursor-pointer ${
                state.soundEnabled
                  ? 'bg-white/[0.06] text-cyan-300 hover:bg-white/10'
                  : 'bg-white/[0.02] text-slate-500 hover:text-slate-300'
              }`}
              aria-label="Toggle sound effects"
            >
              {state.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleAmbient}
              title={state.ambientEnabled ? 'Stop ambient focus audio' : 'Play soft ambient focus audio'}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 transition cursor-pointer ${
                state.ambientEnabled
                  ? 'bg-purple-500/20 text-purple-200 border-purple-400/40'
                  : 'bg-white/[0.02] text-slate-500 hover:text-slate-300'
              }`}
              aria-label="Toggle ambient audio"
            >
              <Music className="h-3.5 w-3.5" />
            </button>

            {/* Theme picker popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeOpen((v) => !v)}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2 text-xs text-slate-200 transition hover:bg-white/10 cursor-pointer"
                title="Switch arena theme"
              >
                <Palette className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Theme</span>
              </button>
              {themeOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setThemeOpen(false)} />
                  <div className="arena-card-elevated absolute right-0 top-9 z-50 w-60 rounded-xl p-2">
                    <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Arena Themes
                    </p>
                    <div className="mt-1 flex flex-col gap-1">
                      {ARENA_THEMES.map((theme) => {
                        const unlocked = state.xp >= theme.unlockXp;
                        const active = state.theme === theme.id;
                        return (
                          <button
                            key={theme.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              if (!unlocked) return;
                              onSelectTheme(theme.id);
                              setThemeOpen(false);
                            }}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${
                              active
                                ? 'bg-white/15 text-white'
                                : unlocked
                                ? 'text-slate-200 hover:bg-white/[0.08] cursor-pointer'
                                : 'opacity-45 cursor-not-allowed text-slate-400'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${theme.swatch[1]}, ${theme.swatch[2]})`,
                                }}
                              />
                              <span className="font-medium">{theme.name}</span>
                            </div>
                            {!unlocked && (
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {theme.unlockXp} XP
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-200 transition hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{state.profileName}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
