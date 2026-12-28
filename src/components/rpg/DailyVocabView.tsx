import { useState } from 'react';
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Lock, Sparkles, Volume2 } from 'lucide-react';
import { DAILY_CURRICULUM, DAILY_WORD_STATS, getDayPack, TOTAL_DAYS } from '../../data/dailyCurriculum';
import { DailyWord, DIFFICULTY_LABELS, MasteryStage, RpgState } from '../../types/rpg';
import { speakText } from '../../lib/audio';
import { DualAudioButtons } from '../AudioButton';
import { shuffle } from '../games/shared';

interface DailyVocabViewProps {
  state: RpgState;
  onSelectDay: (dayNumber: number) => void;
  onUnlockNextDay: (dayNumber: number) => void;
  onWordStageProven: (wordId: string, stage: MasteryStage, ok: boolean) => void;
  onAskTeacher: (word: string) => void;
  onPracticePronunciation: (wordId: string) => void;
  onPracticeSentence: (wordId: string) => void;
}

const TIER_NAMES = ['New', 'Level 1 · Learner', 'Level 2 · User', 'Level 3 · Master'];

export function DailyVocabView({
  state,
  onSelectDay,
  onUnlockNextDay,
  onWordStageProven,
  onAskTeacher,
  onPracticePronunciation,
  onPracticeSentence,
}: DailyVocabViewProps) {
  const pack = getDayPack(state.currentDay);
  const [activeQuiz, setActiveQuiz] = useState<{ word: DailyWord; mode: 'meaning' | 'enToUz' | 'uzToEn' | 'context' } | null>(null);
  const [quizResult, setQuizResult] = useState<string | null>(null);
  const [cefrFilter, setCefrFilter] = useState<'ALL' | 'C1' | 'C2'>('ALL');

  const dayLearnedCount = pack.words.filter((w) => (state.wordMastery[w.id]?.tier || 0) >= 1).length;
  const dayMasteredCount = pack.words.filter((w) => (state.wordMastery[w.id]?.tier || 0) >= 3).length;
  const visibleWords = pack.words.filter((w) => cefrFilter === 'ALL' || (w.cefrLevel || 'C1') === cefrFilter);

  const openProof = (word: DailyWord, mode: 'meaning' | 'enToUz' | 'uzToEn' | 'context') => {
    setActiveQuiz({ word, mode });
    setQuizResult(null);
    speakText(word.word, state.accent, 0.92, false);
  };

  const buildChoices = (word: DailyWord, mode: 'meaning' | 'enToUz' | 'uzToEn' | 'context') => {
    const others = shuffle(pack.words.filter((w) => w.id !== word.id)).slice(0, 3);
    if (mode === 'enToUz') {
      return shuffle([
        { label: word.uzbekMeaning, ok: true },
        ...others.map((o) => ({ label: o.uzbekMeaning, ok: false })),
      ]);
    }
    if (mode === 'uzToEn') {
      return shuffle([
        { label: word.word, ok: true },
        ...others.map((o) => ({ label: o.word, ok: false })),
      ]);
    }
    if (mode === 'context') {
      return shuffle([
        { label: word.satCorrectMeaning, ok: true },
        ...word.satDistractors.slice(0, 3).map((d) => ({ label: d, ok: false })),
      ]);
    }
    return shuffle([
      { label: word.englishMeaning, ok: true },
      ...others.map((o) => ({ label: o.englishMeaning, ok: false })),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Compact Day Navigator for all 70+ C1/C2 packs */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-sky-300 tabular-nums">
            {DAILY_WORD_STATS.total.toLocaleString()} words ({DAILY_WORD_STATS.c1} C1 · {DAILY_WORD_STATS.c2} C2) · {TOTAL_DAYS} days · {dayLearnedCount}/{pack.words.length} Level 1+ · {dayMasteredCount}/{pack.words.length} Master
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Day {pack.dayNumber}: {pack.title}
          </h1>
          <p className="mt-1 text-sm text-slate-300">{pack.focusUz}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={state.currentDay <= 1}
            onClick={() => onSelectDay(Math.max(1, state.currentDay - 1))}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            value={state.currentDay}
            onChange={(e) => {
              const target = Number(e.target.value);
              if (state.unlockedDays.includes(target)) onSelectDay(target);
              else onUnlockNextDay(target);
            }}
            className="h-10 max-w-[270px] rounded-xl border border-white/15 bg-slate-900 px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
          >
            {DAILY_CURRICULUM.map((d) => {
              const unlocked = state.unlockedDays.includes(d.dayNumber);
              const done = state.completedDays.includes(d.dayNumber);
              return (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {d.dayNumber}/{TOTAL_DAYS}: {d.title} ({d.words.length}){done ? ' ✓' : unlocked ? '' : ' • Unlock'}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            disabled={state.currentDay >= TOTAL_DAYS}
            onClick={() => {
              const next = Math.min(TOTAL_DAYS, state.currentDay + 1);
              if (state.unlockedDays.includes(next)) onSelectDay(next);
              else onUnlockNextDay(next);
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick CEFR filter inside today's 15 words */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-1.5">
          {(['ALL', 'C1', 'C2'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setCefrFilter(lvl)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                cefrFilter === lvl ? 'bg-white/14 text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              {lvl === 'ALL' ? `All (${pack.words.length})` : `${lvl} (${pack.words.filter((w) => (w.cefrLevel || 'C1') === lvl).length})`}
            </button>
          ))}
        </div>
        {!state.unlockedDays.includes(state.currentDay + 1) && state.currentDay < TOTAL_DAYS && (
          <button
            type="button"
            onClick={() => onUnlockNextDay(state.currentDay + 1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            Unlock Day {state.currentDay + 1} Now
          </button>
        )}
      </div>

      {/* Proof Quiz Panel when learner clicks a verification stage */}
      {activeQuiz && (
        <div className="arena-card-elevated rounded-2xl border border-sky-400/35 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-sky-300">
                Prove Knowledge · {activeQuiz.mode === 'context' ? 'SAT Context' : activeQuiz.mode === 'uzToEn' ? 'Uzbek → English Recall' : activeQuiz.mode === 'enToUz' ? 'English → Uzbek' : 'Meaning Recognition'}
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {activeQuiz.mode === 'uzToEn'
                  ? activeQuiz.word.uzbekMeaning
                  : activeQuiz.mode === 'context'
                  ? activeQuiz.word.satPassage
                  : activeQuiz.word.word}
              </h3>
              {activeQuiz.mode === 'context' && (
                <p className="mt-1 text-sm text-sky-200">{activeQuiz.word.satQuestion}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveQuiz(null)}
              className="rounded-lg border border-white/12 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {buildChoices(activeQuiz.word, activeQuiz.mode).map((opt) => (
              <button
                key={opt.label}
                type="button"
                disabled={Boolean(quizResult)}
                onClick={() => {
                  onWordStageProven(activeQuiz.word.id, activeQuiz.mode, opt.ok);
                  setQuizResult(
                    opt.ok
                      ? `To‘g‘ri! "${activeQuiz.word.word}" bosqichi tasdiqlandi.`
                      : `Noto‘g‘ri. To‘g‘ri javob: ${activeQuiz.mode === 'enToUz' ? activeQuiz.word.uzbekMeaning : activeQuiz.mode === 'uzToEn' ? activeQuiz.word.word : activeQuiz.mode === 'context' ? activeQuiz.word.satCorrectMeaning : activeQuiz.word.englishMeaning}`,
                  );
                }}
                className="rounded-xl border border-white/12 bg-white/[0.04] p-3.5 text-left text-sm text-white hover:border-sky-400 hover:bg-sky-500/12 cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
          {quizResult && (
            <p className="text-sm font-medium text-emerald-300">{quizResult}</p>
          )}
        </div>
      )}

      {/* Word Cards List */}
      <div className="grid gap-4 lg:grid-cols-2">
        {visibleWords.map((w) => {
          const m = state.wordMastery[w.id];
          const tier = m?.tier || 0;
          const stages = m?.completedStages || [];
          return (
            <article key={w.id} className="arena-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-400">
                    {w.cefrLevel || 'C1'} · {DIFFICULTY_LABELS[w.difficulty]} · {w.xpValue} XP · {w.partOfSpeech} · {TIER_NAMES[tier]}
                  </p>
                  <div className="mt-1 flex items-center gap-2.5">
                    <h2 className="font-display text-2xl font-bold text-white">{w.word}</h2>
                    <span className="font-mono text-xs text-slate-400">{w.ipa}</span>
                  </div>
                </div>
                <DualAudioButtons text={w.word} compact />
              </div>

              <div className="space-y-1 text-sm">
                <p className="font-semibold text-emerald-300">{w.uzbekMeaning}</p>
                <p className="text-slate-200">{w.englishMeaning}</p>
                <p className="text-xs text-slate-400">{w.uzbekExplanation}</p>
              </div>

              <div className="border-t border-white/8 pt-3 text-xs space-y-1 text-slate-300">
                <p><strong className="text-slate-200">Collocations:</strong> {w.collocations.join(' · ')}</p>
                <p><strong className="text-slate-200">Synonyms:</strong> {w.synonyms.join(', ')}</p>
                <p className="italic text-slate-300">“{w.exampleSentence}”</p>
                <p className="text-slate-400">{w.exampleUzbek}</p>
              </div>

              {/* Action buttons to genuinely prove each mastery level */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openProof(w, 'meaning')}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    stages.includes('meaning') ? 'border-emerald-400/40 text-emerald-300' : 'border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {stages.includes('meaning') && <CheckCircle2 className="h-3.5 w-3.5" />}
                  Meaning
                </button>
                <button
                  type="button"
                  onClick={() => openProof(w, 'enToUz')}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    stages.includes('enToUz') ? 'border-emerald-400/40 text-emerald-300' : 'border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {stages.includes('enToUz') && <CheckCircle2 className="h-3.5 w-3.5" />}
                  EN→UZ
                </button>
                <button
                  type="button"
                  onClick={() => openProof(w, 'uzToEn')}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    stages.includes('uzToEn') ? 'border-emerald-400/40 text-emerald-300' : 'border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {stages.includes('uzToEn') && <CheckCircle2 className="h-3.5 w-3.5" />}
                  UZ→EN
                </button>
                <button
                  type="button"
                  onClick={() => openProof(w, 'context')}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    stages.includes('context') ? 'border-emerald-400/40 text-emerald-300' : 'border-white/15 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {stages.includes('context') && <CheckCircle2 className="h-3.5 w-3.5" />}
                  SAT Context
                </button>
                <button
                  type="button"
                  onClick={() => onPracticePronunciation(w.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/12 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Speak
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeSentence(w.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-400/35 px-2.5 py-1.5 text-xs font-medium text-purple-300 hover:bg-purple-500/12 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => onAskTeacher(w.word)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/12 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Teacher
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
