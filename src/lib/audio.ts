import { AccentPreference } from '../types/vocab';

let audioCtx: AudioContext | null = null;
let ambientNodes: { gain: GainNode; osc1: OscillatorNode; osc2: OscillatorNode } | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  endFreq?: number,
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrect(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.18, 'triangle', 0.09, 0.07);
  playTone(783.99, 0.24, 'sine', 0.07, 0.14);
}

export function playWrong(enabled = true): void {
  if (!enabled) return;
  playTone(230, 0.16, 'sawtooth', 0.055, 0, 185);
  playTone(175, 0.22, 'sawtooth', 0.05, 0.1, 140);
}

export function playCombo(combo: number, enabled = true): void {
  if (!enabled) return;
  const base = Math.min(880, 440 + combo * 42);
  playTone(base, 0.12, 'triangle', 0.08, 0);
  playTone(base * 1.25, 0.18, 'sine', 0.07, 0.06);
}

export function playFlip(enabled = true): void {
  if (!enabled) return;
  playTone(360, 0.06, 'sine', 0.04, 0, 520);
}

export function playTick(enabled = true): void {
  if (!enabled) return;
  playTone(900, 0.04, 'square', 0.02, 0);
}

export function playLevelUp(enabled = true): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => playTone(n, 0.28, 'triangle', 0.09, i * 0.09));
}

export function playVictory(enabled = true): void {
  if (!enabled) return;
  const notes = [440, 554.37, 659.25, 880];
  notes.forEach((n, i) => playTone(n, 0.3, 'sine', 0.085, i * 0.08));
}

export function setAmbientAudio(active: boolean): void {
  if (typeof window === 'undefined') return;
  if (!active) {
    if (ambientNodes) {
      try {
        ambientNodes.osc1.stop();
        ambientNodes.osc2.stop();
      } catch {
        // already stopped
      }
      ambientNodes = null;
    }
    return;
  }
  if (ambientNodes) return;
  const ctx = getCtx();
  if (!ctx) return;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.018, ctx.currentTime);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(110, ctx.currentTime);

  const osc2 = ctx.createOscillator();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(164.81, ctx.currentTime);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc1.start();
  osc2.start();
  ambientNodes = { gain, osc1, osc2 };
}

function selectVoice(accent: AccentPreference): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const normalized = accent.toLowerCase();
  const exact = voices.find((v) => v.lang.toLowerCase() === normalized);
  if (exact) return exact;
  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(normalized.slice(0, 2) + '-' + normalized.slice(3)));
  if (prefix) return prefix;
  if (accent === 'en-GB') {
    const gbName = voices.find((v) => /uk|british|daniel|serena|martha|oliver|george/i.test(v.name));
    if (gbName) return gbName;
  } else {
    const usName = voices.find((v) => /us|american|samantha|alex|aria|guy|jenny/i.test(v.name));
    if (usName) return usName;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
}

let voicesLoaded = false;

function ensureVoiceListener(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || voicesLoaded) return;
  voicesLoaded = true;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    window.speechSynthesis.getVoices();
  });
}

let speakTimer: ReturnType<typeof setTimeout> | null = null;

export function speakText(
  text: string,
  accent: AccentPreference = 'en-US',
  rate = 0.92,
  soundFallback = true,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (soundFallback) playFlip(true);
    return false;
  }
  try {
    ensureVoiceListener();
    if (speakTimer) {
      clearTimeout(speakTimer);
      speakTimer = null;
    }
    const synth = window.speechSynthesis;
    const wasActive = synth.speaking || synth.pending;
    if (wasActive) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const runSpeak = () => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = accent;
        utter.rate = rate;
        utter.pitch = accent === 'en-GB' ? 1.02 : 0.98;
        const voice = selectVoice(accent);
        if (voice) utter.voice = voice;
        synth.speak(utter);
      } catch {
        if (soundFallback) playFlip(true);
      }
    };

    // Chrome can drop an utterance queued in the same tick as cancel()
    if (wasActive) {
      speakTimer = setTimeout(runSpeak, 60);
    } else {
      runSpeak();
    }
    return true;
  } catch {
    if (soundFallback) playFlip(true);
    return false;
  }
}

export function preloadVoices(): void {
  ensureVoiceListener();
}
