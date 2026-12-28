import { useMemo, useState } from 'react';
import {
  Crosshair,
  Gamepad2,
  Link2,
  Play,
  Shield,
  Timer,
  Zap,
} from 'lucide-react';
import { GAME_GROUPS, GAMES } from '../data/games';
import { VOCAB_CATEGORIES } from '../data/vocabulary';
import { CEFRLevel, GameGroup, GameId, UserState, VocabCategory } from '../types/vocab';

interface GamesHubViewProps {
  state: UserState;
  onStartGame: (gameId: GameId, level: CEFRLevel | 'ALL', category: VocabCategory | 'ALL') => void;
}

const GAME_ICON: Record<GameId, typeof Gamepad2> = {
  'vocab-runner': Gamepad2,
  'triple-bridge': Link2,
  'meteor-catcher': Crosshair,
  'word-pulse': Zap,
  'boss-battle': Shield,
};

const GAME_ACCENT: Record<GameId, string> = {
  'vocab-runner': 'from-cyan-500/20 via-blue-500/10 to-transparent border-cyan-400/35 text-cyan-300',
  'triple-bridge': 'from-emerald-500/20 via-cyan-500/10 to-transparent border-emerald-400/35 text-emerald-300',
  'meteor-catcher': 'from-blue-500/20 via-indigo-500/10 to-transparent border-blue-400/35 text-blue-300',
  'word-pulse': 'from-purple-500/20 via-fuchsia-500/10 to-transparent border-purple-400/35 text-purple-300',
  'boss-battle': 'from-rose-500/20 via-purple-500/10 to-transparent border-rose-400/35 text-rose-300',
};

export function GamesHubView({ state, onStartGame }: GamesHubViewProps) {
  const [groupFilter, setGroupFilter] = useState<GameGroup | 'ALL'>('ALL');
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<VocabCategory | 'ALL'>('ALL');

  const visibleGames = useMemo(
    () => GAMES.filter((g) => groupFilter === 'ALL' || g.group === groupFilter),
    [groupFilter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            5 Flagship Mastery Games · Zero Fluff
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Lexicon Games Arena</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Five handcrafted arcade and memory games designed to lock C1/C2 words, collocations, English meanings, and Uzbek translations effortlessly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as CEFRLevel | 'ALL')}
            className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="ALL">All Levels (C1 &amp; C2)</option>
            <option value="C1">C1 Advanced</option>
            <option value="C2">C2 Proficiency</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as VocabCategory | 'ALL')}
            className="rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {VOCAB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode filter tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        {(['ALL', ...GAME_GROUPS] as Array<GameGroup | 'ALL'>).map((grp) => {
          const active = groupFilter === grp;
          return (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white/14 text-white'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
              }`}
            >
              {grp === 'ALL' ? `All (${GAMES.length})` : grp}
            </button>
          );
        })}
      </div>

      {/* Balanced 2 + 3 Showcase Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
        {visibleGames.map((g, index) => {
          const stat = state.gameStats[g.id];
          const Icon = GAME_ICON[g.id];
          const accentClass = GAME_ACCENT[g.id];
          const isFeatured = groupFilter === 'ALL' && index < 2;
          const spanClass =
            groupFilter === 'ALL'
              ? isFeatured
                ? 'lg:col-span-3'
                : 'lg:col-span-2'
              : 'lg:col-span-3';

          return (
            <div
              key={g.id}
              className={`arena-card group flex flex-col justify-between rounded-3xl border bg-gradient-to-br p-6 transition hover:bg-white/[0.06] ${accentClass} ${spanClass}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/30">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    {g.hasTimer && <Timer className="h-3.5 w-3.5 text-amber-300" />}
                    <span className="font-mono tabular-nums">#{String(g.number).padStart(2, '0')}</span>
                    <span className="text-slate-500">·</span>
                    <span>{g.difficulty}</span>
                  </div>
                </div>

                <h2 className="mt-4 font-display text-2xl font-bold text-white group-hover:text-cyan-100 transition">
                  {g.title}
                </h2>
                <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-slate-400">
                  {g.group}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-200">{g.shortDesc}</p>

                {isFeatured && (
                  <p className="mt-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                    {g.instructions}
                  </p>
                )}
              </div>

              <div className="mt-6 border-t border-white/10 pt-4">
                <div className="mb-3 flex items-center justify-between text-xs text-slate-300 tabular-nums">
                  <span>
                    {stat ? `Best: ${stat.bestScore.toLocaleString()} · ${stat.played} plays` : 'Ready to play'}
                  </span>
                  <span className="font-semibold text-cyan-300">+{g.xpPerCorrect} XP / hit</span>
                </div>
                <button
                  type="button"
                  onClick={() => onStartGame(g.id, levelFilter, categoryFilter)}
                  className="arena-gradient-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-semibold text-white cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Launch {g.title}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
