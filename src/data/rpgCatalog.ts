import {
  RpgAchievement,
  RpgGameMeta,
  RpgLevelInfo,
  RpgQuest,
  ShopItem,
} from '../types/rpg';

export const RPG_GAMES: RpgGameMeta[] = [
  {
    id: 'word-hunter',
    number: 1,
    title: 'Word Hunter',
    uzDesc: 'Ma’no va izohni o‘qib, mos inglizcha so‘zni tezkor ovlang.',
    enDesc: 'Read the clue and lock onto the exact English target word.',
    accentColor: '#38BDF8',
    xpReward: 40,
    hasTimer: false,
  },
  {
    id: 'memory-match',
    number: 2,
    title: 'Memory Match',
    uzDesc: 'Inglizcha so‘z va o‘zbekcha tarjima kartalarini juftlang.',
    enDesc: 'Flip and pair English vocabulary cards with Uzbek translations.',
    accentColor: '#34D399',
    xpReward: 45,
    hasTimer: true,
  },
  {
    id: 'word-survival',
    number: 3,
    title: 'Word Survival',
    uzDesc: '3 ta hayot bilan ketma-ket savollardan omon qoling.',
    enDesc: 'Chain accurate answers while protecting your three life shields.',
    accentColor: '#FB7185',
    xpReward: 55,
    hasTimer: false,
  },
  {
    id: 'sentence-builder',
    number: 4,
    title: 'Sentence Builder',
    uzDesc: 'Bo‘laklangan so‘zlarni to‘g‘ri tartibda terib inglizcha gap tuzing.',
    enDesc: 'Assemble shuffled tokens into a grammatical English sentence.',
    accentColor: '#A78BFA',
    xpReward: 50,
    hasTimer: false,
  },
  {
    id: 'missing-word',
    number: 5,
    title: 'Missing Word',
    uzDesc: 'Gapdagi tushirib qoldirilgan bugungi so‘zni toping.',
    enDesc: 'Complete SAT-style sentences by selecting the missing word.',
    accentColor: '#60A5FA',
    xpReward: 40,
    hasTimer: false,
  },
  {
    id: 'synonym-hunter',
    number: 6,
    title: 'Synonym Hunter',
    uzDesc: 'Berilgan so‘zning eng yaqin sinonimini aniqlang.',
    enDesc: 'Track down the strongest contextual synonym for each word.',
    accentColor: '#2DD4BF',
    xpReward: 45,
    hasTimer: false,
  },
  {
    id: 'word-puzzle',
    number: 7,
    title: 'Word Puzzle',
    uzDesc: 'Aralashtirilgan harflardan to‘g‘ri inglizcha so‘zni tiklang.',
    enDesc: 'Unscramble glowing letter tiles to rebuild each daily word.',
    accentColor: '#FBBF24',
    xpReward: 45,
    hasTimer: false,
  },
  {
    id: 'context-detective',
    number: 8,
    title: 'Context Detective',
    uzDesc: 'Murakkab SAT matnida so‘zning aynan shu kontekstdagi ma’nosini toping.',
    enDesc: 'Analyze real SAT Reading passages to pinpoint exact word meaning.',
    accentColor: '#818CF8',
    xpReward: 60,
    hasTimer: false,
  },
  {
    id: 'speed-challenge',
    number: 9,
    title: 'Speed Challenge',
    uzDesc: '60 soniya ichida maksimal ko‘p bugungi so‘zni toping!',
    enDesc: 'Beat the 60-second clock across rapid EN–UZ vocabulary prompts.',
    accentColor: '#F97316',
    xpReward: 65,
    hasTimer: true,
  },
  {
    id: 'word-battle',
    number: 10,
    title: 'Word Battle',
    uzDesc: 'Virtual raqibga qarshi duel: to‘g‘ri javoblar uning HP sini kamaytiradi!',
    enDesc: 'Face an AI rival in a turn-based vocabulary duel to drain their energy.',
    accentColor: '#F43F5E',
    xpReward: 75,
    hasTimer: false,
  },
];

export const SHOP_ITEMS: ShopItem[] = [
  // CHARACTER SHOP
  {
    id: 'basic-tshirt',
    name: 'Basic T-shirt',
    uzDesc: 'Qahramon uchun qulay kundalik futbolka.',
    category: 'character',
    priceXp: 100,
    slot: 'outfit',
    visualKey: 'tshirt',
  },
  {
    id: 'sneakers',
    name: 'Sneakers',
    uzDesc: 'Tezkor krossovkalar — qahramoningiz oyog‘ida ko‘rinadi.',
    category: 'character',
    priceXp: 200,
    slot: 'shoes',
    visualKey: 'sneakers',
  },
  {
    id: 'special-accessories',
    name: 'Special Accessories',
    uzDesc: 'Taktik ko‘zoynak va bosh qism aksessuari.',
    category: 'character',
    priceXp: 300,
    slot: 'accessory',
    visualKey: 'visor',
  },
  {
    id: 'premium-outfit',
    name: 'Premium Outfit',
    uzDesc: 'Zamonaviy ko‘k-kulrang Scholar kurtkasi.',
    category: 'character',
    priceXp: 500,
    slot: 'outfit',
    visualKey: 'premium',
  },
  {
    id: 'legendary-outfit',
    name: 'Legendary Outfit',
    uzDesc: 'Oltin naqshli C2/SAT Chempion zirhi.',
    category: 'character',
    priceXp: 1500,
    slot: 'outfit',
    visualKey: 'legendary',
  },

  // HOME SHOP
  {
    id: 'study-desk',
    name: 'Study Desk',
    uzDesc: 'Yorug‘ o‘quv stoli xonangizga qo‘shiladi.',
    category: 'home',
    priceXp: 250,
    visualKey: 'desk',
  },
  {
    id: 'bookshelf',
    name: 'Bookshelf',
    uzDesc: 'SAT va ingliz adabiyotlari bilan to‘la javon.',
    category: 'home',
    priceXp: 300,
    visualKey: 'bookshelf',
  },
  {
    id: 'gaming-chair',
    name: 'Gaming Chair',
    uzDesc: 'Ergonomik qora-ko‘k o‘yin kreslosi.',
    category: 'home',
    priceXp: 400,
    visualKey: 'chair',
  },
  {
    id: 'small-room',
    name: 'Small Room',
    uzDesc: 'Shaxsiy studiya xonangizni rasman oching.',
    category: 'home',
    priceXp: 500,
    visualKey: 'room',
  },
  {
    id: 'computer-setup',
    name: 'Computer Setup',
    uzDesc: 'Keng monitorli zamonaviy dasturchi/o‘quvchi stoli.',
    category: 'home',
    priceXp: 1000,
    visualKey: 'pc',
  },
  {
    id: 'garden',
    name: 'Garden',
    uzDesc: 'Chiroyli tungi hovli bog‘i hududini ochadi.',
    category: 'home',
    priceXp: 1500,
    visualKey: 'garden',
  },
  {
    id: 'premium-house',
    name: 'Premium House',
    uzDesc: 'Baland shahar manzarali hashamatli qasr.',
    category: 'home',
    priceXp: 3000,
    visualKey: 'house',
  },

  // SPECIAL SHOP
  {
    id: 'mystery-box',
    name: 'Mystery Box',
    uzDesc: 'Tasodifiy XP bonusi yoki noyob unvon sovg‘a qutisi.',
    category: 'special',
    priceXp: 300,
    visualKey: 'mystery',
  },
  {
    id: 'double-xp',
    name: 'Double XP Booster',
    uzDesc: '1 soat davomida barcha yangi XP lar 2 barobar ko‘payadi!',
    category: 'special',
    priceXp: 500,
    visualKey: 'booster',
  },
  {
    id: 'special-skin',
    name: 'Special Character Skin',
    uzDesc: 'Qahramon uchun noyob neon aura va ko‘rinish.',
    category: 'special',
    priceXp: 1000,
    slot: 'skin',
    visualKey: 'cyber',
  },
  {
    id: 'new-world',
    name: 'New World Unlock',
    uzDesc: 'Skyline Sanctuary (Osmon qasri) dunyosini ochadi.',
    category: 'special',
    priceXp: 2000,
    slot: 'world',
    visualKey: 'skyline',
  },
];

export const DAILY_QUESTS: RpgQuest[] = [
  { id: 'q-learn-10', title: 'Learn 15 Daily Words', uzHint: 'Bugungi 15 ta C1/C2 so‘zni o‘rganish bosqichidan o‘ting', target: 15, xpReward: 120, scope: 'daily' },
  { id: 'q-recall-5', title: 'Recall 5 Without Translation', uzHint: '5 ta so‘zni tarjimasiz eslab toping', target: 5, xpReward: 60, scope: 'daily' },
  { id: 'q-sentence-5', title: 'Write 5 Sentences', uzHint: 'AI tekshiruvidan o‘tgan 5 ta gap tuzing', target: 5, xpReward: 90, scope: 'daily' },
  { id: 'q-pron-5', title: '5 Pronunciation Checks', uzHint: 'Mikrofonda 5 ta so‘zni talaffuz qiling', target: 5, xpReward: 75, scope: 'daily' },
  { id: 'q-games-2', title: 'Play 2 Vocabulary Games', uzHint: 'Bugungi 2 xil o‘yinni tugating', target: 2, xpReward: 70, scope: 'daily' },
  { id: 'q-revision', title: 'Finish Daily Revision', uzHint: 'Kunlik takrorlash (Spaced Repetition) ni yakunlang', target: 1, xpReward: 100, scope: 'daily' },
];

export const WEEKLY_QUESTS: RpgQuest[] = [
  { id: 'w-master-15', title: 'Master 15 Words This Week', uzHint: '15 ta so‘zni Level 1+ darajaga olib chiqing', target: 15, xpReward: 200, scope: 'weekly' },
  { id: 'w-games-10', title: 'Play 10 Games This Week', uzHint: 'Hafta davomida 10 ta o‘yin sessiyasi', target: 10, xpReward: 180, scope: 'weekly' },
  { id: 'w-sat-3', title: '3 SAT-Level Sentences', uzHint: 'AI dan "SAT" darajasida 3 ta gap oling', target: 3, xpReward: 220, scope: 'weekly' },
];

export const RPG_ACHIEVEMENTS: RpgAchievement[] = [
  { id: 'first-10', title: 'First 10 Words', uzDesc: 'Ilk 10 ta so‘zni o‘rgandingiz', xpReward: 100, badgeCode: 'W10' },
  { id: 'master-100', title: '100 Words Master', uzDesc: '100 ta so‘zni mukammal o‘zlashtirish', xpReward: 500, badgeCode: 'M100' },
  { id: 'streak-7', title: '7-Day Streak', uzDesc: 'Ketma-ket 7 kun dars qilish', xpReward: 200, badgeCode: 'S7' },
  { id: 'streak-30', title: '30-Day Streak', uzDesc: 'Bir oylik uzluksiz intizom', xpReward: 800, badgeCode: 'S30' },
  { id: 'pron-hero', title: 'Pronunciation Hero', uzDesc: 'Talaffuzdan 85+ ball olish', xpReward: 150, badgeCode: 'MIC' },
  { id: 'sentence-master', title: 'Sentence Master', uzDesc: 'AI dan SAT-level gap bahosi olish', xpReward: 180, badgeCode: 'SAT' },
  { id: 'sat-expert', title: 'SAT Vocabulary Expert', uzDesc: '5 ta so‘zni Level 3 (Master) ga chiqarish', xpReward: 300, badgeCode: 'EXP' },
  { id: 'perfect-day', title: 'Perfect Day', uzDesc: 'Bir kunlik barcha 15 so‘zda kamida Level 1', xpReward: 300, badgeCode: 'PD' },
  { id: 'word-collector', title: 'Word Collector', uzDesc: 'Do‘kondan 3 ta narsa sotib olish', xpReward: 150, badgeCode: 'COL' },
  { id: 'daily-champion', title: 'Daily Champion', uzDesc: 'Kunlik 10 o‘yindan 5 tasini o‘ynash', xpReward: 220, badgeCode: 'CHM' },
];

export const RPG_LEVEL_RANKS = [
  { level: 1, title: 'Beginner', minXp: 0 },
  { level: 5, title: 'Explorer', minXp: 500 },
  { level: 10, title: 'Scholar', minXp: 1500 },
  { level: 20, title: 'Master', minXp: 4000 },
  { level: 30, title: 'Legend', minXp: 8500 },
  { level: 50, title: 'Vocabulary Champion', minXp: 18000 },
];

export function computeRpgLevel(totalXpEarned: number): RpgLevelInfo {
  // Smooth progressive RPG level curve 1..50+
  const level = Math.max(1, Math.min(99, Math.floor(Math.sqrt(totalXpEarned / 45)) + 1));
  const minXp = Math.pow(level - 1, 2) * 45;
  const nextLevelXp = Math.pow(level, 2) * 45;
  const span = Math.max(1, nextLevelXp - minXp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((totalXpEarned - minXp) / span) * 100)));

  let title = 'Beginner';
  for (const r of RPG_LEVEL_RANKS) {
    if (level >= r.level) title = r.title;
  }

  return { level, title, minXp, nextLevelXp, progressPct };
}

export const LEADERBOARD_PLAYERS = [
  { id: 'p1', name: 'Madina K.', weeklyXp: 1480, monthlyXp: 5620, mastered: 142, streak: 29, level: 19 },
  { id: 'p2', name: 'Bekzod A.', weeklyXp: 1210, monthlyXp: 4890, mastered: 118, streak: 21, level: 16 },
  { id: 'p3', name: 'Sevara N.', weeklyXp: 960, monthlyXp: 3740, mastered: 96, streak: 14, level: 13 },
  { id: 'p4', name: 'Javohir R.', weeklyXp: 780, monthlyXp: 2910, mastered: 74, streak: 11, level: 11 },
  { id: 'p5', name: 'Nilufar T.', weeklyXp: 610, monthlyXp: 2180, mastered: 52, streak: 8, level: 9 },
  { id: 'p6', name: 'Sardor U.', weeklyXp: 420, monthlyXp: 1460, mastered: 34, streak: 5, level: 7 },
];
