import { useState } from 'react';
import { Play, Timer } from 'lucide-react';
import { DAILY_CURRICULUM, getDayPack, TOTAL_DAYS } from '../../data/dailyCurriculum';
import { RPG_GAMES } from '../../data/rpgCatalog';
import { MasteryStage, RpgGameId, RpgState } from '../../types/rpg';
import { RpgGameEngine } from './RpgGameEngine';

interface RpgGamesHubProps {
  state: RpgState;
  onSelectDay: (dayNumber: number) => void;
  onWordStageProven: (wordId: string, stage: MasteryStage, ok: boolean) => void;
  onGameComplete: (gameId: RpgGameId, dayNumber: number, score: number, correct: number, wrong: number, baseXp: number) => void;
}

export function RpgGamesHub({
  state,
  onSelectDay,
  onWordStageProven,
  onGameComplete,
}: RpgGamesHubProps) {
  const [activeGameId, setActiveGameId] = useState<RpgGameId | null>(null);
  const pack = getDayPack(state.currentDay);

  if (activeGameId) {
    const meta = RPG_GAMES.find((g) => g.id === activeGameId)!;
    const alreadyClearedToday = Boolean(state.awardedMilestones[`game:${pack.dayNumber}:${meta.id}`]);
    return (
      <RpgGameEngine
        meta={meta}
        pack={pack}
        soundEnabled={state.soundEnabled}
        accent={state.accent}
        alreadyClearedToday={alreadyClearedToday}
        onWordStageProven={onWordStageProven}
        onFinish={(score, correct, wrong) =>
          onGameComplete(meta.id, pack.dayNumber, score, correct, wrong, meta.xpReward)
        }
        onExit={() => setActiveGameId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-sky-300 tabular-nums">
            Day {pack.dayNumber}/{TOTAL_DAYS} · {pack.words.length} C1/C2 Challenges Per Game
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">10 Daily Vocabulary Games</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Har bir o‘yinda faqat tanlangan kunning {pack.words.length} ta C1/C2 so‘zi ishlatiladi — eski kunlar bilan avtomatik aralashtirilmaydi.
          </p>
        </div>

        <select
          value={state.currentDay}
          onChange={(e) => onSelectDay(Number(e.target.value))}
          className="max-w-[290px] rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          {DAILY_CURRICULUM.map((d) => (
            <option key={d.dayNumber} value={d.dayNumber}>
              Day {d.dayNumber}/{TOTAL_DAYS}: {d.title} ({d.words.length} words)
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {RPG_GAMES.map((g) => {
          const cleared = Boolean(state.awardedMilestones[`game:${pack.dayNumber}:${g.id}`]);
          return (
            <div
              key={g.id}
              className="arena-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-white/25"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>{String(g.number).padStart(2, '0')}</span>
                  <div className="flex items-center gap-1.5">
                    {g.hasTimer && <Timer className="h-3.5 w-3.5 text-amber-300" />}
                    <span>{cleared ? 'Cleared' : `+${g.xpReward} XP`}</span>
                  </div>
                </div>
                <h2 className="mt-2.5 font-display text-lg font-bold text-white">{g.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{g.uzDesc}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveGameId(g.id)}
                className="arena-gradient-btn mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {cleared ? 'Practice' : 'Play'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
