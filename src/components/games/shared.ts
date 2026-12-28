import { AccentPreference, GameId, VocabWord } from '../../types/vocab';
import { ReviewMode } from '../../lib/srs';

export interface GameWordOutcome {
  wordId: string;
  correct: boolean;
  mode: ReviewMode;
}

export interface GameCompletionPayload {
  score: number;
  correct: number;
  wrong: number;
  total: number;
  xpEarned: number;
  maxCombo: number;
  durationSec: number;
  wordUpdates: GameWordOutcome[];
  missedWords?: VocabWord[];
  duelWon?: boolean;
  bossDefeated?: boolean;
  coinsEarned?: number;
}

export interface GamePlayProps {
  gameId: GameId;
  pool: VocabWord[];
  allWords: VocabWord[];
  focusWordIds?: string[];
  accent: AccentPreference;
  soundEnabled: boolean;
  isPaused?: boolean;
  xpPerCorrect: number;
  duelWins: number;
  onProgress?: (current: number, total: number, score: number, combo: number, timerSec?: number, hearts?: number, coins?: number) => void;
  onXpGain?: (amount: number) => void;
  onToggleSound?: () => void;
  onTogglePause?: () => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
  onComplete: (payload: GameCompletionPayload) => void;
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildWordPattern(word: string): RegExp {
  const clean = word.trim();
  const escaped = escapeRegExp(clean);
  if (clean.includes(' ') || clean.includes('-')) {
    return new RegExp(escaped, 'gi');
  }
  const stem = clean.length >= 6 ? escapeRegExp(clean.slice(0, clean.length - 2)) : escaped;
  return new RegExp(`\\b${stem}\\w*\\b`, 'gi');
}

export function maskWordInSentence(sentence: string, word: string): string {
  const exactRegex = new RegExp(`\\b${escapeRegExp(word.trim())}\\w*\\b`, 'gi');
  if (exactRegex.test(sentence)) {
    return sentence.replace(exactRegex, '______');
  }
  const stemRegex = buildWordPattern(word);
  if (stemRegex.test(sentence)) {
    return sentence.replace(stemRegex, '______');
  }
  return `${sentence} (______)`;
}

export function maskCollocationPhrase(collocation: string, word: string): string {
  const exactRegex = new RegExp(`\\b${escapeRegExp(word.trim())}\\w*\\b`, 'gi');
  if (exactRegex.test(collocation)) {
    return collocation.replace(exactRegex, '___').trim();
  }
  const stemRegex = buildWordPattern(word);
  if (stemRegex.test(collocation)) {
    return collocation.replace(stemRegex, '___').trim();
  }
  return `___ ${collocation.trim()}`;
}

export function maskWordInDefinition(definition: string, word: string): string {
  const exactRegex = new RegExp(`\\b${escapeRegExp(word.trim())}\\w*\\b`, 'gi');
  return definition.replace(exactRegex, '_____');
}

export function highlightWordParts(sentence: string, word: string): Array<{ text: string; hit: boolean }> {
  const clean = word.trim();
  const pattern =
    clean.includes(' ') || clean.includes('-')
      ? new RegExp(`(${escapeRegExp(clean)})`, 'gi')
      : new RegExp(`(\\b${clean.length >= 6 ? escapeRegExp(clean.slice(0, clean.length - 2)) : escapeRegExp(clean)}\\w*\\b)`, 'gi');
  const matcher =
    clean.includes(' ') || clean.includes('-')
      ? new RegExp(`^${escapeRegExp(clean)}$`, 'i')
      : new RegExp(`^${clean.length >= 6 ? escapeRegExp(clean.slice(0, clean.length - 2)) : escapeRegExp(clean)}\\w*$`, 'i');

  const parts = sentence.split(pattern);
  return parts.filter(Boolean).map((part) => ({
    text: part,
    hit: matcher.test(part),
  }));
}

export function pickWithFocus(pool: VocabWord[], fallback: VocabWord[], count: number, focusIds?: string[]): VocabWord[] {
  const base = pool.length > 0 ? pool : fallback;
  const focusWords: VocabWord[] = [];
  const used = new Set<string>();

  if (focusIds && focusIds.length > 0) {
    const idSet = new Set(focusIds);
    for (const w of fallback) {
      if (idSet.has(w.id) && !used.has(w.id)) {
        focusWords.push(w);
        used.add(w.id);
      }
    }
  }

  const remainingNeeded = Math.max(0, count - focusWords.length);
  const candidates = shuffle(base.filter((w) => !used.has(w.id)));
  const extra = candidates.slice(0, remainingNeeded);

  for (const w of extra) used.add(w.id);

  if (focusWords.length + extra.length < count) {
    const extraFallback = shuffle(fallback.filter((w) => !used.has(w.id))).slice(
      0,
      count - focusWords.length - extra.length,
    );
    return shuffle([...focusWords.slice(0, count), ...extra, ...extraFallback]);
  }

  return shuffle([...focusWords.slice(0, count), ...extra]);
}

export function pickDistinctOptions(
  correctLabel: string,
  candidateLabels: string[],
  neededCount: number,
  forbiddenLabels: string[] = [],
): string[] {
  const seen = new Set<string>([
    correctLabel.trim().toLowerCase(),
    ...forbiddenLabels.map((f) => f.trim().toLowerCase()),
  ]);
  const out: string[] = [];
  for (const raw of shuffle(candidateLabels)) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= neededCount) break;
  }
  return out;
}

export function getShortUzbek(w: VocabWord): string {
  const first = w.uzbek.split(',')[0]?.trim();
  return first && first.length >= 2 ? first : w.uzbek;
}
