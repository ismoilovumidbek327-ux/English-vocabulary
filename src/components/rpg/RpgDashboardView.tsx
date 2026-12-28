import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  Gamepad2,
  Gift,
  Mic,
  PenTool,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { DAILY_WORD_STATS, getDayPack, TOTAL_DAYS } from '../../data/dailyCurriculum';
import { computeRpgLevel, DAILY_QUESTS, WEEKLY_QUESTS } from '../../data/rpgCatalog';
import { RpgState, RpgTab } from '../../types/rpg';
import { CharacterAvatar } from './CharacterWorldView';

interface RpgDashboardViewProps {
  state: RpgState;
  onNavigate: (tab: RpgTab) => void;
  onClaimDailyReward: () => void;
  onClaimQuest: (questId: string, xpReward: number) => void;
}

export function RpgDashboardView({
  state,
  onNavigate,
  onClaimDailyReward,
  onClaimQuest,
}: RpgDashboardViewProps) {
  const levelInfo = computeRpgLevel(state.totalXpEarned);
  const pack = getDayPack(state.currentDay);
  const dayLearned = pack.words.filter((w) => (state.wordMastery[w.id]?.tier || 0) >= 1).length;
  const dueCount = Object.values(state.wordMastery).filter((m) => Date.now() >= m.nextReviewAt).length;

  const questProgress = (qId: string): number => {
    switch (qId) {
      case 'q-learn-10': return state.dailyCounts.wordsLearned;
      case 'q-recall-5': return state.dailyCounts.recalledNoTrans;
      case 'q-sentence-5': return state.dailyCounts.sentencesWritten;
      case 'q-pron-5': return state.dailyCounts.pronunciationsDone;
      case 'q-games-2': return state.dailyCounts.gamesPlayedIds.length;
      case 'q-revision': return state.dailyCounts.revisionDone ? 1 : 0;
      case 'w-master-15': return state.weeklyCounts.wordsMastered;
      case 'w-games-10': return state.weeklyCounts.gamesPlayed;
      case 'w-sat-3': return state.weeklyCounts.sentencesSat;
      default: return 0;
    }
  };

  return (
    <div className="space-y-7">
      {/* Hero Banner with Live Character */}
      <section className="relative overflow-hidden rounded-3xl border border-white/12 bg-slate-950">
        <img
          src="/src/assets/images/rpg_world_hero_1798467028997.jpg"
          alt="Vocabulary World RPG twilight sanctuary"
          referrerPolicy="no-referrer"
          className="h-[340px] w-full object-cover opacity-60 sm:h-[360px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060C1A] via-[#060C1A]/80 to-transparent" />

        <div className="absolute inset-0 flex items-center justify-between gap-6 p-6 sm:p-10">
          <div className="max-w-xl space-y-4">
            <p className="text-xs font-semibold text-sky-300 tabular-nums">
              Day {pack.dayNumber}/{TOTAL_DAYS} · {DAILY_WORD_STATS.total.toLocaleString()} C1/C2 Words · Level {levelInfo.level} {levelInfo.title}
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl [text-wrap:balance]">
              Vocabulary World RPG
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Har kuni 15 ta C1/C2 challenge ({DAILY_WORD_STATS.c1} ta C1 va {DAILY_WORD_STATS.c2} ta C2 so‘z), 10 ta alohida o‘yin, AI o‘qituvchi, talaffuz va gap tuzish arenasi.
            </p>

            {/* Next Level Progress */}
            <div className="max-w-sm">
              <div className="flex justify-between text-xs tabular-nums">
                <span className="text-slate-200 font-semibold">Level {levelInfo.level}</span>
                <span className="text-sky-300">
                  {state.totalXpEarned.toLocaleString()} / {levelInfo.nextLevelXp.toLocaleString()} XP
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="arena-gradient-bar h-full rounded-full transition-all"
                  style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('daily')}
                className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                Start Day {pack.dayNumber}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-5 py-3 text-sm font-semibold text-white hover:bg-white/[0.14] cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="h-4 w-4" />
                10 Games
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('world')}
            className="hidden shrink-0 flex-col items-center transition hover:scale-105 lg:flex cursor-pointer"
            title="Open My Virtual World"
          >
            <CharacterAvatar character={state.character} size={190} />
            <span className="mt-1 text-xs font-semibold text-slate-200">{state.character.name}</span>
          </button>
        </div>
      </section>

      {/* Core KPI Row */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400">XP Balance</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-300 tabular-nums inline-flex items-center gap-1.5">
            <Sparkles className="h-5 w-5" />
            {state.xpBalance.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">Spend in Shop</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400">Streak</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums inline-flex items-center gap-1.5">
            <Flame className="h-5 w-5 text-amber-400" />
            {state.streak} days
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">Best {state.longestStreak}d</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400">Day {pack.dayNumber} Progress</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-300 tabular-nums">
            {dayLearned}/{pack.words.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">Level 1+ proven</p>
        </div>

        <div className="arena-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-slate-400">Revision Due</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-sky-300 tabular-nums">
            {dueCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="mt-1 text-xs font-medium text-sky-300 hover:underline cursor-pointer"
          >
            Open Revision →
          </button>
        </div>

        <div className="arena-card col-span-2 flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily Reward</span>
            <Gift className="h-4 w-4 text-amber-300" />
          </div>
          <button
            type="button"
            disabled={state.dailyCounts.dailyRewardClaimed}
            onClick={onClaimDailyReward}
            className={`mt-2 w-full rounded-xl py-2 text-xs font-semibold transition ${
              state.dailyCounts.dailyRewardClaimed
                ? 'border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 cursor-default'
                : 'arena-gradient-btn text-white cursor-pointer'
            }`}
          >
            {state.dailyCounts.dailyRewardClaimed ? 'Claimed Today' : 'Claim +50 XP'}
          </button>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { tab: 'daily' as RpgTab, label: 'Daily Words', icon: BookOpen },
          { tab: 'games' as RpgTab, label: '10 Games', icon: Gamepad2 },
          { tab: 'pronunciation' as RpgTab, label: 'Speaking', icon: Mic },
          { tab: 'sentences' as RpgTab, label: 'Sentences', icon: PenTool },
          { tab: 'world' as RpgTab, label: 'My World', icon: User },
          { tab: 'shop' as RpgTab, label: 'XP Shop', icon: ShoppingBag },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="arena-card flex items-center gap-3 rounded-2xl p-4 text-left text-sm font-semibold text-white transition hover:border-sky-400/45 hover:bg-white/[0.06] cursor-pointer"
            >
              <Icon className="h-5 w-5 shrink-0 text-sky-300" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* Quests Split */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Daily Quests */}
        <div className="arena-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">Daily Quests</h2>
            <span className="text-xs text-slate-400">Resets every day</span>
          </div>

          <div className="space-y-3">
            {DAILY_QUESTS.map((q) => {
              const cur = Math.min(q.target, questProgress(q.id));
              const ready = cur >= q.target;
              const claimKey = `quest:${state.activeDateKey}:${q.id}`;
              const claimed = Boolean(state.claimedQuests[claimKey]);
              return (
                <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-black/25 p-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">{q.title}</p>
                    <p className="text-[11px] text-slate-400">{q.uzHint}</p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="arena-gradient-bar h-full rounded-full"
                        style={{ width: `${Math.round((cur / q.target) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                      Done
                    </span>
                  ) : ready ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(claimKey, q.xpReward)}
                      className="arena-gradient-btn rounded-lg px-3 py-1.5 text-xs font-semibold text-white shrink-0 cursor-pointer"
                    >
                      +{q.xpReward} XP
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 tabular-nums shrink-0">
                      {cur}/{q.target}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly Quests & Revision Reminder */}
        <div className="space-y-6">
          <div className="arena-card rounded-3xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Weekly Missions</h2>
            <div className="space-y-3">
              {WEEKLY_QUESTS.map((q) => {
                const cur = Math.min(q.target, questProgress(q.id));
                const ready = cur >= q.target;
                const claimKey = `quest:${state.weeklyCounts.weekKey}:${q.id}`;
                const claimed = Boolean(state.claimedQuests[claimKey]);
                return (
                  <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-black/25 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">{q.title}</p>
                      <p className="text-[11px] text-slate-400">{q.uzHint}</p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-sky-400"
                          style={{ width: `${Math.round((cur / q.target) * 100)}%` }}
                        />
                      </div>
                    </div>
                    {claimed ? (
                      <span className="text-xs font-semibold text-emerald-300 shrink-0">Claimed</span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(claimKey, q.xpReward)}
                        className="arena-gradient-btn rounded-lg px-3 py-1.5 text-xs font-semibold text-white shrink-0 cursor-pointer"
                      >
                        +{q.xpReward} XP
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {cur}/{q.target}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="arena-card flex items-center justify-between gap-4 rounded-2xl p-5">
            <div>
              <p className="font-display text-base font-bold text-white inline-flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-emerald-300" />
                Revision Reminder
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Bugungi {dueCount} ta so‘z Spaced Repetition jadvali bo‘yicha takrorlashni kutmoqda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('revision')}
              className="arena-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              Revise Now
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
