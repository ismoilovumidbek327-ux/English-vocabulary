import { WordProgress } from '../types/vocab';

/**
 * Spaced repetition intervals aligned with mastery schedule:
 * 10 minutes -> 1 day -> 3 days -> 7 days -> 14 days -> 30 days
 */
export const SRS_INTERVAL_STEPS_DAYS = [0, 1, 3, 7, 14, 30];

export type ReviewMode = 'recognition' | 'recall';
export type ReviewRating = 'again' | 'hard' | 'good' | 'easy' | 'mastered';

export function createInitialProgress(wordId: string): WordProgress {
  return {
    wordId,
    status: 'new',
    recognitionCorrect: 0,
    recognitionWrong: 0,
    recallCorrect: 0,
    recallWrong: 0,
    ease: 2.5,
    intervalDays: 0,
    intervalMinutes: 0,
    reps: 0,
    nextReviewAt: 0,
    lastReviewedAt: 0,
  };
}

export function applySrsReview(
  existing: WordProgress | undefined,
  wordId: string,
  rating: ReviewRating,
  mode: ReviewMode,
  now = Date.now(),
): WordProgress {
  const base = existing ? { ...existing } : createInitialProgress(wordId);
  base.lastReviewedAt = now;

  const isCorrect = rating !== 'again';
  if (mode === 'recognition') {
    if (isCorrect) base.recognitionCorrect += 1;
    else base.recognitionWrong += 1;
  } else {
    if (isCorrect) base.recallCorrect += 1;
    else base.recallWrong += 1;
  }

  if (rating === 'again') {
    base.reps = 0;
    base.intervalDays = 0;
    base.intervalMinutes = 10;
    base.ease = Math.max(1.3, base.ease - 0.2);
    base.nextReviewAt = now + 10 * 60 * 1000;
    base.status = 'learning';
    return base;
  }

  if (rating === 'mastered') {
    base.reps = Math.max(base.reps + 1, 5);
    base.intervalDays = 30;
    base.intervalMinutes = 0;
    base.ease = Math.min(3.0, base.ease + 0.15);
    base.nextReviewAt = now + 30 * 24 * 60 * 60 * 1000;
    base.status = 'mastered';
    return base;
  }

  if (rating === 'hard') {
    base.reps = Math.max(1, base.reps);
    const nextDays = base.intervalDays < 1 ? 1 : Math.min(14, Math.ceil(base.intervalDays * 1.2));
    base.intervalDays = nextDays;
    base.intervalMinutes = 0;
    base.ease = Math.max(1.4, base.ease - 0.08);
    base.nextReviewAt = now + nextDays * 24 * 60 * 60 * 1000;
    base.status = 'learning';
    return base;
  }

  if (rating === 'good') {
    base.reps += 1;
    const stepIdx = Math.min(SRS_INTERVAL_STEPS_DAYS.length - 1, base.reps);
    const nextDays = stepIdx === 0 ? 0 : SRS_INTERVAL_STEPS_DAYS[stepIdx];
    base.intervalDays = nextDays;
    base.intervalMinutes = nextDays === 0 ? 10 : 0;
    base.nextReviewAt =
      nextDays === 0 ? now + 10 * 60 * 1000 : now + nextDays * 24 * 60 * 60 * 1000;
    base.status = nextDays >= 14 ? 'mastered' : 'learning';
    return base;
  }

  // easy
  base.reps += 2;
  const stepIdx = Math.min(SRS_INTERVAL_STEPS_DAYS.length - 1, base.reps);
  const nextDays = SRS_INTERVAL_STEPS_DAYS[Math.max(2, stepIdx)];
  base.intervalDays = nextDays;
  base.intervalMinutes = 0;
  base.ease = Math.min(3.0, base.ease + 0.12);
  base.nextReviewAt = now + nextDays * 24 * 60 * 60 * 1000;
  base.status = nextDays >= 14 ? 'mastered' : 'learning';
  return base;
}

export function formatIntervalLabel(p?: WordProgress): string {
  if (!p || p.status === 'new') return 'New word';
  if (p.intervalMinutes > 0) return `In ${p.intervalMinutes}m`;
  if (p.intervalDays >= 30) return 'In 30d';
  if (p.intervalDays > 0) return `In ${p.intervalDays}d`;
  return 'Due now';
}

export function isDueForReview(p: WordProgress | undefined, now = Date.now()): boolean {
  if (!p || p.status === 'new') return false;
  return p.nextReviewAt > 0 && p.nextReviewAt <= now;
}
