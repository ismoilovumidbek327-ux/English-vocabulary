import { CEFRLevel, VocabCategory, VocabWord } from '../types/vocab';
import { ARGUMENT_1 } from './vocab/argument1';
import { ARGUMENT_2 } from './vocab/argument2';
import { ARGUMENT_3 } from './vocab/argument3';
import { C1_ACADEMIC_1 } from './vocab/c1Academic1';
import { C1_ACADEMIC_2 } from './vocab/c1Academic2';
import { C1_ACADEMIC_3 } from './vocab/c1Academic3';
import { C2_MASTERY_1 } from './vocab/c2Mastery1';
import { C2_MASTERY_2 } from './vocab/c2Mastery2';
import { C2_MASTERY_3 } from './vocab/c2Mastery3';
import { HISTORY_PHIL_1 } from './vocab/historyPhil1';
import { HISTORY_PHIL_2 } from './vocab/historyPhil2';
import { HISTORY_PHIL_3 } from './vocab/historyPhil3';
import { LITERATURE_1 } from './vocab/literature1';
import { LITERATURE_2 } from './vocab/literature2';
import { LITERATURE_3 } from './vocab/literature3';
import { SAT_ADVANCED_1 } from './vocab/satAdvanced1';
import { SAT_ADVANCED_2 } from './vocab/satAdvanced2';
import { SAT_ADVANCED_3 } from './vocab/satAdvanced3';
import { SCIENCE_1 } from './vocab/science1';
import { SCIENCE_2 } from './vocab/science2';
import { SCIENCE_3 } from './vocab/science3';

const ALL_RAW_WORDS: VocabWord[] = [
  ...C1_ACADEMIC_1,
  ...C1_ACADEMIC_2,
  ...C1_ACADEMIC_3,
  ...C2_MASTERY_1,
  ...C2_MASTERY_2,
  ...C2_MASTERY_3,
  ...SAT_ADVANCED_1,
  ...SAT_ADVANCED_2,
  ...SAT_ADVANCED_3,
  ...LITERATURE_1,
  ...LITERATURE_2,
  ...LITERATURE_3,
  ...SCIENCE_1,
  ...SCIENCE_2,
  ...SCIENCE_3,
  ...HISTORY_PHIL_1,
  ...HISTORY_PHIL_2,
  ...HISTORY_PHIL_3,
  ...ARGUMENT_1,
  ...ARGUMENT_2,
  ...ARGUMENT_3,
];

function deduplicateWords(words: VocabWord[]): VocabWord[] {
  const seen = new Set<string>();
  const unique: VocabWord[] = [];
  for (const entry of words) {
    const key = entry.word.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }
  return unique;
}

export const VOCABULARY: VocabWord[] = deduplicateWords(ALL_RAW_WORDS);

export const VOCAB_BY_ID: Record<string, VocabWord> = Object.fromEntries(
  VOCABULARY.map((w) => [w.id, w]),
);

export const VOCAB_CATEGORIES: VocabCategory[] = [
  'C1 Academic',
  'C2 Mastery',
  'SAT Advanced',
  'Literature',
  'Science',
  'History & Philosophy',
  'Argument & Analysis',
];

export function filterVocabulary(options: {
  level?: CEFRLevel | 'ALL';
  category?: VocabCategory | 'ALL';
  search?: string;
  wordIds?: string[];
}): VocabWord[] {
  const { level = 'ALL', category = 'ALL', search = '', wordIds } = options;
  const idSet = wordIds ? new Set(wordIds) : null;
  const query = search.trim().toLowerCase();

  return VOCABULARY.filter((w) => {
    if (idSet && !idSet.has(w.id)) return false;
    if (level !== 'ALL' && w.level !== level) return false;
    if (category !== 'ALL' && w.category !== category) return false;
    if (query) {
      const hay = `${w.word} ${w.definition} ${w.uzbek} ${w.uzbekExplanation} ${w.synonyms.join(' ')} ${w.category}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function getWordCounts(): {
  total: number;
  c1: number;
  c2: number;
  byCategory: Record<VocabCategory, number>;
} {
  const byCategory: Record<VocabCategory, number> = {
    'C1 Academic': 0,
    'C2 Mastery': 0,
    'SAT Advanced': 0,
    Literature: 0,
    Science: 0,
    'History & Philosophy': 0,
    'Argument & Analysis': 0,
  };
  let c1 = 0;
  let c2 = 0;
  for (const w of VOCABULARY) {
    if (w.level === 'C1') c1++;
    else c2++;
    byCategory[w.category]++;
  }
  return { total: VOCABULARY.length, c1, c2, byCategory };
}

export function pickRandomWords(pool: VocabWord[], count: number, excludeIds?: Set<string>): VocabWord[] {
  const eligible = excludeIds ? pool.filter((w) => !excludeIds.has(w.id)) : pool;
  const copy = [...(eligible.length >= count ? eligible : pool)];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function pickDistractors(
  target: VocabWord,
  pool: VocabWord[],
  count: number,
  preferSamePos = true,
): VocabWord[] {
  const sameLevel = pool.filter(
    (w) => w.id !== target.id && (!preferSamePos || w.partOfSpeech === target.partOfSpeech),
  );
  const fallback = pool.filter((w) => w.id !== target.id && w.partOfSpeech !== target.partOfSpeech);
  const candidates = sameLevel.length >= count ? sameLevel : [...sameLevel, ...fallback];
  return pickRandomWords(candidates, count, new Set([target.id]));
}
