import { useState } from 'react';
import { CheckCircle2, Gamepad2, Mic, Play, Sparkles, X } from 'lucide-react';
import { GAME_BY_ID } from '../data/games';
import { VOCAB_BY_ID } from '../data/vocabulary';
import { DailySessionState, GameId, VocabWord } from '../types/vocab';
import { DualAudioButtons } from './AudioButton';

interface DailySessionModalProps {
  session: DailySessionState;
  onClose: () => void;
  onMarkWordDone: (kind: 'new' | 'review', wordId: string) => void;
  onLaunchMiniGame: (gameId: GameId) => void;
  onMarkPronunciationDone: () => void;
  onMarkContextDone: (sentence: string) => void;
}

export function DailySessionModal({
  session,
  onClose,
  onMarkWordDone,
  onLaunchMiniGame,
  onMarkPronunciationDone,
  onMarkContextDone,
}: DailySessionModalProps) {
  const [section, setSection] = useState<'new' | 'review' | 'games' | 'pronounce' | 'context'>('new');
  const [contextDraft, setContextDraft] = useState('');
  const [contextFeedback, setContextFeedback] = useState('');

  const newWords = session.newWordIds.map((id) => VOCAB_BY_ID[id]).filter((w): w is VocabWord => Boolean(w));
  const reviewWords = session.reviewWordIds.map((id) => VOCAB_BY_ID[id]).filter((w): w is VocabWord => Boolean(w));
  const focusWord = newWords[0] || reviewWords[0];

  const handleContextSubmit = () => {
    if (!focusWord) return;
    const text = contextDraft.trim();
    const ok = text.split(/\s+/).length >= 5 && text.toLowerCase().includes(focusWord.word.toLowerCase());
    if (!ok) {
      setContextFeedback(`Write at least 5 words and include "${focusWord.word}".`);
      return;
    }
    setContextFeedback('Contextual sentence verified! Daily challenge updated.');
    onMarkContextDone(text);
  };

  const tabs = [
    { id: 'new' as const, label: `New (${session.newDoneIds.length}/${session.newWordIds.length})` },
    { id: 'review' as const, label: `Review (${session.reviewDoneIds.length}/${session.reviewWordIds.length})` },
    { id: 'games' as const, label: `Games (${session.miniGamesDone.length}/${session.miniGamesTarget.length})` },
    { id: 'pronounce' as const, label: `Audio ${session.pronunciationDone ? '✓' : ''}` },
    { id: 'context' as const, label: `Context ${session.contextDone ? '✓' : ''}` },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="arena-card-elevated flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Daily Challenge · {session.dateKey}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {session.completed ? 'Daily Ritual Complete!' : 'Today’s Mastery Checklist'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/12 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close daily session"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-black/20 px-5 py-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                section === t.id ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {(section === 'new' || section === 'review') && (
            <div className="space-y-2.5">
              {(section === 'new' ? newWords : reviewWords).map((w) => {
                const done = (section === 'new' ? session.newDoneIds : session.reviewDoneIds).includes(w.id);
                return (
                  <div
                    key={w.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      done ? 'border-emerald-400/35 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base font-bold text-white">
                        {w.word} <span className="font-mono text-xs font-normal text-slate-400">{w.ipa}</span>
                      </p>
                      <p className="text-xs text-cyan-200">{w.uzbek}</p>
                      <p className="text-xs text-slate-400">{w.definition}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DualAudioButtons text={w.word} compact />
                      <button
                        type="button"
                        disabled={done}
                        onClick={() => onMarkWordDone(section, w.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          done
                            ? 'bg-emerald-500/20 text-emerald-200 cursor-default'
                            : 'bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30 cursor-pointer'
                        }`}
                      >
                        {done ? 'Learned ✓' : 'Mark Done'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {section === 'games' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-300">
                Complete these 3 selected mini-games to earn your daily bonus XP.
              </p>
              {session.miniGamesTarget.map((gid) => {
                const g = GAME_BY_ID[gid];
                const done = session.miniGamesDone.includes(gid);
                return (
                  <div
                    key={gid}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                      done ? 'border-emerald-400/35 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Gamepad2 className={`h-5 w-5 ${done ? 'text-emerald-300' : 'text-cyan-300'}`} />
                      <div>
                        <p className="font-display font-bold text-white">{g.title}</p>
                        <p className="text-xs text-slate-400">{g.shortDesc}</p>
                      </div>
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-4 w-4" /> Completed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchMiniGame(gid);
                        }}
                        className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Launch
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {section === 'pronounce' && focusWord && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-black/25 p-6 text-center">
              <Mic className="mx-auto h-8 w-8 text-cyan-300" />
              <h3 className="font-display text-3xl font-bold text-white">{focusWord.word}</h3>
              <p className="font-mono text-base text-cyan-200">{focusWord.ipa}</p>
              <p className="text-sm text-slate-300">{focusWord.uzbek} — {focusWord.definition}</p>
              <div className="flex justify-center pt-1">
                <DualAudioButtons text={focusWord.word} />
              </div>
              <p className="text-xs text-slate-400">
                Listen to both British and American pronunciations, repeat aloud twice, then mark this challenge done.
              </p>
              <button
                type="button"
                disabled={session.pronunciationDone}
                onClick={onMarkPronunciationDone}
                className="arena-gradient-btn rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {session.pronunciationDone ? 'Pronunciation Complete ✓' : 'Complete Pronunciation Step'}
              </button>
            </div>
          )}

          {section === 'context' && focusWord && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-black/25 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Target Word
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-white">{focusWord.word}</p>
                <p className="text-sm text-cyan-200">{focusWord.uzbek}</p>
                <p className="mt-1 text-xs text-slate-300">Model: “{focusWord.example}”</p>
              </div>
              <textarea
                rows={3}
                value={contextDraft}
                onChange={(e) => setContextDraft(e.target.value)}
                disabled={session.contextDone}
                placeholder={`Write your own sentence using "${focusWord.word}" in real-world context...`}
                className="w-full rounded-xl border border-white/15 bg-black/30 p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              {contextFeedback && (
                <p className="text-xs text-cyan-200">{contextFeedback}</p>
              )}
              <button
                type="button"
                disabled={session.contextDone || !contextDraft.trim()}
                onClick={handleContextSubmit}
                className="arena-gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-45 cursor-pointer"
              >
                {session.contextDone ? 'Context Challenge Complete ✓' : 'Submit Sentence'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
