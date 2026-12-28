import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { pickDistractors } from '../../data/vocabulary';
import { playCombo, playCorrect, playFlip, playWrong, speakText } from '../../lib/audio';
import { VocabWord } from '../../types/vocab';
import { DualAudioButtons } from '../AudioButton';
import {
  GamePlayProps,
  GameWordOutcome,
  getShortUzbek,
  pickWithFocus,
  shuffle,
} from './shared';

type PulseStep = 'flash' | 'build' | 'lockin';

interface TileItem {
  id: number;
  char: string;
  used: boolean;
}

const FLASH_DURATION_MS = 3200;
const ROUND_WORDS = 6;

export function WordPulseGame({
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
  const words = useMemo(
    () => pickWithFocus(pool, allWords, ROUND_WORDS, focusWordIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [idx, setIdx] = useState(0);
  const [step, setStep] = useState<PulseStep>('flash');
  const [flashRemaining, setFlashRemaining] = useState(FLASH_DURATION_MS);

  const [tiles, setTiles] = useState<TileItem[]>([]);
  const [typed, setTyped] = useState<Array<{ tileId: number; char: string }>>([]);
  const [buildShake, setBuildShake] = useState(false);
  const [buildMistakes, setBuildMistakes] = useState(0);

  const [lockChoice, setLockChoice] = useState<string | null>(null);
  const [lockDone, setLockDone] = useState(false);
  const [lockRight, setLockRight] = useState(false);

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
  const wordMissedRef = useRef(false);

  const current = words[idx];
  const cleanTarget = current.word.trim().toLowerCase();

  const prepareBuildTiles = useCallback((word: string) => {
    const chars = word.trim().split('');
    const shuffled = shuffle(chars.map((char, i) => ({ id: i, char, used: false })));
    setTiles(shuffled);
    setTyped([]);
    setBuildMistakes(0);
  }, []);

  // Lock-in 4 distinct options (Uzbek + concise English meaning)
  const lockOptions = useMemo(() => {
    const distractors = pickDistractors(current, allWords, 3);
    return shuffle([current, ...distractors]).map((w) => ({
      id: w.id,
      uzbek: getShortUzbek(w),
      def: w.definition,
      isCorrect: w.id === current.id,
    }));
  }, [allWords, current]);

  // Elapsed timer
  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [isPaused]);

  useEffect(() => {
    onProgress?.(idx, words.length, score, combo, elapsedSec);
  }, [idx, words.length, score, combo, elapsedSec, onProgress]);

  // Auto-play audio at start of each Flash step
  useEffect(() => {
    if (step === 'flash' && !isPaused) {
      speakText(current.word, accent, 0.92, false);
    }
  }, [accent, current.word, isPaused, step]);

  // Flash countdown ring
  useEffect(() => {
    if (step !== 'flash' || isPaused) return;
    const interval = window.setInterval(() => {
      setFlashRemaining((prev) => {
        const next = prev - 80;
        if (next <= 0) {
          prepareBuildTiles(current.word);
          setStep('build');
          return 0;
        }
        return next;
      });
    }, 80);
    return () => window.clearInterval(interval);
  }, [current.word, isPaused, prepareBuildTiles, step]);

  const enterBuildNow = useCallback(() => {
    if (isPaused) return;
    prepareBuildTiles(current.word);
    setStep('build');
    playFlip(soundEnabled);
  }, [current.word, isPaused, prepareBuildTiles, soundEnabled]);

  const handlePickTile = useCallback(
    (tile: TileItem) => {
      if (isPaused || tile.used || step !== 'build') return;
      const expectedChar = cleanTarget[typed.length];
      if (!expectedChar) return;

      if (tile.char.toLowerCase() === expectedChar) {
        const nextTiles = tiles.map((t) => (t.id === tile.id ? { ...t, used: true } : t));
        const nextTyped = [...typed, { tileId: tile.id, char: tile.char }];
        setTiles(nextTiles);
        setTyped(nextTyped);
        playFlip(soundEnabled);

        if (nextTyped.length === cleanTarget.length) {
          const xpAdd = Math.max(6, Math.round(xpPerCorrect * 0.45));
          setScore((s) => s + 15);
          setXpEarned((x) => x + xpAdd);
          onXpGain?.(xpAdd);
          playCorrect(soundEnabled);
          window.setTimeout(() => setStep('lockin'), 260);
        }
      } else {
        setBuildShake(true);
        setBuildMistakes((m) => m + 1);
        playWrong(soundEnabled);
        window.setTimeout(() => setBuildShake(false), 320);
      }
    },
    [cleanTarget, isPaused, onXpGain, soundEnabled, step, tiles, typed, xpPerCorrect],
  );

  // Support physical keyboard typing during Build step & Space/Enter to skip Flash
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (step === 'flash' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        enterBuildNow();
        return;
      }
      if (step === 'build' && e.key.length === 1) {
        const matchTile = tiles.find((t) => !t.used && t.char.toLowerCase() === e.key.toLowerCase());
        if (matchTile) {
          handlePickTile(matchTile);
        }
      } else if (step === 'build' && e.key === 'Backspace' && typed.length > 0) {
        const last = typed[typed.length - 1];
        setTyped((prev) => prev.slice(0, -1));
        setTiles((prev) => prev.map((t) => (t.id === last.tileId ? { ...t, used: false } : t)));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enterBuildNow, handlePickTile, isPaused, step, tiles, typed]);

  const handleHintLetter = () => {
    if (isPaused || step !== 'build') return;
    const expectedChar = cleanTarget[typed.length];
    if (!expectedChar) return;
    const nextTile = tiles.find((t) => !t.used && t.char.toLowerCase() === expectedChar);
    if (nextTile) handlePickTile(nextTile);
  };

  const handleResetBuild = () => {
    if (isPaused) return;
    prepareBuildTiles(current.word);
  };

  const handleLockPick = (optionId: string, isCorrect: boolean) => {
    if (isPaused || lockDone) return;
    setLockChoice(optionId);
    setLockDone(true);
    setLockRight(isCorrect);
    speakText(current.word, accent, 0.92, false);

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrect((c) => c + 1);
      const xpAdd = xpPerCorrect + (buildMistakes === 0 ? 5 : 0);
      setScore((s) => s + 20 + nextCombo * 3);
      setXpEarned((x) => x + xpAdd);
      onXpGain?.(xpAdd);
      playCombo(nextCombo, soundEnabled);
    } else {
      wordMissedRef.current = true;
      setCombo(0);
      setWrong((w) => w + 1);
      if (!missedIdsRef.current.has(current.id)) {
        missedIdsRef.current.add(current.id);
        missedRef.current.push(current);
      }
      playWrong(soundEnabled);
    }

    outcomesRef.current.push({
      wordId: current.id,
      correct: isCorrect && !wordMissedRef.current,
      mode: 'recall',
    });
  };

  const handleNextWord = () => {
    if (idx + 1 >= words.length) {
      onComplete({
        score,
        correct,
        wrong,
        total: words.length,
        xpEarned,
        maxCombo,
        durationSec: elapsedSec,
        wordUpdates: outcomesRef.current,
        missedWords: missedRef.current,
      });
      return;
    }
    setIdx((i) => i + 1);
    setStep('flash');
    setFlashRemaining(FLASH_DURATION_MS);
    setLockChoice(null);
    setLockDone(false);
    setLockRight(false);
    wordMissedRef.current = false;
  };

  const ringPct = Math.max(0, flashRemaining / FLASH_DURATION_MS);
  const ringCircumference = 2 * Math.PI * 20;

  return (
    <div className="space-y-4">
      {/* Rhythm Step Indicator */}
      <div className="arena-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <Zap className="h-4 w-4 text-cyan-300" />
          <span className={step === 'flash' ? 'text-cyan-300' : 'text-slate-500'}>1 · Flash</span>
          <span className="text-slate-600">→</span>
          <span className={step === 'build' ? 'text-purple-300' : 'text-slate-500'}>2 · Build</span>
          <span className="text-slate-600">→</span>
          <span className={step === 'lockin' ? 'text-emerald-300' : 'text-slate-500'}>3 · Lock In</span>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Word {idx + 1} of {words.length} · {current.level}
        </span>
      </div>

      {/* STEP 1: FLASH PREVIEW */}
      {step === 'flash' && (
        <div className="arena-card-elevated animate-pop-in rounded-3xl border border-cyan-400/30 p-6 text-center sm:p-10">
          <div className="mx-auto flex items-center justify-center gap-4">
            <svg width="52" height="52" className="-rotate-90">
              <circle cx="26" cy="26" r="20" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle
                cx="26"
                cy="26"
                r="20"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - ringPct)}
                className="transition-[stroke-dashoffset] duration-75"
              />
            </svg>
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                Absorb the Memory Pulse
              </p>
              <p className="text-xs text-slate-400 tabular-nums">
                {(flashRemaining / 1000).toFixed(1)}s until tile recall
              </p>
            </div>
          </div>

          <h2 className="mt-6 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {current.word}
          </h2>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="font-mono text-sm text-slate-400">{current.ipa}</span>
            <DualAudioButtons text={current.word} compact />
          </div>

          <div className="mx-auto mt-6 max-w-xl space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4 text-sm">
            <p className="font-display text-lg font-semibold text-emerald-300">{current.uzbek}</p>
            <p className="text-slate-200">{current.definition}</p>
            <p className="text-xs text-cyan-300">
              Collocation: <strong>{current.collocations[0]}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={enterBuildNow}
            className="arena-gradient-btn mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer"
          >
            Ready — Build It!
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* STEP 2: QUICK TILE BUILD */}
      {step === 'build' && (
        <div className={`arena-card-elevated rounded-3xl border border-purple-400/30 p-6 sm:p-8 ${buildShake ? 'animate-shake' : ''}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                Rebuild the word from memory
              </p>
              <p className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                {getShortUzbek(current)}
              </p>
              <p className="mt-0.5 text-sm text-slate-300">{current.definition}</p>
            </div>
            <DualAudioButtons text={current.word} compact />
          </div>

          {/* Assembled Letter Slots */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {cleanTarget.split('').map((_, slotIdx) => {
              const placed = typed[slotIdx];
              return (
                <div
                  key={slotIdx}
                  className={`flex h-12 w-10 items-center justify-center rounded-xl border font-display text-xl font-bold uppercase transition sm:h-14 sm:w-12 ${
                    placed
                      ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_16px_-6px_rgba(34,211,238,0.65)]'
                      : 'border-white/15 bg-black/30 text-slate-600'
                  }`}
                >
                  {placed ? placed.char : '·'}
                </div>
              );
            })}
          </div>

          {/* Shuffled Source Tiles */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {tiles.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={t.used || isPaused}
                onClick={() => handlePickTile(t)}
                className={`flex h-12 min-w-[42px] items-center justify-center rounded-xl border px-3 font-display text-lg font-bold uppercase transition ${
                  t.used
                    ? 'border-white/5 bg-white/[0.02] text-transparent'
                    : 'border-white/20 bg-white/[0.08] text-white hover:border-purple-400 hover:bg-purple-500/25 cursor-pointer'
                }`}
              >
                {t.char === ' ' ? '␣' : t.char}
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleHintLetter}
              disabled={isPaused}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              Hint Next Letter
            </button>
            <button
              type="button"
              onClick={handleResetBuild}
              disabled={isPaused || typed.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Tiles
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-slate-500">
            Click tiles or type letters on your keyboard.
          </p>
        </div>
      )}

      {/* STEP 3: LOCK IN MEANING */}
      {step === 'lockin' && (
        <div className="arena-card-elevated animate-pop-in rounded-3xl border border-emerald-400/30 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Final Step · Seal the Uzbek &amp; English Meaning
              </p>
              <h3 className="mt-1 font-display text-3xl font-bold text-white">
                {current.word}{' '}
                <span className="font-mono text-sm font-normal text-slate-400">{current.ipa}</span>
              </h3>
              <p className="mt-1 text-xs text-cyan-300">
                Collocation: {current.collocations[0]}
              </p>
            </div>
            <DualAudioButtons text={current.word} compact />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {lockOptions.map((opt) => {
              const picked = lockChoice === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={lockDone || isPaused}
                  onClick={() => handleLockPick(opt.id, opt.isCorrect)}
                  className={`rounded-xl border p-4 text-left transition ${
                    lockDone
                      ? opt.isCorrect
                        ? 'border-emerald-400 bg-emerald-500/18 text-white'
                        : picked
                        ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                        : 'border-white/8 bg-white/[0.02] text-slate-500'
                      : 'border-white/12 bg-white/[0.04] text-white hover:border-emerald-400/70 hover:bg-emerald-500/12 cursor-pointer'
                  }`}
                >
                  <p className="font-display text-base font-bold">{opt.uzbek}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{opt.def}</p>
                </button>
              );
            })}
          </div>

          {lockDone && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/12 bg-black/25 p-4">
              <div className="space-y-1 text-sm">
                <p className={`inline-flex items-center gap-1.5 font-display font-bold ${lockRight ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {lockRight ? <CheckCircle2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                  {lockRight ? 'Word locked into long-term memory!' : `Correct meaning: ${current.uzbek}`}
                </p>
                <p className="text-xs italic text-slate-300">“{current.example}”</p>
              </div>
              <button
                type="button"
                onClick={handleNextWord}
                className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm font-semibold text-white cursor-pointer"
              >
                {idx + 1 >= words.length ? 'See Results' : 'Next Word'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
