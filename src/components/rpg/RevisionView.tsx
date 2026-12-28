import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { ALL_DAILY_WORDS } from '../../data/dailyCurriculum';
import { MasteryStage, RpgState } from '../../types/rpg';
import { DualAudioButtons } from '../AudioButton';
import { shuffle } from '../games/shared';

interface RevisionViewProps {
  state: RpgState;
  onWordStageProven: (wordId: string, stage: MasteryStage, ok: boolean) => void;
  onCompleteRevision: () => void;
}

export function RevisionView({
  state,
  onWordStageProven,
  onCompleteRevision,
}: RevisionViewProps) {
  // Include previous unlocked days + due/weak words for Spaced Repetition (1/3/7/14/30d)
  const queue = useMemo(() => {
    const unlockedSet = new Set(state.unlockedDays);
    const pool = ALL_DAILY_WORDS.filter((w) => unlockedSet.has(w.dayNumber));
    const scored = pool.map((w) => {
      const m = state.wordMastery[w.id];
      const dueBonus = !m || Date.now() >= m.nextReviewAt ? 100 : 0;
      const weakBonus = m ? m.wrongCount * 20 : 10;
      return { word: w, priority: dueBonus + weakBonus };
    });
    return scored
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 15)
      .map((s) => s.word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.unlockedDays.length]);

  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [wasRight, setWasRight] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const current = queue[idx];
  const mode: 'enToUz' | 'uzToEn' | 'context' =
    idx % 3 === 0 ? 'enToUz' : idx % 3 === 1 ? 'uzToEn' : 'context';

  const options = useMemo(() => {
    if (!current) return [];
    const others = shuffle(queue.filter((w) => w.id !== current.id)).slice(0, 3);
    if (mode === 'uzToEn') {
      return shuffle([
        { label: current.word, ok: true },
        ...others.map((o) => ({ label: o.word, ok: false })),
      ]);
    }
    if (mode === 'context') {
      return shuffle([
        { label: current.satCorrectMeaning, ok: true },
        ...current.satDistractors.slice(0, 3).map((d) => ({ label: d, ok: false })),
      ]);
    }
    return shuffle([
      { label: current.uzbekMeaning, ok: true },
      ...others.map((o) => ({ label: o.uzbekMeaning, ok: false })),
    ]);
  }, [current, mode, queue]);

  if (done) {
    return (
      <div className="arena-card-elevated rounded-3xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <h2 className="mt-3 font-display text-3xl font-bold text-white">Daily Revision Complete</h2>
        <p className="mt-1 text-sm text-slate-300">
          Spaced Repetition jadvali (1 → 3 → 7 → 14 → 30 kun) yangilandi. Natija: {correct}/{queue.length}
        </p>
        <button
          type="button"
          onClick={() => {
            setIdx(0);
            setCorrect(0);
            setAnswered(false);
            setDone(false);
          }}
          className="arena-gradient-btn mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Review Again
        </button>
      </div>
    );
  }

  if (!current) return null;
  const m = state.wordMastery[current.id];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-emerald-300">
          Spaced Repetition · 1 → 3 → 7 → 14 → 30 Days
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Daily Revision</h1>
        <p className="mt-1 text-sm text-slate-300">
          Oldingi kunlarning qiyin va eslash muddati kelgan so‘zlari aynan shu yerda takrorlanadi.
        </p>
      </div>

      {/* SRS Schedule Overview */}
      <div className="grid grid-cols-5 gap-2 text-center text-xs tabular-nums">
        {[1, 3, 7, 14, 30].map((d) => {
          const count = Object.values(state.wordMastery).filter((x) => x.srsIntervalDays === d).length;
          return (
            <div key={d} className="arena-card rounded-xl p-3">
              <p className="text-slate-400">Day {d}</p>
              <p className="mt-1 font-display text-lg font-bold text-white">{count}</p>
            </div>
          );
        })}
      </div>

      <div className="arena-card-elevated rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-400">
              Word {idx + 1}/{queue.length} · From Day {current.dayNumber} · Interval: {m?.srsIntervalDays || 0}d
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              {mode === 'uzToEn'
                ? current.uzbekMeaning
                : mode === 'context'
                ? current.satPassage
                : current.word}
            </h2>
            {mode === 'context' && (
              <p className="mt-1 text-sm text-sky-200">{current.satQuestion}</p>
            )}
          </div>
          {mode !== 'uzToEn' && <DualAudioButtons text={current.word} compact />}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              disabled={answered}
              onClick={() => {
                setAnswered(true);
                setWasRight(opt.ok);
                if (opt.ok) setCorrect((c) => c + 1);
                onWordStageProven(current.id, mode, opt.ok);
              }}
              className={`rounded-xl border p-4 text-left text-sm font-semibold transition ${
                answered
                  ? opt.ok
                    ? 'border-emerald-400 bg-emerald-500/18 text-emerald-100'
                    : 'border-white/8 bg-white/[0.02] text-slate-500'
                  : 'border-white/12 bg-white/[0.04] text-white hover:border-emerald-400 cursor-pointer'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {answered && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-black/25 p-4 text-sm">
            <div>
              <p className={wasRight ? 'font-semibold text-emerald-300' : 'font-semibold text-rose-300'}>
                {wasRight ? 'To‘g‘ri! Keyingi takrorlash muddati uzaytirildi.' : 'Qiyin so‘z — tezroq qaytariladi (1 kun).'}
              </p>
              <p className="mt-0.5 text-slate-200">
                <strong>{current.word}</strong> ({current.ipa}) — {current.uzbekMeaning}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (idx + 1 >= queue.length) {
                  setDone(true);
                  onCompleteRevision();
                } else {
                  setIdx((i) => i + 1);
                  setAnswered(false);
                }
              }}
              className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {idx + 1 >= queue.length ? 'Finish Revision' : 'Next'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
