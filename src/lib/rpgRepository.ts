import {
  MasteryStage,
  MasteryTier,
  PronunciationRecord,
  RpgGameId,
  RpgState,
  SentenceRecord,
  WordMasteryState,
} from '../types/rpg';
import { DAILY_WORD_BY_ID, getDayPack, TOTAL_DAYS } from '../data/dailyCurriculum';
import { RPG_ACHIEVEMENTS, SHOP_ITEMS } from '../data/rpgCatalog';

/**
 * Clean repository abstraction — currently backed by localStorage.
 * Ready to swap for a remote REST/SQL/Firestore adapter without changing UI components.
 */
const STORAGE_KEY = 'vocabulary_world_rpg_v1';

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function currentWeekKey(): string {
  const d = new Date();
  const onejan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

export function createInitialRpgState(): RpgState {
  const tKey = todayKey();
  return {
    profileName: 'SAT Explorer',
    totalXpEarned: 0,
    xpBalance: 0,
    weeklyXp: 0,
    monthlyXp: 0,
    streak: 1,
    longestStreak: 1,
    lastActiveDate: tKey,
    currentDay: 1,
    unlockedDays: [1, 2], // Day 1 & Day 2 accessible immediately to showcase strict separation
    completedDays: [],
    activeDateKey: tKey,
    dailyCounts: {
      wordsLearned: 0,
      recalledNoTrans: 0,
      sentencesWritten: 0,
      pronunciationsDone: 0,
      gamesPlayedIds: [],
      revisionDone: false,
      dailyRewardClaimed: false,
    },
    weeklyCounts: {
      weekKey: currentWeekKey(),
      wordsMastered: 0,
      gamesPlayed: 0,
      sentencesSat: 0,
    },
    wordMastery: {},
    awardedMilestones: {},
    claimedQuests: {},
    unlockedAchievements: [],
    ownedItems: [],
    equippedHomeItems: [],
    activeWorld: 'studio',
    doubleXpUntil: 0,
    mysteryRewards: [],
    character: {
      name: 'Scholar Zero',
      hairStyle: 'modern',
      hairColor: '#1E293B',
      skinTone: '#E8BFA2',
      outfitId: 'default',
      shoesId: 'default',
      accessoryId: 'none',
      specialSkinId: 'none',
    },
    pronunciationHistory: [],
    sentenceHistory: [],
    gameHistory: [],
    soundEnabled: true,
    accent: 'en-US',
  };
}

export function loadRpgState(): RpgState {
  if (typeof window === 'undefined') return createInitialRpgState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialRpgState();
    const parsed = JSON.parse(raw) as Partial<RpgState>;
    const base = createInitialRpgState();
    const merged: RpgState = {
      ...base,
      ...parsed,
      dailyCounts: { ...base.dailyCounts, ...(parsed.dailyCounts || {}) },
      weeklyCounts: { ...base.weeklyCounts, ...(parsed.weeklyCounts || {}) },
      character: { ...base.character, ...(parsed.character || {}) },
    };

    const tKey = todayKey();
    if (merged.activeDateKey !== tKey) {
      // Streak rollover logic
      const prev = new Date(merged.activeDateKey);
      const curr = new Date(tKey);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
      merged.streak = diffDays === 1 ? merged.streak + 1 : 1;
      merged.longestStreak = Math.max(merged.longestStreak, merged.streak);
      merged.activeDateKey = tKey;
      merged.lastActiveDate = tKey;
      merged.dailyCounts = base.dailyCounts;
    }

    const wKey = currentWeekKey();
    if (merged.weeklyCounts.weekKey !== wKey) {
      merged.weeklyCounts = { weekKey: wKey, wordsMastered: 0, gamesPlayed: 0, sentencesSat: 0 };
      merged.weeklyXp = 0;
    }
    return merged;
  } catch {
    return createInitialRpgState();
  }
}

export function saveRpgState(state: RpgState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage quota ignored gracefully
  }
}

export function computeWordTier(stages: MasteryStage[]): MasteryTier {
  const s = new Set(stages);
  const lvl1 = s.has('meaning') && (s.has('enToUz') || s.has('uzToEn'));
  const lvl2 = lvl1 && s.has('uzToEn') && (s.has('sentence') || s.has('pronunciation'));
  const lvl3 = lvl2 && s.has('context') && s.has('synonym') && s.has('fillBlank');
  if (lvl3) return 3;
  if (lvl2) return 2;
  if (lvl1) return 1;
  return 0;
}

const SRS_STEPS = [1, 3, 7, 14, 30];

export function nextSrsInterval(currentDays: number, wasCorrect: boolean): number {
  if (!wasCorrect) return 1;
  const idx = SRS_STEPS.indexOf(currentDays);
  if (idx === -1) return 1;
  return SRS_STEPS[Math.min(SRS_STEPS.length - 1, idx + 1)];
}

export function addXpFair(state: RpgState, rawAmount: number): RpgState {
  if (rawAmount <= 0) return state;
  const mult = Date.now() < state.doubleXpUntil ? 2 : 1;
  const gained = Math.round(rawAmount * mult);
  return {
    ...state,
    totalXpEarned: state.totalXpEarned + gained,
    xpBalance: state.xpBalance + gained,
    weeklyXp: state.weeklyXp + gained,
    monthlyXp: state.monthlyXp + gained,
  };
}

export function evaluateAchievements(state: RpgState): {
  next: RpgState;
  newlyUnlocked: string[];
} {
  let next = state;
  const newlyUnlocked: string[] = [];
  const masteryValues = Object.values(state.wordMastery);
  const learnedCount = masteryValues.filter((w) => w.tier >= 1).length;
  const masteredCount = masteryValues.filter((w) => w.tier >= 3).length;
  const bestPron = Math.max(0, ...state.pronunciationHistory.map((p) => p.totalScore));
  const hasSatSentence = state.sentenceHistory.some((s) => s.tier === 'sat');

  const dayPack = getDayPack(state.currentDay);
  const dayAllL1 = dayPack.words.every((w) => (state.wordMastery[w.id]?.tier || 0) >= 1);

  const checks: Record<string, boolean> = {
    'first-10': learnedCount >= 10,
    'master-100': masteredCount >= 100,
    'streak-7': state.longestStreak >= 7,
    'streak-30': state.longestStreak >= 30,
    'pron-hero': bestPron >= 85,
    'sentence-master': hasSatSentence,
    'sat-expert': masteredCount >= 5,
    'perfect-day': dayAllL1,
    'word-collector': state.ownedItems.length >= 3,
    'daily-champion': state.dailyCounts.gamesPlayedIds.length >= 5,
  };

  for (const ach of RPG_ACHIEVEMENTS) {
    if (!next.unlockedAchievements.includes(ach.id) && checks[ach.id]) {
      newlyUnlocked.push(ach.id);
      next = addXpFair(
        { ...next, unlockedAchievements: [...next.unlockedAchievements, ach.id] },
        ach.xpReward,
      );
    }
  }
  return { next, newlyUnlocked };
}

/**
 * Record completion of a mastery stage for a word.
 * Strict anti-farming: each (wordId, stage) and each (wordId, tier) grants XP ONLY ONCE!
 */
export function recordMasteryStage(
  state: RpgState,
  wordId: string,
  stage: MasteryStage,
  wasCorrect: boolean,
): { next: RpgState; xpGained: number; newlyUnlocked: string[]; leveledTierUp: boolean } {
  const word = DAILY_WORD_BY_ID[wordId];
  if (!word) return { next: state, xpGained: 0, newlyUnlocked: [], leveledTierUp: false };

  const existing: WordMasteryState = state.wordMastery[wordId] || {
    wordId,
    dayNumber: word.dayNumber,
    completedStages: [],
    tier: 0,
    correctCount: 0,
    wrongCount: 0,
    bestPronunciationScore: 0,
    bestSentenceScore: 0,
    bestSentenceTier: 'none',
    srsIntervalDays: 0,
    nextReviewAt: Date.now(),
    lastPracticedAt: Date.now(),
  };

  const nextStages =
    wasCorrect && !existing.completedStages.includes(stage)
      ? [...existing.completedStages, stage]
      : existing.completedStages;

  const newTier = computeWordTier(nextStages);
  const leveledTierUp = newTier > existing.tier;
  const intervalDays = nextSrsInterval(existing.srsIntervalDays, wasCorrect);

  const updatedWord: WordMasteryState = {
    ...existing,
    completedStages: nextStages,
    tier: newTier,
    correctCount: existing.correctCount + (wasCorrect ? 1 : 0),
    wrongCount: existing.wrongCount + (wasCorrect ? 0 : 1),
    srsIntervalDays: intervalDays,
    nextReviewAt: Date.now() + intervalDays * 86400000,
    lastPracticedAt: Date.now(),
  };

  let next: RpgState = {
    ...state,
    wordMastery: { ...state.wordMastery, [wordId]: updatedWord },
  };

  // Anti-farming check: award XP only the FIRST time a stage is proven correctly
  let xpRaw = 0;
  const milestoneKey = `stage:${wordId}:${stage}`;
  if (wasCorrect && !next.awardedMilestones[milestoneKey]) {
    xpRaw += Math.max(5, Math.round(word.xpValue * 0.35));
    next = {
      ...next,
      awardedMilestones: { ...next.awardedMilestones, [milestoneKey]: true },
      dailyCounts: {
        ...next.dailyCounts,
        wordsLearned:
          existing.completedStages.length === 0 ? next.dailyCounts.wordsLearned + 1 : next.dailyCounts.wordsLearned,
        recalledNoTrans:
          stage === 'uzToEn' || stage === 'fillBlank'
            ? next.dailyCounts.recalledNoTrans + 1
            : next.dailyCounts.recalledNoTrans,
      },
    };
  }

  // Tier-up bonus XP (Level 1 / Level 2 / Level 3) awarded ONCE per word tier
  if (leveledTierUp) {
    const tierKey = `tier:${wordId}:${newTier}`;
    if (!next.awardedMilestones[tierKey]) {
      xpRaw += newTier === 3 ? word.xpValue : Math.round(word.xpValue * 0.6);
      next = {
        ...next,
        awardedMilestones: { ...next.awardedMilestones, [tierKey]: true },
        weeklyCounts: {
          ...next.weeklyCounts,
          wordsMastered: newTier >= 1 ? next.weeklyCounts.wordsMastered + 1 : next.weeklyCounts.wordsMastered,
        },
      };
    }
  }

  // Check if entire day reached >= Level 1 on all 15 words to unlock next day
  const pack = getDayPack(word.dayNumber);
  const allDayLearned = pack.words.every((w) => (next.wordMastery[w.id]?.tier || 0) >= 1);
  if (allDayLearned && !next.completedDays.includes(word.dayNumber)) {
    const unlockNext = word.dayNumber + 1;
    next = {
      ...next,
      completedDays: [...next.completedDays, word.dayNumber],
      unlockedDays: Array.from(new Set([...next.unlockedDays, unlockNext])).filter((n) => n <= TOTAL_DAYS),
    };
  }

  const beforeXp = next.totalXpEarned;
  next = addXpFair(next, xpRaw);
  const ach = evaluateAchievements(next);
  return {
    next: ach.next,
    xpGained: ach.next.totalXpEarned - beforeXp,
    newlyUnlocked: ach.newlyUnlocked,
    leveledTierUp,
  };
}

/**
 * Record completion of a daily vocabulary game.
 * Anti-farming: full XP awarded on first clear per day+game; replays give no infinite XP.
 */
export function recordDailyGameResult(
  state: RpgState,
  gameId: RpgGameId,
  dayNumber: number,
  score: number,
  correct: number,
  wrong: number,
  baseXpReward: number,
): { next: RpgState; xpGained: number; newlyUnlocked: string[]; alreadyClearedToday: boolean } {
  const clearKey = `game:${dayNumber}:${gameId}`;
  const alreadyClearedToday = Boolean(state.awardedMilestones[clearKey]);
  const accuracy = correct + wrong > 0 ? correct / (correct + wrong) : 0;

  let xpRaw = 0;
  let awardedMilestones = state.awardedMilestones;
  if (!alreadyClearedToday && accuracy >= 0.4) {
    xpRaw = Math.max(15, Math.round(baseXpReward * accuracy));
    awardedMilestones = { ...awardedMilestones, [clearKey]: true };
  }

  const playedIds = Array.from(new Set([...state.dailyCounts.gamesPlayedIds, gameId]));

  let next: RpgState = {
    ...state,
    awardedMilestones,
    dailyCounts: { ...state.dailyCounts, gamesPlayedIds: playedIds },
    weeklyCounts: { ...state.weeklyCounts, gamesPlayed: state.weeklyCounts.gamesPlayed + 1 },
    gameHistory: [
      { id: `g-${Date.now()}`, gameId, dayNumber, score, correct, wrong, xpEarned: xpRaw, timestamp: Date.now() },
      ...state.gameHistory,
    ].slice(0, 40),
  };

  const before = next.totalXpEarned;
  next = addXpFair(next, xpRaw);
  const ach = evaluateAchievements(next);
  return {
    next: ach.next,
    xpGained: ach.next.totalXpEarned - before,
    newlyUnlocked: ach.newlyUnlocked,
    alreadyClearedToday,
  };
}

export function recordPronunciationResult(
  state: RpgState,
  rec: PronunciationRecord,
): { next: RpgState; xpGained: number; newlyUnlocked: string[] } {
  let next: RpgState = {
    ...state,
    pronunciationHistory: [rec, ...state.pronunciationHistory].slice(0, 30),
    dailyCounts: { ...state.dailyCounts, pronunciationsDone: state.dailyCounts.pronunciationsDone + 1 },
  };
  let xpGained = 0;
  if (rec.totalScore >= 60) {
    const res = recordMasteryStage(next, rec.wordId, 'pronunciation', true);
    next = res.next;
    xpGained = res.xpGained;
    return { next, xpGained, newlyUnlocked: res.newlyUnlocked };
  }
  const ach = evaluateAchievements(next);
  return { next: ach.next, xpGained, newlyUnlocked: ach.newlyUnlocked };
}

export function recordSentenceResult(
  state: RpgState,
  rec: SentenceRecord,
): { next: RpgState; xpGained: number; newlyUnlocked: string[] } {
  let next: RpgState = {
    ...state,
    sentenceHistory: [rec, ...state.sentenceHistory].slice(0, 40),
    dailyCounts: { ...state.dailyCounts, sentencesWritten: state.dailyCounts.sentencesWritten + 1 },
    weeklyCounts: {
      ...state.weeklyCounts,
      sentencesSat: rec.tier === 'sat' ? nextOr(state.weeklyCounts.sentencesSat, 1) : state.weeklyCounts.sentencesSat,
    },
  };
  const before = next.totalXpEarned;

  if (rec.tier === 'basic' || rec.tier === 'sat') {
    const stageRes = recordMasteryStage(next, rec.wordId, 'sentence', true);
    next = stageRes.next;
    // Extra distinct bonus for SAT-level sentence ONCE per word
    const satKey = `sat-sentence:${rec.wordId}`;
    if (rec.tier === 'sat' && !next.awardedMilestones[satKey]) {
      next = addXpFair(
        { ...next, awardedMilestones: { ...next.awardedMilestones, [satKey]: true } },
        45,
      );
    }
  }
  const ach = evaluateAchievements(next);
  return {
    next: ach.next,
    xpGained: ach.next.totalXpEarned - before,
    newlyUnlocked: ach.newlyUnlocked,
  };
}

function nextOr(val: number, add: number): number {
  return val + add;
}

export function purchaseShopItem(
  state: RpgState,
  itemId: string,
): { ok: boolean; next: RpgState; messageUz: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, next: state, messageUz: 'Mahsulot topilmadi.' };
  if (state.xpBalance < item.priceXp) {
    return { ok: false, next: state, messageUz: `XP yetarli emas. Yana ${item.priceXp - state.xpBalance} XP kerak.` };
  }

  // Consumables (double XP & mystery box) can be bought again
  if (item.id === 'double-xp') {
    const next: RpgState = {
      ...state,
      xpBalance: state.xpBalance - item.priceXp,
      doubleXpUntil: Math.max(Date.now(), state.doubleXpUntil) + 3600_000,
    };
    return { ok: true, next, messageUz: '2x XP Booster 1 soatga faollashtirildi!' };
  }

  if (item.id === 'mystery-box') {
    const rewards = [
      { label: '+450 XP Jackpot!', xp: 450 },
      { label: '+250 XP Bonus', xp: 250 },
      { label: '+150 XP Token', xp: 150 },
    ];
    const picked = rewards[Math.floor(Math.random() * rewards.length)];
    let next: RpgState = {
      ...state,
      xpBalance: state.xpBalance - item.priceXp + picked.xp,
      mysteryRewards: [picked.label, ...state.mysteryRewards].slice(0, 10),
    };
    return { ok: true, next, messageUz: `Mystery Box ochildi: ${picked.label}` };
  }

  if (state.ownedItems.includes(item.id)) {
    return { ok: false, next: state, messageUz: 'Bu buyum allaqachon sizda bor!' };
  }

  let next: RpgState = {
    ...state,
    xpBalance: state.xpBalance - item.priceXp,
    ownedItems: [...state.ownedItems, item.id],
  };

  // Auto-equip character or home item immediately so it visually appears in the world!
  if (item.category === 'home') {
    next.equippedHomeItems = Array.from(new Set([...next.equippedHomeItems, item.id]));
    if (item.id === 'garden') next.activeWorld = 'garden';
  }
  if (item.slot === 'outfit') next.character = { ...next.character, outfitId: item.visualKey };
  if (item.slot === 'shoes') next.character = { ...next.character, shoesId: item.visualKey };
  if (item.slot === 'accessory') next.character = { ...next.character, accessoryId: item.visualKey };
  if (item.slot === 'skin') next.character = { ...next.character, specialSkinId: item.visualKey };
  if (item.slot === 'world') next.activeWorld = 'skyline';

  const ach = evaluateAchievements(next);
  return { ok: true, next: ach.next, messageUz: `${item.name} sotib olindi va dunyongizga qo‘shildi!` };
}
