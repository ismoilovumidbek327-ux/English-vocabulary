import { Volume2 } from 'lucide-react';
import { AccentPreference } from '../types/vocab';
import { speakText } from '../lib/audio';

interface AudioButtonProps {
  text: string;
  accent: AccentPreference;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function AudioButton({ text, accent, label, compact = false, className = '' }: AudioButtonProps) {
  const handlePlay = () => {
    speakText(text, accent);
  };

  return (
    <button
      type="button"
      onClick={handlePlay}
      title={`Listen (${accent === 'en-GB' ? 'British English' : 'American English'})`}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] text-slate-100 transition hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-200 cursor-pointer whitespace-nowrap shrink-0 ${
        compact ? 'px-2.5 py-1 text-xs font-medium' : 'px-3 py-1.5 text-sm font-medium'
      } ${className}`}
    >
      <Volume2 className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      <span>{label || (accent === 'en-GB' ? 'UK' : 'US')}</span>
    </button>
  );
}

interface DualAudioButtonsProps {
  text: string;
  compact?: boolean;
}

export function DualAudioButtons({ text, compact = false }: DualAudioButtonsProps) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <AudioButton text={text} accent="en-GB" label="UK" compact={compact} />
      <AudioButton text={text} accent="en-US" label="US" compact={compact} />
    </div>
  );
}
