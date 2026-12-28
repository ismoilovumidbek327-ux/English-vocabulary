import { ArenaThemeId, GameGroup, GameId, GameMeta, UserState } from '../types/vocab';

export const GAMES: GameMeta[] = [
  {
    id: 'vocab-runner',
    number: 1,
    title: 'Vocab Runner',
    shortDesc: '3-lane neon cyber-runner! Dash through the right synonym, upgrade, or Uzbek gate while dodging barriers.',
    instructions: 'Use ← / → (or A / D), keys 1–3, swipe, or click any gate to switch lanes before the barrier reaches your runner. Keep your 3 hearts and stack coins & combos!',
    group: 'Arcade Runner',
    xpPerCorrect: 18,
    hasTimer: true,
    difficulty: 'Core',
  },
  {
    id: 'triple-bridge',
    number: 2,
    title: 'Triple Bridge',
    shortDesc: 'Link each word with its natural Collocation, English meaning, AND Uzbek meaning to forge an effortless memory bridge.',
    instructions: 'Pick an English word to hear UK/US audio, then click its matching Collocation, English meaning, and Uzbek meaning. Complete all 4 glowing triads to see full real-world examples!',
    group: 'Collocation & Meaning',
    xpPerCorrect: 24,
    hasTimer: true,
    difficulty: 'Core',
  },
  {
    id: 'meteor-catcher',
    number: 3,
    title: 'Meteor Word Drop',
    shortDesc: 'Cosmic arcade shooter! Laser-blast the falling crystal meteor that matches the Uzbek & English meaning cue.',
    instructions: 'Read the Uzbek meaning and English cue at the bottom dock, then click the matching falling meteor (or press keys 1–4) to fire your plasma laser before it hits your shield!',
    group: 'Reflex Shooter',
    xpPerCorrect: 20,
    hasTimer: true,
    difficulty: 'Advanced',
  },
  {
    id: 'word-pulse',
    number: 4,
    title: 'Word Pulse',
    shortDesc: 'Effortless 3-step retention loop: Flash preview → Quick tile build → Uzbek nuance lock-in.',
    instructions: 'Absorb the word’s audio, collocation, and Uzbek meaning in a quick flash, assemble it from glowing tiles (zero stress!), then lock in its Uzbek nuance to multiply your XP.',
    group: 'Effortless Recall',
    xpPerCorrect: 22,
    hasTimer: false,
    difficulty: 'Core',
  },
  {
    id: 'boss-battle',
    number: 5,
    title: 'Sovereign Boss',
    shortDesc: '6-phase showdown mixing collocations, Uzbek meanings, definitions, synonyms, audio listening, and final spelling.',
    instructions: 'Drain the Lexicon Sovereign’s 6 HP across all six mastery skills while protecting your 3 shield hearts. Every strike reveals the full English & Uzbek explanation!',
    group: 'Boss Arena',
    xpPerCorrect: 30,
    hasTimer: true,
    difficulty: 'Elite',
  },
];

export const GAME_BY_ID: Record<GameId, GameMeta> = Object.fromEntries(
  GAMES.map((g) => [g.id, g]),
) as Record<GameId, GameMeta>;

export const GAME_GROUPS: GameGroup[] = [
  'Arcade Runner',
  'Collocation & Meaning',
  'Reflex Shooter',
  'Effortless Recall',
  'Boss Arena',
];

export interface LevelThreshold {
  level: number;
  title: string;
  minXp: number;
}

export const LEVELS: LevelThreshold[] = [
  { level: 1, title: 'Beginner Scholar', minXp: 0 },
  { level: 2, title: 'Word Explorer', minXp: 250 },
  { level: 3, title: 'Vocabulary Apprentice', minXp: 700 },
  { level: 4, title: 'Lexical Strategist', minXp: 1400 },
  { level: 5, title: 'Advanced Linguist', minXp: 2500 },
  { level: 6, title: 'C1 Master', minXp: 4200 },
  { level: 7, title: 'C2 Grandmaster', minXp: 6800 },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  check: (state: UserState, masteredCount: number, totalGamesPlayed: number) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-victory',
    title: 'First Match Cleared',
    description: 'Complete your first vocabulary game round.',
    xpBonus: 40,
    check: (_s, _m, played) => played >= 1,
  },
  {
    id: 'all-5-played',
    title: 'Arena Complete',
    description: 'Play all 5 flagship games in Lexicon Arena.',
    xpBonus: 200,
    check: (s) => GAMES.every((g) => (s.gameStats[g.id]?.played || 0) >= 1),
  },
  {
    id: 'runner-pro',
    title: 'Cyber Sprinter',
    description: 'Score 10+ points in a Vocab Runner run.',
    xpBonus: 120,
    check: (s) => (s.gameStats['vocab-runner']?.bestScore || 0) >= 10,
  },
  {
    id: 'bridge-architect',
    title: 'Bridge Architect',
    description: 'Complete a round of Triple Bridge (Collocation + EN + UZ).',
    xpBonus: 110,
    check: (s) => (s.gameStats['triple-bridge']?.played || 0) >= 1,
  },
  {
    id: 'meteor-ace',
    title: 'Orbital Defender',
    description: 'Complete a round of Meteor Word Drop.',
    xpBonus: 110,
    check: (s) => (s.gameStats['meteor-catcher']?.played || 0) >= 1,
  },
  {
    id: 'pulse-keeper',
    title: 'Memory Rhythm',
    description: 'Complete a round of Word Pulse.',
    xpBonus: 110,
    check: (s) => (s.gameStats['word-pulse']?.played || 0) >= 1,
  },
  {
    id: 'boss-slayer',
    title: 'Sovereign Vanquished',
    description: 'Defeat the Lexicon Sovereign in Boss Battle.',
    xpBonus: 220,
    check: (s) => s.bossDefeats >= 1,
  },
  {
    id: 'perfect-round',
    title: 'Flawless Recall',
    description: 'Finish any game with 100% accuracy.',
    xpBonus: 90,
    check: (s) => s.perfectGames >= 1,
  },
  {
    id: 'ten-mastered',
    title: 'Scholar of Ten',
    description: 'Mark or earn mastery on 10 C1/C2 words.',
    xpBonus: 75,
    check: (_s, mastered) => mastered >= 10,
  },
  {
    id: 'fifty-mastered',
    title: 'Lexical Archivist',
    description: 'Master 50 advanced vocabulary words.',
    xpBonus: 200,
    check: (_s, mastered) => mastered >= 50,
  },
  {
    id: 'streak-3',
    title: 'Three-Day Cadence',
    description: 'Maintain a 3-day study streak.',
    xpBonus: 60,
    check: (s) => s.longestStreak >= 3,
  },
  {
    id: 'streak-7',
    title: 'Weekly Discipline',
    description: 'Maintain a 7-day study streak.',
    xpBonus: 150,
    check: (s) => s.longestStreak >= 7,
  },
  {
    id: 'notebook-curator',
    title: 'Personal Curator',
    description: 'Save at least 15 words in your Vocabulary Notebook.',
    xpBonus: 65,
    check: (s) => s.savedWordIds.length >= 15,
  },
  {
    id: 'daily-champion',
    title: 'Daily Ritual Complete',
    description: 'Finish a full Daily Challenge session.',
    xpBonus: 160,
    check: (s) => Boolean(s.dailySession?.completed),
  },
];

export interface ArenaThemeDef {
  id: ArenaThemeId;
  name: string;
  description: string;
  unlockXp: number;
  swatch: [string, string, string];
}

export const ARENA_THEMES: ArenaThemeDef[] = [
  {
    id: 'midnight',
    name: 'Midnight Navy',
    description: 'Electric blue, violet, and cyan signature arena.',
    unlockXp: 0,
    swatch: ['#070D1D', '#2563EB', '#22D3EE'],
  },
  {
    id: 'obsidian',
    name: 'Obsidian Slate',
    description: 'Refined monochrome slate with ice-blue highlights.',
    unlockXp: 250,
    swatch: ['#090B10', '#38BDF8', '#94A3B8'],
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    description: 'Deep twilight indigo paired with luminous orchid.',
    unlockXp: 700,
    swatch: ['#0C071A', '#7C3AED', '#E879F9'],
  },
  {
    id: 'emerald',
    name: 'Emerald Archive',
    description: 'Scholarly dark jade illuminated by crisp teal.',
    unlockXp: 1400,
    swatch: ['#051412', '#10B981', '#2DD4BF'],
  },
  {
    id: 'crimson',
    name: 'Imperial Crimson',
    description: 'High-stakes obsidian ruby for C2 grandmasters.',
    unlockXp: 2500,
    swatch: ['#13060A', '#E11D48', '#FB7185'],
  },
];

export interface RivalEntry {
  id: string;
  name: string;
  xp: number;
  streak: number;
  mastered: number;
  rankTitle: string;
}

export const LEADERBOARD_RIVALS: RivalEntry[] = [
  { id: 'r1', name: 'Madina Karimova', xp: 6420, streak: 28, mastered: 248, rankTitle: 'C1 Master' },
  { id: 'r2', name: 'Bekzod Aliyev', xp: 4910, streak: 19, mastered: 192, rankTitle: 'C1 Master' },
  { id: 'r3', name: 'Sevara Nurmatova', xp: 3480, streak: 14, mastered: 136, rankTitle: 'Advanced Linguist' },
  { id: 'r4', name: 'Javohir Rakhimov', xp: 2290, streak: 11, mastered: 94, rankTitle: 'Lexical Strategist' },
  { id: 'r5', name: 'Nilufar Tursunova', xp: 1520, streak: 8, mastered: 62, rankTitle: 'Lexical Strategist' },
  { id: 'r6', name: 'Sardor Usmanov', xp: 880, streak: 5, mastered: 34, rankTitle: 'Vocabulary Apprentice' },
  { id: 'r7', name: 'Diyora Ergasheva', xp: 420, streak: 3, mastered: 18, rankTitle: 'Word Explorer' },
];
