import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { filterVocabulary, VOCAB_CATEGORIES } from '../data/vocabulary';
import { formatIntervalLabel, isDueForReview, ReviewRating } from '../lib/srs';
import { CEFRLevel, UserState, VocabCategory } from '../types/vocab';
import { DualAudioButtons } from './AudioButton';

interface LearnViewProps {
  state: UserState;
  onRateWord: (wordId: string, rating: ReviewRating) => void;
  onToggleSave: (wordId: string) => void;
  onPracticeWord: (wordId: string) => void;
}

export function LearnView({ state, onRateWord, onToggleSave, onPracticeWord }: LearnViewProps) {
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | 'ALL'>('ALL');
  const [catFilter, setCatFilter] = useState<VocabCategory | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'new' | 'learning' | 'due' | 'mastered'>('ALL');
  const [search, setSearch] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [showAltExample, setShowAltExample] = useState(false);

  const deck = useMemo(() => {
    const base = filterVocabulary({ level: levelFilter, category: catFilter, search });
    if (statusFilter === 'ALL') return base;
    return base.filter((w) => {
      const p = state.wordProgress[w.id];
      if (statusFilter === 'new') return !p || p.status === 'new';
      if (statusFilter === 'learning') return p?.status === 'learning';
      if (statusFilter === 'mastered') return p?.status === 'mastered';
      if (statusFilter === 'due') return isDueForReview(p);
      return true;
    });
  }, [levelFilter, catFilter, search, statusFilter, state.wordProgress]);

  const safeIdx = deck.length > 0 ? activeIdx % deck.length : 0;
  const word = deck[safeIdx];
  const progress = word ? state.wordProgress[word.id] : undefined;
  const saved = word ? state.savedWordIds.includes(word.id) : false;

  const goPrev = () => {
    setShowAltExample(false);
    setActiveIdx((i) => (i - 1 + Math.max(1, deck.length)) % Math.max(1, deck.length));
  };
  const goNext = () => {
    setShowAltExample(false);
    setActiveIdx((i) => (i + 1) % Math.max(1, deck.length));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Spaced Repetition Deck
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Word Learning Studio</h1>
          <p className="mt-1 text-sm text-slate-300">
            Every card pairs plain English definitions with Uzbek explanations, collocations, and dual UK/US audio.
          </p>
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          {deck.length} words matching filters
        </span>
      </div>

      {/* Filters toolbar */}
      <div className="arena-card grid gap-3 rounded-2xl p-4 md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Search English or Uzbek..."
            className="w-full rounded-xl border border-white/12 bg-black/25 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <select
          value={levelFilter}
          onChange={(e) => {
            setLevelFilter(e.target.value as CEFRLevel | 'ALL');
            setActiveIdx(0);
          }}
          className="rounded-xl border border-white/12 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="ALL">All CEFR Levels</option>
          <option value="C1">C1 Advanced</option>
          <option value="C2">C2 Proficiency</option>
        </select>

        <select
          value={catFilter}
          onChange={(e) => {
            setCatFilter(e.target.value as VocabCategory | 'ALL');
            setActiveIdx(0);
          }}
          className="rounded-xl border border-white/12 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {VOCAB_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setActiveIdx(0);
          }}
          className="rounded-xl border border-white/12 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="new">New Words</option>
          <option value="learning">Currently Learning</option>
          <option value="due">Due for Review</option>
          <option value="mastered">Mastered</option>
        </select>
      </div>

      {/* Main Learning Card */}
      {!word ? (
        <div className="arena-card rounded-2xl p-10 text-center text-slate-300">
          No words match your current filter combination. Clear the search or select another status.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="arena-card-elevated rounded-3xl p-6 sm:p-8 lg:col-span-2">
            {/* Top Metadata Line (no pills!) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-300">
                <span className="font-semibold text-cyan-300">{word.level}</span>
                <span className="mx-2 text-slate-500">·</span>
                <span>{word.partOfSpeech}</span>
                <span className="mx-2 text-slate-500">·</span>
                <span>{word.category}</span>
                <span className="mx-2 text-slate-500">·</span>
                <span className="text-slate-400">{formatIntervalLabel(progress)}</span>
              </div>
              <DualAudioButtons text={word.word} />
            </div>

            {/* Headword + IPA */}
            <div className="mt-5">
              <h2 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
                {word.word}
              </h2>
              <p className="mt-1.5 font-mono text-base text-cyan-200/90">{word.ipa}</p>
            </div>

            {/* English & Uzbek meanings */}
            <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  English Definition
                </p>
                <p className="mt-1.5 text-base leading-relaxed text-slate-100">{word.definition}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Uzbek Meaning &amp; Explanation
                </p>
                <p className="mt-1.5 font-display text-lg font-semibold text-cyan-200">
                  {word.uzbek}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  {word.uzbekExplanation}
                </p>
              </div>
            </div>

            {/* Synonyms, Antonyms, Collocations */}
            <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Synonyms</p>
                <p className="mt-1.5 text-slate-200">{word.synonyms.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Antonyms</p>
                <p className="mt-1.5 text-slate-200">{word.antonyms.join(', ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Collocations</p>
                <p className="mt-1.5 text-slate-200">{word.collocations.join(' · ')}</p>
              </div>
            </div>

            {/* Example sentence toggle */}
            <div className="mt-6 rounded-2xl border border-white/10 bg-black/25 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {showAltExample ? 'Example Sentence 2' : 'Example Sentence 1'} · {word.context}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAltExample((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  See another example
                </button>
              </div>
              <p className="mt-2 text-base leading-relaxed text-white">
                “{showAltExample ? word.example2 : word.example}”
              </p>
              <p className="mt-1.5 text-sm text-cyan-200/85">
                {showAltExample ? word.example2Uzbek : word.exampleUzbek}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleSave(word.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition cursor-pointer ${
                    saved
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/[0.09]'
                  }`}
                >
                  {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {saved ? 'Saved' : 'Save Word'}
                </button>
                <button
                  type="button"
                  onClick={() => onRateWord(word.id, 'mastered')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/12 px-3.5 py-2 text-sm font-medium text-emerald-200 transition hover:bg-emerald-500/20 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Mastered
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeWord(word.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/12 px-3.5 py-2 text-sm font-medium text-purple-200 transition hover:bg-purple-500/20 cursor-pointer"
                >
                  <Gamepad2 className="h-4 w-4" />
                  Practice This Word
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10 cursor-pointer"
                  aria-label="Previous word"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-slate-400 tabular-nums">
                  {safeIdx + 1}/{deck.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/10 cursor-pointer"
                  aria-label="Next word"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Spaced Repetition Rating Buttons */}
            <div className="mt-6 border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Schedule next spaced repetition review:</span>
                <span className="tabular-nums">
                  Recognition {progress?.recognitionCorrect || 0}/{(progress?.recognitionCorrect || 0) + (progress?.recognitionWrong || 0)}
                  {' · '}
                  Recall {progress?.recallCorrect || 0}/{(progress?.recallCorrect || 0) + (progress?.recallWrong || 0)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(
                  [
                    { r: 'again', label: 'Again', sub: '10 min', cls: 'border-rose-400/35 text-rose-200 hover:bg-rose-500/15' },
                    { r: 'hard', label: 'Hard', sub: '1 day', cls: 'border-amber-400/35 text-amber-200 hover:bg-amber-500/15' },
                    { r: 'good', label: 'Good', sub: '3–7 days', cls: 'border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/15' },
                    { r: 'easy', label: 'Easy', sub: '14–30 days', cls: 'border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/15' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.r}
                    type="button"
                    onClick={() => {
                      onRateWord(word.id, btn.r);
                      goNext();
                    }}
                    className={`rounded-xl border bg-white/[0.03] px-3 py-2.5 text-center transition cursor-pointer ${btn.cls}`}
                  >
                    <p className="font-display text-sm font-semibold">{btn.label}</p>
                    <p className="text-[11px] opacity-80">{btn.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Deck List */}
          <div className="arena-card flex max-h-[680px] flex-col rounded-2xl p-4">
            <p className="px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Deck Browser ({deck.length})
            </p>
            <div className="flex-1 space-y-1 overflow-y-auto pr-1">
              {deck.slice(0, 120).map((item, idx) => {
                const p = state.wordProgress[item.id];
                const active = item.id === word.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveIdx(idx);
                      setShowAltExample(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition cursor-pointer ${
                      active
                        ? 'bg-white/14 text-white'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display font-semibold">{item.word}</p>
                      <p className="truncate text-[11px] text-slate-400">{item.uzbek}</p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold shrink-0 ${
                        p?.status === 'mastered'
                          ? 'text-emerald-300'
                          : p?.status === 'learning'
                          ? 'text-amber-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {item.level}
                    </span>
                  </button>
                );
              })}
              {deck.length > 120 && (
                <p className="px-3 py-2 text-xs text-slate-500">
                  Showing first 120 of {deck.length} words. Use search or category filters to narrow down.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
