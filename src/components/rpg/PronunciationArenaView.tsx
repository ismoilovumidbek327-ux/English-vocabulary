import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { getDayPack } from '../../data/dailyCurriculum';
import { PronunciationRecord, RpgState } from '../../types/rpg';
import { speakText } from '../../lib/audio';

interface PronunciationArenaViewProps {
  state: RpgState;
  initialWordId?: string | null;
  onRecordResult: (rec: PronunciationRecord) => void;
}

interface PronFeedback {
  heardText?: string;
  totalScore: number;
  isEstimated: boolean;
  wordAccuracy: number;
  soundAccuracy: number;
  stress: number;
  fluency: number;
  ipa: string;
  stressPattern: string;
  soundIssuesUz: string;
  coachingTipUz: string;
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const MAX_RECORD_SECONDS = 6;
const BAR_COUNT = 7;

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Audio o‘qishda xatolik yuz berdi.'));
    reader.readAsDataURL(blob);
  });
}

function describeMicError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Mikrofonga ruxsat berilmadi. Brauzer manzil satridagi qulf/mikrofon belgisidan ruxsat bering va qaytadan urinib ko‘ring.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Mikrofon topilmadi. Qurilmangizga mikrofon ulanganini tekshiring.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Mikrofon boshqa dastur tomonidan band qilingan. Uni yopib qaytadan urinib ko‘ring.';
  }
  return 'Mikrofonni ishga tushirib bo‘lmadi. Ruxsat va qurilma sozlamalarini tekshiring.';
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-300';
  if (score >= 55) return 'text-amber-300';
  return 'text-rose-300';
}

function scoreBarColor(pct: number): string {
  if (pct >= 80) return 'bg-emerald-400';
  if (pct >= 55) return 'bg-amber-400';
  return 'bg-rose-400';
}

export function PronunciationArenaView({
  state,
  initialWordId,
  onRecordResult,
}: PronunciationArenaViewProps) {
  const pack = getDayPack(state.currentDay);
  const [selectedId, setSelectedId] = useState<string>(initialWordId || pack.words[0].id);
  const [mode, setMode] = useState<'idle' | 'recording' | 'listening-sr' | 'analyzing'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(BAR_COUNT).fill(0.12));
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<PronFeedback | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<'error' | 'rate_limit'>('error');
  const [hasRetryBlob, setHasRetryBlob] = useState(false);
  const [hintMsg, setHintMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const lastBlobRef = useRef<Blob | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peakLevelRef = useRef(0);
  const speechRecRef = useRef<SpeechRecInstance | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const recordedUrlRef = useRef<string | null>(null);
  const activeWordRef = useRef(pack.words[0]);

  const wordIdx = Math.max(0, pack.words.findIndex((w) => w.id === selectedId));
  const word = pack.words[wordIdx] || pack.words[0];
  activeWordRef.current = word;

  const canRecordAudio =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const speechCtor =
    typeof window !== 'undefined'
      ? (window as unknown as {
          SpeechRecognition?: new () => SpeechRecInstance;
          webkitSpeechRecognition?: new () => SpeechRecInstance;
        }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecInstance })
          .webkitSpeechRecognition
      : undefined;

  const bestScores = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of pack.words) {
      const mBest = state.wordMastery[w.id]?.bestPronunciationScore || 0;
      let hBest = 0;
      for (const p of state.pronunciationHistory) {
        if (p.wordId === w.id && p.totalScore > hBest) hBest = p.totalScore;
      }
      const best = Math.max(mBest, hBest);
      if (best > 0) map[w.id] = best;
    }
    return map;
  }, [pack.words, state.wordMastery, state.pronunciationHistory]);

  const stopHardware = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopRef.current) {
      clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setLevels(Array(BAR_COUNT).fill(0.12));
  }, []);

  const replaceRecordedUrl = useCallback((nextUrl: string | null) => {
    if (recordedUrlRef.current) {
      URL.revokeObjectURL(recordedUrlRef.current);
    }
    recordedUrlRef.current = nextUrl;
    setRecordedUrl(nextUrl);
  }, []);

  useEffect(() => {
    if (initialWordId && pack.words.some((w) => w.id === initialWordId)) {
      setSelectedId(initialWordId);
    } else if (!pack.words.some((w) => w.id === selectedId)) {
      setSelectedId(pack.words[0].id);
    }
  }, [initialWordId, pack.words, selectedId]);

  useEffect(() => {
    return () => {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore cleanup error
      }
      try {
        speechRecRef.current?.abort?.();
      } catch {
        // ignore cleanup error
      }
      stopHardware();
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current);
        recordedUrlRef.current = null;
      }
    };
  }, [stopHardware]);

  const resetAttempt = useCallback(() => {
    setFeedback(null);
    setTranscript('');
    setErrorMsg(null);
    setErrorKind('error');
    setHintMsg(null);
    setElapsedSec(0);
    lastBlobRef.current = null;
    setHasRetryBlob(false);
    replaceRecordedUrl(null);
  }, [replaceRecordedUrl]);

  const selectWord = (id: string) => {
    if (mode === 'recording') {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.onstop = null;
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      stopHardware();
      setMode('idle');
    }
    if (mode === 'listening-sr') {
      try {
        speechRecRef.current?.abort?.();
      } catch {
        // ignore
      }
      setMode('idle');
    }
    setSelectedId(id);
    resetAttempt();
  };

  const analyzeAudioBlob = useCallback(
    async (blob: Blob, targetWord = activeWordRef.current) => {
      setMode('analyzing');
      setErrorMsg(null);
      setErrorKind('error');
      setHintMsg(null);
      setFeedback(null);
      lastBlobRef.current = blob;
      setHasRetryBlob(true);

      try {
        if (blob.size < 400 || peakLevelRef.current < 0.015) {
          setErrorMsg(
            'Ovoz eshitilmadi yoki juda past chiqdi. Mikrofonga yaqinroq bo‘lib, so‘zni aniq va balandroq ayting.',
          );
          lastBlobRef.current = null;
          setHasRetryBlob(false);
          setMode('idle');
          return;
        }

        const audioBase64 = await blobToBase64(blob);
        const resp = await fetch('/api/ai/pronunciation-audio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetWord: targetWord.word,
            ipa: targetWord.ipa,
            accent: state.accent,
            audioBase64,
            mimeType: blob.type || 'audio/webm',
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          setErrorKind(resp.status === 429 || data.code === 'RATE_LIMIT' ? 'rate_limit' : 'error');
          setErrorMsg(data.error || 'AI audio tahlilida xatolik yuz berdi.');
          setMode('idle');
          return;
        }

        const heard = typeof data.heardText === 'string' ? data.heardText : '';
        const isEst = Boolean(data.isEstimated);
        setTranscript(heard);
        setFeedback({ ...data, isEstimated: isEst });
        onRecordResult({
          wordId: targetWord.id,
          word: targetWord.word,
          transcript: heard || targetWord.word,
          totalScore: data.totalScore,
          wordAccuracy: data.wordAccuracy,
          soundAccuracy: data.soundAccuracy,
          stress: data.stress,
          fluency: data.fluency,
          isEstimated: isEst,
          timestamp: Date.now(),
        });
      } catch {
        setErrorKind('error');
        setErrorMsg('Server bilan bog‘lanib bo‘lmadi. Internet aloqasini tekshirib qaytadan urinib ko‘ring.');
      } finally {
        setMode('idle');
      }
    },
    [onRecordResult, state.accent],
  );

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        stopHardware();
        setMode('idle');
      }
    } else {
      stopHardware();
      setMode('idle');
    }
  }, [stopHardware]);

  const startAudioRecording = async () => {
    if (!canRecordAudio) {
      setErrorMsg(
        'Brauzeringiz audio yozishni (MediaRecorder) qo‘llab-quvvatlamaydi. Chrome, Edge yoki Safari ishlating.',
      );
      return;
    }

    resetAttempt();
    peakLevelRef.current = 0;
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Setup live audio level visualizer
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        try {
          const ctx = new AudioCtor();
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => undefined);
          }
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          audioCtxRef.current = ctx;

          const dataArr = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            const nextBars: number[] = [];
            for (let i = 0; i < BAR_COUNT; i++) {
              const sample = (dataArr[i * 2] ?? dataArr[i] ?? 0) / 255;
              sum += sample;
              nextBars.push(Math.max(0.12, Math.min(1, sample * 1.45)));
            }
            const avg = sum / BAR_COUNT;
            if (avg > peakLevelRef.current) peakLevelRef.current = avg;
            setLevels(nextBars);
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        } catch {
          // Visualizer optional; continue recording without it
        }
      }

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      const targetSnapshot = word;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stopHardware();
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];
        const url = URL.createObjectURL(blob);
        replaceRecordedUrl(url);
        void analyzeAudioBlob(blob, targetSnapshot);
      };

      recorder.start(150);
      setMode('recording');
      setElapsedSec(0);
      setHintMsg('So‘zni aniq ayting va tugatgach qizil tugmani bosing (yoki 6 soniyada o‘zi to‘xtaydi).');

      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        const secs = Math.min(MAX_RECORD_SECONDS, (Date.now() - startedAt) / 1000);
        setElapsedSec(secs);
      }, 100);

      autoStopRef.current = setTimeout(() => {
        stopRecording();
      }, MAX_RECORD_SECONDS * 1000);
    } catch (err) {
      stopHardware();
      setMode('idle');
      setErrorMsg(describeMicError(err));
    }
  };

  const analyzeTranscriptFallback = async (spokenText: string) => {
    setMode('analyzing');
    setErrorMsg(null);
    setFeedback(null);
    try {
      const resp = await fetch('/api/ai/pronunciation-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetWord: word.word,
          ipa: word.ipa,
          recognizedTranscript: spokenText,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorKind(resp.status === 429 || data.code === 'RATE_LIMIT' ? 'rate_limit' : 'error');
        setErrorMsg(data.error || 'AI tahlilida xatolik yuz berdi.');
        return;
      }
      setFeedback({ ...data, heardText: spokenText, isEstimated: true });
      onRecordResult({
        wordId: word.id,
        word: word.word,
        transcript: spokenText,
        totalScore: data.totalScore,
        wordAccuracy: data.wordAccuracy,
        soundAccuracy: data.soundAccuracy,
        stress: data.stress,
        fluency: data.fluency,
        isEstimated: true,
        timestamp: Date.now(),
      });
    } catch {
      setErrorMsg('Server bilan bog‘lanib bo‘lmadi. Qaytadan urinib ko‘ring.');
    } finally {
      setMode('idle');
    }
  };

  const startSpeechRecognitionFallback = () => {
    if (!speechCtor) {
      setErrorMsg('Brauzeringiz SpeechRecognition funksiyasini qo‘llab-quvvatlamaydi.');
      return;
    }
    resetAttempt();
    try {
      const rec = new speechCtor();
      speechRecRef.current = rec;
      rec.lang = state.accent;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setMode('listening-sr');
      setHintMsg('Brauzer tezkor tinglash rejimi yoqildi — so‘zni ayting.');

      rec.onresult = (ev) => {
        const heard = ev.results?.[0]?.[0]?.transcript || '';
        setTranscript(heard);
        setMode('idle');
        if (heard.trim()) {
          void analyzeTranscriptFallback(heard.trim());
        } else {
          setErrorMsg('So‘z aniqlanmadi. Qaytadan urinib ko‘ring.');
        }
      };
      rec.onerror = (ev) => {
        setMode('idle');
        if (ev.error === 'not-allowed') {
          setErrorMsg('Mikrofonga ruxsat berilmagan.');
        } else if (ev.error === 'no-speech') {
          setErrorMsg('Hech qanday ovoz eshitilmadi. Qaytadan urinib ko‘ring.');
        } else if (ev.error === 'network') {
          setErrorMsg('Brauzer SpeechRecognition tarmoq xatosi berdi. Asosiy AI audio tugmasidan foydalaning.');
        } else {
          setErrorMsg(`Tinglash xatosi: ${ev.error}. Asosiy mikrofon tugmasidan foydalaning.`);
        }
      };
      rec.onend = () => {
        setMode((prev) => (prev === 'listening-sr' ? 'idle' : prev));
      };
      rec.start();
    } catch (err) {
      setMode('idle');
      setErrorMsg(describeMicError(err));
    }
  };

  const handlePrimaryMicClick = () => {
    if (mode === 'recording') {
      stopRecording();
      return;
    }
    if (mode === 'listening-sr') {
      try {
        speechRecRef.current?.stop();
      } catch {
        // ignore
      }
      setMode('idle');
      return;
    }
    if (mode === 'analyzing') return;
    void startAudioRecording();
  };

  const playOwnRecording = () => {
    if (!recordedUrl) return;
    if (audioElRef.current) {
      audioElRef.current.currentTime = 0;
      audioElRef.current.play().catch(() => undefined);
    }
  };

  const completedTodayCount = Object.keys(bestScores).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-sky-300">
            Pronunciation Arena · Day {pack.dayNumber} · Real AI Audio Analysis
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Pronunciation Arena</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Avval UK/US talaffuzni tinglang, keyin mikrofonga so‘zni ayting. AI sizning ovozingizni tinglab, urg‘u va tovush aniqligini o‘zbek tilida baholaydi.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-slate-300 tabular-nums">
          Bugungi natija: <strong className="text-emerald-300">{completedTodayCount}/{pack.words.length}</strong> so‘z
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Word Selector */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Day {pack.dayNumber} Words ({pack.words.length})</p>
          <div className="grid grid-cols-2 gap-2 max-h-[540px] overflow-y-auto pr-1 lg:grid-cols-1">
            {pack.words.map((w, i) => {
              const active = w.id === word.id;
              const best = bestScores[w.id];
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => selectWord(w.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition cursor-pointer ${
                    active
                      ? 'border-sky-400 bg-sky-500/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] text-slate-500 tabular-nums w-4 shrink-0">{i + 1}</span>
                    <span className="font-display font-semibold truncate">{w.word}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {w.cefrLevel && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                        {w.cefrLevel}
                      </span>
                    )}
                    {best !== undefined && (
                      <span className={`text-xs font-semibold tabular-nums ${scoreColor(best)}`}>
                        {best}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Practice Stage */}
        <div className="arena-card-elevated space-y-5 rounded-3xl p-6 lg:col-span-2">
          {/* Header + Word Nav */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <button
              type="button"
              onClick={() => selectWord(pack.words[(wordIdx - 1 + pack.words.length) % pack.words.length].id)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Oldingi
            </button>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {wordIdx + 1} / {pack.words.length}
            </span>
            <button
              type="button"
              onClick={() => selectWord(pack.words[(wordIdx + 1) % pack.words.length].id)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Keyingi
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Word info + Audio Controls */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-4xl font-bold text-white break-words">{word.word}</h2>
                {word.cefrLevel && (
                  <span className="rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-200">
                    {word.cefrLevel}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-sm text-sky-300">{word.ipa}</p>
              <p className="mt-1 text-sm font-medium text-emerald-300">{word.uzbekMeaning}</p>
              <p className="mt-1 text-xs text-slate-400">{word.pronunciationTipUz}</p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => speakText(word.word, 'en-GB', 0.94)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-cyan-400/50 hover:bg-cyan-500/15 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" /> UK
              </button>
              <button
                type="button"
                onClick={() => speakText(word.word, 'en-US', 0.94)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-cyan-400/50 hover:bg-cyan-500/15 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" /> US
              </button>
              <button
                type="button"
                onClick={() => speakText(word.word, state.accent, 0.58)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" /> Sekin (0.6x)
              </button>
            </div>
          </div>

          {/* Recorder Stage */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/25 px-6 py-7 text-center">
            {/* Live Audio Bars */}
            <div className="mb-4 flex h-10 items-end justify-center gap-1.5" aria-hidden="true">
              {levels.map((lvl, i) => (
                <div
                  key={i}
                  className={`w-2 rounded-full transition-all duration-75 ${
                    mode === 'recording'
                      ? 'bg-gradient-to-t from-rose-500 to-amber-300'
                      : mode === 'analyzing'
                      ? 'bg-sky-400/70 animate-pulse'
                      : 'bg-white/15'
                  }`}
                  style={{ height: `${Math.round((mode === 'recording' ? lvl : mode === 'analyzing' ? 0.35 + (i % 3) * 0.18 : 0.18) * 100)}%` }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handlePrimaryMicClick}
              disabled={mode === 'analyzing'}
              className={`flex h-20 w-20 items-center justify-center rounded-full border-2 transition cursor-pointer disabled:cursor-wait ${
                mode === 'recording' || mode === 'listening-sr'
                  ? 'border-rose-400 bg-rose-500/25 text-rose-100 scale-105 shadow-lg shadow-rose-500/20'
                  : mode === 'analyzing'
                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                  : 'border-sky-400 bg-sky-500/20 text-sky-100 hover:bg-sky-500/30 hover:scale-105'
              }`}
              aria-label={mode === 'recording' ? 'Stop recording and analyze' : 'Start pronunciation recording'}
            >
              {mode === 'analyzing' ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : mode === 'recording' || mode === 'listening-sr' ? (
                <Square className="h-7 w-7 fill-current" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </button>

            <p className="mt-3 text-sm font-semibold text-white">
              {mode === 'recording'
                ? `Yozilmoqda... ${elapsedSec.toFixed(1)}s / ${MAX_RECORD_SECONDS}s (To‘xtatish uchun bosing)`
                : mode === 'listening-sr'
                ? 'Brauzer tinglamoqda... so‘zni ayting'
                : mode === 'analyzing'
                ? 'AI ovozingizni tahlil qilmoqda...'
                : 'Mikrofonni bosib so‘zni ayting'}
            </p>

            {hintMsg && mode !== 'idle' && (
              <p className="mt-1.5 text-xs text-slate-400">{hintMsg}</p>
            )}

            {/* Recorded audio playback */}
            {recordedUrl && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <audio ref={audioElRef} src={recordedUrl} className="hidden" />
                <button
                  type="button"
                  onClick={playOwnRecording}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  O‘z ovozingizni eshitish
                </button>
              </div>
            )}

            {transcript && (
              <p className="mt-3 text-xs text-slate-300">
                AI eshitgan so‘z: <strong className="text-white">“{transcript}”</strong>
              </p>
            )}

            {/* Optional secondary mode if user wants browser quick speech recognition */}
            {mode === 'idle' && speechCtor && (
              <button
                type="button"
                onClick={startSpeechRecognitionFallback}
                className="mt-3 text-[11px] text-slate-400 underline underline-offset-2 hover:text-sky-300 cursor-pointer"
              >
                Tezkor brauzer rejimi (SpeechRecognition) bilan sinash
              </button>
            )}
          </div>

          {errorMsg && (
            <div
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5 text-sm ${
                errorKind === 'rate_limit'
                  ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                  : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{errorMsg}</p>
              </div>
              {hasRetryBlob && lastBlobRef.current && mode === 'idle' && (
                <button
                  type="button"
                  onClick={() => {
                    if (lastBlobRef.current) {
                      void analyzeAudioBlob(lastBlobRef.current, activeWordRef.current);
                    }
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Qayta yuborish
                </button>
              )}
            </div>
          )}

          {feedback && (
            <div className="space-y-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.06] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {feedback.isEstimated
                      ? 'Taxminiy baho (Brauzer matni asosida)'
                      : 'AI Audio Talaffuz Bahosi (Haqiqiy ovoz tahlili)'}
                  </p>
                  <p className={`font-display text-4xl font-bold tabular-nums ${scoreColor(feedback.totalScore)}`}>
                    {feedback.totalScore}<span className="text-xl text-slate-400">/100</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrimaryMicClick}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Qayta urinish
                  </button>
                  <button
                    type="button"
                    onClick={() => selectWord(pack.words[(wordIdx + 1) % pack.words.length].id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 px-3.5 py-2 text-xs font-medium text-sky-100 hover:bg-sky-500/30 cursor-pointer"
                  >
                    Keyingi so‘z
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums sm:grid-cols-4">
                {[
                  { label: 'Word Accuracy', val: feedback.wordAccuracy, max: 40 },
                  { label: 'Sound Match', val: feedback.soundAccuracy, max: 30 },
                  { label: 'Stress', val: feedback.stress, max: 20 },
                  { label: 'Fluency', val: feedback.fluency, max: 10 },
                ].map((c) => {
                  const pct = Math.round((c.val / c.max) * 100);
                  return (
                    <div key={c.label} className="rounded-lg bg-black/25 p-2.5 space-y-1.5">
                      <p className="text-slate-400">{c.label}</p>
                      <p className="font-display text-base font-bold text-white">
                        {c.val}/{c.max}
                      </p>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className={`h-full rounded-full transition-all ${scoreBarColor(pct)}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 text-sm text-slate-200">
                <p><strong className="text-sky-300">Urg‘u:</strong> {feedback.stressPattern}</p>
                <p><strong className="text-amber-300">Tovush tahlili:</strong> {feedback.soundIssuesUz}</p>
                <p><strong className="text-emerald-300">Maslahat:</strong> {feedback.coachingTipUz}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
