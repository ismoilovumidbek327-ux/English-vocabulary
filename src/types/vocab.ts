export type CEFRLevel = 'C1' | 'C2';

export type VocabCategory =
  | 'C1 Academic'
  | 'C2 Mastery'
  | 'SAT Advanced'
  | 'Literature'
  | 'Science'
  | 'History & Philosophy'
  | 'Argument & Analysis';

export type PartOfSpeech = 'verb' | 'adjective' | 'noun' | 'adverb';

export interface VocabWord {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: PartOfSpeech;
  level: CEFRLevel;
  category: VocabCategory;
  definition: string;
  uzbek: string;
  uzbekExplanation: string;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  example: string;
  exampleUzbek: string;
  example2: string;
  example2Uzbek: string;
  context: string;
}

export type GameId =
  | 'vocab-runner'
  | 'triple-bridge'
  | 'meteor-catcher'
  | 'word-pulse'
  | 'boss-battle';

export type GameGroup = 'Arcade Runner' | 'Collocation & Meaning' | 'Reflex Shooter' | 'Effortless Recall' | 'Boss Arena';

export interface GameMeta {
  id: GameId;
  number: number;
  title: string;
  shortDesc: string;
  instructions: string;
  group: GameGroup;
  xpPerCorrect: number;
  hasTimer: boolean;
  difficulty: 'Core' | 'Advanced' | 'Elite';
}

export interface WordProgress {
  wordId: string;
  status: 'new' | 'learning' | 'mastered';
  recognitionCorrect: number;
  recognitionWrong: number;
  recallCorrect: number;
  recallWrong: number;
  ease: number;
  intervalDays: number;
  intervalMinutes: number;
  reps: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

export interface GameResult {
  id: string;
  gameId: GameId;
  gameTitle: string;
  score: number;
  correct: number;
  wrong: number;
  total: number;
  accuracy: number;
  xpEarned: number;
  maxCombo: number;
  durationSec: number;
  levelFilter: CEFRLevel | 'ALL';
  categoryFilter: VocabCategory | 'ALL';
  timestamp: number;
}

export interface GameStats {
  played: number;
  bestScore: number;
  totalCorrect: number;
  totalWrong: number;
  lastPlayedAt: number;
}

export interface WordCollection {
  id: string;
  name: string;
  description: string;
  wordIds: string[];
  createdAt: number;
}

export interface DailySessionState {
  dateKey: string;
  newWordIds: string[];
  reviewWordIds: string[];
  newDoneIds: string[];
  reviewDoneIds: string[];
  miniGamesDone: GameId[];
  miniGamesTarget: GameId[];
  pronunciationDone: boolean;
  contextDone: boolean;
  completed: boolean;
}

export type ArenaThemeId = 'midnight' | 'obsidian' | 'violet' | 'emerald' | 'crimson';

export type AccentPreference = 'en-US' | 'en-GB';

export type NavTab = 'dashboard' | 'games' | 'learn' | 'notebook' | 'analytics';

export interface DailyActivityDay {
  dateKey: string;
  xp: number;
  wordsPracticed: number;
  gamesPlayed: number;
}

export interface UserState {
  profileName: string;
  xp: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string;
  dailyGoalWords: number;
  todayWordsPracticed: number;
  todayDateKey: string;
  accent: AccentPreference;
  soundEnabled: boolean;
  ambientEnabled: boolean;
  theme: ArenaThemeId;
  savedWordIds: string[];
  personalNotes: Record<string, string>;
  collections: WordCollection[];
  wordProgress: Record<string, WordProgress>;
  gameStats: Record<string, GameStats>;
  recentResults: GameResult[];
  activityByDate: Record<string, DailyActivityDay>;
  unlockedAchievements: string[];
  dailySession: DailySessionState | null;
  duelWins: number;
  bossDefeats: number;
  perfectGames: number;
}

export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  progressPct: number;
}
