import { useEffect, useState } from 'react';
import { Award, Sparkles, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/games';

interface XpBurstProps {
  amount: number;
  triggerKey: number;
}

export function XpBurst({ amount, triggerKey }: XpBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!triggerKey || amount <= 0) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 900);
    return () => window.clearTimeout(t);
  }, [triggerKey, amount]);

  if (!visible) return null;

  return (
    <div
      key={triggerKey}
      className="pointer-events-none fixed right-8 top-24 z-50 animate-[float-up-fade_0.9s_ease-out_forwards] font-display text-xl font-bold text-cyan-300 drop-shadow-[0_4px_16px_rgba(34,211,238,0.45)] tabular-nums"
    >
      +{amount} XP
    </div>
  );
}

interface ConfettiOverlayProps {
  active: boolean;
  onDone: () => void;
}

const CONFETTI_COLORS = ['#38BDF8', '#818CF8', '#22D3EE', '#A78BFA', '#34D399', '#FBBF24'];

export function ConfettiOverlay({ active, onDone }: ConfettiOverlayProps) {
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(onDone, 1800);
    return () => window.clearTimeout(t);
  }, [active, onDone]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {Array.from({ length: 28 }).map((_, i) => {
        const left = (i * 3.6 + (i % 3) * 1.4) % 100;
        const delay = (i % 7) * 0.06;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        return (
          <span
            key={i}
            style={{
              left: `${left}%`,
              top: '-16px',
              backgroundColor: color,
              animationDelay: `${delay}s`,
            }}
            className="absolute h-2.5 w-1.5 rounded-sm animate-[confetti-fall_1.5s_ease-in_forwards]"
          />
        );
      })}
    </div>
  );
}

interface ToastQueueProps {
  toasts: Array<{ id: string; title: string; subtitle: string; type: 'achievement' | 'level' }>;
  onDismiss: (id: string) => void;
}

export function CelebrationToasts({ toasts, onDismiss }: ToastQueueProps) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex w-full max-w-xs flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="arena-card-elevated flex items-start gap-3 rounded-xl p-3.5 animate-[pop-in_0.25s_ease-out]"
        >
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              t.type === 'level'
                ? 'bg-gradient-to-br from-blue-500 to-purple-500 text-white'
                : 'bg-cyan-500/20 text-cyan-300'
            }`}
          >
            {t.type === 'level' ? <Sparkles className="h-4.5 w-4.5" /> : <Award className="h-4.5 w-4.5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold text-white">{t.title}</p>
            <p className="text-xs text-slate-300">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 transition hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function getAchievementLabel(id: string): { title: string; subtitle: string } {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return { title: 'Achievement Unlocked', subtitle: '+XP Bonus earned' };
  return { title: def.title, subtitle: `${def.description} (+${def.xpBonus} XP)` };
}
