import { useEffect, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { getDayPack } from '../../data/dailyCurriculum';
import { RpgState, SentenceRecord } from '../../types/rpg';

interface SentenceChallengeViewProps {
  state: RpgState;
  initialWordId?: string | null;
  onRecordResult: (rec: SentenceRecord) => void;
}

interface SentenceEval {
  totalScore: number;
  tier: 'needs_work' | 'basic' | 'sat';
  usedTargetWord: boolean;
  criteria: {
    grammar: number;
    wordUsage: number;
    context: number;
    structure: number;
    naturalness: number;
  };
  feedbackUz: string;
  mistakesUz: string[];
  improvedVersion: string;
  satLevelUpgrade: string;
}

export function SentenceChallengeView({
  state,
  initialWordId,
  onRecordResult,
}: SentenceChallengeViewProps) {
  const pack = getDayPack(state.currentDay);
  const [selectedId, setSelectedId] = useState(initialWordId || pack.words[0].id);
  const [sentence, setSentence] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SentenceEval | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialWordId && pack.words.some((w) => w.id === initialWordId)) {
      setSelectedId(initialWordId);
    }
  }, [initialWordId, pack.words]);

  const word = pack.words.find((w) => w.id === selectedId) || pack.words[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sentence.trim()) return;
    setLoading(true);
    setResult(null);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/check-sentence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: word.word,
          sentence: sentence.trim(),
          uzbekMeaning: word.uzbekMeaning,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'AI baholashda xatolik yuz berdi.');
        return;
      }
      setResult(data);
      onRecordResult({
        wordId: word.id,
        word: word.word,
        sentence: sentence.trim(),
        totalScore: data.totalScore,
        tier: data.tier,
        feedbackUz: data.feedbackUz,
        improvedVersion: data.improvedVersion,
        timestamp: Date.now(),
      });
    } catch {
      setErrorMsg('Server bilan bog‘lanib bo‘lmadi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-purple-300">
          Sentence Creation Challenge · Day {pack.dayNumber} · Basic &amp; SAT-Level XP
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">Sentence Challenge</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-300">
          Bugungi so‘z bilan gap tuzing. AI grammatika, kontekst, tabiiylik va tuzilishini tekshirib, xatolarni o‘zbek tilida tushuntiradi hamda SAT darajasidagi variantini ko‘rsatadi.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daily Word Picker */}
        <div className="space-y-2">
          <p className="text-xs text-slate-400">Select Today’s Word</p>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            {pack.words.map((w) => {
              const best = state.sentenceHistory.find((s) => s.wordId === w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(w.id);
                    setSentence('');
                    setResult(null);
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition cursor-pointer ${
                    w.id === word.id
                      ? 'border-purple-400 bg-purple-500/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="font-display font-semibold truncate">{w.word}</span>
                  {best && (
                    <span className="text-[11px] text-emerald-300 uppercase">
                      {best.tier === 'sat' ? 'SAT' : `${best.totalScore}`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor & AI Rubric Result */}
        <div className="space-y-5 lg:col-span-2">
          <form onSubmit={handleSubmit} className="arena-card-elevated rounded-3xl p-6 space-y-4">
            <div>
              <p className="text-xs text-slate-400">{word.partOfSpeech} · {word.difficulty} (+{word.xpValue} XP)</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">{word.word}</h2>
              <p className="text-sm font-medium text-emerald-300">{word.uzbekMeaning}</p>
              <p className="mt-1 text-xs text-slate-300">Collocations: {word.collocations.join(' · ')}</p>
            </div>

            <textarea
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              rows={3}
              placeholder={`Write an original sentence using "${word.word}"...`}
              className="w-full rounded-2xl border border-white/15 bg-black/30 p-4 text-sm text-white focus:border-purple-400 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Oddiy to‘g‘ri gap: bosqich XP · SAT uslubidagi gap: +45 bonus XP
              </span>
              <button
                type="submit"
                disabled={loading || sentence.trim().length < 5}
                className="arena-gradient-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {loading ? 'Checking...' : 'Evaluate with AI'}
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          {result && (
            <div className="arena-card space-y-4 rounded-3xl border border-purple-400/30 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-purple-300">
                    {result.tier === 'sat'
                      ? 'SAT-Level Mastery (+45 bonus XP!)'
                      : result.tier === 'basic'
                      ? 'Good Basic Sentence'
                      : 'Needs Improvement'}
                  </p>
                  <p className="font-display text-3xl font-bold text-white tabular-nums">
                    {result.totalScore}/100
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums sm:grid-cols-5">
                {Object.entries(result.criteria).map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-black/25 p-2.5 text-center">
                    <p className="capitalize text-slate-400">{k === 'wordUsage' ? 'Usage' : k}</p>
                    <p className="mt-1 font-display text-base font-bold text-white">{v}/20</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm">
                <p className="text-slate-200">{result.feedbackUz}</p>
                {result.mistakesUz.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-rose-200 space-y-1">
                    {result.mistakesUz.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                  <p className="font-semibold text-emerald-300">Improved Version</p>
                  <p className="mt-1 text-slate-100">{result.improvedVersion}</p>
                </div>
                <div className="rounded-xl border border-sky-400/25 bg-sky-500/[0.06] p-3.5">
                  <p className="font-semibold text-sky-300">SAT-Level Upgrade</p>
                  <p className="mt-1 text-slate-100">{result.satLevelUpgrade}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
