import { useState } from 'react';
import { Check, Gift, Home, ShoppingBag, Sparkles, User, Zap } from 'lucide-react';
import { SHOP_ITEMS } from '../../data/rpgCatalog';
import { RpgState, ShopCategory } from '../../types/rpg';

interface XpShopViewProps {
  state: RpgState;
  onBuy: (itemId: string) => { ok: boolean; messageUz: string };
}

export function XpShopView({ state, onBuy }: XpShopViewProps) {
  const [cat, setCat] = useState<ShopCategory>('character');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const items = SHOP_ITEMS.filter((i) => i.category === cat);
  const boosterActive = Date.now() < state.doubleXpUntil;
  const boosterMinsLeft = Math.max(0, Math.ceil((state.doubleXpUntil - Date.now()) / 60000));

  const tabs: Array<{ id: ShopCategory; label: string; icon: typeof User }> = [
    { id: 'character', label: 'Character Shop', icon: User },
    { id: 'home', label: 'Home Shop', icon: Home },
    { id: 'special', label: 'Special Shop', icon: Gift },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-amber-300">XP Rewards Store</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">XP Shop</h1>
          <p className="mt-1 text-sm text-slate-300">
            O‘qib to‘plagan XP laringizni kiyim, uy mebellari, 2x Booster va yangi dunyolarga sarflang.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-5 py-3 text-right tabular-nums">
          <p className="text-[11px] text-amber-200">XP Balance</p>
          <p className="font-display text-2xl font-bold text-white inline-flex items-center gap-1.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            {state.xpBalance.toLocaleString()} XP
          </p>
          {boosterActive && (
            <p className="text-[11px] text-emerald-300 inline-flex items-center gap-1 mt-0.5">
              <Zap className="h-3 w-3" />
              2x XP active ({boosterMinsLeft}m left)
            </p>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.ok
              ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/12 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Shop Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = cat === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCat(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                active ? 'bg-white/14 text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Items Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const isConsumable = item.id === 'double-xp' || item.id === 'mystery-box';
          const owned = !isConsumable && state.ownedItems.includes(item.id);
          const canAfford = state.xpBalance >= item.priceXp;
          return (
            <div key={item.id} className="arena-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.06] text-sky-300">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <span className="font-display text-sm font-bold text-amber-300 tabular-nums">
                    {item.priceXp.toLocaleString()} XP
                  </span>
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-white">{item.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.uzDesc}</p>
              </div>

              <button
                type="button"
                disabled={owned}
                onClick={() => {
                  const res = onBuy(item.id);
                  setFeedback({ ok: res.ok, text: res.messageUz });
                }}
                className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition ${
                  owned
                    ? 'border border-emerald-400/35 bg-emerald-500/12 text-emerald-200 cursor-default'
                    : canAfford
                    ? 'arena-gradient-btn text-white cursor-pointer'
                    : 'border border-white/12 bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] cursor-pointer'
                }`}
              >
                {owned ? (
                  <>
                    <Check className="h-4 w-4" />
                    Owned &amp; Equipped
                  </>
                ) : isConsumable ? (
                  `Activate (${item.priceXp} XP)`
                ) : (
                  `Buy for ${item.priceXp} XP`
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
