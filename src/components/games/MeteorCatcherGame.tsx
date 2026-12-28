import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Crosshair,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { pickDistractors } from '../../data/vocabulary';
import { playCombo, playCorrect, playWrong, speakText } from '../../lib/audio';
import { VocabWord } from '../../types/vocab';
import { DualAudioButtons } from '../AudioButton';
import { GamePlayProps, GameWordOutcome, getShortUzbek, pickWithFocus, shuffle } from './shared';

interface MeteorEntity {
  slot: number; // 0..3
  word: VocabWord;
  isTarget: boolean;
  y: number; // 0..1 normalized vertical position
  speed: number;
  state: 'falling' | 'hit' | 'wrong';
  flashTimer: number;
  rotation: number;
  rotSpeed: number;
}

interface LaserBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

const TOTAL_WAVES = 12;

export function MeteorCatcherGame({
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
  const waveTargets = useMemo(
    () => pickWithFocus(pool, allWords, TOTAL_WAVES, focusWordIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);

  const [waveIdx, setWaveIdx] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lastFlash, setLastFlash] = useState<{ word: VocabWord; ok: boolean } | null>(null);
  const [slotLabels, setSlotLabels] = useState<Array<{ label: string; slot: number; state: 'falling' | 'hit' | 'wrong' }>>([]);

  // Refs for smooth 60 FPS canvas loop without React re-render overhead
  const pausedRef = useRef(isPaused);
  const soundRef = useRef(soundEnabled);
  const accentRef = useRef(accent);
  const heartsRef = useRef(3);
  const scoreRef = useRef(0);
  const coinsRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const xpRef = useRef(0);
  const elapsedRef = useRef(0);
  const waveIdxRef = useRef(0);
  const finishedRef = useRef(false);
  const lockedRef = useRef(false);
  const turretAngleRef = useRef(-Math.PI / 2);
  const screenShakeRef = useRef(0);

  const meteorsRef = useRef<MeteorEntity[]>([]);
  const lasersRef = useRef<LaserBeam[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const starsRef = useRef<Star[]>(
    Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 1.6,
      speed: 0.01 + Math.random() * 0.025,
      alpha: 0.25 + Math.random() * 0.65,
    })),
  );

  const outcomesRef = useRef<GameWordOutcome[]>([]);
  const missedRef = useRef<VocabWord[]>([]);
  const missedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    accentRef.current = accent;
  }, [accent]);

  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete({
      score: scoreRef.current,
      correct: correctRef.current,
      wrong: wrongRef.current,
      total: correctRef.current + wrongRef.current,
      xpEarned: xpRef.current,
      maxCombo: maxComboRef.current,
      durationSec: Math.max(1, Math.round(elapsedRef.current)),
      wordUpdates: outcomesRef.current,
      missedWords: missedRef.current,
      coinsEarned: coinsRef.current,
    });
  }, [onComplete]);

  const spawnWave = useCallback(
    (idx: number) => {
      if (idx >= waveTargets.length || heartsRef.current <= 0) {
        finishGame();
        return;
      }
      const target = waveTargets[idx];
      const distractors = pickDistractors(target, allWords, 3);
      const candidates = shuffle([target, ...distractors]);
      const baseSpeed = 0.056 + Math.min(0.036, idx * 0.003);

      const entities: MeteorEntity[] = candidates.map((w, slot) => ({
        slot,
        word: w,
        isTarget: w.id === target.id,
        y: -0.06 - (slot % 2) * 0.045,
        speed: baseSpeed + (Math.random() - 0.5) * 0.008,
        state: 'falling',
        flashTimer: 0,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.5,
      }));
      meteorsRef.current = entities;
      lockedRef.current = false;
      waveIdxRef.current = idx;
      setWaveIdx(idx);
      setSlotLabels(entities.map((e) => ({ slot: e.slot, label: e.word.word, state: e.state })));
      onProgress?.(idx, TOTAL_WAVES, scoreRef.current, comboRef.current, Math.round(elapsedRef.current), heartsRef.current, coinsRef.current);
    },
    [allWords, finishGame, onProgress, waveTargets],
  );

  useEffect(() => {
    spawnWave(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordMiss = useCallback((target: VocabWord) => {
    comboRef.current = 0;
    setCombo(0);
    wrongRef.current += 1;
    heartsRef.current = Math.max(0, heartsRef.current - 1);
    setHearts(heartsRef.current);
    screenShakeRef.current = 12;
    outcomesRef.current.push({ wordId: target.id, correct: false, mode: 'recognition' });
    if (!missedIdsRef.current.has(target.id)) {
      missedIdsRef.current.add(target.id);
      missedRef.current.push(target);
    }
    setLastFlash({ word: target, ok: false });
    playWrong(soundRef.current);
  }, []);

  const fireAtSlot = useCallback(
    (slotIndex: number) => {
      if (pausedRef.current || lockedRef.current || finishedRef.current) return;
      const entity = meteorsRef.current.find((m) => m.slot === slotIndex);
      if (!entity || entity.state !== 'falling') return;

      const canvas = canvasRef.current;
      const w = canvas ? canvas.clientWidth : 900;
      const h = canvas ? canvas.clientHeight : 440;
      const shieldY = h * 0.8;
      const targetX = ((slotIndex + 0.5) / 4) * w;
      const targetY = Math.max(36, Math.min(shieldY, entity.y * shieldY));
      const shipX = w / 2;
      const shipY = h * 0.9;

      turretAngleRef.current = Math.atan2(targetY - shipY, targetX - shipX);

      const targetWord = waveTargets[waveIdxRef.current];

      if (entity.isTarget) {
        lockedRef.current = true;
        entity.state = 'hit';
        setSlotLabels(meteorsRef.current.map((e) => ({ slot: e.slot, label: e.word.word, state: e.state })));

        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
        setCombo(comboRef.current);
        correctRef.current += 1;
        const speedBonus = Math.max(1, Math.round((1 - Math.min(1, entity.y)) * 10));
        scoreRef.current += 10 + speedBonus + comboRef.current * 2;
        coinsRef.current += 1 + (comboRef.current >= 3 ? 1 : 0);
        const xpAdd = xpPerCorrect + (comboRef.current >= 3 ? 6 : 0);
        xpRef.current += xpAdd;

        setScore(scoreRef.current);
        setCoins(coinsRef.current);
        onXpGain?.(xpAdd);
        setLastFlash({ word: targetWord, ok: true });
        outcomesRef.current.push({ wordId: targetWord.id, correct: true, mode: 'recognition' });
        speakText(targetWord.word, accentRef.current, 0.95, false);

        if (comboRef.current >= 2) {
          playCombo(comboRef.current, soundRef.current);
        } else {
          playCorrect(soundRef.current);
        }

        // Cyan plasma laser + explosion sparks
        lasersRef.current.push({
          fromX: shipX,
          fromY: shipY - 10,
          toX: targetX,
          toY: targetY,
          color: '#22D3EE',
          life: 0.24,
          maxLife: 0.24,
        });
        for (let i = 0; i < 22; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 60 + Math.random() * 190;
          particlesRef.current.push({
            x: targetX,
            y: targetY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            size: 2 + Math.random() * 3.5,
            color: i % 3 === 0 ? '#A78BFA' : i % 2 === 0 ? '#22D3EE' : '#F8FAFC',
            life: 0.55 + Math.random() * 0.25,
            maxLife: 0.8,
          });
        }
        floatsRef.current.push({
          x: targetX,
          y: targetY - 16,
          text: `+${xpAdd} XP`,
          color: '#67E8F9',
          life: 0.9,
          maxLife: 0.9,
        });

        window.setTimeout(() => {
          spawnWave(waveIdxRef.current + 1);
        }, 620);
      } else {
        entity.state = 'wrong';
        entity.flashTimer = 0.45;
        setSlotLabels(meteorsRef.current.map((e) => ({ slot: e.slot, label: e.word.word, state: e.state })));

        lasersRef.current.push({
          fromX: shipX,
          fromY: shipY - 10,
          toX: targetX,
          toY: targetY,
          color: '#FB7185',
          life: 0.2,
          maxLife: 0.2,
        });
        floatsRef.current.push({
          x: targetX,
          y: targetY - 14,
          text: 'MISS!',
          color: '#FDA4AF',
          life: 0.75,
          maxLife: 0.75,
        });

        recordMiss(targetWord);

        if (heartsRef.current <= 0) {
          lockedRef.current = true;
          window.setTimeout(() => finishGame(), 550);
        }
      }
    },
    [finishGame, onXpGain, recordMiss, spawnWave, waveTargets, xpPerCorrect],
  );

  // Keyboard 1-4 controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        fireAtSlot(Number(e.key) - 1);
      } else if ((e.key === 'p' || e.key === 'P') && onTogglePause) {
        onTogglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fireAtSlot, onTogglePause]);

  // 60 FPS Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (ts: number) => {
      const rawDt = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0.016;
      const dt = Math.min(0.05, rawDt);
      lastTsRef.current = ts;

      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const shieldY = h * 0.8;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (screenShakeRef.current > 0) {
        const sx = (Math.random() - 0.5) * screenShakeRef.current;
        const sy = (Math.random() - 0.5) * screenShakeRef.current;
        ctx.translate(sx, sy);
        if (!pausedRef.current) screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 36);
      }

      // Deep space gradient background
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#040814');
      bg.addColorStop(0.6, '#07122B');
      bg.addColorStop(1, '#091A34');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle radial nebula glow
      const neb = ctx.createRadialGradient(w * 0.5, h * 0.28, 20, w * 0.5, h * 0.35, w * 0.55);
      neb.addColorStop(0, 'rgba(56,189,248,0.12)');
      neb.addColorStop(0.5, 'rgba(139,92,246,0.07)');
      neb.addColorStop(1, 'transparent');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);

      // Parallax stars
      for (const s of starsRef.current) {
        if (!pausedRef.current) {
          s.y += s.speed * dt;
          if (s.y > 1) {
            s.y = 0;
            s.x = Math.random();
          }
        }
        ctx.fillStyle = `rgba(226,232,240,${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint lane column guides
      ctx.strokeStyle = 'rgba(56,189,248,0.09)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const lx = (i / 4) * w;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, shieldY);
        ctx.stroke();
      }

      // Shield line
      ctx.save();
      ctx.strokeStyle = heartsRef.current <= 1 ? 'rgba(251,113,133,0.75)' : 'rgba(34,211,238,0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(20, shieldY);
      ctx.lineTo(w - 20, shieldY);
      ctx.stroke();
      ctx.restore();

      // Update meteors & check shield breach
      if (!pausedRef.current && !finishedRef.current) {
        elapsedRef.current += dt;
        let breached = false;
        for (const m of meteorsRef.current) {
          if (m.state === 'falling' && !lockedRef.current) {
            m.y += m.speed * dt;
            m.rotation += m.rotSpeed * dt;
            if (m.isTarget && m.y >= 0.98) {
              breached = true;
            }
          } else if (m.state === 'wrong') {
            m.y += m.speed * dt * 0.45;
            m.flashTimer = Math.max(0, m.flashTimer - dt);
          }
        }
        if (breached && !lockedRef.current) {
          lockedRef.current = true;
          const targetWord = waveTargets[waveIdxRef.current];
          recordMiss(targetWord);
          for (let i = 0; i < 16; i++) {
            particlesRef.current.push({
              x: w * 0.5 + (Math.random() - 0.5) * 140,
              y: shieldY,
              vx: (Math.random() - 0.5) * 200,
              vy: -40 - Math.random() * 110,
              size: 2.5 + Math.random() * 2.5,
              color: '#FB7185',
              life: 0.55,
              maxLife: 0.55,
            });
          }
          window.setTimeout(() => {
            if (heartsRef.current <= 0) finishGame();
            else spawnWave(waveIdxRef.current + 1);
          }, 680);
        }
      }

      // Draw meteors
      for (const m of meteorsRef.current) {
        if (m.state === 'hit') continue;
        const mx = ((m.slot + 0.5) / 4) * w;
        const my = m.y * shieldY;
        const pillW = Math.min(w / 4 - 18, Math.max(108, m.word.word.length * 10.5 + 34));
        const pillH = 44;

        ctx.save();
        // Glowing tail
        const tailGrad = ctx.createLinearGradient(mx, my - 58, mx, my);
        tailGrad.addColorStop(0, 'transparent');
        tailGrad.addColorStop(1, m.state === 'wrong' ? 'rgba(251,113,133,0.45)' : 'rgba(56,189,248,0.35)');
        ctx.fillStyle = tailGrad;
        ctx.beginPath();
        ctx.moveTo(mx - 12, my - 52);
        ctx.lineTo(mx + 12, my - 52);
        ctx.lineTo(mx + pillW * 0.28, my - 8);
        ctx.lineTo(mx - pillW * 0.28, my - 8);
        ctx.closePath();
        ctx.fill();

        // Meteor capsule body
        const x0 = mx - pillW / 2;
        const y0 = my - pillH / 2;
        ctx.beginPath();
        ctx.roundRect(x0, y0, pillW, pillH, 12);
        ctx.fillStyle = m.state === 'wrong' ? 'rgba(136,19,55,0.88)' : 'rgba(12,24,48,0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = m.state === 'wrong' ? '#FB7185' : '#38BDF8';
        ctx.shadowColor = m.state === 'wrong' ? 'rgba(251,113,133,0.6)' : 'rgba(56,189,248,0.45)';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Key index badge (1-4)
        ctx.fillStyle = m.state === 'wrong' ? '#FDA4AF' : '#22D3EE';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(m.slot + 1), x0 + 10, my);

        // Word label
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${pillW < 130 ? 12 : 14}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(m.word.word, mx + 6, my);
        ctx.restore();
      }

      // Draw lasers
      lasersRef.current = lasersRef.current.filter((l) => l.life > 0);
      for (const l of lasersRef.current) {
        const a = l.life / l.maxLife;
        ctx.save();
        ctx.strokeStyle = l.color;
        ctx.globalAlpha = a;
        ctx.lineWidth = 5 * a + 2;
        ctx.shadowColor = l.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(l.fromX, l.fromY);
        ctx.lineTo(l.toX, l.toY);
        ctx.stroke();
        ctx.restore();
        if (!pausedRef.current) l.life -= dt;
      }

      // Draw particles
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
      for (const p of particlesRef.current) {
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
        ctx.fill();
        if (!pausedRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 120 * dt;
          p.life -= dt;
        }
      }
      ctx.globalAlpha = 1;

      // Draw ship turret at bottom center
      const shipX = w / 2;
      const shipY = h * 0.9;
      ctx.save();
      ctx.translate(shipX, shipY);
      ctx.rotate(turretAngleRef.current + Math.PI / 2);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(34,211,238,0.6)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(18, 12);
      ctx.lineTo(7, 6);
      ctx.lineTo(-7, 6);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#67E8F9';
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Draw floating XP / MISS callouts
      floatsRef.current = floatsRef.current.filter((f) => f.life > 0);
      for (const f of floatsRef.current) {
        const a = Math.max(0, f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = f.color;
        ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
        if (!pausedRef.current) {
          f.y -= 36 * dt;
          f.life -= dt;
        }
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(drawFrame);
    };

    rafRef.current = window.requestAnimationFrame(drawFrame);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [finishGame, recordMiss, spawnWave, waveTargets]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const slot = Math.min(3, Math.max(0, Math.floor((clickX / rect.width) * 4)));
    fireAtSlot(slot);
  };

  const currentTarget = waveTargets[Math.min(waveIdx, waveTargets.length - 1)];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-400/25 bg-[#040814] shadow-[0_24px_80px_-30px_rgba(34,211,238,0.45)]">
      {/* Integrated Arcade Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#050C1F]/90 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`${hearts} hearts remaining`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 transition ${
                  i < hearts ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.65)]' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            Wave <strong className="text-white">{Math.min(waveIdx + 1, TOTAL_WAVES)}/{TOTAL_WAVES}</strong>
          </span>
          {combo >= 2 && (
            <span className="font-display text-xs font-bold text-amber-300 tabular-nums">
              {combo}x Combo
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 font-display text-xs font-bold text-amber-300 tabular-nums">
            <Coins className="h-3.5 w-3.5" />
            {coins}
          </span>
          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/12 cursor-pointer"
            aria-label={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/12 cursor-pointer"
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-slate-200 hover:bg-white/12 cursor-pointer"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Canvas Arena */}
      <div className="relative h-[360px] w-full sm:h-[420px]">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="h-full w-full cursor-crosshair block"
        />

        {/* Bottom-right Score Card matching arcade visual language */}
        <div className="pointer-events-none absolute right-4 bottom-4 rounded-xl border border-cyan-400/25 bg-[#050C1F]/80 px-4 py-2 text-right backdrop-blur-sm">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Score</p>
          <p className="font-display text-2xl font-bold leading-none text-white tabular-nums sm:text-3xl">
            {score}
          </p>
        </div>

        {/* Paused Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#040814]/80 backdrop-blur-sm">
            <p className="font-display text-3xl font-bold text-white">Paused</p>
            <button
              type="button"
              onClick={onTogglePause}
              className="arena-gradient-btn mt-4 inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Shooter
            </button>
          </div>
        )}
      </div>

      {/* Target Cue Dock + Quick-Fire Lane Buttons (1–4) */}
      <div className="border-t border-white/10 bg-[#060E22] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <Crosshair className="h-3.5 w-3.5" />
              Blast the meteor matching this Uzbek &amp; English cue
            </p>
            <p className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              {getShortUzbek(currentTarget)}
            </p>
            <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">{currentTarget.definition}</p>
          </div>
          <DualAudioButtons
            text={currentTarget.word}
            compact
          />
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {slotLabels.map((s) => (
            <button
              key={s.slot}
              type="button"
              disabled={s.state !== 'falling' || isPaused}
              onClick={() => fireAtSlot(s.slot)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${
                s.state === 'hit'
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                  : s.state === 'wrong'
                  ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                  : 'border-white/12 bg-white/[0.04] text-white hover:border-cyan-400/70 hover:bg-cyan-500/15 cursor-pointer'
              }`}
            >
              <span className="font-mono text-xs text-cyan-300">{s.slot + 1}</span>
              <span className="truncate font-display">{s.label}</span>
            </button>
          ))}
        </div>

        {lastFlash && (
          <div
            className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs ${
              lastFlash.ok
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                : 'border-rose-400/35 bg-rose-500/10 text-rose-100'
            }`}
          >
            <span>
              <strong>{lastFlash.word.word}</strong> ({lastFlash.word.ipa}) — {lastFlash.word.uzbek} ·{' '}
              {lastFlash.word.collocations[0]}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
