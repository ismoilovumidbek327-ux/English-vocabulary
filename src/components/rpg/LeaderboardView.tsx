import { useState } from 'react';
import { Award, Trophy } from 'lucide-react';
import { computeRpgLevel, LEADERBOARD_PLAYERS, RPG_ACHIEVEMENTS } from '../../data/rpgCatalog';
import { RpgState } from '../../types/rpg';

interface LeaderboardViewProps {
  state: RpgState;
}

type SortKey = 'weeklyXp' | 'monthlyXp' | 'mastered' | 'streak' | 'level';

export function LeaderboardView({ state }: LeaderboardViewProps) {
  const [sortBy, setSortBy] = useState<SortKey>('weeklyXp');
  const levelInfo = computeRpgLevel(state.totalXpEarned);
  const myMastered = Object.values(state.wordMastery).filter((w) => w.tier >= 1).length;

  const rows = [
    ...LEADERBOARD_PLAYERS,
    {
      id: 'you',
      name: `${state.character.name} (You)`,
      weeklyXp: state.weeklyXp,
      monthlyXp: state.monthlyXp,
      mastered: myMastered,
      streak: state.longestStreak,
      level: levelInfo.level,
    },
  ].sort((a, b) => b[sortBy] - a[sortBy]);

  const metrics: Array<{ id: SortKey; label: string }> = [
    { id: 'weeklyXp', label: 'Weekly XP' },
    { id: 'monthlyXp', label: 'Monthly XP' },
    { id: 'mastered', label: 'Words Mastered' },
    { id: 'streak', label: 'Longest Streak' },
    { id: 'level', label: 'Highest Level' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-sky-300">Rankings &amp; Badges</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Leaderboard &amp; Achievements</h1>
      </div>

      {/* Leaderboard Table */}
      <div className="arena-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {metrics.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSortBy(m.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                sortBy === m.id ? 'bg-white/14 text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-white/8">
          {rows.map((row, idx) => (
            <div
              key={row.id}
              className={`flex items-center justify-between gap-4 py-3.5 text-sm ${
                row.id === 'you' ? 'text-sky-200' : 'text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 font-display text-sm font-bold text-slate-400 tabular-nums">
                  #{idx + 1}
                </span>
                <div className="min-w-0">
                  <p className={`truncate font-display font-bold ${row.id === 'you' ? 'text-sky-300' : 'text-white'}`}>
                    {row.name}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Lv. {row.level} · {row.streak}d streak · {row.mastered} words
                  </p>
                </div>
              </div>

              <div className="text-right font-display font-bold text-white tabular-nums whitespace-nowrap">
                {sortBy === 'weeklyXp' && `${row.weeklyXp.toLocaleString()} XP`}
                {sortBy === 'monthlyXp' && `${row.monthlyXp.toLocaleString()} XP`}
                {sortBy === 'mastered' && `${row.mastered} words`}
                {sortBy === 'streak' && `${row.streak} days`}
                {sortBy === 'level' && `Level ${row.level}`}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          Mahalliy raqiblar bilan taqqoslash jadvali (onlayn backend ulanganda jonli foydalanuvchilar bilan almashadi).
        </p>
      </div>

      {/* Achievements Showcase */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white inline-flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-300" />
            Achievements
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {state.unlockedAchievements.length}/{RPG_ACHIEVEMENTS.length} unlocked
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {RPG_ACHIEVEMENTS.map((ach) => {
            const unlocked = state.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`arena-card rounded-2xl p-4 ${
                  unlocked ? 'border-amber-400/40 bg-amber-500/[0.06]' : 'opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-amber-300">{ach.badgeCode}</span>
                  <Award className={`h-4 w-4 ${unlocked ? 'text-amber-300' : 'text-slate-600'}`} />
                </div>
                <p className="mt-2 font-display text-sm font-bold text-white">{ach.title}</p>
                <p className="mt-1 text-[11px] text-slate-400 leading-snug">{ach.uzDesc}</p>
                <p className="mt-2 text-xs font-semibold text-sky-300 tabular-nums">
                  {unlocked ? 'Unlocked' : `+${ach.xpReward} XP`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
