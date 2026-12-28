import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  HelpCircle,
  RotateCcw,
  Shield,
  Swords,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { DailyPack, DailyWord, MasteryStage, RpgGameId, RpgGameMeta } from '../../types/rpg';
import { playCombo, playCorrect, playFlip, playVictory, playWrong, speakText } from '../../lib/audio';
import { DualAudioButtons } from '../AudioButton';
import { escapeRegExp, shuffle } from '../games/shared';

interface RpgGameEngineProps {
  meta: RpgGameMeta;
  pack: DailyPack;
  soundEnabled: boolean;
  accent: 'en-US' | 'en-GB';
  alreadyClearedToday: boolean;
  onWordStageProven: (wordId: string, stage: MasteryStage, ok: boolean) => void;
  onFinish: (score: number, correct: number, wrong: number) => void;
  onExit: () => void;
}

function pickWrongWords(target: DailyWord, all: DailyWord[], count: number): DailyWord[] {
  return shuffle(all.filter((w) => w.id !== target.id)).slice(0, count);
}

function maskInSentence(sentence: string, word: string): string {
  const stem = word.length >= 6 ? escapeRegExp(word.slice(0, word.length - 2)) : escapeRegExp(word);
  const re = new RegExp(`\\b${stem}\\w*\\b`, 'gi');
  return re.test(sentence) ? sentence.replace(re, '______') : `${sentence} (______)`;
}

function shortUz(w: DailyWord): string {
  return w.uzbekMeaning.split(',')[0]?.trim() || w.uzbekMeaning;
}

export function RpgGameEngine({
  meta,
  pack,
  soundEnabled,
  accent,
  alreadyClearedToday,
  onWordStageProven,
  onFinish,
  onExit,
}: RpgGameEngineProps) {
  // Strictly ONLY this day's words!
  const dayWords = pack.words;
  const [stage, setStage] = useState<'playing' | 'done'>('playing');
  const [runSeed, setRunSeed] = useState(0);

  const orderedWords = useMemo(
    () => shuffle(dayWords),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pack.dayNumber, meta.id, runSeed],
  );

  const [idx, setIdx] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [wasRight, setWasRight] = useState(false);
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hearts, setHearts] = useState(3);

  // Word Battle HP
  const [playerHp, setPlayerHp] = useState(100);
  const [rivalHp, setRivalHp] = useState(100);
  const [battleShake, setBattleShake] = useState<'player' | 'rival' | null>(null);

  // Speed Challenge 60s timer
  const [timeLeft, setTimeLeft] = useState(60);

  // Memory Match waves (5 pairs per wave, up to 3 waves = ALL 15 daily words!)
  const memoryWaveCount = Math.max(1, Math.ceil(orderedWords.length / 5));
  const [memoryWave, setMemoryWave] = useState(0);
  const memoryWaveWords = useMemo(() => {
    if (meta.id !== 'memory-match') return [];
    const start = memoryWave * 5;
    return orderedWords.slice(start, start + 5);
  }, [memoryWave, meta.id, orderedWords]);
  const memoryCards = useMemo(() => {
    if (meta.id !== 'memory-match') return [];
    return shuffle(
      memoryWaveWords.flatMap((w) => [
        { uid: `en-${w.id}`, wordId: w.id, side: 'en' as const, label: w.word },
        { uid: `uz-${w.id}`, wordId: w.id, side: 'uz' as const, label: shortUz(w) },
      ]),
    );
  }, [memoryWaveWords, meta.id]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedWordIds, setMatchedWordIds] = useState<string[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryLock, setMemoryLock] = useState(false);

  const totalChallenges = orderedWords.length;

  // Word Puzzle tiles
  const [puzzleTyped, setPuzzleTyped] = useState<number[]>([]);
  const [puzzleShake, setPuzzleShake] = useState(false);

  // Sentence Builder tokens
  const [builtTokenIds, setBuiltTokenIds] = useState<number[]>([]);

  const finishedRef = useRef(false);
  const current = orderedWords[idx % orderedWords.length];

  const completeNow = useCallback(
    (finalScore: number, finalCorrect: number, finalWrong: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setStage('done');
      playVictory(soundEnabled);
      onFinish(finalScore, finalCorrect, finalWrong);
    },
    [onFinish, soundEnabled],
  );

  const resetRun = () => {
    finishedRef.current = false;
    setRunSeed((s) => s + 1);
    setIdx(0);
    setAnswered(false);
    setWasRight(false);
    setChosenKey(null);
    setScore(0);
    setCorrect(0);
    setWrong(0);
    setCombo(0);
    setHearts(3);
    setPlayerHp(100);
    setRivalHp(100);
    setTimeLeft(60);
    setMemoryWave(0);
    setFlippedIds([]);
    setMatchedWordIds([]);
    setMemoryMoves(0);
    setMemoryLock(false);
    setPuzzleTyped([]);
    setBuiltTokenIds([]);
    setStage('playing');
  };

  // Speed challenge countdown
  useEffect(() => {
    if (meta.id !== 'speed-challenge' || stage !== 'playing') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          completeNow(score, correct, wrong);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [completeNow, correct, meta.id, score, stage, wrong]);

  // Options builder for choice-based games
  const choiceOptions = useMemo(() => {
    const distractors = pickWrongWords(current, dayWords, 3);
    if (meta.id === 'synonym-hunter') {
      const correctSyn = current.synonyms[0] || current.word;
      const otherSyns = dayWords
        .filter((w) => w.id !== current.id)
        .map((w) => w.synonyms[0] || w.word)
        .filter((s) => s.toLowerCase() !== correctSyn.toLowerCase());
      return shuffle([
        { key: correctSyn, label: correctSyn, ok: true },
        ...shuffle(otherSyns).slice(0, 3).map((s) => ({ key: s, label: s, ok: false })),
      ]);
    }
    if (meta.id === 'context-detective') {
      return shuffle([
        { key: current.satCorrectMeaning, label: current.satCorrectMeaning, ok: true },
        ...current.satDistractors.slice(0, 3).map((d) => ({ key: d, label: d, ok: false })),
      ]);
    }
    if (meta.id === 'word-survival' || meta.id === 'speed-challenge') {
      const askUz = idx % 2 === 1;
      return shuffle([
        { key: current.id, label: askUz ? shortUz(current) : current.word, ok: true },
        ...distractors.map((d) => ({ key: d.id, label: askUz ? shortUz(d) : d.word, ok: false })),
      ]);
    }
    return shuffle([
      { key: current.id, label: current.word, ok: true },
      ...distractors.map((d) => ({ key: d.id, label: d.word, ok: false })),
    ]);
  }, [current, dayWords, idx, meta.id]);

  // Sentence Builder tokens
  const sentenceTokens = useMemo(() => {
    if (meta.id !== 'sentence-builder') return [];
    const tokens = current.exampleSentence
      .replace(/[.!?]+$/, '')
      .split(/\s+/)
      .filter(Boolean);
    return tokens.map((text, i) => ({ id: i, text }));
  }, [current.exampleSentence, meta.id]);

  const shuffledSentenceTokens = useMemo(
    () => shuffle(sentenceTokens),
    [sentenceTokens],
  );

  // Puzzle scrambled tiles
  const puzzleTiles = useMemo(() => {
    if (meta.id !== 'word-puzzle') return [];
    return shuffle(
      current.word
        .toUpperCase()
        .split('')
        .map((ch, i) => ({ id: i, ch })),
    );
  }, [current.word, meta.id]);

  const stageForGame = (): MasteryStage => {
    if (meta.id === 'synonym-hunter') return 'synonym';
    if (meta.id === 'context-detective') return 'context';
    if (meta.id === 'missing-word') return 'fillBlank';
    if (meta.id === 'word-hunter') return 'meaning';
    if (meta.id === 'word-puzzle' || meta.id === 'word-survival') return 'uzToEn';
    return 'enToUz';
  };

  const handleChoicePick = (key: string, ok: boolean) => {
    if (answered || stage !== 'playing') return;
    setAnswered(true);
    setWasRight(ok);
    setChosenKey(key);
    onWordStageProven(current.id, stageForGame(), ok);
    speakText(current.word, accent, 0.94, false);

    if (ok) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setCorrect((c) => c + 1);
      setScore((s) => s + 15 + nextCombo * 3);
      if (meta.id === 'word-battle') {
        setRivalHp((hp) => Math.max(0, hp - 20));
        setBattleShake('rival');
        window.setTimeout(() => setBattleShake(null), 350);
      }
      playCombo(nextCombo, soundEnabled);
    } else {
      setCombo(0);
      setWrong((w) => w + 1);
      if (meta.id === 'word-survival') setHearts((h) => Math.max(0, h - 1));
      if (meta.id === 'word-battle') {
        setPlayerHp((hp) => Math.max(0, hp - 20));
        setBattleShake('player');
        window.setTimeout(() => setBattleShake(null), 350);
      }
      playWrong(soundEnabled);
    }

    // Speed challenge auto-advances rapidly
    if (meta.id === 'speed-challenge') {
      window.setTimeout(() => {
        setAnswered(false);
        setChosenKey(null);
        setIdx((i) => i + 1);
      }, 360);
    }
  };

  const handleNext = () => {
    const survivalOut = meta.id === 'word-survival' && hearts <= 0;
    const battleOver = meta.id === 'word-battle' && (rivalHp <= 0 || playerHp <= 0);
    if (survivalOut || battleOver || idx + 1 >= totalChallenges) {
      completeNow(score, correct, wrong);
      return;
    }
    setIdx((i) => i + 1);
    setAnswered(false);
    setWasRight(false);
    setChosenKey(null);
    setPuzzleTyped([]);
    setBuiltTokenIds([]);
  };

  // Memory Match handler
  const handleMemoryFlip = (uid: string, wordId: string) => {
    if (memoryLock || flippedIds.includes(uid) || matchedWordIds.includes(wordId)) return;
    playFlip(soundEnabled);
    const nextFlipped = [...flippedIds, uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryLock(true);
      setMemoryMoves((m) => m + 1);
      const c1 = memoryCards.find((c) => c.uid === nextFlipped[0]);
      const c2 = memoryCards.find((c) => c.uid === nextFlipped[1]);
      if (c1 && c2 && c1.wordId === c2.wordId) {
        const nextMatched = [...matchedWordIds, c1.wordId];
        setMatchedWordIds(nextMatched);
        setCorrect((c) => c + 1);
        setScore((s) => s + 25);
        onWordStageProven(c1.wordId, 'enToUz', true);
        playCorrect(soundEnabled);
        window.setTimeout(() => {
          setFlippedIds([]);
          setMemoryLock(false);
          if (nextMatched.length >= memoryWaveWords.length) {
            if (memoryWave + 1 < memoryWaveCount) {
              setMemoryWave((w) => w + 1);
              setMatchedWordIds([]);
            } else {
              completeNow(score + 25, correct + 1, wrong);
            }
          }
        }, 420);
      } else {
        setWrong((w) => w + 1);
        playWrong(soundEnabled);
        window.setTimeout(() => {
          setFlippedIds([]);
          setMemoryLock(false);
        }, 680);
      }
    }
  };

  // Word Puzzle tile click
  const handlePuzzleTile = (tileId: number, ch: string) => {
    if (answered || puzzleTyped.includes(tileId)) return;
    const expected = current.word[puzzleTyped.length]?.toUpperCase();
    if (ch === expected) {
      const next = [...puzzleTyped, tileId];
      setPuzzleTyped(next);
      playFlip(soundEnabled);
      if (next.length === current.word.length) {
        setAnswered(true);
        setWasRight(true);
        setCorrect((c) => c + 1);
        setScore((s) => s + 20);
        onWordStageProven(current.id, 'uzToEn', true);
        speakText(current.word, accent, 0.94, false);
        playCorrect(soundEnabled);
      }
    } else {
      setPuzzleShake(true);
      setWrong((w) => w + 1);
      playWrong(soundEnabled);
      window.setTimeout(() => setPuzzleShake(false), 300);
    }
  };

  // Sentence Builder check
  const handleCheckSentenceOrder = () => {
    const built = builtTokenIds.map((id) => sentenceTokens.find((t) => t.id === id)?.text || '').join(' ');
    const target = sentenceTokens.map((t) => t.text).join(' ');
    const ok = built.toLowerCase() === target.toLowerCase();
    setAnswered(true);
    setWasRight(ok);
    if (ok) {
      setCorrect((c) => c + 1);
      setScore((s) => s + 25);
      onWordStageProven(current.id, 'fillBlank', true);
      speakText(current.exampleSentence, accent, 0.92, false);
      playCorrect(soundEnabled);
    } else {
      setWrong((w) => w + 1);
      playWrong(soundEnabled);
    }
  };

  if (stage === 'done') {
    const acc = correct + wrong > 0 ? Math.round((correct / (correct + wrong)) * 100) : 0;
    return (
      <div className="arena-card-elevated rounded-3xl p-8 text-center animate-pop-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/20 text-sky-300">
          <Trophy className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-3xl font-bold text-white">
          {meta.title} Complete — Day {pack.dayNumber}
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">
          {alreadyClearedToday
            ? 'Siz bugun bu o‘yindan XP olgansiz (adolatli anti-farm tizimi). Mashq natijangiz saqlandi.'
            : 'Tabriklaymiz! Natijangiz va XP mukofotingiz profilingizga qo‘shildi.'}
        </p>

        <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3 tabular-nums">
          <div className="rounded-xl border border-white/10 bg-black/25 p-4">
            <p className="text-xs text-slate-400">Score</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">{score}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-4">
            <p className="text-xs text-slate-400">Accuracy</p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-300">{acc}%</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-4">
            <p className="text-xs text-slate-400">Correct</p>
            <p className="mt-1 font-display text-2xl font-bold text-sky-300">{correct}/{correct + wrong}</p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={resetRun}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/12 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onExit}
            className="arena-gradient-btn rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            Back to Games
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Game HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-sm text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums text-slate-300">
          <span>Day {pack.dayNumber} · {meta.title}</span>
          {meta.id === 'word-survival' && (
            <span className="inline-flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <Heart key={i} className={`h-4 w-4 ${i < hearts ? 'fill-rose-500 text-rose-400' : 'text-slate-700'}`} />
              ))}
            </span>
          )}
          {meta.id === 'speed-challenge' && (
            <span className="inline-flex items-center gap-1 font-display font-bold text-amber-300">
              <Timer className="h-4 w-4" />
              {timeLeft}s
            </span>
          )}
          <span>Score <strong className="text-white">{score}</strong></span>
        </div>
      </div>

      {/* MEMORY MATCH BOARD */}
      {meta.id === 'memory-match' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>
              Wave {memoryWave + 1}/{memoryWaveCount} · Inglizcha so‘z va o‘zbekcha tarjimani juftlang ({matchedWordIds.length}/{memoryWaveWords.length})
            </span>
            <span>Moves: {memoryMoves}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {memoryCards.map((c) => {
              const revealed = flippedIds.includes(c.uid) || matchedWordIds.includes(c.wordId);
              const matched = matchedWordIds.includes(c.wordId);
              return (
                <button
                  key={c.uid}
                  type="button"
                  onClick={() => handleMemoryFlip(c.uid, c.wordId)}
                  className={`flex h-28 items-center justify-center rounded-2xl border p-3 text-center transition cursor-pointer ${
                    matched
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                      : revealed
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/12 bg-slate-900/90 text-slate-500 hover:border-white/30'
                  }`}
                >
                  {revealed ? (
                    <span className="font-display text-sm font-bold leading-snug">{c.label}</span>
                  ) : (
                    <span className="font-mono text-lg">?</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* WORD BATTLE ARENA */}
      {meta.id === 'word-battle' && (
        <div className="arena-card grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-2 sm:items-center">
          <div className={`flex items-center gap-3 ${battleShake === 'player' ? 'animate-shake' : ''}`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              <Shield className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-white">You</span>
                <span className="text-sky-300 tabular-nums">{playerHp}/100 HP</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-sky-400 transition-all" style={{ width: `${playerHp}%` }} />
              </div>
            </div>
          </div>

          <div className={`flex items-center gap-3 ${battleShake === 'rival' ? 'animate-shake' : ''}`}>
            <img
              src="/src/assets/images/rpg_rival_portrait_1798467030176.jpg"
              alt="Rival Scholar"
              referrerPolicy="no-referrer"
              className="h-12 w-12 rounded-xl border border-rose-400/40 object-cover"
            />
            <div className="flex-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-white inline-flex items-center gap-1">
                  <Swords className="h-3.5 w-3.5 text-rose-400" />
                  Rival Scholar
                </span>
                <span className="text-rose-300 tabular-nums">{rivalHp}/100 HP</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${rivalHp}%` }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WORD PUZZLE */}
      {meta.id === 'word-puzzle' && (
        <div className={`arena-card-elevated rounded-3xl p-6 space-y-5 ${puzzleShake ? 'animate-shake' : ''}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-amber-300">Harflardan so‘zni tiklang ({idx + 1}/{totalChallenges})</p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">{current.uzbekMeaning}</h3>
              <p className="mt-1 text-sm text-slate-300">{current.englishMeaning}</p>
            </div>
            <DualAudioButtons text={current.word} compact />
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {current.word.split('').map((_, slot) => {
              const tId = puzzleTyped[slot];
              const tile = puzzleTiles.find((t) => t.id === tId);
              return (
                <div
                  key={slot}
                  className={`flex h-12 w-11 items-center justify-center rounded-xl border font-display text-xl font-bold ${
                    tile ? 'border-amber-400 bg-amber-500/20 text-white' : 'border-white/15 bg-black/30 text-slate-600'
                  }`}
                >
                  {tile ? tile.ch : '·'}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {puzzleTiles.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={puzzleTyped.includes(t.id) || answered}
                onClick={() => handlePuzzleTile(t.id, t.ch)}
                className={`h-12 min-w-[44px] rounded-xl border font-display text-lg font-bold transition ${
                  puzzleTyped.includes(t.id)
                    ? 'border-white/5 bg-white/[0.02] text-transparent'
                    : 'border-white/20 bg-white/[0.07] text-white hover:border-amber-400 cursor-pointer'
                }`}
              >
                {t.ch}
              </button>
            ))}
          </div>

          <div className="flex justify-center gap-3">
            {!answered && (
              <button
                type="button"
                onClick={() => {
                  const expected = current.word[puzzleTyped.length]?.toUpperCase();
                  const next = puzzleTiles.find((t) => !puzzleTyped.includes(t.id) && t.ch === expected);
                  if (next) handlePuzzleTile(next.id, next.ch);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 px-4 py-2 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
                Hint Letter
              </button>
            )}
            {answered && (
              <button type="button" onClick={handleNext} className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white cursor-pointer">
                Next Word <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* SENTENCE BUILDER */}
      {meta.id === 'sentence-builder' && (
        <div className="arena-card-elevated rounded-3xl p-6 space-y-5">
          <div>
            <p className="text-xs text-purple-300">Gap tuzing ({idx + 1}/{totalChallenges}) · So‘z: {current.word}</p>
            <h3 className="mt-1 font-display text-xl font-bold text-white">{current.exampleUzbek}</h3>
          </div>

          <div className="min-h-[68px] flex flex-wrap gap-2 rounded-2xl border border-white/12 bg-black/25 p-4">
            {builtTokenIds.length === 0 && (
              <span className="text-sm text-slate-500">Pastdagi so‘zlarni bosing...</span>
            )}
            {builtTokenIds.map((id) => {
              const tok = sentenceTokens.find((t) => t.id === id);
              return (
                <button
                  key={id}
                  type="button"
                  disabled={answered}
                  onClick={() => setBuiltTokenIds((prev) => prev.filter((x) => x !== id))}
                  className="rounded-lg border border-purple-400/50 bg-purple-500/20 px-3 py-1.5 text-sm font-medium text-white cursor-pointer"
                >
                  {tok?.text}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            {shuffledSentenceTokens.map((t) => {
              const used = builtTokenIds.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={used || answered}
                  onClick={() => {
                    playFlip(soundEnabled);
                    setBuiltTokenIds((prev) => [...prev, t.id]);
                  }}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    used
                      ? 'border-white/5 bg-white/[0.02] text-transparent'
                      : 'border-white/15 bg-white/[0.06] text-white hover:border-purple-400 cursor-pointer'
                  }`}
                >
                  {t.text}
                </button>
              );
            })}
          </div>

          {!answered ? (
            <button
              type="button"
              disabled={builtTokenIds.length !== sentenceTokens.length}
              onClick={handleCheckSentenceOrder}
              className="arena-gradient-btn rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Check Sentence
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-black/25 p-4 text-sm">
              <div>
                <p className={`font-semibold ${wasRight ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {wasRight ? 'Ajoyib! Gap to‘g‘ri tuzildi.' : 'To‘g‘ri tartib:'}
                </p>
                <p className="mt-1 text-slate-200">{current.exampleSentence}</p>
              </div>
              <button type="button" onClick={handleNext} className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-semibold text-white cursor-pointer">
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* CHOICE-BASED GAMES (Word Hunter, Survival, Missing Word, Synonym, Context Detective, Speed, Word Battle) */}
      {meta.id !== 'memory-match' && meta.id !== 'word-puzzle' && meta.id !== 'sentence-builder' && (
        <div className="arena-card-elevated rounded-3xl p-6 space-y-5">
          <div>
            <p className="text-xs text-slate-400">
              {meta.id === 'context-detective'
                ? 'SAT Reading passage'
                : meta.id === 'missing-word'
                ? 'Fill in the blank'
                : meta.id === 'synonym-hunter'
                ? 'Find closest synonym'
                : 'Challenge'} · {idx + 1}/{totalChallenges} · {current.cefrLevel || 'C1'} · {current.difficulty} (+{current.xpValue} XP value)
            </p>
            <h3 className="mt-2 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
              {meta.id === 'context-detective'
                ? current.satPassage
                : meta.id === 'missing-word'
                ? maskInSentence(current.exampleSentence, current.word)
                : meta.id === 'synonym-hunter'
                ? `Synonym for: ${current.word}`
                : meta.id === 'word-survival' || meta.id === 'speed-challenge'
                ? idx % 2 === 1
                  ? `${current.word} — o‘zbekcha ma’nosi nima?`
                  : `${current.uzbekMeaning}`
                : `${current.uzbekMeaning} — ${current.englishMeaning}`}
            </h3>
            {(meta.id === 'context-detective' || meta.id === 'missing-word' || meta.id === 'synonym-hunter') && (
              <p className="mt-1.5 text-sm text-sky-200">
                {meta.id === 'context-detective' ? current.satQuestion : `UZ: ${current.uzbekMeaning}`}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {choiceOptions.map((opt) => {
              const picked = chosenKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChoicePick(opt.key, opt.ok)}
                  className={`rounded-xl border p-4 text-left font-display text-base font-semibold transition ${
                    answered
                      ? opt.ok
                        ? 'border-emerald-400 bg-emerald-500/18 text-emerald-100'
                        : picked
                        ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                        : 'border-white/8 bg-white/[0.02] text-slate-500'
                      : 'border-white/12 bg-white/[0.04] text-white hover:border-sky-400 hover:bg-sky-500/12 cursor-pointer'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {answered && meta.id !== 'speed-challenge' && (
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/12 bg-black/25 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                {wasRight ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                )}
                <div>
                  <p className="font-display font-bold text-white">
                    {current.word} <span className="font-mono text-xs font-normal text-slate-400">{current.ipa}</span>
                  </p>
                  <p className="text-emerald-200">{current.uzbekMeaning}</p>
                  <p className="mt-0.5 text-xs text-slate-300">{current.uzbekExplanation}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
