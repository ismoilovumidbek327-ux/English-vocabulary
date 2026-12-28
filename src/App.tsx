import { useCallback, useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CelebrationToasts, ConfettiOverlay, XpBurst } from './components/CelebrationEffects';
import { AiTeacherView } from './components/rpg/AiTeacherView';
import { CharacterWorldView } from './components/rpg/CharacterWorldView';
import { DailyVocabView } from './components/rpg/DailyVocabView';
import { LeaderboardView } from './components/rpg/LeaderboardView';
import { PronunciationArenaView } from './components/rpg/PronunciationArenaView';
import { RevisionView } from './components/rpg/RevisionView';
import { RpgDashboardView } from './components/rpg/RpgDashboardView';
import { RpgGamesHub } from './components/rpg/RpgGamesHub';
import { SentenceChallengeView } from './components/rpg/SentenceChallengeView';
import { XpShopView } from './components/rpg/XpShopView';
import { computeRpgLevel, RPG_ACHIEVEMENTS } from './data/rpgCatalog';
import { preloadVoices } from './lib/audio';
import {
  addXpFair,
  loadRpgState,
  purchaseShopItem,
  recordDailyGameResult,
  recordMasteryStage,
  recordPronunciationResult,
  recordSentenceResult,
  saveRpgState,
} from './lib/rpgRepository';
import { MasteryStage, PronunciationRecord, RpgGameId, RpgState, RpgTab, SentenceRecord } from './types/rpg';

const PRIMARY_NAV: Array<{ id: RpgTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'daily', label: 'Daily' },
  { id: 'games', label: 'Games' },
  { id: 'world', label: 'World' },
  { id: 'shop', label: 'Shop' },
];

const ARENA_TOOLS: Array<{ id: RpgTab; label: string }> = [
  { id: 'revision', label: 'Revision' },
  { id: 'pronunciation', label: 'Pronunciation' },
  { id: 'sentences', label: 'Sentences' },
  { id: 'teacher', label: 'AI Teacher' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

export default function App() {
  const [state, setState] = useState<RpgState>(() => loadRpgState());
  const [activeTab, setActiveTab] = useState<RpgTab>('dashboard');
  const [focusWordId, setFocusWordId] = useState<string | null>(null);
  const [teacherWord, setTeacherWord] = useState<string | null>(null);

  const [xpPop, setXpPop] = useState({ amount: 0, key: 0 });
  const [confetti, setConfetti] = useState(false);
  const [toasts, setToasts] = useState<
    Array<{ id: string; title: string; subtitle: string; type: 'achievement' | 'level' }>
  >([]);

  const levelInfo = useMemo(() => computeRpgLevel(state.totalXpEarned), [state.totalXpEarned]);

  useEffect(() => {
    saveRpgState(state);
  }, [state]);

  useEffect(() => {
    preloadVoices();
  }, []);

  const triggerToast = useCallback((newlyUnlocked: string[], xpGained: number) => {
    if (xpGained > 0) setXpPop({ amount: xpGained, key: Date.now() });
    if (newlyUnlocked.length > 0) {
      setConfetti(true);
      setToasts((prev) => [
        ...prev,
        ...newlyUnlocked.map((id) => {
          const def = RPG_ACHIEVEMENTS.find((a) => a.id === id);
          return {
            id: `ach-${id}-${Date.now()}`,
            title: def?.title || 'Achievement Unlocked',
            subtitle: def?.uzDesc || '',
            type: 'achievement' as const,
          };
        }),
      ].slice(-4));
    }
  }, []);

  const navigate = (tab: RpgTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWordStageProven = useCallback(
    (wordId: string, stage: MasteryStage, ok: boolean) => {
      setState((prev) => {
        const res = recordMasteryStage(prev, wordId, stage, ok);
        window.setTimeout(() => triggerToast(res.newlyUnlocked, res.xpGained), 60);
        return res.next;
      });
    },
    [triggerToast],
  );

  const handleGameComplete = useCallback(
    (gameId: RpgGameId, dayNumber: number, score: number, correct: number, wrong: number, baseXp: number) => {
      setState((prev) => {
        const res = recordDailyGameResult(prev, gameId, dayNumber, score, correct, wrong, baseXp);
        if (correct > wrong) setConfetti(true);
        window.setTimeout(() => triggerToast(res.newlyUnlocked, res.xpGained), 120);
        return res.next;
      });
    },
    [triggerToast],
  );

  const handlePronunciationResult = useCallback(
    (rec: PronunciationRecord) => {
      setState((prev) => {
        const res = recordPronunciationResult(prev, rec);
        window.setTimeout(() => triggerToast(res.newlyUnlocked, res.xpGained), 80);
        return res.next;
      });
    },
    [triggerToast],
  );

  const handleSentenceResult = useCallback(
    (rec: SentenceRecord) => {
      setState((prev) => {
        const res = recordSentenceResult(prev, rec);
        if (rec.tier === 'sat') setConfetti(true);
        window.setTimeout(() => triggerToast(res.newlyUnlocked, res.xpGained), 80);
        return res.next;
      });
    },
    [triggerToast],
  );

  const handleClaimDailyReward = () => {
    setState((prev) => {
      if (prev.dailyCounts.dailyRewardClaimed) return prev;
      const updated = addXpFair(
        { ...prev, dailyCounts: { ...prev.dailyCounts, dailyRewardClaimed: true } },
        50,
      );
      window.setTimeout(() => triggerToast([], 50), 50);
      return updated;
    });
  };

  const handleClaimQuest = (claimKey: string, xpReward: number) => {
    setState((prev) => {
      if (prev.claimedQuests[claimKey]) return prev;
      const updated = addXpFair(
        { ...prev, claimedQuests: { ...prev.claimedQuests, [claimKey]: true } },
        xpReward,
      );
      window.setTimeout(() => triggerToast([], xpReward), 50);
      return updated;
    });
  };

  const handleBuyItem = (itemId: string): { ok: boolean; messageUz: string } => {
    let outcome = { ok: false, messageUz: '' };
    setState((prev) => {
      const res = purchaseShopItem(prev, itemId);
      outcome = { ok: res.ok, messageUz: res.messageUz };
      if (res.ok) setConfetti(true);
      return res.next;
    });
    return outcome;
  };

  return (
    <div className="min-h-screen text-slate-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070D1D]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vocabulary World
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'text-white underline decoration-sky-400 underline-offset-8'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => navigate('shop')}
            className="arena-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            Lv. {levelInfo.level} · {state.xpBalance.toLocaleString()} XP
          </button>
        </div>
      </header>

      {/* Secondary Arena Toolbar (below header, keeps Top Bar strictly 3 zones) */}
      <div className="border-b border-white/8 bg-[#050A17]/60">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            {/* Mobile primary links */}
            <div className="flex md:hidden items-center gap-1.5 mr-2 pr-2 border-r border-white/10">
              {PRIMARY_NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    activeTab === item.id ? 'bg-white/14 text-white' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {ARENA_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => navigate(tool.id)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                  activeTab === tool.id
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
                }`}
              >
                {tool.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  accent: prev.accent === 'en-US' ? 'en-GB' : 'en-US',
                }))
              }
              className="rounded-lg border border-white/12 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {state.accent === 'en-US' ? 'US Audio' : 'UK Audio'}
            </button>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              className="rounded-lg border border-white/12 p-1.5 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Toggle sound"
            >
              {state.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1380px] px-4 py-7 sm:px-6 lg:px-8">
        {activeTab === 'dashboard' && (
          <RpgDashboardView
            state={state}
            onNavigate={navigate}
            onClaimDailyReward={handleClaimDailyReward}
            onClaimQuest={handleClaimQuest}
          />
        )}

        {activeTab === 'daily' && (
          <DailyVocabView
            state={state}
            onSelectDay={(d) => setState((prev) => ({ ...prev, currentDay: d }))}
            onUnlockNextDay={(d) =>
              setState((prev) => ({
                ...prev,
                currentDay: d,
                unlockedDays: Array.from(new Set([...prev.unlockedDays, d])),
              }))
            }
            onWordStageProven={handleWordStageProven}
            onAskTeacher={(w) => {
              setTeacherWord(w);
              navigate('teacher');
            }}
            onPracticePronunciation={(id) => {
              setFocusWordId(id);
              navigate('pronunciation');
            }}
            onPracticeSentence={(id) => {
              setFocusWordId(id);
              navigate('sentences');
            }}
          />
        )}

        {activeTab === 'games' && (
          <RpgGamesHub
            state={state}
            onSelectDay={(d) => setState((prev) => ({ ...prev, currentDay: d }))}
            onWordStageProven={handleWordStageProven}
            onGameComplete={handleGameComplete}
          />
        )}

        {activeTab === 'revision' && (
          <RevisionView
            state={state}
            onWordStageProven={handleWordStageProven}
            onCompleteRevision={() =>
              setState((prev) => ({
                ...prev,
                dailyCounts: { ...prev.dailyCounts, revisionDone: true },
              }))
            }
          />
        )}

        {activeTab === 'pronunciation' && (
          <PronunciationArenaView
            state={state}
            initialWordId={focusWordId}
            onRecordResult={handlePronunciationResult}
          />
        )}

        {activeTab === 'sentences' && (
          <SentenceChallengeView
            state={state}
            initialWordId={focusWordId}
            onRecordResult={handleSentenceResult}
          />
        )}

        {activeTab === 'world' && (
          <CharacterWorldView
            state={state}
            onUpdateCharacter={(patch) =>
              setState((prev) => ({ ...prev, character: { ...prev.character, ...patch } }))
            }
            onSelectWorld={(world) => setState((prev) => ({ ...prev, activeWorld: world }))}
            onGoShop={() => navigate('shop')}
          />
        )}

        {activeTab === 'shop' && (
          <XpShopView state={state} onBuy={handleBuyItem} />
        )}

        {activeTab === 'teacher' && (
          <AiTeacherView state={state} initialWord={teacherWord} />
        )}

        {activeTab === 'leaderboard' && <LeaderboardView state={state} />}
      </main>

      <XpBurst amount={xpPop.amount} triggerKey={xpPop.key} />
      <ConfettiOverlay active={confetti} onDone={() => setConfetti(false)} />
      <CelebrationToasts
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
