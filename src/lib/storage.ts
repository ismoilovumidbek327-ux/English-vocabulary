import { ACHIEVEMENTS, LEVELS } from '../data/games';
import { pickRandomWords, VOCABULARY } from '../data/vocabulary';
import {
  DailySessionState,
  GameId,
  GameResult,
  LevelInfo,
  UserState,
  VocabWord,
  WordCollection,
} from '../types/vocab';
import { applySrsReview, isDueForReview, ReviewMode, ReviewRating } from './srs';

const STORAGE_KEY = 'lexicon-arena-state-v1';

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayKey(d);
}

export function getLastNDaysKeys(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(getTodayKey(d));
  }
  return out;
}

export function createDefaultState(): UserState {
  const today = getTodayKey();
  return {
    profileName: 'Scholar',
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    dailyGoalWords: 20,
    todayWordsPracticed: 0,
    todayDateKey: today,
    accent: 'en-US',
    soundEnabled: true,
    ambientEnabled: false,
    theme: 'midnight',
    savedWordIds: [],
    personalNotes: {},
    collections: [
      {
        id: 'col-favorites',
        name: 'Exam Favorites',
        description: 'High-priority C1/C2 words to review before essays and interviews.',
        wordIds: [],
        createdAt: Date.now(),
      },
    ],
    wordProgress: {},
    gameStats: {},
    recentResults: [],
    activityByDate: {},
    unlockedAchievements: [],
    dailySession: null,
    duelWins: 0,
    bossDefeats: 0,
    perfectGames: 0,
  };
}

export function loadUserState(): UserState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const defaults = createDefaultState();
    const today = getTodayKey();
    const merged: UserState = {
      ...defaults,
      ...parsed,
      savedWordIds: Array.isArray(parsed.savedWordIds) ? parsed.savedWordIds : defaults.savedWordIds,
      collections: Array.isArray(parsed.collections) ? parsed.collections : defaults.collections,
      personalNotes: parsed.personalNotes && typeof parsed.personalNotes === 'object' ? parsed.personalNotes : {},
      wordProgress: parsed.wordProgress && typeof parsed.wordProgress === 'object' ? parsed.wordProgress : {},
      gameStats: parsed.gameStats && typeof parsed.gameStats === 'object' ? parsed.gameStats : {},
      recentResults: Array.isArray(parsed.recentResults) ? parsed.recentResults : [],
      activityByDate: parsed.activityByDate && typeof parsed.activityByDate === 'object' ? parsed.activityByDate : {},
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
    };
    if (merged.todayDateKey !== today) {
      merged.todayDateKey = today;
      merged.todayWordsPracticed = merged.activityByDate[today]?.wordsPracticed || 0;
    }
    if (merged.lastActiveDate && merged.lastActiveDate !== today && merged.lastActiveDate !== getYesterdayKey()) {
      merged.streak = 0;
    }
    const validIds = new Set<GameId>(['vocab-runner', 'triple-bridge', 'meteor-catcher', 'word-pulse', 'boss-battle']);
    if (merged.dailySession && merged.dailySession.miniGamesTarget.some((id) => !validIds.has(id))) {
      merged.dailySession = null;
    }
    return merged;
  } catch {
    return createDefaultState();
  }
}

export function saveUserState(state: UserState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage quota ignored gracefully
  }
}

export function computeLevelInfo(xp: number): LevelInfo {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || LEVELS[i];
    }
  }
  if (current.level === next.level) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      maxXp: current.minXp,
      progressPct: 100,
    };
  }
  const span = next.minXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, ((xp - current.minXp) / span) * 100));
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    maxXp: next.minXp,
    progressPct,
  };
}

function touchActivity(state: UserState, xpDelta: number, wordsDelta: number, gamesDelta: number): UserState {
  const today = getTodayKey();
  const prevDay = state.activityByDate[today] || {
    dateKey: today,
    xp: 0,
    wordsPracticed: 0,
    gamesPlayed: 0,
  };
  let nextStreak = state.streak;
  if (state.lastActiveDate !== today) {
    if (state.lastActiveDate === getYesterdayKey()) {
      nextStreak = Math.max(1, state.streak + 1);
    } else {
      nextStreak = 1;
    }
  }
  const updatedDay = {
    dateKey: today,
    xp: prevDay.xp + xpDelta,
    wordsPracticed: prevDay.wordsPracticed + wordsDelta,
    gamesPlayed: prevDay.gamesPlayed + gamesDelta,
  };
  return {
    ...state,
    xp: state.xp + xpDelta,
    streak: nextStreak,
    longestStreak: Math.max(state.longestStreak, nextStreak),
    lastActiveDate: today,
    todayDateKey: today,
    todayWordsPracticed: updatedDay.wordsPracticed,
    activityByDate: {
      ...state.activityByDate,
      [today]: updatedDay,
    },
  };
}

export function getMasterySummary(state: UserState): {
  mastered: number;
  learning: number;
  newCount: number;
  dueCount: number;
  c1Mastered: number;
  c2Mastered: number;
  c1Total: number;
  c2Total: number;
  totalCorrect: number;
  totalWrong: number;
  accuracy: number;
} {
  let mastered = 0;
  let learning = 0;
  let dueCount = 0;
  let c1Mastered = 0;
  let c2Mastered = 0;
  let c1Total = 0;
  let c2Total = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  const now = Date.now();

  for (const w of VOCABULARY) {
    if (w.level === 'C1') c1Total++;
    else c2Total++;
    const p = state.wordProgress[w.id];
    if (!p) continue;
    totalCorrect += p.recognitionCorrect + p.recallCorrect;
    totalWrong += p.recognitionWrong + p.recallWrong;
    if (p.status === 'mastered') {
      mastered++;
      if (w.level === 'C1') c1Mastered++;
      else c2Mastered++;
    } else if (p.status === 'learning') {
      learning++;
    }
    if (isDueForReview(p, now)) dueCount++;
  }

  const totalAttempts = totalCorrect + totalWrong;
  return {
    mastered,
    learning,
    newCount: Math.max(0, VOCABULARY.length - mastered - learning),
    dueCount,
    c1Mastered,
    c2Mastered,
    c1Total,
    c2Total,
    totalCorrect,
    totalWrong,
    accuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
  };
}

export function evaluateAchievements(state: UserState): { nextState: UserState; newlyUnlocked: string[] } {
  const { mastered } = getMasterySummary(state);
  const totalGamesPlayed = Object.values(state.gameStats).reduce((sum, g) => sum + g.played, 0);
  const existing = new Set(state.unlockedAchievements);
  const newlyUnlocked: string[] = [];
  let bonusXp = 0;

  for (const ach of ACHIEVEMENTS) {
    if (!existing.has(ach.id) && ach.check(state, mastered, totalGamesPlayed)) {
      newlyUnlocked.push(ach.id);
      existing.add(ach.id);
      bonusXp += ach.xpBonus;
    }
  }

  if (!newlyUnlocked.length) {
    return { nextState: state, newlyUnlocked: [] };
  }

  return {
    newlyUnlocked,
    nextState: {
      ...state,
      xp: state.xp + bonusXp,
      unlockedAchievements: Array.from(existing),
    },
  };
}

export function recordWordReview(
  state: UserState,
  wordId: string,
  rating: ReviewRating,
  mode: ReviewMode,
  xpAward = 6,
): { nextState: UserState; newlyUnlocked: string[]; leveledUp: boolean } {
  const prevLevel = computeLevelInfo(state.xp).level;
  const updatedProgress = applySrsReview(state.wordProgress[wordId], wordId, rating, mode);
  let next: UserState = {
    ...state,
    wordProgress: {
      ...state.wordProgress,
      [wordId]: updatedProgress,
    },
  };
  next = touchActivity(next, xpAward, 1, 0);
  const ach = evaluateAchievements(next);
  const nextLevel = computeLevelInfo(ach.nextState.xp).level;
  return {
    nextState: ach.nextState,
    newlyUnlocked: ach.newlyUnlocked,
    leveledUp: nextLevel > prevLevel,
  };
}

export function recordGameOutcome(
  state: UserState,
  result: GameResult,
  wordUpdates: Array<{ wordId: string; correct: boolean; mode: ReviewMode }>,
  extra?: { duelWon?: boolean; bossDefeated?: boolean },
): { nextState: UserState; newlyUnlocked: string[]; leveledUp: boolean } {
  const prevLevel = computeLevelInfo(state.xp).level;
  const nextWordProgress = { ...state.wordProgress };
  const uniqueWords = new Set<string>();

  for (const upd of wordUpdates) {
    uniqueWords.add(upd.wordId);
    nextWordProgress[upd.wordId] = applySrsReview(
      nextWordProgress[upd.wordId],
      upd.wordId,
      upd.correct ? 'good' : 'again',
      upd.mode,
    );
  }

  const prevStat = state.gameStats[result.gameId] || {
    played: 0,
    bestScore: 0,
    totalCorrect: 0,
    totalWrong: 0,
    lastPlayedAt: 0,
  };

  let next: UserState = {
    ...state,
    wordProgress: nextWordProgress,
    gameStats: {
      ...state.gameStats,
      [result.gameId]: {
        played: prevStat.played + 1,
        bestScore: Math.max(prevStat.bestScore, result.score),
        totalCorrect: prevStat.totalCorrect + result.correct,
        totalWrong: prevStat.totalWrong + result.wrong,
        lastPlayedAt: result.timestamp,
      },
    },
    recentResults: [result, ...state.recentResults].slice(0, 30),
    duelWins: state.duelWins + (extra?.duelWon ? 1 : 0),
    bossDefeats: state.bossDefeats + (extra?.bossDefeated ? 1 : 0),
    perfectGames: state.perfectGames + (result.accuracy === 100 && result.total > 0 ? 1 : 0),
  };

  next = touchActivity(next, result.xpEarned, uniqueWords.size, 1);

  if (next.dailySession && next.dailySession.dateKey === getTodayKey()) {
    const ds = next.dailySession;
    if (ds.miniGamesTarget.includes(result.gameId) && !ds.miniGamesDone.includes(result.gameId)) {
      const miniGamesDone = [...ds.miniGamesDone, result.gameId];
      const completed =
        ds.newDoneIds.length >= ds.newWordIds.length &&
        ds.reviewDoneIds.length >= ds.reviewWordIds.length &&
        miniGamesDone.length >= ds.miniGamesTarget.length &&
        ds.pronunciationDone &&
        ds.contextDone;
      next.dailySession = {
        ...ds,
        miniGamesDone,
        completed: ds.completed || completed,
      };
    }
  }

  const ach = evaluateAchievements(next);
  const nextLevel = computeLevelInfo(ach.nextState.xp).level;
  return {
    nextState: ach.nextState,
    newlyUnlocked: ach.newlyUnlocked,
    leveledUp: nextLevel > prevLevel,
  };
}

export function ensureDailySession(state: UserState): DailySessionState {
  const today = getTodayKey();
  if (state.dailySession && state.dailySession.dateKey === today) {
    return state.dailySession;
  }
  const newPool = VOCABULARY.filter((w) => !state.wordProgress[w.id] || state.wordProgress[w.id].status === 'new');
  const learningPool = VOCABULARY.filter((w) => {
    const p = state.wordProgress[w.id];
    return p && (p.status === 'learning' || isDueForReview(p));
  });
  const newWords = pickRandomWords(newPool.length >= 10 ? newPool : VOCABULARY, 10);
  const newSet = new Set(newWords.map((w) => w.id));
  const reviewCandidates =
    learningPool.length >= 10
      ? learningPool
      : [...learningPool, ...pickRandomWords(VOCABULARY, 15, newSet)];
  const reviewWords = pickRandomWords(reviewCandidates, 10, newSet);

  const miniPool: GameId[] = [
    'vocab-runner',
    'triple-bridge',
    'meteor-catcher',
    'word-pulse',
    'boss-battle',
  ];
  const shuffledGames = [...miniPool].sort(() => Math.random() - 0.5).slice(0, 3);

  return {
    dateKey: today,
    newWordIds: newWords.map((w) => w.id),
    reviewWordIds: reviewWords.map((w) => w.id),
    newDoneIds: [],
    reviewDoneIds: [],
    miniGamesDone: [],
    miniGamesTarget: shuffledGames,
    pronunciationDone: false,
    contextDone: false,
    completed: false,
  };
}

export function checkDailyCompletion(ds: DailySessionState): boolean {
  return (
    ds.newDoneIds.length >= ds.newWordIds.length &&
    ds.reviewDoneIds.length >= ds.reviewWordIds.length &&
    ds.miniGamesDone.length >= ds.miniGamesTarget.length &&
    ds.pronunciationDone &&
    ds.contextDone
  );
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportNotebookAsCSV(words: VocabWord[], notes: Record<string, string>): string {
  const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
  const header = ['Word', 'IPA', 'Level', 'POS', 'Category', 'English Definition', 'Uzbek Meaning', 'Uzbek Explanation', 'Synonyms', 'Antonyms', 'Collocations', 'Example', 'Personal Note'];
  const rows = words.map((w) => [
    esc(w.word),
    esc(w.ipa),
    esc(w.level),
    esc(w.partOfSpeech),
    esc(w.category),
    esc(w.definition),
    esc(w.uzbek),
    esc(w.uzbekExplanation),
    esc(w.synonyms.join('; ')),
    esc(w.antonyms.join('; ')),
    esc(w.collocations.join('; ')),
    esc(w.example),
    esc(notes[w.id] || ''),
  ].join(','));
  return [header.join(','), ...rows].join('\n');
}

export function exportNotebookAsTXT(words: VocabWord[], notes: Record<string, string>): string {
  return words
    .map(
      (w) =>
        `${w.word.toUpperCase()} (${w.level} · ${w.partOfSpeech}) ${w.ipa}\n` +
        `EN: ${w.definition}\n` +
        `UZ: ${w.uzbek} — ${w.uzbekExplanation}\n` +
        `Synonyms: ${w.synonyms.join(', ')}\n` +
        `Collocations: ${w.collocations.join(' | ')}\n` +
        `Example: ${w.example}\n` +
        (notes[w.id] ? `Note: ${notes[w.id]}\n` : ''),
    )
    .join('\n----------------------------------------\n\n');
}

export function exportBackupJSON(state: UserState): string {
  return JSON.stringify(state, null, 2);
}

export function createCollection(name: string, description: string): WordCollection {
  return {
    id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    description: description.trim(),
    wordIds: [],
    createdAt: Date.now(),
  };
}
