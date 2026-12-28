import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Gamepad2,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, GAMES, LEADERBOARD_RIVALS } from '../data/games';
import { getWordCounts } from '../data/vocabulary';
import { getMasterySummary } from '../lib/storage';
import { GameId, LevelInfo, NavTab, UserState } from '../types/vocab';

interface DashboardViewProps {
  state: UserState;
  levelInfo: LevelInfo;
  onStartGame: (gameId: GameId) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenDailySession: () => void;
}

export function DashboardView({
  state,
  levelInfo,
  onStartGame,
  onNavigate,
  onOpenDailySession,
}: DashboardViewProps) {
  const counts = getWordCounts();
  const summary = getMasterySummary(state);
  const dailyPct = Math.min(100, Math.round((state.todayWordsPracticed / Math.max(1, state.dailyGoalWords)) * 100));
  const c1Pct = Math.round((summary.c1Mastered / Math.max(1, summary.c1Total)) * 100);
  const c2Pct = Math.round((summary.c2Mastered / Math.max(1, summary.c2Total)) * 100);

  const recommended = GAMES;

  const missions = [
    {
      label: `Practice ${state.dailyGoalWords} words today`,
      progress: `${Math.min(state.todayWordsPracticed, state.dailyGoalWords)}/${state.dailyGoalWords}`,
      done: state.todayWordsPracticed >= state.dailyGoalWords,
    },
    {
      label: 'Complete 1 mini-game round',
      progress: `${Math.min(1, state.recentResults.filter((r) => new Date(r.timestamp).toDateString() === new Date().toDateString()).length)}/1`,
      done: state.recentResults.some((r) => new Date(r.timestamp).toDateString() === new Date().toDateString()),
    },
    {
      label: 'Finish the Daily Challenge session',
      progress: state.dailySession?.completed ? 'Done' : 'In progress',
      done: Boolean(state.dailySession?.completed),
    },
  ];

  const leaderboard = [
    ...LEADERBOARD_RIVALS,
    {
      id: 'you',
      name: `${state.profileName} (You)`,
      xp: state.xp,
      streak: state.streak,
      mastered: summary.mastered,
      rankTitle: levelInfo.title,
    },
  ]
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 5);

  const dsDone = state.dailySession
    ? state.dailySession.newDoneIds.length +
      state.dailySession.reviewDoneIds.length +
      state.dailySession.miniGamesDone.length +
      (state.dailySession.pronunciationDone ? 1 : 0) +
      (state.dailySession.contextDone ? 1 : 0)
    : 0;
  const dsTotal = state.dailySession
    ? state.dailySession.newWordIds.length +
      state.dailySession.reviewWordIds.length +
      state.dailySession.miniGamesTarget.length +
      2
    : 25;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/12 bg-slate-950">
        <img
          src="/src/assets/images/arena_hero_library_1798462901096.jpg"
          alt="Lexicon Arena luminous architectural library"
          referrerPolicy="no-referrer"
          className="h-[320px] w-full object-cover opacity-55 sm:h-[340px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#070D1D] via-[#070D1D]/82 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
              C1 / C2 English–Uzbek Mastery Arena · {counts.total.toLocaleString()} Words
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Master advanced vocabulary through active play.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Train with 5 flagship interactive games, dual British &amp; American audio, collocations, clear English and Uzbek meanings, and adaptive spaced repetition.
            </p>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('learn')}
                className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Continue Learning
              </button>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/[0.14] cursor-pointer"
              >
                <Gamepad2 className="h-4 w-4" />
                Play 5 Games
              </button>
            </div>

            {/* Level progress bar */}
            <div className="w-full max-w-xs rounded-2xl border border-white/12 bg-black/45 p-3.5 backdrop-blur-md">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-semibold text-white">
                  Level {levelInfo.level} · {levelInfo.title}
                </span>
                <span className="text-cyan-300 tabular-nums">
                  {state.xp.toLocaleString()} / {levelInfo.maxXp.toLocaleString()} XP
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/12">
                <div
                  className="arena-gradient-bar h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total XP</span>
            <Sparkles className="h-4 w-4 text-cyan-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {state.xp.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">Level {levelInfo.level}</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Streak</span>
            <Flame className="h-4 w-4 text-amber-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {state.streak} <span className="text-sm font-normal text-slate-400">days</span>
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">Best {state.longestStreak} days</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Words Mastered</span>
            <Trophy className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {summary.mastered}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">of {counts.total}</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Learning</span>
            <BookOpen className="h-4 w-4 text-purple-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {summary.learning}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">{summary.dueCount} due review</p>
        </div>

        <div className="arena-card col-span-2 rounded-2xl p-4 sm:p-5 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Goal</span>
            <Target className="h-4 w-4 text-blue-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {state.todayWordsPracticed}/{state.dailyGoalWords}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="arena-gradient-bar h-full rounded-full transition-all duration-500"
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Daily Challenge Portal Card */}
          <div className="relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-slate-950">
            <img
              src="/src/assets/images/arena_daily_portal_1798462902714.jpg"
              alt="Daily Vocabulary Challenge Portal"
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover opacity-50 sm:h-48"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070D1D] via-[#070D1D]/82 to-transparent" />
            <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Daily Vocabulary Challenge
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-white">
                  10 New · 10 Review · 3 Mini-Games · Audio · Context
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  A structured daily ritual engineered to build durable active recall in both English and Uzbek.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-36 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="arena-gradient-bar h-full rounded-full transition-all"
                      style={{ width: `${Math.round((dsDone / Math.max(1, dsTotal)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-200 tabular-nums">
                    {dsDone}/{dsTotal} tasks
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenDailySession}
                  className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  {state.dailySession?.completed ? 'Review Session' : 'Start Daily Session'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* C1 & C2 Progress */}
          <div className="arena-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">CEFR Mastery Progress</h2>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Full analytics →
              </button>
            </div>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-display font-semibold text-white">C1 Advanced</span>
                  <span className="text-xs text-slate-300 tabular-nums">
                    {summary.c1Mastered}/{summary.c1Total} ({c1Pct}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${c1Pct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-display font-semibold text-white">C2 Proficiency</span>
                  <span className="text-xs text-slate-300 tabular-nums">
                    {summary.c2Mastered}/{summary.c2Total} ({c2Pct}%)
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-400 transition-all duration-500"
                    style={{ width: `${c2Pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Recommended Games */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">5 Flagship Games</h2>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Open Arena →
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {recommended.map((g) => {
                const stat = state.gameStats[g.id];
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onStartGame(g.id)}
                    className={`arena-card group flex flex-col items-start rounded-2xl p-4 text-left transition hover:border-cyan-400/45 hover:bg-white/[0.06] cursor-pointer ${
                      g.id === 'boss-battle' ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-xs text-slate-400">
                      <span>{g.group} · {g.difficulty}</span>
                      <span className="text-cyan-300 tabular-nums">+{g.xpPerCorrect} XP</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-bold text-white group-hover:text-cyan-200 transition">
                      {g.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{g.shortDesc}</p>
                    <div className="mt-3 flex w-full items-center justify-between border-t border-white/8 pt-2.5 text-xs">
                      <span className="text-slate-400 tabular-nums">
                        {stat ? `Best ${stat.bestScore.toLocaleString()} · ${stat.played} plays` : 'Not played yet'}
                      </span>
                      <span className="font-semibold text-cyan-300">Play →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Game Results */}
          <div className="arena-card rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-white">Recent Game Results</h2>
            {state.recentResults.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                No games played yet. Launch any mode above to record your first score and XP gain.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-white/8">
                {state.recentResults.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-display font-semibold text-white">{r.gameTitle}</p>
                      <p className="text-xs text-slate-400">
                        {r.levelFilter} · {r.correct}/{r.total} right · {new Date(r.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-display font-bold text-white">{r.score.toLocaleString()} pts</p>
                      <p className="text-xs text-cyan-300">{r.accuracy}% · +{r.xpEarned} XP</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Daily Missions */}
          <div className="arena-card rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-white">Daily Missions</h2>
            <div className="mt-3 space-y-3">
              {missions.map((m, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-white/8 bg-black/20 p-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        m.done ? 'bg-emerald-400' : 'bg-white/25'
                      }`}
                    />
                    <span className={m.done ? 'text-emerald-200' : 'text-slate-200'}>{m.label}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-400 tabular-nums shrink-0">{m.progress}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard Preview */}
          <div className="arena-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Arena Leaderboard</h2>
              <span className="text-[11px] text-slate-400">Local rivals</span>
            </div>
            <div className="mt-3 divide-y divide-white/8">
              {leaderboard.map((entry, idx) => (
                <div key={entry.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 font-display text-xs font-bold text-slate-400 tabular-nums">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate font-medium ${entry.id === 'you' ? 'text-cyan-300' : 'text-white'}`}>
                        {entry.name}
                      </p>
                      <p className="text-[11px] text-slate-400">{entry.rankTitle}</p>
                    </div>
                  </div>
                  <span className="font-display text-xs font-semibold text-slate-200 tabular-nums shrink-0">
                    {entry.xp.toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Achievements Preview */}
          <div className="arena-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Achievements</h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {state.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>
            <div className="mt-3 space-y-2.5">
              {ACHIEVEMENTS.slice(0, 4).map((ach) => {
                const unlocked = state.unlockedAchievements.includes(ach.id);
                return (
                  <div key={ach.id} className="flex items-center gap-3 text-sm">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        unlocked ? 'bg-cyan-500/20 text-cyan-300' : 'bg-white/[0.05] text-slate-500'
                      }`}
                    >
                      <Award className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className={`truncate font-medium ${unlocked ? 'text-white' : 'text-slate-400'}`}>
                        {ach.title}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
