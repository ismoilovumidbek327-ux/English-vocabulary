import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GAME_BY_ID, GAMES } from '../data/games';
import { filterVocabulary, VOCAB_CATEGORIES, VOCABULARY } from '../data/vocabulary';
import { playVictory } from '../lib/audio';
import {
  AccentPreference,
  CEFRLevel,
  GameId,
  GameResult,
  VocabCategory,
  VocabWord,
} from '../types/vocab';
import { DualAudioButtons } from './AudioButton';
import { BossBattleGame } from './games/BossBattleGame';
import { MeteorCatcherGame } from './games/MeteorCatcherGame';
import { TripleBridgeGame } from './games/TripleBridgeGame';
import { VocabRunnerGame } from './games/VocabRunnerGame';
import { WordPulseGame } from './games/WordPulseGame';
import { GameCompletionPayload } from './games/shared';

interface GameArenaProps {
  gameId: GameId;
  initialLevel?: CEFRLevel | 'ALL';
  initialCategory?: VocabCategory | 'ALL';
  focusWordIds?: string[];
  accent: AccentPreference;
  soundEnabled: boolean;
  duelWins: number;
  bestScore: number;
  onSelectGame: (nextId: GameId) => void;
  onToggleSound: () => void;
  onExit: () => void;
  onXpTick: (amount: number) => void;
  onFinishGame: (
    result: GameResult,
    wordUpdates: GameCompletionPayload['wordUpdates'],
    extra?: { duelWon?: boolean; bossDefeated?: boolean },
  ) => void;
}

type Stage = 'intro' | 'playing' | 'results';

export function GameArena({
  gameId,
  initialLevel = 'ALL',
  initialCategory = 'ALL',
  focusWordIds,
  accent,
  soundEnabled,
  duelWins,
  bestScore,
  onSelectGame,
  onToggleSound,
  onExit,
  onXpTick,
  onFinishGame,
}: GameArenaProps) {
  const meta = GAME_BY_ID[gameId];
  const containerRef = useRef<HTMLElement | null>(null);
  const [stage, setStage] = useState<Stage>('intro');
  const [runKey, setRunKey] = useState(0);
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | 'ALL'>(initialLevel);
  const [catFilter, setCatFilter] = useState<VocabCategory | 'ALL'>(initialCategory);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hud, setHud] = useState({ current: 0, total: 1, score: 0, combo: 0, timerSec: undefined as number | undefined });
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [missedWords, setMissedWords] = useState<VocabWord[]>([]);
  const [lastExtra, setLastExtra] = useState<{ duelWon?: boolean; bossDefeated?: boolean; coinsEarned?: number } | null>(null);

  const pool = useMemo<VocabWord[]>(() => {
    const filtered = filterVocabulary({
      level: levelFilter,
      category: catFilter,
      wordIds: focusWordIds && focusWordIds.length >= 4 ? focusWordIds : undefined,
    });
    return filtered.length >= 4 ? filtered : filterVocabulary({ level: levelFilter });
  }, [levelFilter, catFilter, focusWordIds]);

  const nextGame = useMemo(() => {
    const idx = GAMES.findIndex((g) => g.id === gameId);
    return GAMES[(idx + 1) % GAMES.length];
  }, [gameId]);

  // Listen to native fullscreen exit (e.g. Esc)
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // Safe in-viewport expanded fallback when browser/iframe blocks native fullscreen
        });
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => undefined);
      }
    }
  }, [isFullscreen]);

  const handleProgress = useCallback(
    (current: number, total: number, score: number, combo: number, timerSec?: number) => {
      setHud({ current, total, score, combo, timerSec });
    },
    [],
  );

  const handleComplete = useCallback(
    (payload: GameCompletionPayload) => {
      const accuracy =
        payload.correct + payload.wrong > 0
          ? Math.round((payload.correct / (payload.correct + payload.wrong)) * 100)
          : 0;
      const result: GameResult = {
        id: `res-${Date.now()}`,
        gameId,
        gameTitle: meta.title,
        score: payload.score,
        correct: payload.correct,
        wrong: payload.wrong,
        total: payload.total,
        accuracy,
        xpEarned: payload.xpEarned,
        maxCombo: payload.maxCombo,
        durationSec: payload.durationSec,
        levelFilter,
        categoryFilter: catFilter,
        timestamp: Date.now(),
      };
      // Deduplicate missed words for clean review list
      const seen = new Set<string>();
      const uniqueMissed: VocabWord[] = [];
      for (const w of payload.missedWords || []) {
        if (!seen.has(w.id)) {
          seen.add(w.id);
          uniqueMissed.push(w);
        }
      }
      setLastResult(result);
      setMissedWords(uniqueMissed);
      setLastExtra({
        duelWon: payload.duelWon,
        bossDefeated: payload.bossDefeated,
        coinsEarned: payload.coinsEarned,
      });
      setIsPaused(false);
      setStage('results');
      playVictory(soundEnabled);
      onFinishGame(result, payload.wordUpdates, {
        duelWon: payload.duelWon,
        bossDefeated: payload.bossDefeated,
      });
    },
    [gameId, meta.title, levelFilter, catFilter, soundEnabled, onFinishGame],
  );

  const startRun = () => {
    setRunKey((k) => k + 1);
    setIsPaused(false);
    setMissedWords([]);
    setHud({ current: 0, total: 1, score: 0, combo: 0, timerSec: undefined });
    setStage('playing');
  };

  const renderEngine = () => {
    const commonProps = {
      gameId,
      pool,
      allWords: VOCABULARY,
      focusWordIds,
      accent,
      soundEnabled,
      isPaused,
      xpPerCorrect: meta.xpPerCorrect,
      duelWins,
      onProgress: handleProgress,
      onXpGain: onXpTick,
      onToggleSound,
      onTogglePause: () => setIsPaused((p) => !p),
      onToggleFullscreen: toggleFullscreen,
      isFullscreen,
      onComplete: handleComplete,
    };

    if (gameId === 'vocab-runner') {
      return <VocabRunnerGame key={runKey} {...commonProps} />;
    }
    if (gameId === 'triple-bridge') {
      return <TripleBridgeGame key={runKey} {...commonProps} />;
    }
    if (gameId === 'meteor-catcher') {
      return <MeteorCatcherGame key={runKey} {...commonProps} />;
    }
    if (gameId === 'word-pulse') {
      return <WordPulseGame key={runKey} {...commonProps} />;
    }
    return <BossBattleGame key={runKey} {...commonProps} />;
  };

  const isRunnerPlaying =
    stage === 'playing' && (gameId === 'vocab-runner' || gameId === 'meteor-catcher');

  return (
    <section
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 overflow-y-auto bg-[var(--arena-bg)] p-4 sm:p-6'
          : 'mx-auto max-w-[1060px] space-y-5'
      }
    >
      {/* Top Arena Breadcrumb / Arcade HUD */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (document.fullscreenElement && document.exitFullscreen) {
              document.exitFullscreen().catch(() => undefined);
            }
            setIsFullscreen(false);
            onExit();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-sm text-slate-200 transition hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Games
        </button>

        {stage === 'playing' && !isRunnerPlaying && (
          <div className="flex flex-wrap items-center gap-3 text-sm tabular-nums">
            <span className="text-slate-300">
              Score <strong className="ml-1 font-display text-white">{hud.score}</strong>
            </span>
            {hud.combo >= 2 && (
              <span className="inline-flex items-center gap-1 font-display font-semibold text-amber-300">
                <Flame className="h-4 w-4" />
                {hud.combo}x
              </span>
            )}
            <span className="text-slate-400">
              {hud.current}/{hud.total}
            </span>

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/12 cursor-pointer"
              title={isPaused ? 'Resume game' : 'Pause game'}
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
            >
              {isPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/12 cursor-pointer"
              title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/12 cursor-pointer"
              title="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Progress track while playing non-runner games */}
      {stage === 'playing' && !isRunnerPlaying && (
        <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="arena-gradient-bar h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, (hud.current / Math.max(1, hud.total)) * 100)}%` }}
          />
        </div>
      )}

      {/* INTRO STAGE */}
      {stage === 'intro' && (
        <div className="arena-card-elevated rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Game {String(meta.number).padStart(2, '0')} · {meta.group} · {meta.difficulty}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            {meta.title}
          </h2>
          <p className="mt-2.5 max-w-2xl text-base text-slate-300">{meta.shortDesc}</p>

          <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-4 text-sm text-slate-200">
            <p className="font-semibold text-white">How to play</p>
            <p className="mt-1 text-slate-300">{meta.instructions}</p>
            <p className="mt-2 text-xs text-cyan-300 tabular-nums">
              Reward: +{meta.xpPerCorrect} XP per correct answer · Best score: {bestScore.toLocaleString()}
              {focusWordIds && focusWordIds.length > 0 && ` · Focused on ${focusWordIds.length} chosen word(s)`}
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">CEFR Level</label>
              <div className="flex gap-2">
                {(['ALL', 'C1', 'C2'] as Array<CEFRLevel | 'ALL'>).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition cursor-pointer ${
                      levelFilter === lvl
                        ? 'border-cyan-400/70 bg-cyan-500/20 text-white'
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    {lvl === 'ALL' ? 'All Levels' : lvl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">Category</label>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as VocabCategory | 'ALL')}
                className="w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="ALL">All Categories ({VOCABULARY.length} words)</option>
                {VOCAB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={startRun}
              className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-7 py-3.5 font-display text-base font-semibold text-white cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Game
            </button>
            <span className="text-xs text-slate-400 tabular-nums">
              Active deck: {pool.length} words ready
            </span>
          </div>
        </div>
      )}

      {/* PLAYING STAGE */}
      {stage === 'playing' && (
        <div className="relative">
          {renderEngine()}
          {isPaused && !isRunnerPlaying && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center rounded-2xl bg-[#050A17]/82 backdrop-blur-sm">
              <h3 className="font-display text-3xl font-bold text-white">Paused</h3>
              <p className="mt-1 text-sm text-slate-300">Timer and inputs are frozen.</p>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="arena-gradient-btn mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>
            </div>
          )}
        </div>
      )}

      {/* RESULTS STAGE */}
      {stage === 'results' && lastResult && (
        <div className="arena-card-elevated rounded-2xl p-6 text-center sm:p-8 animate-[pop-in_0.28s_ease-out]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/30 to-purple-500/30 text-cyan-300">
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-3xl font-bold text-white">
            {gameId === 'boss-battle'
              ? lastExtra?.bossDefeated
                ? 'Sovereign Defeated!'
                : 'Battle Complete'
              : `${meta.title} Complete`}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">
            {lastResult.accuracy >= 85
              ? 'Exceptional command of advanced vocabulary!'
              : lastResult.accuracy >= 60
              ? 'Solid progress. Review missed words below to cement long-term recall.'
              : 'Every round strengthens memory. Review the missed words and retry!'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-black/25 p-4">
              <p className="text-xs text-slate-400">Score</p>
              <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">
                {lastResult.score.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-4">
              <p className="text-xs text-slate-400">Accuracy</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-300 tabular-nums">
                {lastResult.accuracy}%
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-4">
              <p className="text-xs text-slate-400">XP Earned</p>
              <p className="mt-1 inline-flex items-center gap-1 font-display text-2xl font-bold text-cyan-300 tabular-nums">
                <Sparkles className="h-4 w-4" />+{lastResult.xpEarned}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-4">
              <p className="text-xs text-slate-400">Max Combo</p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-300 tabular-nums">
                {lastResult.maxCombo}x
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400 tabular-nums">
            {lastResult.correct} correct · {lastResult.wrong} missed · {lastResult.durationSec}s
            {lastExtra?.coinsEarned !== undefined ? ` · ${lastExtra.coinsEarned} coins` : ''}
          </p>

          {/* Missed words EN + UZ review list */}
          {missedWords.length > 0 && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4 text-left">
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                Review Missed Words ({missedWords.length})
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {missedWords.map((w) => (
                  <div key={w.id} className="flex items-start justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        {w.word} <span className="font-mono font-normal text-slate-400">{w.ipa}</span>
                      </p>
                      <p className="mt-0.5 text-cyan-200">{w.uzbek}</p>
                      <p className="mt-0.5 text-slate-400">{w.definition}</p>
                    </div>
                    <DualAudioButtons text={w.word} compact />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startRun}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/12 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Retry Game
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectGame(nextGame.id);
                setStage('intro');
              }}
              className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              Next: {nextGame.title}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
