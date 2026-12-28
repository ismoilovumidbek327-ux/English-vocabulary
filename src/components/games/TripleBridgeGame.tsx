import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Link2, Sparkles } from 'lucide-react';
import { playCombo, playCorrect, playFlip, playWrong, speakText } from '../../lib/audio';
import { VocabWord } from '../../types/vocab';
import { DualAudioButtons } from '../AudioButton';
import {
  GamePlayProps,
  GameWordOutcome,
  getShortUzbek,
  maskCollocationPhrase,
  maskWordInDefinition,
  pickWithFocus,
  shuffle,
} from './shared';

type LinkKind = 'collocation' | 'meaning' | 'uzbek';

interface WordProgressLinks {
  collocation: boolean;
  meaning: boolean;
  uzbek: boolean;
}

interface BridgeCardItem {
  wordId: string;
  label: string;
  kind: LinkKind;
  matched: boolean;
}

interface WaveData {
  words: VocabWord[];
  collocations: BridgeCardItem[];
  meanings: BridgeCardItem[];
  uzbeks: BridgeCardItem[];
}

function buildWave(words: VocabWord[]): WaveData {
  const collocations: BridgeCardItem[] = shuffle(
    words.map((w) => {
      const raw = w.collocations[0] || `use ${w.word}`;
      return {
        wordId: w.id,
        label: maskCollocationPhrase(raw, w.word),
        kind: 'collocation' as const,
        matched: false,
      };
    }),
  );

  const meanings: BridgeCardItem[] = shuffle(
    words.map((w) => ({
      wordId: w.id,
      label: maskWordInDefinition(w.definition, w.word),
      kind: 'meaning' as const,
      matched: false,
    })),
  );

  const uzbeks: BridgeCardItem[] = shuffle(
    words.map((w) => ({
      wordId: w.id,
      label: getShortUzbek(w),
      kind: 'uzbek' as const,
      matched: false,
    })),
  );

  return { words, collocations, meanings, uzbeks };
}

export function TripleBridgeGame({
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
  const allSelectedWords = useMemo(
    () => pickWithFocus(pool, allWords, 8, focusWordIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const waves = useMemo<WaveData[]>(() => {
    const first = allSelectedWords.slice(0, 4);
    const second = allSelectedWords.slice(4, 8);
    const built = [buildWave(first)];
    if (second.length >= 2) built.push(buildWave(second));
    return built;
  }, [allSelectedWords]);

  const totalTriads = allSelectedWords.length;

  const [waveIdx, setWaveIdx] = useState(0);
  const [collocations, setCollocations] = useState<BridgeCardItem[]>(() => waves[0].collocations);
  const [meanings, setMeanings] = useState<BridgeCardItem[]>(() => waves[0].meanings);
  const [uzbeks, setUzbeks] = useState<BridgeCardItem[]>(() => waves[0].uzbeks);
  const [linksByWord, setLinksByWord] = useState<Record<string, WordProgressLinks>>({});
  const [selectedWordId, setSelectedWordId] = useState<string | null>(() => waves[0].words[0]?.id ?? null);
  const [lastCompletedWord, setLastCompletedWord] = useState<VocabWord | null>(null);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [wrongCue, setWrongCue] = useState<string | null>(null);

  const [correctLinks, setCorrectLinks] = useState(0);
  const [wrongLinks, setWrongLinks] = useState(0);
  const [triadsDone, setTriadsDone] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const outcomesRef = useRef<GameWordOutcome[]>([]);
  const missedRef = useRef<VocabWord[]>([]);
  const missedIdsRef = useRef<Set<string>>(new Set());
  const wordMistakeRef = useRef<Set<string>>(new Set());
  const finishedRef = useRef(false);

  const currentWave = waves[waveIdx];
  const waveAllDone = currentWave.words.every((w) => {
    const l = linksByWord[w.id];
    return l?.collocation && l?.meaning && l?.uzbek;
  });

  // Active elapsed timer (pauses cleanly)
  useEffect(() => {
    if (isPaused || waveAllDone) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaused, waveAllDone]);

  // Sync HUD progress
  useEffect(() => {
    onProgress?.(triadsDone, totalTriads, score, combo, elapsedSec);
  }, [triadsDone, totalTriads, score, combo, elapsedSec, onProgress]);

  // Auto-speak initial selected word when wave begins
  useEffect(() => {
    const first = currentWave.words[0];
    if (first && !isPaused) {
      speakText(first.word, accent, 0.92, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waveIdx]);

  const handleSelectWord = useCallback(
    (word: VocabWord) => {
      if (isPaused) return;
      const l = linksByWord[word.id];
      if (l?.collocation && l?.meaning && l?.uzbek) {
        // Still allow replaying audio & reviewing completed word card
        setLastCompletedWord(word);
        speakText(word.word, accent, 0.92, false);
        return;
      }
      setSelectedWordId(word.id);
      setWrongCue(null);
      playFlip(soundEnabled);
      speakText(word.word, accent, 0.92, false);
    },
    [accent, isPaused, linksByWord, soundEnabled],
  );

  const handleLinkClick = useCallback(
    (item: BridgeCardItem) => {
      if (isPaused || item.matched || !selectedWordId) return;
      const activeWord = currentWave.words.find((w) => w.id === selectedWordId);
      if (!activeWord) return;

      const curLinks: WordProgressLinks = linksByWord[activeWord.id] || {
        collocation: false,
        meaning: false,
        uzbek: false,
      };

      // If this link type is already matched for the selected word, guide gently without penalty
      if (curLinks[item.kind]) {
        setWrongCue(`"${activeWord.word}" already has its ${item.kind}. Pick another column!`);
        return;
      }

      if (item.wordId === activeWord.id) {
        setWrongCue(null);
        const updatedLinks: WordProgressLinks = { ...curLinks, [item.kind]: true };
        const nextLinksByWord = { ...linksByWord, [activeWord.id]: updatedLinks };
        setLinksByWord(nextLinksByWord);

        if (item.kind === 'collocation') {
          setCollocations((prev) =>
            prev.map((c) => (c.wordId === item.wordId ? { ...c, matched: true } : c)),
          );
        } else if (item.kind === 'meaning') {
          setMeanings((prev) =>
            prev.map((m) => (m.wordId === item.wordId ? { ...m, matched: true } : m)),
          );
        } else {
          setUzbeks((prev) =>
            prev.map((u) => (u.wordId === item.wordId ? { ...u, matched: true } : u)),
          );
        }

        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectLinks((c) => c + 1);

        const completedTriad =
          updatedLinks.collocation && updatedLinks.meaning && updatedLinks.uzbek;

        if (completedTriad) {
          const triadBonus = Math.round(xpPerCorrect * 0.6);
          const totalXpAdd = Math.round(xpPerCorrect * 0.4) + triadBonus;
          setScore((s) => s + 35 + nextCombo * 4);
          setXpEarned((x) => x + totalXpAdd);
          setTriadsDone((t) => t + 1);
          setLastCompletedWord(activeWord);
          onXpGain?.(totalXpAdd);
          playCombo(nextCombo, soundEnabled);

          outcomesRef.current.push({
            wordId: activeWord.id,
            correct: !wordMistakeRef.current.has(activeWord.id),
            mode: 'recall',
          });

          // Auto-select next incomplete word in this wave
          const nextIncomplete = currentWave.words.find((w) => {
            if (w.id === activeWord.id) return false;
            const l = nextLinksByWord[w.id];
            return !(l?.collocation && l?.meaning && l?.uzbek);
          });
          setSelectedWordId(nextIncomplete?.id ?? null);
        } else {
          const xpAdd = Math.max(4, Math.round(xpPerCorrect * 0.3));
          setScore((s) => s + 12 + nextCombo * 2);
          setXpEarned((x) => x + xpAdd);
          onXpGain?.(xpAdd);
          playCorrect(soundEnabled);
        }
      } else {
        setCombo(0);
        setWrongLinks((w) => w + 1);
        wordMistakeRef.current.add(activeWord.id);
        if (!missedIdsRef.current.has(activeWord.id)) {
          missedIdsRef.current.add(activeWord.id);
          missedRef.current.push(activeWord);
        }
        setShakeKey(`${item.kind}-${item.wordId}`);
        setWrongCue(`Not quite! That ${item.kind} belongs to a different word.`);
        playWrong(soundEnabled);
        window.setTimeout(() => setShakeKey(null), 380);
      }
    },
    [combo, currentWave.words, isPaused, linksByWord, onXpGain, selectedWordId, soundEnabled, xpPerCorrect],
  );

  const handleAdvanceWave = () => {
    if (waveIdx + 1 < waves.length) {
      const nextIdx = waveIdx + 1;
      const nextWave = waves[nextIdx];
      setWaveIdx(nextIdx);
      setCollocations(nextWave.collocations);
      setMeanings(nextWave.meanings);
      setUzbeks(nextWave.uzbeks);
      setSelectedWordId(nextWave.words[0]?.id ?? null);
      setLastCompletedWord(null);
      setWrongCue(null);
      playFlip(soundEnabled);
    } else if (!finishedRef.current) {
      finishedRef.current = true;
      onComplete({
        score,
        correct: correctLinks,
        wrong: wrongLinks,
        total: correctLinks + wrongLinks,
        xpEarned,
        maxCombo,
        durationSec: elapsedSec,
        wordUpdates: outcomesRef.current,
        missedWords: missedRef.current,
      });
    }
  };

  const activeWord = currentWave.words.find((w) => w.id === selectedWordId) || null;
  const activeLinks = activeWord
    ? linksByWord[activeWord.id] || { collocation: false, meaning: false, uzbek: false }
    : null;

  return (
    <div className="space-y-4">
      {/* Compact Wave & Active Word Status Bar */}
      <div className="arena-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
            <Link2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Wave {waveIdx + 1}/{waves.length} · Forge Word → Collocation → EN → UZ
            </p>
            <p className="text-sm text-slate-300">
              {activeWord ? (
                <>
                  Linking <strong className="font-display text-white">{activeWord.word}</strong>{' '}
                  <span className="text-xs text-slate-400">
                    ({[activeLinks?.collocation, activeLinks?.meaning, activeLinks?.uzbek].filter(Boolean).length}/3 connected)
                  </span>
                </>
              ) : (
                <span className="font-medium text-emerald-300">
                  All {currentWave.words.length} triads forged in this wave!
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <span className="text-slate-400">
            Triads <strong className="ml-1 font-display text-sm text-white">{triadsDone}/{totalTriads}</strong>
          </span>
          <span className="text-slate-400">
            Time <strong className="ml-1 font-display text-sm text-cyan-300">{elapsedSec}s</strong>
          </span>
        </div>
      </div>

      {wrongCue && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200">
          {wrongCue}
        </div>
      )}

      {/* 4-Column Interactive Bridge Grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {/* Column 1: Target English Word */}
        <div className="space-y-2.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            1 · English Word
          </p>
          {currentWave.words.map((w) => {
            const links = linksByWord[w.id] || { collocation: false, meaning: false, uzbek: false };
            const done = links.collocation && links.meaning && links.uzbek;
            const selected = selectedWordId === w.id && !done;
            return (
              <div
                key={w.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectWord(w)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectWord(w);
                  }
                }}
                className={`rounded-xl border p-3.5 transition cursor-pointer select-none ${
                  done
                    ? 'border-emerald-400/50 bg-emerald-500/12 text-emerald-100'
                    : selected
                    ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_-8px_rgba(34,211,238,0.6)] text-white'
                    : 'border-white/12 bg-white/[0.04] text-slate-100 hover:border-white/30 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold leading-tight">{w.word}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{w.ipa}</p>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <DualAudioButtons text={w.word} compact />
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide">
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      links.collocation ? 'bg-cyan-400/25 text-cyan-200' : 'bg-white/8 text-slate-500'
                    }`}
                  >
                    Colloc {links.collocation ? '✓' : '·'}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      links.meaning ? 'bg-purple-400/25 text-purple-200' : 'bg-white/8 text-slate-500'
                    }`}
                  >
                    EN {links.meaning ? '✓' : '·'}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 ${
                      links.uzbek ? 'bg-emerald-400/25 text-emerald-200' : 'bg-white/8 text-slate-500'
                    }`}
                  >
                    UZ {links.uzbek ? '✓' : '·'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Column 2: Collocation */}
        <div className="space-y-2.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-widest text-cyan-300">
            2 · Collocation
          </p>
          {collocations.map((item) => {
            const isShaking = shakeKey === `collocation-${item.wordId}`;
            const ownerWord = currentWave.words.find((w) => w.id === item.wordId);
            return (
              <button
                key={`col-${item.wordId}`}
                type="button"
                disabled={item.matched || isPaused}
                onClick={() => handleLinkClick(item)}
                className={`flex min-h-[84px] w-full flex-col justify-center rounded-xl border p-3.5 text-left transition ${
                  isShaking ? 'animate-shake border-rose-400 bg-rose-500/15' : ''
                } ${
                  item.matched
                    ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-100/90'
                    : 'border-white/12 bg-white/[0.04] text-slate-100 hover:border-cyan-400/70 hover:bg-cyan-500/12 cursor-pointer'
                }`}
              >
                <p className="font-display text-sm font-semibold leading-snug">
                  {item.matched && ownerWord?.collocations[0] ? ownerWord.collocations[0] : item.label}
                </p>
                {item.matched && ownerWord && (
                  <p className="mt-1 text-[11px] text-cyan-300">Linked → {ownerWord.word}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Column 3: English Meaning */}
        <div className="space-y-2.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-widest text-purple-300">
            3 · English Meaning
          </p>
          {meanings.map((item) => {
            const isShaking = shakeKey === `meaning-${item.wordId}`;
            const ownerWord = currentWave.words.find((w) => w.id === item.wordId);
            return (
              <button
                key={`en-${item.wordId}`}
                type="button"
                disabled={item.matched || isPaused}
                onClick={() => handleLinkClick(item)}
                className={`flex min-h-[84px] w-full flex-col justify-center rounded-xl border p-3.5 text-left transition ${
                  isShaking ? 'animate-shake border-rose-400 bg-rose-500/15' : ''
                } ${
                  item.matched
                    ? 'border-purple-400/40 bg-purple-500/10 text-purple-100/90'
                    : 'border-white/12 bg-white/[0.04] text-slate-200 hover:border-purple-400/70 hover:bg-purple-500/12 cursor-pointer'
                }`}
              >
                <p className="text-xs leading-relaxed sm:text-[13px]">{item.label}</p>
                {item.matched && ownerWord && (
                  <p className="mt-1 text-[11px] text-purple-300">Linked → {ownerWord.word}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Column 4: Uzbek Meaning */}
        <div className="space-y-2.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-widest text-emerald-300">
            4 · Uzbek Meaning
          </p>
          {uzbeks.map((item) => {
            const isShaking = shakeKey === `uzbek-${item.wordId}`;
            const ownerWord = currentWave.words.find((w) => w.id === item.wordId);
            return (
              <button
                key={`uz-${item.wordId}`}
                type="button"
                disabled={item.matched || isPaused}
                onClick={() => handleLinkClick(item)}
                className={`flex min-h-[84px] w-full flex-col justify-center rounded-xl border p-3.5 text-left transition ${
                  isShaking ? 'animate-shake border-rose-400 bg-rose-500/15' : ''
                } ${
                  item.matched
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100/90'
                    : 'border-white/12 bg-white/[0.04] text-slate-100 hover:border-emerald-400/70 hover:bg-emerald-500/12 cursor-pointer'
                }`}
              >
                <p className="font-display text-sm font-semibold leading-snug">{item.label}</p>
                {item.matched && ownerWord && (
                  <p className="mt-1 text-[11px] text-emerald-300">Linked → {ownerWord.word}</p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Forged Triad Memory Reveal Card */}
      {lastCompletedWord && (
        <div className="arena-card animate-pop-in rounded-2xl border border-emerald-400/40 bg-emerald-500/[0.07] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 text-sm">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Triad Forged — Memory Locked!
              </p>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-display text-xl font-bold text-white">{lastCompletedWord.word}</span>
                <span className="font-mono text-xs text-slate-400">{lastCompletedWord.ipa}</span>
                <span className="text-xs font-medium text-cyan-300">
                  “{lastCompletedWord.collocations[0]}”
                </span>
              </div>
              <p className="text-emerald-200 font-medium">{lastCompletedWord.uzbek}</p>
              <p className="text-slate-300">{lastCompletedWord.definition}</p>
              <p className="text-xs italic text-slate-400">“{lastCompletedWord.example}”</p>
            </div>
            <DualAudioButtons text={lastCompletedWord.word} compact />
          </div>
        </div>
      )}

      {/* Wave Advance Button */}
      {waveAllDone && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleAdvanceWave}
            className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {waveIdx + 1 < waves.length ? 'Next 4 Triads' : 'Finish & See Results'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
