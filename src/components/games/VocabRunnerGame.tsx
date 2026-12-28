import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Coins,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { pickDistractors } from '../../data/vocabulary';
import { playCombo, playCorrect, playFlip, playWrong, speakText } from '../../lib/audio';
import { VocabWord } from '../../types/vocab';
import { GamePlayProps, GameWordOutcome, pickDistinctOptions, pickWithFocus, shuffle } from './shared';

type RunnerGateMode = 'upgrade' | 'synonym' | 'uzbek' | 'antonym';

interface RunnerLane {
  label: string;
  isCorrect: boolean;
  isBlocked: boolean;
}

interface RunnerQuestion {
  mode: RunnerGateMode;
  tag: string;
  prompt: string;
  subCue: string;
  target: VocabWord;
  lanes: [RunnerLane, RunnerLane, RunnerLane];
}

interface UpgradeSeed {
  basic: string;
  match: string;
  wrong: string;
  uz: string;
  def: string;
}

const UPGRADE_SEEDS: UpgradeSeed[] = [
  { basic: 'INTERESTING', match: 'FASCINATING', wrong: 'TEDIOUS', uz: 'maftunkor, juda qiziqarli', def: 'Extremely interesting and holding complete attention.' },
  { basic: 'IMPORTANT', match: 'PIVOTAL', wrong: 'TRIVIAL', uz: 'hal qiluvchi, muhim', def: 'Of crucial importance in relation to the outcome.' },
  { basic: 'DIFFICULT', match: 'ARDUOUS', wrong: 'EFFORTLESS', uz: 'mashaqqatli, og‘ir', def: 'Involving strenuous effort and difficulty.' },
  { basic: 'BAD', match: 'DELETERIOUS', wrong: 'BENEFICIAL', uz: 'zararli, salbiy ta’sirli', def: 'Causing harm or damage.' },
  { basic: 'CLEAR', match: 'LUCID', wrong: 'OBSCURE', uz: 'ravshan, tushunarli', def: 'Expressed clearly and easy to understand.' },
  { basic: 'FAST', match: 'EXPEDITIOUS', wrong: 'SLUGGISH', uz: 'tezkor, samarali', def: 'Done with speed and efficiency.' },
  { basic: 'BIG', match: 'SUBSTANTIAL', wrong: 'NEGLIGIBLE', uz: 'salmoqli, katta', def: 'Of considerable importance, size, or worth.' },
  { basic: 'HELP', match: 'FACILITATE', wrong: 'IMPEDE', uz: 'osonlashtirmoq, yordam bermoq', def: 'Make an action or process easier.' },
  { basic: 'REDUCE', match: 'MITIGATE', wrong: 'EXACERBATE', uz: 'yumshatmoq, kamaytirmoq', def: 'Make something less severe or painful.' },
  { basic: 'PROVE', match: 'SUBSTANTIATE', wrong: 'REFUTE', uz: 'isbotlamoq, asoslamoq', def: 'Provide evidence to support or prove truth.' },
  { basic: 'CHANGE', match: 'FLUCTUATE', wrong: 'STAGNATE', uz: 'tebranmoq, o‘zgarmoq', def: 'Rise and fall irregularly in number or amount.' },
  { basic: 'SHOW', match: 'ILLUSTRATE', wrong: 'CONCEAL', uz: 'ko‘rsatmoq, izohlamoq', def: 'Serve as an example or explain clearly.' },
  { basic: 'BRIEF', match: 'EPHEMERAL', wrong: 'PERPETUAL', uz: 'qisqa muddatli, o‘tkinchi', def: 'Lasting for a very short time.' },
  { basic: 'CAREFUL', match: 'METICULOUS', wrong: 'CARELESS', uz: 'juda sinchkov, puxta', def: 'Showing great attention to detail.' },
  { basic: 'COMMON', match: 'UBIQUITOUS', wrong: 'RARE', uz: 'hamma joyda uchraydigan', def: 'Present, appearing, or found everywhere.' },
  { basic: 'STRONG', match: 'COGENT', wrong: 'FLIMSY', uz: 'ishonarli, kuchli dalilli', def: 'Clear, logical, and convincing.' },
];

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Building {
  side: -1 | 1;
  z: number;
  height: number;
  width: number;
  windowColor: string;
  windowRows: number;
}

function makeRunnerQuestion(
  word: VocabWord,
  allWords: VocabWord[],
  stepIndex: number,
  upgradeSeed?: UpgradeSeed,
): RunnerQuestion {
  // Cycle modes for super exciting variety, starting with Upgrade just like the arcade vibe
  const cycle: RunnerGateMode[] = ['upgrade', 'synonym', 'uzbek', 'antonym'];
  const mode: RunnerGateMode = upgradeSeed ? 'upgrade' : cycle[stepIndex % cycle.length];

  if (mode === 'upgrade' && upgradeSeed) {
    const useBlocked = stepIndex % 2 === 0;
    const rawLanes: RunnerLane[] = useBlocked
      ? [
          { label: upgradeSeed.match, isCorrect: true, isBlocked: false },
          { label: '', isCorrect: false, isBlocked: true },
          { label: upgradeSeed.wrong, isCorrect: false, isBlocked: false },
        ]
      : [
          { label: upgradeSeed.match, isCorrect: true, isBlocked: false },
          { label: upgradeSeed.wrong, isCorrect: false, isBlocked: false },
          { label: pickDistractors(word, allWords, 1)[0]?.word.toUpperCase() || 'MUNDANE', isCorrect: false, isBlocked: false },
        ];
    const shuffled = shuffle(rawLanes) as [RunnerLane, RunnerLane, RunnerLane];
    return {
      mode: 'upgrade',
      tag: 'STRONG SYNONYMS',
      prompt: `Upgrade: ${upgradeSeed.basic}`,
      subCue: `UZ: ${upgradeSeed.uz}`,
      target: {
        ...word,
        word: upgradeSeed.match.toLowerCase(),
        definition: upgradeSeed.def,
        uzbek: upgradeSeed.uz,
        uzbekExplanation: `"${upgradeSeed.basic}" so‘zining C1/C2 darajadagi kuchliroq ekvivalenti.`,
      },
      lanes: shuffled,
    };
  }

  const distractors = pickDistractors(word, allWords, 3);
  const useBlocked = stepIndex % 3 === 1;

  if (mode === 'synonym' && word.synonyms.length > 0) {
    const correctLabel = word.synonyms[0].toUpperCase();
    const wrongCandidates = [
      ...word.antonyms.map((a) => a.toUpperCase()),
      ...distractors.flatMap((d) => [...d.synonyms.slice(0, 1).map((s) => s.toUpperCase()), d.word.toUpperCase()]),
    ];
    const wrongs = pickDistinctOptions(correctLabel, wrongCandidates, useBlocked ? 1 : 2, [word.word.toUpperCase()]);
    const rawLanes: RunnerLane[] = [
      { label: correctLabel, isCorrect: true, isBlocked: false },
      ...wrongs.map((w) => ({ label: w, isCorrect: false, isBlocked: false })),
      ...(useBlocked ? [{ label: '', isCorrect: false, isBlocked: true }] : []),
    ];
    while (rawLanes.length < 3) rawLanes.push({ label: '', isCorrect: false, isBlocked: true });
    return {
      mode: 'synonym',
      tag: 'STRONG SYNONYMS',
      prompt: word.word.toUpperCase(),
      subCue: `UZ: ${word.uzbek}`,
      target: word,
      lanes: shuffle(rawLanes).slice(0, 3) as [RunnerLane, RunnerLane, RunnerLane],
    };
  }

  if (mode === 'antonym' && word.antonyms.length > 0) {
    const correctLabel = word.antonyms[0].toUpperCase();
    const wrongCandidates = [
      ...word.synonyms.map((s) => s.toUpperCase()),
      ...distractors.flatMap((d) => d.antonyms.slice(0, 1).map((a) => a.toUpperCase())),
    ];
    const wrongs = pickDistinctOptions(correctLabel, wrongCandidates, useBlocked ? 1 : 2, [word.word.toUpperCase()]);
    const rawLanes: RunnerLane[] = [
      { label: correctLabel, isCorrect: true, isBlocked: false },
      ...wrongs.map((w) => ({ label: w, isCorrect: false, isBlocked: false })),
      ...(useBlocked ? [{ label: '', isCorrect: false, isBlocked: true }] : []),
    ];
    while (rawLanes.length < 3) rawLanes.push({ label: '', isCorrect: false, isBlocked: true });
    return {
      mode: 'antonym',
      tag: 'ANTONYM GATE',
      prompt: `Opposite: ${word.word.toUpperCase()}`,
      subCue: `UZ: ${word.uzbek}`,
      target: word,
      lanes: shuffle(rawLanes).slice(0, 3) as [RunnerLane, RunnerLane, RunnerLane],
    };
  }

  // Uzbek meaning gate
  const shortCorrect = word.uzbek.split(',')[0].trim();
  const wrongCandidates = distractors.map((d) => d.uzbek.split(',')[0].trim());
  const wrongs = pickDistinctOptions(shortCorrect, wrongCandidates, useBlocked ? 1 : 2);
  const rawLanes: RunnerLane[] = [
    { label: shortCorrect.length > 22 ? shortCorrect.slice(0, 21) + '…' : shortCorrect, isCorrect: true, isBlocked: false },
    ...wrongs.map((w) => ({
      label: w.length > 22 ? w.slice(0, 21) + '…' : w,
      isCorrect: false,
      isBlocked: false,
    })),
    ...(useBlocked ? [{ label: '', isCorrect: false, isBlocked: true }] : []),
  ];
  while (rawLanes.length < 3) rawLanes.push({ label: '', isCorrect: false, isBlocked: true });

  return {
    mode: 'uzbek',
    tag: 'UZBEK MEANING',
    prompt: word.word.toUpperCase(),
    subCue: `${word.ipa} · ${word.partOfSpeech}`,
    target: word,
    lanes: shuffle(rawLanes).slice(0, 3) as [RunnerLane, RunnerLane, RunnerLane],
  };
}

export function VocabRunnerGame({
  pool,
  allWords,
  focusWordIds,
  accent,
  soundEnabled,
  isPaused = false,
  xpPerCorrect,
  onProgress,
  onXpGain,
  onToggleSound,
  onTogglePause,
  onToggleFullscreen,
  isFullscreen = false,
  onComplete,
}: GamePlayProps) {
  const totalRounds = 15;
  const startTimeRef = useRef<number>(Date.now());
  const finishedRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const deck = useMemo(() => {
    const words = pickWithFocus(pool, allWords, totalRounds, focusWordIds);
    const upgradeOrder = shuffle(UPGRADE_SEEDS);
    return words.map((w, i) => {
      // Feature classic IELTS Upgrade cards on round 0 and every 4th round when not focusing a specific single word
      const useUpgrade = (!focusWordIds || focusWordIds.length === 0) && i % 4 === 0;
      const seed = useUpgrade ? upgradeOrder[Math.floor(i / 4) % upgradeOrder.length] : undefined;
      return makeRunnerQuestion(w, allWords, i, seed);
    });
  }, [pool, allWords, focusWordIds]);

  const [roundIdx, setRoundIdx] = useState(0);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [hearts, setHearts] = useState(3);
  const [coins, setCoins] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastCleared, setLastCleared] = useState<{ word: VocabWord; ok: boolean } | null>(null);
  const [gateFeedback, setGateFeedback] = useState<{ lane: number; ok: boolean } | null>(null);

  const updatesRef = useRef<GameWordOutcome[]>([]);
  const missedRef = useRef<VocabWord[]>([]);

  // Animation refs (kept outside React renders for smooth 60fps canvas)
  const animStateRef = useRef({
    currentLaneX: 0, // -1, 0, 1 smoothly lerped
    targetLane: 1 as 0 | 1 | 2,
    roadOffset: 0,
    gateZ: 0.08, // 0 = far horizon, 1 = runner collision line
    speed: 0.145, // gate progress per second
    bobTime: 0,
    jumpY: 0,
    jumpVy: 0,
    shakeTime: 0,
    hitFlash: 0,
    hitColor: '#22D3EE',
    resolving: false,
    particles: [] as SparkParticle[],
    buildings: [] as Building[],
    roundIdx: 0,
    hearts: 3,
    score: 0,
    correct: 0,
    wrong: 0,
    combo: 0,
    maxCombo: 0,
    coins: 0,
    paused: isPaused,
    sound: soundEnabled,
    question: deck[0],
  });

  // Sync props to ref
  useEffect(() => {
    animStateRef.current.paused = isPaused;
  }, [isPaused]);

  useEffect(() => {
    animStateRef.current.sound = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    animStateRef.current.question = deck[roundIdx];
  }, [deck, roundIdx]);

  // Seed cyber skyline buildings once
  useEffect(() => {
    const list: Building[] = [];
    for (let i = 0; i < 16; i++) {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      list.push({
        side,
        z: (i / 16) % 1,
        height: 0.45 + (i % 5) * 0.12,
        width: 0.22 + (i % 3) * 0.07,
        windowColor: i % 3 === 0 ? '#22D3EE' : i % 3 === 1 ? '#38BDF8' : '#818CF8',
        windowRows: 3 + (i % 4),
      });
    }
    animStateRef.current.buildings = list;
  }, []);

  const spawnSparks = useCallback((laneIndex: number, color: string, count = 20) => {
    const st = animStateRef.current;
    const laneX = laneIndex - 1;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 0.4 + Math.random() * 1.1;
      st.particles.push({
        x: laneX * 0.34,
        y: 0.72,
        vx: Math.cos(angle) * spd * 0.32,
        vy: Math.sin(angle) * spd * 0.38 - 0.18,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.28,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  const finishRunner = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const st = animStateRef.current;
    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const xpEarned = Math.max(20, st.correct * xpPerCorrect + st.maxCombo * 6 + st.coins * 2);
    onComplete({
      score: st.score,
      correct: st.correct,
      wrong: st.wrong,
      total: Math.max(1, st.correct + st.wrong),
      xpEarned,
      maxCombo: st.maxCombo,
      durationSec,
      wordUpdates: updatesRef.current,
      missedWords: missedRef.current,
      coinsEarned: st.coins,
    });
  }, [onComplete, xpPerCorrect]);

  const resolveCurrentGate = useCallback(
    (chosenLane: 0 | 1 | 2) => {
      const st = animStateRef.current;
      if (st.resolving || finishedRef.current || st.paused) return;
      const q = deck[st.roundIdx];
      if (!q) return;

      st.resolving = true;
      st.targetLane = chosenLane;
      setLane(chosenLane);

      const picked = q.lanes[chosenLane];
      const ok = !picked.isBlocked && picked.isCorrect;

      setGateFeedback({ lane: chosenLane, ok });
      setLastCleared({ word: q.target, ok });
      updatesRef.current.push({ wordId: q.target.id, correct: ok, mode: 'recognition' });

      if (ok) {
        st.combo += 1;
        st.maxCombo = Math.max(st.maxCombo, st.combo);
        st.correct += 1;
        const coinGain = st.combo >= 3 ? 2 : 1;
        st.coins += coinGain;
        st.score += 1 + (st.combo >= 3 ? 1 : 0);
        st.jumpVy = -0.95;
        st.hitFlash = 1;
        st.hitColor = '#22D3EE';
        spawnSparks(chosenLane, '#22D3EE', 18);
        spawnSparks(chosenLane, '#FBBF24', 10);
        if (st.combo >= 2) playCombo(st.combo, st.sound);
        else playCorrect(st.sound);
        onXpGain?.(xpPerCorrect);
        setScore(st.score);
        setCorrect(st.correct);
        setCombo(st.combo);
        setMaxCombo(st.maxCombo);
        setCoins(st.coins);
        speakText(q.target.word, accent, 0.96, false);
      } else {
        st.combo = 0;
        st.wrong += 1;
        st.hearts = Math.max(0, st.hearts - 1);
        st.shakeTime = 0.34;
        st.hitFlash = 1;
        st.hitColor = '#F43F5E';
        missedRef.current.push(q.target);
        spawnSparks(chosenLane, '#F43F5E', 22);
        playWrong(st.sound);
        setCombo(0);
        setWrong(st.wrong);
        setHearts(st.hearts);
      }

      onProgress?.(st.correct + st.wrong, deck.length, st.score, st.combo, undefined, st.hearts, st.coins);

      window.setTimeout(() => {
        if (finishedRef.current) return;
        setGateFeedback(null);
        if (st.hearts <= 0 || st.roundIdx + 1 >= deck.length) {
          finishRunner();
          return;
        }
        st.roundIdx += 1;
        st.gateZ = 0.06;
        // Gradually ramp speed as player gets further
        st.speed = Math.min(0.26, 0.145 + st.roundIdx * 0.0085);
        st.resolving = false;
        setRoundIdx(st.roundIdx);
      }, 540);
    },
    [deck, finishRunner, onProgress, onXpGain, spawnSparks, xpPerCorrect, accent],
  );

  // Switch lane helper
  const moveLane = useCallback((nextLane: 0 | 1 | 2, triggerDash = false) => {
    const st = animStateRef.current;
    if (st.paused || st.resolving || finishedRef.current) return;
    if (st.targetLane !== nextLane) {
      playFlip(st.sound);
      st.targetLane = nextLane;
      setLane(nextLane);
    }
    if (triggerDash) {
      resolveCurrentGate(nextLane);
    }
  }, [resolveCurrentGate]);

  // Keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(Math.max(0, animStateRef.current.targetLane - 1) as 0 | 1 | 2);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(Math.min(2, animStateRef.current.targetLane + 1) as 0 | 1 | 2);
      } else if (e.key === '1') {
        moveLane(0, true);
      } else if (e.key === '2') {
        moveLane(1, true);
      } else if (e.key === '3') {
        moveLane(2, true);
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        resolveCurrentGate(animStateRef.current.targetLane);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveLane, resolveCurrentGate]);

  // 60 FPS Cyber-Runner Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width * dpr));
      const h = Math.max(280, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const drawFrame = (ts: number) => {
      resize();
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const st = animStateRef.current;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Update simulation when active
      if (!st.paused) {
        st.roadOffset = (st.roadOffset + dt * (1.2 + st.roundIdx * 0.08)) % 1;
        st.bobTime += dt * 11;
        const targetX = st.targetLane - 1;
        st.currentLaneX += (targetX - st.currentLaneX) * Math.min(1, dt * 14);

        if (st.jumpY < 0 || st.jumpVy !== 0) {
          st.jumpY += st.jumpVy * dt * 2.2;
          st.jumpVy += dt * 3.1;
          if (st.jumpY >= 0) {
            st.jumpY = 0;
            st.jumpVy = 0;
          }
        }

        if (st.shakeTime > 0) st.shakeTime = Math.max(0, st.shakeTime - dt);
        if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - dt * 2.8);

        for (const b of st.buildings) {
          b.z += dt * (0.34 + st.roundIdx * 0.015);
          if (b.z > 1.08) {
            b.z = 0.02;
          }
        }

        for (let i = st.particles.length - 1; i >= 0; i--) {
          const p = st.particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += dt * 0.85;
          if (p.life >= p.maxLife) st.particles.splice(i, 1);
        }

        if (!st.resolving && !finishedRef.current) {
          st.gateZ += dt * st.speed;
          if (st.gateZ >= 0.96) {
            resolveCurrentGate(st.targetLane);
          }
        }
      }

      // Camera shake offset
      const shakeX = st.shakeTime > 0 ? Math.sin(ts * 0.09) * 10 * st.shakeTime * dpr : 0;
      const shakeY = st.shakeTime > 0 ? Math.cos(ts * 0.11) * 6 * st.shakeTime * dpr : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Sky / deep cyber navy background
      const horizonY = H * 0.36;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#040915');
      skyGrad.addColorStop(0.36, '#071226');
      skyGrad.addColorStop(0.7, '#09152E');
      skyGrad.addColorStop(1, '#040812');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Subtle horizon cyan glow
      const glowGrad = ctx.createRadialGradient(W * 0.5, horizonY, W * 0.02, W * 0.5, horizonY, W * 0.42);
      glowGrad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
      glowGrad.addColorStop(0.5, 'rgba(59, 130, 246, 0.08)');
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, W, H * 0.72);

      // 2. Perspective buildings along both sides
      const sortedBuildings = [...st.buildings].sort((a, b) => a.z - b.z);
      const roadTopHalf = W * 0.07;
      const roadBottomHalf = W * 0.44;
      for (const b of sortedBuildings) {
        const p = Math.pow(b.z, 1.55);
        const edgeX = W * 0.5 + b.side * (roadTopHalf + (roadBottomHalf - roadTopHalf) * p);
        const bW = b.width * W * (0.1 + p * 0.68);
        const bH = b.height * H * (0.18 + p * 1.15);
        const baseY = horizonY + (H - horizonY) * p;
        const x = b.side === -1 ? edgeX - bW - bW * 0.22 : edgeX + bW * 0.22;
        const y = baseY - bH;

        ctx.fillStyle = `rgba(6, 13, 30, ${0.4 + p * 0.6})`;
        ctx.fillRect(x, y, bW, bH);

        // Glowing neon skyscraper edge window panel (echoing the screenshot's teal slabs!)
        const winAlpha = Math.min(0.9, 0.14 + p * 0.78);
        ctx.fillStyle = b.windowColor === '#22D3EE'
          ? `rgba(34, 211, 238, ${winAlpha * 0.85})`
          : b.windowColor === '#38BDF8'
          ? `rgba(56, 189, 248, ${winAlpha * 0.65})`
          : `rgba(129, 140, 248, ${winAlpha * 0.5})`;

        const stripW = Math.max(3, bW * 0.26);
        const stripX = b.side === -1 ? x + bW - stripW * 1.5 : x + stripW * 0.5;
        ctx.fillRect(stripX, y + bH * 0.12, stripW, bH * 0.55);
      }

      // 3. Three-lane cyber highway trapezoid
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - roadTopHalf, horizonY);
      ctx.lineTo(W * 0.5 + roadTopHalf, horizonY);
      ctx.lineTo(W * 0.5 + roadBottomHalf, H);
      ctx.lineTo(W * 0.5 - roadBottomHalf, H);
      ctx.closePath();
      const roadGrad = ctx.createLinearGradient(0, horizonY, 0, H);
      roadGrad.addColorStop(0, '#071329');
      roadGrad.addColorStop(1, '#0D1C3A');
      ctx.fillStyle = roadGrad;
      ctx.fill();

      // Road outer neon cyan rails
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
      ctx.lineWidth = Math.max(2, 3 * dpr);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - roadTopHalf, horizonY);
      ctx.lineTo(W * 0.5 - roadBottomHalf, H);
      ctx.moveTo(W * 0.5 + roadTopHalf, horizonY);
      ctx.lineTo(W * 0.5 + roadBottomHalf, H);
      ctx.stroke();

      // Road moving side glow dashes
      for (let i = 0; i < 6; i++) {
        const z = ((i / 6) + st.roadOffset / 6) % 1;
        const p = Math.pow(z, 1.8);
        const y = horizonY + (H - horizonY) * p;
        const half = roadTopHalf + (roadBottomHalf - roadTopHalf) * p;
        const dashH = Math.max(2, 14 * p * dpr);
        const dashW = Math.max(2, 10 * p * dpr);
        ctx.fillStyle = `rgba(34, 211, 238, ${0.25 + p * 0.75})`;
        ctx.fillRect(W * 0.5 - half - dashW * 0.6, y - dashH, dashW, dashH);
        ctx.fillRect(W * 0.5 + half - dashW * 0.4, y - dashH, dashW, dashH);
      }

      // Inner lane divider lines (3 equal lanes)
      ctx.strokeStyle = 'rgba(99, 145, 224, 0.45)';
      ctx.lineWidth = Math.max(1.5, 2 * dpr);
      ctx.setLineDash([16 * dpr, 18 * dpr]);
      ctx.lineDashOffset = -st.roadOffset * 120 * dpr;
      for (const frac of [-1 / 3, 1 / 3]) {
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + roadTopHalf * frac, horizonY);
        ctx.lineTo(W * 0.5 + roadBottomHalf * frac, H);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Highlighted active lane strip
      const laneIdxFrac = st.currentLaneX; // -1, 0, 1
      const activeLeftTop = W * 0.5 + roadTopHalf * ((laneIdxFrac - 0.5) * 0.666);
      const activeRightTop = W * 0.5 + roadTopHalf * ((laneIdxFrac + 0.5) * 0.666);
      const activeLeftBot = W * 0.5 + roadBottomHalf * ((laneIdxFrac - 0.5) * 0.666);
      const activeRightBot = W * 0.5 + roadBottomHalf * ((laneIdxFrac + 0.5) * 0.666);
      ctx.beginPath();
      ctx.moveTo(activeLeftTop, horizonY);
      ctx.lineTo(activeRightTop, horizonY);
      ctx.lineTo(activeRightBot, H);
      ctx.lineTo(activeLeftBot, H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.fill();

      // 4. Approaching 3-lane glowing gates on the road
      const q = st.question;
      if (q) {
        const gp = Math.pow(st.gateZ, 1.85);
        const gateY = horizonY + (H * 0.77 - horizonY) * gp;
        const gateRoadHalf = roadTopHalf + (roadBottomHalf - roadTopHalf) * gp;
        const laneW = (gateRoadHalf * 2) / 3;
        const gateH = Math.max(8, 34 * gp * dpr);

        for (let l = 0; l < 3; l++) {
          const laneObj = q.lanes[l];
          const cx = W * 0.5 + (l - 1) * laneW;
          const isSelected = l === st.targetLane;
          const gw = laneW * 0.86;
          ctx.fillStyle = laneObj.isBlocked
            ? `rgba(244, 63, 94, ${0.28 + gp * 0.45})`
            : isSelected
            ? `rgba(34, 211, 238, ${0.2 + gp * 0.35})`
            : `rgba(99, 102, 241, ${0.14 + gp * 0.2})`;
          ctx.strokeStyle = laneObj.isBlocked
            ? `rgba(251, 113, 133, ${0.55 + gp * 0.45})`
            : isSelected
            ? `rgba(34, 211, 238, ${0.65 + gp * 0.35})`
            : `rgba(148, 163, 184, ${0.3 + gp * 0.35})`;
          ctx.lineWidth = Math.max(1.2, 2 * dpr);
          ctx.beginPath();
          ctx.roundRect(cx - gw * 0.5, gateY - gateH, gw, gateH, 6 * dpr);
          ctx.fill();
          ctx.stroke();
        }
      }

      // 5. Runner line horizontal laser
      const runnerLineY = H * 0.785;
      const runnerHalf = roadTopHalf + (roadBottomHalf - roadTopHalf) * ((runnerLineY - horizonY) / (H - horizonY));
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = Math.max(1, 1.5 * dpr);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - runnerHalf, runnerLineY);
      ctx.lineTo(W * 0.5 + runnerHalf, runnerLineY);
      ctx.stroke();

      // 6. Cute articulated Lexi-Bot Runner character
      const runnerX = W * 0.5 + st.currentLaneX * (runnerHalf * 0.66);
      const bob = Math.sin(st.bobTime) * 4 * dpr;
      const jumpPx = st.jumpY * 56 * dpr;
      const runnerY = runnerLineY - 22 * dpr + bob + jumpPx;
      const bankAngle = (st.targetLane - 1 - st.currentLaneX) * 0.22;

      // Ground shadow
      const shadowScale = Math.max(0.55, 1 + st.jumpY * 0.45);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(runnerX, runnerLineY + 2 * dpr, 24 * shadowScale * dpr, 6 * shadowScale * dpr, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(runnerX, runnerY);
      ctx.rotate(bankAngle);

      // Running legs
      const legSwing = Math.sin(st.bobTime) * 7 * dpr;
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(-12 * dpr, 10 * dpr + legSwing * 0.5, 8 * dpr, 14 * dpr, 4 * dpr);
      ctx.roundRect(4 * dpr, 10 * dpr - legSwing * 0.5, 8 * dpr, 14 * dpr, 4 * dpr);
      ctx.fill();

      // Robot body (warm crimson-copper chassis inspired by screenshot contrast against cyan!)
      ctx.fillStyle = '#B91C1C';
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.roundRect(-22 * dpr, -18 * dpr, 44 * dpr, 33 * dpr, 11 * dpr);
      ctx.fill();
      ctx.stroke();

      // Ear/antenna fins
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.roundRect(-27 * dpr, -6 * dpr, 6 * dpr, 12 * dpr, 3 * dpr);
      ctx.roundRect(21 * dpr, -6 * dpr, 6 * dpr, 12 * dpr, 3 * dpr);
      ctx.fill();

      // Glowing white face visor
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(-16 * dpr, -11 * dpr, 32 * dpr, 18 * dpr, 6 * dpr);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-6.5 * dpr, -2.5 * dpr, 3 * dpr, 0, Math.PI * 2);
      ctx.arc(6.5 * dpr, -2.5 * dpr, 3 * dpr, 0, Math.PI * 2);
      ctx.fill();

      // Cute smile / mouth line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(-4 * dpr, 3 * dpr);
      ctx.lineTo(4 * dpr, 3 * dpr);
      ctx.stroke();

      ctx.restore();

      // 7. Spark / coin burst particles
      for (const p of st.particles) {
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.beginPath();
        ctx.arc(W * 0.5 + p.x * W, p.y * H, p.size * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Hit flash vignette
      if (st.hitFlash > 0) {
        ctx.strokeStyle = st.hitColor;
        ctx.globalAlpha = st.hitFlash * 0.55;
        ctx.lineWidth = 16 * dpr;
        ctx.strokeRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [resolveCurrentGate]);

  const currentQ = deck[roundIdx];
  if (!currentQ) return null;

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#050A17] shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
        const dx = endX - touchStartXRef.current;
        if (Math.abs(dx) > 36) {
          moveLane((dx > 0 ? Math.min(2, lane + 1) : Math.max(0, lane - 1)) as 0 | 1 | 2);
        }
        touchStartXRef.current = null;
      }}
    >
      {/* Arcade Viewport Top Chrome (inspired by screenshot) */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#080F21]/95 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
          <span className="font-display text-sm font-bold text-white">Vocab Runner</span>
          <span className="hidden text-xs text-slate-400 sm:inline tabular-nums">
            · Gate {roundIdx + 1}/{deck.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onTogglePause && (
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 transition hover:bg-white/12 cursor-pointer"
              title={isPaused ? 'Resume game' : 'Pause game'}
              aria-label={isPaused ? 'Resume game' : 'Pause game'}
            >
              {isPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 transition hover:bg-white/12 cursor-pointer"
              title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          )}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/12 cursor-pointer"
              title="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live 3-Lane Cyber Canvas */}
      <div className={`relative ${isFullscreen ? 'h-[calc(100vh-110px)] min-h-[460px]' : 'h-[440px] sm:h-[490px]'}`}>
        <canvas
          ref={canvasRef}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width;
            const clickedLane: 0 | 1 | 2 = relX < 0.34 ? 0 : relX > 0.66 ? 2 : 1;
            moveLane(clickedLane, true);
          }}
          className="h-full w-full block cursor-pointer"
        />

        {/* HUD: Hearts (top left) */}
        <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/12 bg-[#070E1F]/80 px-3 py-1.5 backdrop-blur-md">
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`h-5 w-5 transition ${
                i < hearts ? 'fill-rose-500 text-rose-400 scale-100' : 'text-slate-600 scale-90'
              }`}
            />
          ))}
        </div>

        {/* HUD: Coins & Combo (top right) */}
        <div className="pointer-events-none absolute right-4 top-4 flex items-center gap-2 rounded-full border border-white/12 bg-[#070E1F]/80 px-3.5 py-1.5 backdrop-blur-md tabular-nums">
          <Coins className="h-4 w-4 text-amber-300" />
          <span className="font-display text-sm font-bold text-white">{coins}</span>
          {combo >= 2 && (
            <span className="ml-1 text-xs font-semibold text-cyan-300">{combo}x</span>
          )}
        </div>

        {/* Floating Question Card + 3 Lane Gates (directly aligned above runner like screenshot!) */}
        <div className="pointer-events-none absolute inset-x-4 top-[22%] mx-auto max-w-[640px] sm:top-[20%]">
          <div className="pointer-events-auto rounded-2xl border border-white/15 bg-[#0A1329]/84 p-4 text-center shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-5">
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              {currentQ.tag}
            </p>
            <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {currentQ.prompt}
            </h3>
            <p className="mt-0.5 text-xs text-slate-300">{currentQ.subCue}</p>

            {/* 3 Lane Gate Buttons */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {currentQ.lanes.map((laneObj, idx) => {
                const isActive = lane === idx;
                const fb = gateFeedback && gateFeedback.lane === idx ? gateFeedback : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLane(idx as 0 | 1 | 2, true);
                    }}
                    className={`relative flex min-h-[48px] items-center justify-center rounded-xl border px-2 py-2.5 text-center font-display text-xs font-bold leading-tight transition sm:text-sm cursor-pointer ${
                      fb
                        ? fb.ok
                          ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100 scale-[1.03]'
                          : 'border-rose-400 bg-rose-500/30 text-rose-100 animate-[shake-soft_0.3s_ease-in-out]'
                        : laneObj.isBlocked
                        ? isActive
                          ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                          : 'border-rose-400/50 bg-rose-950/55 text-rose-300 hover:bg-rose-500/25'
                        : isActive
                        ? 'border-cyan-400 bg-cyan-500/25 text-white shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                        : 'border-white/15 bg-white/[0.06] text-slate-100 hover:border-cyan-300/60 hover:bg-white/[0.12]'
                    }`}
                  >
                    {laneObj.isBlocked ? (
                      <Ban className="h-5 w-5 text-rose-300" />
                    ) : (
                      <span className="break-words">{laneObj.label}</span>
                    )}
                    {isActive && (
                      <span className="absolute -bottom-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* HUD: Bottom-right Score Badge (matching screenshot!) */}
        <div className="pointer-events-none absolute bottom-4 right-4 rounded-2xl border border-white/15 bg-[#070E1F]/84 px-4 py-2 text-center backdrop-blur-md">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Score</p>
          <p className="font-display text-2xl font-extrabold leading-none text-white tabular-nums">
            {score}
          </p>
        </div>

        {/* Last cleared word bilingual micro-bar (bottom-left) */}
        <div className="pointer-events-none absolute bottom-4 left-4 hidden max-w-[65%] rounded-xl border border-white/10 bg-[#070E1F]/80 px-3.5 py-2 text-xs text-slate-200 backdrop-blur-md sm:block">
          {lastCleared ? (
            <span>
              <strong className={lastCleared.ok ? 'text-emerald-300' : 'text-rose-300'}>
                {lastCleared.word.word}
              </strong>
              {' — '}
              <span className="text-cyan-200">{lastCleared.word.uzbek}</span>
            </span>
          ) : (
            <span className="text-slate-400">
              Controls: ← / → or A / D · Tap lane 1–3 · Space to dash
            </span>
          )}
        </div>

        {/* Pause overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040915]/78 backdrop-blur-sm">
            <h3 className="font-display text-3xl font-bold text-white">Game Paused</h3>
            <p className="mt-1 text-sm text-slate-300">Take a breather — the highway is frozen.</p>
            <button
              type="button"
              onClick={onTogglePause}
              className="arena-gradient-btn mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-display text-sm font-semibold text-white cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Run
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
