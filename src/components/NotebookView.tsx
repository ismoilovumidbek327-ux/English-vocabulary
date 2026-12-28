import { useMemo, useRef, useState } from 'react';
import {
  Download,
  FolderPlus,
  Gamepad2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { VOCAB_BY_ID } from '../data/vocabulary';
import {
  exportBackupJSON,
  exportNotebookAsCSV,
  exportNotebookAsTXT,
  triggerFileDownload,
} from '../lib/storage';
import { CEFRLevel, UserState, VocabWord } from '../types/vocab';
import { DualAudioButtons } from './AudioButton';

interface NotebookViewProps {
  state: UserState;
  onToggleSave: (wordId: string) => void;
  onUpdateNote: (wordId: string, note: string) => void;
  onCreateCollection: (name: string, description: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onToggleWordInCollection: (collectionId: string, wordId: string) => void;
  onPracticeSavedWords: (wordIds: string[]) => void;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
}

export function NotebookView({
  state,
  onToggleSave,
  onUpdateNote,
  onCreateCollection,
  onDeleteCollection,
  onToggleWordInCollection,
  onPracticeSavedWords,
  onImportBackup,
}: NotebookViewProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | 'ALL'>('ALL');
  const [activeCollectionId, setActiveCollectionId] = useState<string>('ALL');
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const savedWords = useMemo<VocabWord[]>(() => {
    const baseIds =
      activeCollectionId === 'ALL'
        ? state.savedWordIds
        : state.collections.find((c) => c.id === activeCollectionId)?.wordIds || [];
    const q = search.trim().toLowerCase();
    return baseIds
      .map((id) => VOCAB_BY_ID[id])
      .filter((w): w is VocabWord => Boolean(w))
      .filter((w) => {
        if (levelFilter !== 'ALL' && w.level !== levelFilter) return false;
        if (q) {
          const hay = `${w.word} ${w.uzbek} ${w.definition} ${state.personalNotes[w.id] || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [activeCollectionId, state.savedWordIds, state.collections, state.personalNotes, search, levelFilter]);

  const handleAddCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    onCreateCollection(newColName, newColDesc);
    setNewColName('');
    setNewColDesc('');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackup(String(reader.result || ''));
      setStatusMsg(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            Personal Vocabulary Notebook
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Saved Words &amp; Collections</h1>
          <p className="mt-1 text-sm text-slate-300">
            Organize custom word lists, add your own Uzbek or English notes, and export backups anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={savedWords.length < 4}
            onClick={() => onPracticeSavedWords(savedWords.map((w) => w.id))}
            className="arena-gradient-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
          >
            <Gamepad2 className="h-4 w-4" />
            Practice Saved
          </button>
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportNotebookAsCSV(savedWords, state.personalNotes),
                'lexicon-arena-notebook.csv',
                'text/csv;charset=utf-8',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportNotebookAsTXT(savedWords, state.personalNotes),
                'lexicon-arena-notebook.txt',
                'text/plain;charset=utf-8',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            TXT
          </button>
          <button
            type="button"
            onClick={() =>
              triggerFileDownload(
                exportBackupJSON(state),
                'lexicon-arena-backup.json',
                'application/json',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input ref={fileRef} type="file" accept=".json" onChange={handleFileImport} className="hidden" />
        </div>
      </div>

      {statusMsg && (
        <div className="arena-card flex items-center justify-between rounded-xl border border-cyan-400/40 px-4 py-2.5 text-sm text-cyan-200">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="text-xs text-slate-300 hover:text-white cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Collections sidebar */}
        <div className="space-y-4">
          <div className="arena-card rounded-2xl p-4 space-y-2">
            <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Collections
            </p>
            <button
              type="button"
              onClick={() => setActiveCollectionId('ALL')}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition cursor-pointer ${
                activeCollectionId === 'ALL'
                  ? 'bg-white/14 text-white font-semibold'
                  : 'text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <span>All Saved Words</span>
              <span className="text-xs text-slate-400 tabular-nums">{state.savedWordIds.length}</span>
            </button>
            {state.collections.map((col) => (
              <div key={col.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveCollectionId(col.id)}
                  className={`flex flex-1 items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition cursor-pointer ${
                    activeCollectionId === col.id
                      ? 'bg-white/14 text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate">{col.name}</span>
                  <span className="text-xs text-slate-400 tabular-nums">{col.wordIds.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeCollectionId === col.id) setActiveCollectionId('ALL');
                    onDeleteCollection(col.id);
                  }}
                  className="p-1.5 text-slate-500 transition hover:text-rose-300 cursor-pointer"
                  title="Delete collection"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCollection} className="arena-card rounded-2xl p-4 space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <FolderPlus className="h-3.5 w-3.5" />
              New Collection
            </p>
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g. IELTS Essay Verbs"
              className="w-full rounded-lg border border-white/12 bg-black/25 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <input
              type="text"
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              placeholder="Short note (optional)"
              className="w-full rounded-lg border border-white/12 bg-black/25 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newColName.trim()}
              className="w-full rounded-lg border border-cyan-400/40 bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40 cursor-pointer"
            >
              Create Collection
            </button>
          </form>
        </div>

        {/* Saved words list */}
        <div className="space-y-4 lg:col-span-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved words or personal notes..."
                className="w-full rounded-xl border border-white/12 bg-black/25 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as CEFRLevel | 'ALL')}
              className="rounded-xl border border-white/12 bg-slate-900/90 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="ALL">All Levels</option>
              <option value="C1">C1</option>
              <option value="C2">C2</option>
            </select>
          </div>

          {savedWords.length === 0 ? (
            <div className="arena-card rounded-2xl p-10 text-center text-sm text-slate-400">
              No saved words in this view yet. Open the Learn deck to save challenging C1/C2 words here.
            </div>
          ) : (
            <div className="space-y-3">
              {savedWords.map((w) => (
                <div key={w.id} className="arena-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="font-display text-xl font-bold text-white">{w.word}</h3>
                        <span className="font-mono text-xs text-cyan-200/85">{w.ipa}</span>
                        <span className="text-xs text-slate-400">
                          {w.level} · {w.partOfSpeech} · {w.category}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-200">{w.definition}</p>
                      <p className="mt-1 text-sm text-cyan-200">
                        {w.uzbek} — <span className="text-slate-300">{w.uzbekExplanation}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <DualAudioButtons text={w.word} compact />
                      <button
                        type="button"
                        onClick={() => onToggleSave(w.id)}
                        className="rounded-lg border border-white/12 p-1.5 text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300 cursor-pointer"
                        title="Remove from saved words"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Personal note editor */}
                  <div className="grid gap-3 border-t border-white/8 pt-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Personal Note
                      </label>
                      <input
                        type="text"
                        value={state.personalNotes[w.id] || ''}
                        onChange={(e) => onUpdateNote(w.id, e.target.value)}
                        placeholder="Add mnemonic, essay tip, or personal sentence..."
                        className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    {state.collections.length > 0 && (
                      <div>
                        <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-slate-400">
                          Assign Collections
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {state.collections.map((c) => {
                            const inCol = c.wordIds.includes(w.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onToggleWordInCollection(c.id, w.id)}
                                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                                  inCol
                                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                                    : 'border-white/12 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {inCol ? '✓ ' : '+ '}
                                {c.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
