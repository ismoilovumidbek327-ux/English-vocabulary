export type WordDifficulty = 'beginner' | 'easy' | 'intermediate' | 'advanced' | 'expert';

export const DIFFICULTY_XP: Record<WordDifficulty, number> = {
  beginner: 10,
  easy: 20,
  intermediate: 35,
  advanced: 50,
  expert: 75,
};

export const DIFFICULTY_LABELS: Record<WordDifficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};

export type MasteryStage =
  | 'meaning'
  | 'uzToEn'
  | 'enToUz'
  | 'sentence'
  | 'synonym'
  | 'fillBlank'
  | 'pronunciation'
  | 'context';

export type MasteryTier = 0 | 1 | 2 | 3; // 0=New, 1=Learner, 2=User, 3=Master

export interface DailyWord {
  id: string;
  dayNumber: number;
  word: string;
  ipa: string;
  partOfSpeech: 'verb' | 'adjective' | 'noun' | 'adverb';
  difficulty: WordDifficulty;
  cefrLevel?: 'C1' | 'C2';
  xpValue: number;
  englishMeaning: string;
  uzbekMeaning: string;
  uzbekExplanation: string;
  pronunciationTipUz: string;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  exampleSentence: string;
  exampleUzbek: string;
  satPassage: string;
  satQuestion: string;
  satCorrectMeaning: string;
  satDistractors: string[];
}

export interface DailyPack {
  dayNumber: number;
  title: string;
  focusUz: string;
  words: DailyWord[];
}

export interface WordMasteryState {
  wordId: string;
  dayNumber: number;
  completedStages: MasteryStage[];
  tier: MasteryTier;
  correctCount: number;
  wrongCount: number;
  bestPronunciationScore: number;
  bestSentenceScore: number;
  bestSentenceTier: 'none' | 'basic' | 'sat';
  srsIntervalDays: number; // 0, 1, 3, 7, 14, 30
  nextReviewAt: number;
  lastPracticedAt: number;
}

export type RpgGameId =
  | 'word-hunter'
  | 'memory-match'
  | 'word-survival'
  | 'sentence-builder'
  | 'missing-word'
  | 'synonym-hunter'
  | 'word-puzzle'
  | 'context-detective'
  | 'speed-challenge'
  | 'word-battle';

export interface RpgGameMeta {
  id: RpgGameId;
  number: number;
  title: string;
  uzDesc: string;
  enDesc: string;
  accentColor: string;
  xpReward: number;
  hasTimer: boolean;
}

export type ShopCategory = 'character' | 'home' | 'special';

export interface ShopItem {
  id: string;
  name: string;
  uzDesc: string;
  category: ShopCategory;
  priceXp: number;
  slot?: 'outfit' | 'shoes' | 'hair' | 'accessory' | 'skin' | 'world';
  visualKey: string;
}

export interface CharacterConfig {
  name: string;
  hairStyle: string;
  hairColor: string;
  skinTone: string;
  outfitId: string;
  shoesId: string;
  accessoryId: string;
  specialSkinId: string;
}

export interface RpgQuest {
  id: string;
  title: string;
  uzHint: string;
  target: number;
  xpReward: number;
  scope: 'daily' | 'weekly';
}

export interface RpgAchievement {
  id: string;
  title: string;
  uzDesc: string;
  xpReward: number;
  badgeCode: string;
}

export interface PronunciationRecord {
  wordId: string;
  word: string;
  transcript: string;
  totalScore: number;
  wordAccuracy: number;
  soundAccuracy: number;
  stress: number;
  fluency: number;
  isEstimated: boolean;
  timestamp: number;
}

export interface SentenceRecord {
  wordId: string;
  word: string;
  sentence: string;
  totalScore: number;
  tier: 'needs_work' | 'basic' | 'sat';
  feedbackUz: string;
  improvedVersion: string;
  timestamp: number;
}

export interface GamePlayRecord {
  id: string;
  gameId: RpgGameId;
  dayNumber: number;
  score: number;
  correct: number;
  wrong: number;
  xpEarned: number;
  timestamp: number;
}

export type RpgTab =
  | 'dashboard'
  | 'daily'
  | 'games'
  | 'revision'
  | 'pronunciation'
  | 'sentences'
  | 'world'
  | 'shop'
  | 'teacher'
  | 'leaderboard';

export interface RpgState {
  profileName: string;
  totalXpEarned: number; // lifetime XP for level calculation
  xpBalance: number; // spendable XP in shop
  weeklyXp: number;
  monthlyXp: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string;
  currentDay: number;
  unlockedDays: number[];
  completedDays: number[];
  activeDateKey: string;
  dailyCounts: {
    wordsLearned: number;
    recalledNoTrans: number;
    sentencesWritten: number;
    pronunciationsDone: number;
    gamesPlayedIds: RpgGameId[];
    revisionDone: boolean;
    dailyRewardClaimed: boolean;
  };
  weeklyCounts: {
    weekKey: string;
    wordsMastered: number;
    gamesPlayed: number;
    sentencesSat: number;
  };
  wordMastery: Record<string, WordMasteryState>;
  awardedMilestones: Record<string, boolean>; // anti-infinite-XP ledger
  claimedQuests: Record<string, boolean>;
  unlockedAchievements: string[];
  ownedItems: string[];
  equippedHomeItems: string[];
  activeWorld: 'studio' | 'garden' | 'skyline';
  doubleXpUntil: number;
  mysteryRewards: string[];
  character: CharacterConfig;
  pronunciationHistory: PronunciationRecord[];
  sentenceHistory: SentenceRecord[];
  gameHistory: GamePlayRecord[];
  soundEnabled: boolean;
  accent: 'en-US' | 'en-GB';
}

export interface RpgLevelInfo {
  level: number;
  title: string;
  minXp: number;
  nextLevelXp: number;
  progressPct: number;
}
