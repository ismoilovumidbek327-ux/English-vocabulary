import { Award, Check, Lock } from 'lucide-react';
import { ACHIEVEMENTS, ARENA_THEMES, GAMES, LEADERBOARD_RIVALS } from '../data/games';
import { VOCAB_CATEGORIES, VOCABULARY } from '../data/vocabulary';
import { getLastNDaysKeys, getMasterySummary } from '../lib/storage';
import { ArenaThemeId, LevelInfo, UserState } from '../types/vocab';

interface AnalyticsViewProps {
  state: UserState;
  levelInfo: LevelInfo;
  onSelectTheme: (theme: ArenaThemeId) => void;
}

export function AnalyticsView({ state, levelInfo, onSelectTheme }: AnalyticsViewProps) {
  const summary = getMasterySummary(state);
  const last7 = getLastNDaysKeys(7);
  const dailyData = last7.map((key) => {
    const entry = state.activityByDate[key];
    return {
      key,
      label: new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
      xp: entry?.xp || 0,
      words: entry?.wordsPracticed || 0,
    };
  });
  const maxXpDay = Math.max(100, ...dailyData.map((d) => d.xp));

  // Category accuracy / mastery breakdown
  const categoryStats = VOCAB_CATEGORIES.map((category) => {
    const words = VOCABULARY.filter((w) => w.category === category);
    let mastered = 0;
    let correct = 0;
    let wrong = 0;
    for (const w of words) {
      const p = state.wordProgress[w.id];
      if (!p) continue;
      if (p.status === 'mastered') mastered++;
      correct += p.recognitionCorrect + p.recallCorrect;
      wrong += p.recognitionWrong + p.recallWrong;
    }
    const attempts = correct + wrong;
    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
    return {
      category,
      total: words.length,
      mastered,
      masteryPct: Math.round((mastered / Math.max(1, words.length)) * 100),
      accuracy,
      attempts,
    };
  }).sort((a, b) => (a.accuracy ?? 101) - (b.accuracy ?? 101));

  // Donut SVG math
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const totalAttempts = summary.totalCorrect + summary.totalWrong;
  const correctArc = totalAttempts > 0 ? (summary.totalCorrect / totalAttempts) * circumference : 0;

  const fullLeaderboard = [
    ...LEADERBOARD_RIVALS,
    {
      id: 'you',
      name: `${state.profileName} (You)`,
      xp: state.xp,
      streak: state.streak,
      mastered: summary.mastered,
      rankTitle: levelInfo.title,
    },
  ].sort((a, b) => b.xp - a.xp);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
          Performance &amp; Progression
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Statistics &amp; Analytics</h1>
        <p className="mt-1 text-sm text-slate-300">
          Track accuracy, CEFR mastery rates, 7-day learning momentum, weakest categories, and unlockable arena themes.
        </p>
      </div>

      {/* Top Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Accuracy Donut Chart */}
        <div className="arena-card flex flex-col items-center justify-center rounded-2xl p-6 text-center">
          <h2 className="self-start font-display text-base font-bold text-white">Overall Accuracy</h2>
          <div className="relative my-5 h-36 w-36">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="12"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="url(#accGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${correctArc} ${circumference}`}
              />
              <defs>
                <linearGradient id="accGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl font-bold text-white tabular-nums">
                {summary.accuracy}%
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {totalAttempts} attempts
              </span>
            </div>
          </div>
          <div className="flex w-full justify-around border-t border-white/10 pt-3 text-xs tabular-nums">
            <div>
              <p className="font-display text-base font-bold text-emerald-300">{summary.totalCorrect}</p>
              <p className="text-slate-400">Correct</p>
            </div>
            <div>
              <p className="font-display text-base font-bold text-rose-300">{summary.totalWrong}</p>
              <p className="text-slate-400">Missed</p>
            </div>
          </div>
        </div>

        {/* 7-Day XP & Words Bar Chart */}
        <div className="arena-card rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">7-Day XP Momentum</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {dailyData.reduce((s, d) => s + d.words, 0)} words this week
            </span>
          </div>
          <div className="mt-6 flex h-44 items-end justify-between gap-3">
            {dailyData.map((d) => {
              const heightPct = d.xp > 0 ? Math.max(8, (d.xp / maxXpDay) * 100) : 3;
              return (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] text-cyan-200 tabular-nums">
                    {d.xp > 0 ? d.xp : ''}
                  </span>
                  <div className="flex h-32 w-full max-w-[44px] items-end rounded-lg bg-white/[0.04] p-0.5">
                    <div
                      className="arena-gradient-bar w-full rounded-md transition-all duration-500"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-400">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Breakdown & Weakest Areas */}
      <div className="arena-card rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold text-white">Category Mastery &amp; Focus Areas</h2>
        <p className="mt-1 text-xs text-slate-400">
          Ordered to spotlight categories with the lowest accuracy so you can target review effectively.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {categoryStats.map((c) => (
            <div key={c.category} className="rounded-xl border border-white/8 bg-black/20 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-display font-semibold text-white">{c.category}</span>
                <span className="text-xs text-slate-300 tabular-nums">
                  {c.mastered}/{c.total} mastered
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="arena-gradient-bar h-full rounded-full transition-all"
                  style={{ width: `${Math.max(c.mastered > 0 ? 4 : 0, c.masteryPct)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400 tabular-nums">
                Accuracy: {c.accuracy !== null ? `${c.accuracy}% (${c.attempts} reviews)` : 'No attempts yet'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Unlockable Themes */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-white">Unlockable Arena Themes</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ARENA_THEMES.map((theme) => {
            const unlocked = state.xp >= theme.unlockXp;
            const active = state.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectTheme(theme.id)}
                className={`arena-card rounded-2xl p-4 text-left transition ${
                  active
                    ? 'border-cyan-400/70 bg-white/[0.08]'
                    : unlocked
                    ? 'hover:border-white/25 cursor-pointer'
                    : 'opacity-55 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="h-8 w-8 rounded-lg border border-white/20"
                    style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 0%, ${theme.swatch[1]} 55%, ${theme.swatch[2]} 100%)` }}
                  />
                  {active ? (
                    <Check className="h-4 w-4 text-cyan-300" />
                  ) : !unlocked ? (
                    <Lock className="h-4 w-4 text-slate-500" />
                  ) : null}
                </div>
                <p className="mt-3 font-display text-sm font-bold text-white">{theme.name}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {unlocked ? theme.description : `Unlock at ${theme.unlockXp.toLocaleString()} XP`}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Achievements Gallery & Leaderboard Split */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="arena-card rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Achievements Gallery</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {state.unlockedAchievements.length} / {ACHIEVEMENTS.length} unlocked
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = state.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                    unlocked
                      ? 'border-cyan-400/35 bg-cyan-500/[0.08]'
                      : 'border-white/8 bg-black/20 opacity-65'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      unlocked ? 'bg-cyan-500/25 text-cyan-200' : 'bg-white/[0.06] text-slate-500'
                    }`}
                  >
                    <Award className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold text-white">{ach.title}</p>
                    <p className="mt-0.5 text-xs text-slate-300">{ach.description}</p>
                    <p className="mt-1 text-[11px] font-medium text-cyan-300 tabular-nums">
                      +{ach.xpBonus} XP {unlocked ? '· Earned' : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full Leaderboard */}
        <div className="arena-card rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-white">Arena Leaderboard</h2>
          <p className="mt-0.5 text-xs text-slate-400">Benchmark against local scholar rivals</p>
          <div className="mt-4 divide-y divide-white/8">
            {fullLeaderboard.map((entry, idx) => (
              <div key={entry.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 font-display text-xs font-bold text-slate-400 tabular-nums">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate font-medium ${entry.id === 'you' ? 'text-cyan-300' : 'text-white'}`}>
                      {entry.name}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {entry.mastered} mastered · {entry.streak}d streak
                    </p>
                  </div>
                </div>
                <span className="font-display text-xs font-semibold text-slate-200 tabular-nums shrink-0">
                  {entry.xp.toLocaleString()} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Per-Game Stats Table */}
      <div className="arena-card overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 p-5">
          <h2 className="font-display text-lg font-bold text-white">Per-Game Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3 font-medium">Game</th>
                <th className="px-5 py-3 font-medium">Group</th>
                <th className="px-5 py-3 font-medium text-right">Plays</th>
                <th className="px-5 py-3 font-medium text-right">Best Score</th>
                <th className="px-5 py-3 font-medium text-right">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {GAMES.map((g) => {
                const st = state.gameStats[g.id];
                const acc =
                  st && st.totalCorrect + st.totalWrong > 0
                    ? Math.round((st.totalCorrect / (st.totalCorrect + st.totalWrong)) * 100)
                    : null;
                return (
                  <tr key={g.id} className="hover:bg-white/[0.03]">
                    <td className="px-5 py-3 font-display font-semibold text-white">{g.title}</td>
                    <td className="px-5 py-3 text-slate-400">{g.group}</td>
                    <td className="px-5 py-3 text-right text-slate-200 tabular-nums">{st?.played || 0}</td>
                    <td className="px-5 py-3 text-right text-white tabular-nums">
                      {st ? st.bestScore.toLocaleString() : '—'}
                    </td>
                    <td className="px-5 py-3 text-right text-cyan-300 tabular-nums">
                      {acc !== null ? `${acc}%` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
