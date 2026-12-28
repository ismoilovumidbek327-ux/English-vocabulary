import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { exportBackupJSON, triggerFileDownload } from '../lib/storage';
import { UserState } from '../types/vocab';

interface ProfileBackupModalProps {
  state: UserState;
  onClose: () => void;
  onSaveProfile: (name: string, dailyGoal: number) => void;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetAll: () => void;
}

export function ProfileBackupModal({
  state,
  onClose,
  onSaveProfile,
  onImportBackup,
  onResetAll,
}: ProfileBackupModalProps) {
  const [name, setName] = useState(state.profileName);
  const [goal, setGoal] = useState(state.dailyGoalWords);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(name.trim() || 'Scholar', Math.max(5, Math.min(100, goal)));
    setMessage('Profile saved locally in this browser.');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackup(String(reader.result || ''));
      setMessage(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="arena-card-elevated w-full max-w-md rounded-3xl p-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-display text-xl font-bold text-white">Profile &amp; Local Backup</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close profile dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Daily Word Goal ({goal} words/day)
            </label>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={goal}
              onChange={(e) => setGoal(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
          <button
            type="submit"
            className="arena-gradient-btn w-full rounded-xl py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Save Preferences
          </button>
        </form>

        <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Progress Backup (Saved on This Device)
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  exportBackupJSON(state),
                  'lexicon-arena-backup.json',
                  'application/json',
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/25 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/12 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Local Progress
            </button>
          ) : (
            <div className="mt-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-center">
              <p className="text-xs text-rose-200">Are you sure? This clears XP, streaks, saved words, and notes.</p>
              <div className="mt-2 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                    setMessage('Progress reset to a fresh scholar profile.');
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {message && (
          <p className="mt-4 text-center text-xs text-cyan-200">{message}</p>
        )}
      </div>
    </div>
  );
}
