import { useEffect, useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { DAILY_WORD_BY_ID, getDayPack } from '../../data/dailyCurriculum';
import { RpgState } from '../../types/rpg';
import { DualAudioButtons } from '../AudioButton';

interface AiTeacherViewProps {
  state: RpgState;
  initialWord?: string | null;
}

interface TeacherResponse {
  word: string;
  ipa: string;
  pronunciationUz: string;
  uzbekMeaning: string;
  detailedExplanationUz: string;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  exampleSentences: Array<{ en: string; uz: string }>;
  satContextExample: string;
  satTipUz: string;
  weakWordAnalysisUz: string;
}

export function AiTeacherView({ state, initialWord }: AiTeacherViewProps) {
  const pack = getDayPack(state.currentDay);
  const [wordInput, setWordInput] = useState(initialWord || pack.words[0].word);
  const [questionInput, setQuestionInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lesson, setLesson] = useState<TeacherResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const weakWords = Object.values(state.wordMastery)
    .filter((m) => m.wrongCount > 0)
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 6)
    .map((m) => DAILY_WORD_BY_ID[m.wordId]?.word)
    .filter(Boolean) as string[];

  const askTeacher = async (targetWord: string, customQ = '') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: targetWord.trim(),
          question: customQ.trim(),
          weakWords,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'AI Teacher xatolik qaytardi.');
        return;
      }
      setLesson(data);
    } catch {
      setErrorMsg('Server bilan bog‘lanib bo‘lmadi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialWord) {
      setWordInput(initialWord);
      void askTeacher(initialWord);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWord]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-amber-300">Smart AI Vocabulary Teacher</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white">AI Teacher</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-300">
          Har qanday so‘zni o‘zbek tilida chuqur tushuntiradi: IPA, talaffuz, sinonim/antonim, collocations, SAT Reading konteksti va zaif so‘zlar tahlili.
        </p>
      </div>

      {/* Quick daily word chips */}
      <div className="flex flex-wrap gap-2">
        {pack.words.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => {
              setWordInput(w.word);
              void askTeacher(w.word);
            }}
            className="rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400 hover:text-white cursor-pointer"
          >
            {w.word}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askTeacher(wordInput, questionInput);
        }}
        className="arena-card-elevated grid gap-3 rounded-2xl p-5 sm:grid-cols-3"
      >
        <input
          type="text"
          value={wordInput}
          onChange={(e) => setWordInput(e.target.value)}
          placeholder="Word (e.g. Ambiguous)"
          className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
        />
        <input
          type="text"
          value={questionInput}
          onChange={(e) => setQuestionInput(e.target.value)}
          placeholder="Optional question in Uzbek..."
          className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || (!wordInput.trim() && !questionInput.trim())}
          className="arena-gradient-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {loading ? 'Thinking...' : 'Ask AI Teacher'}
        </button>
      </form>

      {weakWords.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-500/[0.06] px-4 py-3 text-xs text-rose-200">
          <span>Detected weak words: {weakWords.join(', ')}</span>
          <button
            type="button"
            onClick={() => void askTeacher(weakWords[0], 'Mening zaif so‘zlarimni tahlil qilib, eslab qolish strategiyasini o‘zbek tilida ber.')}
            className="font-semibold text-white underline cursor-pointer"
          >
            Analyze Weak Words
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {lesson && (
        <div className="arena-card space-y-5 rounded-3xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI Lesson Card
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-white">{lesson.word}</h2>
              <p className="font-mono text-sm text-sky-300">{lesson.ipa}</p>
              <p className="mt-1 text-base font-semibold text-emerald-300">{lesson.uzbekMeaning}</p>
            </div>
            <DualAudioButtons text={lesson.word} />
          </div>

          <div className="space-y-2 text-sm text-slate-200 leading-relaxed">
            <p>{lesson.detailedExplanationUz}</p>
            <p className="text-sky-200"><strong>Talaffuz:</strong> {lesson.pronunciationUz}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-xl bg-black/25 p-3.5">
              <p className="font-semibold text-slate-300">Synonyms</p>
              <p className="mt-1 text-emerald-200">{lesson.synonyms.join(', ')}</p>
            </div>
            <div className="rounded-xl bg-black/25 p-3.5">
              <p className="font-semibold text-slate-300">Antonyms</p>
              <p className="mt-1 text-rose-200">{lesson.antonyms.join(', ')}</p>
            </div>
            <div className="rounded-xl bg-black/25 p-3.5">
              <p className="font-semibold text-slate-300">Collocations</p>
              <p className="mt-1 text-sky-200">{lesson.collocations.join(' · ')}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <p className="text-xs font-semibold text-slate-400">Example Sentences</p>
            {lesson.exampleSentences.map((ex, i) => (
              <div key={i} className="rounded-xl bg-black/25 p-3.5">
                <p className="text-white">{ex.en}</p>
                <p className="mt-0.5 text-xs text-slate-400">{ex.uz}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-sky-400/25 bg-sky-500/[0.06] p-4 text-sm space-y-1.5">
            <p className="text-xs font-semibold text-sky-300">SAT Reading Context</p>
            <p className="italic text-slate-100">“{lesson.satContextExample}”</p>
            <p className="text-xs text-slate-300">{lesson.satTipUz}</p>
          </div>

          {lesson.weakWordAnalysisUz && (
            <p className="text-xs text-amber-200">
              <strong>Murabbiy tahlili:</strong> {lesson.weakWordAnalysisUz}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
