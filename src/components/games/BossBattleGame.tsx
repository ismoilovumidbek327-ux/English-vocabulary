import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, HelpCircle, Shield, XCircle } from 'lucide-react';
import { pickDistractors } from '../../data/vocabulary';
import { playCombo, playCorrect, playWrong, speakText } from '../../lib/audio';
import { VocabWord } from '../../types/vocab';
import { DualAudioButtons } from '../AudioButton';
import {
  GamePlayProps,
  GameWordOutcome,
  getShortUzbek,
  maskCollocationPhrase,
  maskWordInDefinition,
  pickDistinctOptions,
  pickWithFocus,
  shuffle,
} from './shared';

type BossPhase = 'collocation' | 'uzbek' | 'definition' | 'synonym' | 'audio' | 'spelling';

interface BossOption {
  label: string;
  isCorrect: boolean;
}

interface BossStep {
  phase: BossPhase;
  phaseLabel: string;
  target: VocabWord;
  prompt: string;
  subCue: string;
  options: BossOption[];
}

export function BossBattleGame({
  pool,
  allWords,
  focusWordIds,
  accent,
  soundEnabled,
  isPaused = false,
  xpPerCorrect,
  onProgress,
  onXpGain,
  onComplete,
}: GamePlayProps) {
  const steps = useMemo<BossStep[]>(() => {
    const picked = pickWithFocus(pool, allWords, 6, focusWordIds);
    const phases: BossPhase[] = ['collocation', 'uzbek', 'definition', 'synonym', 'audio', 'spelling'];

    return phases.map((phase, i) => {
      const target = picked[i % picked.length];
      const distractors = pickDistractors(target, allWords, 3);

      if (phase === 'collocation') {
        const phrase = target.collocations[0] || `use ${target.word}`;
        const masked = maskCollocationPhrase(phrase, target.word);
        return {
          phase,
          phaseLabel: 'Collocation Strike',
          target,
          prompt: `Complete the natural collocation: "${masked}"`,
          subCue: `UZ: ${getShortUzbek(target)}`,
          options: shuffle([
            { label: target.word, isCorrect: true },
            ...distractors.map((d) => ({ label: d.word, isCorrect: false })),
          ]),
        };
      }

      if (phase === 'uzbek') {
        return {
          phase,
          phaseLabel: 'Uzbek Precision',
          target,
          prompt: `Choose the exact Uzbek meaning of "${target.word}"`,
          subCue: target.ipa,
          options: shuffle([
            { label: getShortUzbek(target), isCorrect: true },
            ...distractors.map((d) => ({ label: getShortUzbek(d), isCorrect: false })),
          ]),
        };
      }

      if (phase === 'definition') {
        return {
          phase,
          phaseLabel: 'Definition Breaker',
          target,
          prompt: maskWordInDefinition(target.definition, target.word),
          subCue: `UZ hint: ${getShortUzbek(target)}`,
          options: shuffle([
            { label: target.word, isCorrect: true },
            ...distractors.map((d) => ({ label: d.word, isCorrect: false })),
          ]),
        };
      }

      if (phase === 'synonym') {
        const syn = target.synonyms[0] || target.word;
        const poolSyns = allWords.flatMap((w) => w.synonyms);
        const wrongSyns = pickDistinctOptions(syn, poolSyns, 3, [target.word, ...target.synonyms]);
        return {
          phase,
          phaseLabel: 'Synonym Duel',
          target,
          prompt: `Select the closest synonym of "${target.word}"`,
          subCue: `UZ: ${getShortUzbek(target)}`,
          options: shuffle([
            { label: syn, isCorrect: true },
            ...wrongSyns.map((s) => ({ label: s, isCorrect: false })),
          ]),
        };
      }

      if (phase === 'audio') {
        return {
          phase,
          phaseLabel: 'Audio Reflex',
          target,
          prompt: 'Listen carefully and strike with the matching word!',
          subCue: `UZ cue: ${getShortUzbek(target)}`,
          options: shuffle([
            { label: target.word, isCorrect: true },
            ...distractors.map((d) => ({ label: d.word, isCorrect: false })),
          ]),
        };
      }

      return {
        phase: 'spelling',
        phaseLabel: 'Final Spelling Strike',
        target,
        prompt: maskWordInDefinition(target.definition, target.word),
        subCue: `UZ: ${target.uzbek} · Collocation: ${maskCollocationPhrase(target.collocations[0] || target.word, target.word)}`,
        options: [],
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [stepIdx, setStepIdx] = useState(0);
  const [bossHp, setBossHp] = useState(6);
  const [playerHp, setPlayerHp] = useState(3);
  const [answered, setAnswered] = useState(false);
  const [wasRight, setWasRight] = useState(false);
  const [chosenLabel, setChosenLabel] = useState<string | null>(null);
  const [spellInput, setSpellInput] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [hitCallout, setHitCallout] = useState<{ text: string; good: boolean } | null>(null);
  const [bossShake, setBossShake] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const outcomesRef = useRef<GameWordOutcome[]>([]);
  const missedRef = useRef<VocabWord[]>([]);
  const missedIdsRef = useRef<Set<string>>(new Set());

  const current = steps[stepIdx];

  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [isPaused]);

  useEffect(() => {
    onProgress?.(stepIdx, steps.length, score, combo, elapsedSec);
  }, [stepIdx, steps.length, score, combo, elapsedSec, onProgress]);

  useEffect(() => {
    if (!isPaused && (current.phase === 'audio' || current.phase === 'spelling')) {
      speakText(current.target.word, accent, 0.9, false);
    }
  }, [accent, current.phase, current.target.word, isPaused]);

  const handleStrike = useCallback(
    (isRight: boolean, label?: string) => {
      if (isPaused || answered) return;
      setAnswered(true);
      setWasRight(isRight);
      if (label) setChosenLabel(label);
      setBossShake(true);
      window.setTimeout(() => setBossShake(false), 380);

      if (isRight) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrect((c) => c + 1);
        setBossHp((hp) => Math.max(0, hp - 1));
        const xpAdd = xpPerCorrect + nextCombo * 4;
        setScore((s) => s + 30 + nextCombo * 5);
        setXpEarned((x) => x + xpAdd);
        onXpGain?.(xpAdd);
        setHitCallout({ text: '-1 HP! DIRECT HIT', good: true });
        playCombo(nextCombo, soundEnabled);
        playCorrect(soundEnabled);
      } else {
        setCombo(0);
        setWrong((w) => w + 1);
        setPlayerHp((hp) => Math.max(0, hp - 1));
        setHitCallout({ text: 'BLOCKED! -1 SHIELD', good: false });
        if (!missedIdsRef.current.has(current.target.id)) {
          missedIdsRef.current.add(current.target.id);
          missedRef.current.push(current.target);
        }
        playWrong(soundEnabled);
      }

      outcomesRef.current.push({
        wordId: current.target.id,
        correct: isRight,
        mode: 'recall',
      });
    },
    [answered, combo, current.phase, current.target, isPaused, onXpGain, soundEnabled, xpPerCorrect],
  );

  const handleNext = useCallback(() => {
    const outOfShields = playerHp <= 0;
    const isLast = stepIdx + 1 >= steps.length;
    if (outOfShields || isLast) {
      onComplete({
        score,
        correct,
        wrong,
        total: correct + wrong,
        xpEarned,
        maxCombo,
        durationSec: elapsedSec,
        wordUpdates: outcomesRef.current,
        missedWords: missedRef.current,
        bossDefeated: bossHp <= 0,
      });
      return;
    }
    setStepIdx((i) => i + 1);
    setAnswered(false);
    setWasRight(false);
    setChosenLabel(null);
    setSpellInput('');
    setHintCount(0);
    setHitCallout(null);
  }, [bossHp, correct, elapsedSec, maxCombo, onComplete, playerHp, score, stepIdx, steps.length, wrong, xpEarned]);

  // Keyboard shortcuts: 1-4 to strike on choice phases, Enter to advance
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (answered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (!answered && current.phase !== 'spelling') {
        const idxMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        if (e.key in idxMap && current.options[idxMap[e.key]]) {
          const opt = current.options[idxMap[e.key]];
          handleStrike(opt.isCorrect, opt.label);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answered, current.options, current.phase, handleNext, handleStrike, isPaused]);

  const revealLetterHint = () => {
    const w = current.target.word.trim();
    const nextLen = Math.min(w.length, hintCount + 1);
    setHintCount(nextLen);
    setSpellInput(w.slice(0, nextLen));
  };

  return (
    <div className="space-y-4">
      {/* Boss Header Card */}
      <div
        className={`arena-card relative overflow-hidden rounded-2xl border border-purple-400/35 p-4 sm:p-5 ${
          bossShake ? 'animate-shake' : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/src/assets/images/arena_boss_emblem_1798462901488.jpg"
              alt="Lexicon Sovereign Boss"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-xl border border-purple-400/40 object-cover"
            />
            <div>
              <p className="font-display text-lg font-bold text-white">Lexicon Sovereign</p>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Phase {stepIdx + 1}/6 · {current.phaseLabel}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-2.5 w-40 overflow-hidden rounded-full bg-white/10 sm:w-48">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-fuchsia-500 to-purple-500 transition-all duration-300"
                    style={{ width: `${(bossHp / 6) * 100}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-200 tabular-nums">{bossHp}/6 HP</span>
              </div>
            </div>
          </div>

          <div className="text-right">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300">
              <Shield className="h-3.5 w-3.5" />
              Your Shields
            </p>
            <div className="mt-1.5 flex justify-end gap-1.5">
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`h-5 w-5 transition ${
                    i < playerHp ? 'fill-rose-500 text-rose-400' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            {hitCallout && (
              <p
                className={`mt-1 font-display text-xs font-bold tracking-wide ${
                  hitCallout.good ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {hitCallout.text}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Prompt Card */}
      <div className="arena-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">
            {current.target.level} · {current.target.category}
          </span>
          {(current.phase === 'audio' || current.phase === 'spelling' || answered) && (
            <DualAudioButtons text={current.target.word} compact />
          )}
        </div>
        <h3 className="mt-3 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
          {current.prompt}
        </h3>
        <p className="mt-1.5 text-sm text-cyan-200">{current.subCue}</p>
      </div>

      {/* Answer Zone */}
      {current.phase === 'spelling' ? (
        <div className="arena-card space-y-3 rounded-2xl p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleStrike(
                spellInput.trim().toLowerCase() === current.target.word.trim().toLowerCase(),
                spellInput.trim(),
              );
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={spellInput}
              onChange={(e) => setSpellInput(e.target.value)}
              disabled={answered || isPaused}
              placeholder={`Type the ${current.target.word.length}-letter word...`}
              autoFocus
              className="flex-1 rounded-xl border border-white/15 bg-black/35 px-4 py-3 font-display text-lg text-white focus:border-purple-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={answered || isPaused || !spellInput.trim()}
              className="arena-gradient-btn rounded-xl px-6 py-3 font-display text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Final Strike!
            </button>
          </form>
          {!answered && (
            <button
              type="button"
              onClick={revealLetterHint}
              disabled={isPaused}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Reveal letter hint ({current.target.word.length} letters)
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {current.options.map((opt, i) => {
            const picked = chosenLabel === opt.label;
            return (
              <button
                key={opt.label}
                type="button"
                disabled={answered || isPaused}
                onClick={() => handleStrike(opt.isCorrect, opt.label)}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left font-display text-base font-semibold transition ${
                  answered
                    ? opt.isCorrect
                      ? 'border-emerald-400 bg-emerald-500/18 text-emerald-100'
                      : picked
                      ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                      : 'border-white/8 bg-white/[0.02] text-slate-500'
                    : 'border-white/12 bg-white/[0.04] text-white hover:border-purple-400 hover:bg-purple-500/15 cursor-pointer'
                }`}
              >
                <span className="font-mono text-xs text-purple-300">{i + 1}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Strike Outcome + Full EN & UZ Explanation */}
      {answered && (
        <div
          className={`arena-card animate-pop-in flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 ${
            wasRight ? 'border-emerald-400/45 bg-emerald-500/[0.08]' : 'border-rose-400/45 bg-rose-500/[0.08]'
          }`}
        >
          <div className="flex items-start gap-2.5 text-sm">
            {wasRight ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            )}
            <div>
              <p className="font-display font-semibold text-white">
                {wasRight ? 'Direct hit! Sovereign loses 1 HP.' : 'Blocked! You lose 1 shield.'}
              </p>
              <p className="mt-0.5 text-slate-200">
                <strong>{current.target.word}</strong> ({current.target.ipa}):{' '}
                <span className="text-emerald-200">{current.target.uzbek}</span> — {current.target.definition}
              </p>
              <p className="mt-0.5 text-xs text-cyan-300">
                Collocation: {current.target.collocations[0]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 font-display text-sm font-semibold text-white cursor-pointer"
          >
            {playerHp <= 0 || stepIdx + 1 >= steps.length ? 'Finish Battle' : 'Next Phase'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
