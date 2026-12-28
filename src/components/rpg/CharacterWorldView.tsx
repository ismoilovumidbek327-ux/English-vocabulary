import { Book, Check, Lock, Monitor, Sparkles, Armchair, Trees, Home } from 'lucide-react';
import { computeRpgLevel, SHOP_ITEMS } from '../../data/rpgCatalog';
import { CharacterConfig, RpgState } from '../../types/rpg';

interface CharacterWorldViewProps {
  state: RpgState;
  onUpdateCharacter: (patch: Partial<CharacterConfig>) => void;
  onSelectWorld: (world: 'studio' | 'garden' | 'skyline') => void;
  onGoShop: () => void;
}

export function CharacterAvatar({ character, size = 210 }: { character: CharacterConfig; size?: number }) {
  const outfitColor =
    character.outfitId === 'legendary'
      ? '#F59E0B'
      : character.outfitId === 'premium'
      ? '#2563EB'
      : character.outfitId === 'tshirt'
      ? '#14B8A6'
      : '#334155';

  const outfitTrim =
    character.outfitId === 'legendary'
      ? '#FEF3C7'
      : character.outfitId === 'premium'
      ? '#7DD3FC'
      : '#94A3B8';

  const hasSneakers = character.shoesId === 'sneakers';
  const hasVisor = character.accessoryId === 'visor';
  const hasAura = character.specialSkinId === 'cyber';

  return (
    <svg
      viewBox="0 0 180 240"
      width={size}
      height={(size * 240) / 180}
      aria-label={character.name}
      className="drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
    >
      {/* Special Skin Aura */}
      {hasAura && (
        <ellipse
          cx="90"
          cy="128"
          rx="62"
          ry="92"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeDasharray="6 6"
          opacity="0.7"
        />
      )}

      {/* Ground shadow */}
      <ellipse cx="90" cy="224" rx="44" ry="8" fill="rgba(0,0,0,0.45)" />

      {/* Legs */}
      <rect x="65" y="156" width="20" height="52" rx="8" fill="#1E293B" />
      <rect x="95" y="156" width="20" height="52" rx="8" fill="#1E293B" />

      {/* Shoes */}
      <rect
        x="59"
        y="204"
        width="28"
        height="14"
        rx="6"
        fill={hasSneakers ? '#38BDF8' : '#0F172A'}
        stroke={hasSneakers ? '#E0F2FE' : '#475569'}
        strokeWidth="1.5"
      />
      <rect
        x="93"
        y="204"
        width="28"
        height="14"
        rx="6"
        fill={hasSneakers ? '#38BDF8' : '#0F172A'}
        stroke={hasSneakers ? '#E0F2FE' : '#475569'}
        strokeWidth="1.5"
      />

      {/* Torso / Outfit */}
      <path
        d="M52 104 Q90 92 128 104 L132 162 Q90 170 48 162 Z"
        fill={outfitColor}
        stroke={outfitTrim}
        strokeWidth="2"
      />
      {/* Jacket detail */}
      <line x1="90" y1="100" x2="90" y2="165" stroke={outfitTrim} strokeWidth="2" opacity="0.6" />
      {character.outfitId === 'legendary' && (
        <polygon points="90,115 96,127 90,139 84,127" fill="#FEF3C7" />
      )}

      {/* Arms */}
      <rect x="33" y="106" width="18" height="48" rx="9" fill={outfitColor} stroke={outfitTrim} strokeWidth="1.2" />
      <rect x="129" y="106" width="18" height="48" rx="9" fill={outfitColor} stroke={outfitTrim} strokeWidth="1.2" />
      <circle cx="42" cy="156" r="8" fill={character.skinTone} />
      <circle cx="138" cy="156" r="8" fill={character.skinTone} />

      {/* Neck & Head */}
      <rect x="81" y="88" width="18" height="16" rx="6" fill={character.skinTone} />
      <circle cx="90" cy="64" r="30" fill={character.skinTone} />

      {/* Eyes & Smile */}
      <circle cx="79" cy="64" r="3.4" fill="#0F172A" />
      <circle cx="101" cy="64" r="3.4" fill="#0F172A" />
      <circle cx="80" cy="63" r="1.1" fill="#FFFFFF" />
      <circle cx="102" cy="63" r="1.1" fill="#FFFFFF" />
      <path d="M81 77 Q90 83 99 77" fill="none" stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round" />

      {/* Hair Styles */}
      {character.hairStyle === 'modern' && (
        <path
          d="M59 58 Q62 28 92 30 Q120 30 122 58 Q112 44 90 46 Q68 44 59 58 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'spiky' && (
        <path
          d="M58 60 L64 34 L77 42 L90 22 L103 42 L117 34 L122 60 Q95 42 58 60 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'long' && (
        <path
          d="M58 60 Q58 26 90 26 Q122 26 122 60 L126 94 L112 90 L114 54 Q90 44 66 54 L68 90 L54 94 Z"
          fill={character.hairColor}
        />
      )}
      {character.hairStyle === 'fade' && (
        <path
          d="M62 52 Q66 31 90 31 Q114 31 118 52 Q92 40 62 52 Z"
          fill={character.hairColor}
        />
      )}

      {/* Tactical Visor Accessory */}
      {hasVisor && (
        <g>
          <rect
            x="66"
            y="57"
            width="48"
            height="14"
            rx="5"
            fill="rgba(56,189,248,0.45)"
            stroke="#7DD3FC"
            strokeWidth="2"
          />
          <line x1="72" y1="62" x2="88" y2="62" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}

const WORLD_IMAGES: Record<'studio' | 'garden' | 'skyline', { src: string; title: string; lockItem?: string }> = {
  studio: {
    src: '/src/assets/images/rpg_room_studio_1798467029361.jpg',
    title: 'Study Studio',
  },
  garden: {
    src: '/src/assets/images/rpg_garden_courtyard_1798467028955.jpg',
    title: 'Garden Courtyard',
    lockItem: 'garden',
  },
  skyline: {
    src: '/src/assets/images/rpg_world_hero_1798467028997.jpg',
    title: 'Skyline Sanctuary',
    lockItem: 'new-world',
  },
};

export function CharacterWorldView({
  state,
  onUpdateCharacter,
  onSelectWorld,
  onGoShop,
}: CharacterWorldViewProps) {
  const levelInfo = computeRpgLevel(state.totalXpEarned);
  const world = WORLD_IMAGES[state.activeWorld];
  const homeItems = SHOP_ITEMS.filter((i) => i.category === 'home');

  const hairColors = ['#1E293B', '#451A03', '#B45309', '#64748B', '#2563EB'];
  const skinTones = ['#F1C9AC', '#E8BFA2', '#D4A07A', '#B57B53', '#8D5836'];

  const homeIcon = (id: string) => {
    if (id === 'bookshelf') return Book;
    if (id === 'gaming-chair') return Armchair;
    if (id === 'computer-setup') return Monitor;
    if (id === 'garden') return Trees;
    return Home;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-sky-300">
            Level {levelInfo.level} · {levelInfo.title} · Spendable: {state.xpBalance.toLocaleString()} XP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">My Virtual Character &amp; World</h1>
        </div>

        <button
          type="button"
          onClick={onGoShop}
          className="arena-gradient-btn rounded-xl px-5 py-2.5 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
        >
          Open XP Shop
        </button>
      </div>

      {/* Main Living World Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-slate-950">
        <img
          src={world.src}
          alt={world.title}
          referrerPolicy="no-referrer"
          className="h-[340px] w-full object-cover opacity-75 sm:h-[400px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050A17]/90 via-[#050A17]/30 to-transparent" />

        {/* Live Character inside the World */}
        <div className="absolute inset-x-0 bottom-4 flex flex-col items-center justify-end sm:flex-row sm:items-end sm:justify-between sm:px-10">
          <div className="flex flex-col items-center sm:flex-row sm:items-end sm:gap-6">
            <CharacterAvatar character={state.character} size={185} />
            <div className="mb-3 text-center sm:text-left">
              <p className="font-display text-2xl font-bold text-white">{state.character.name}</p>
              <p className="text-xs text-sky-300">
                Level {levelInfo.level} {levelInfo.title} · {world.title}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Outfit: {state.character.outfitId} · Shoes: {state.character.shoesId === 'sneakers' ? 'Sneakers' : 'Default'}
                {state.character.accessoryId !== 'none' ? ' · Tactical Visor' : ''}
              </p>
            </div>
          </div>

          {/* World switcher */}
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:mt-0">
            {(['studio', 'garden', 'skyline'] as const).map((key) => {
              const info = WORLD_IMAGES[key];
              const unlocked = !info.lockItem || state.ownedItems.includes(info.lockItem);
              const active = state.activeWorld === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectWorld(key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                    active
                      ? 'border-sky-400 bg-sky-500/25 text-white'
                      : unlocked
                      ? 'border-white/20 bg-black/50 text-slate-200 hover:bg-white/15 cursor-pointer'
                      : 'border-white/10 bg-black/40 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {!unlocked && <Lock className="h-3 w-3" />}
                  {info.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Customization & Home Inventory Split */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance Editor */}
        <div className="arena-card rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-white">Customize Character</h2>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Character Name</label>
            <input
              type="text"
              value={state.character.name}
              onChange={(e) => onUpdateCharacter({ name: e.target.value.slice(0, 24) })}
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs text-slate-400 mb-2">Hair Style</p>
            <div className="grid grid-cols-4 gap-2">
              {['modern', 'spiky', 'long', 'fade'].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onUpdateCharacter({ hairStyle: h })}
                  className={`rounded-lg border py-2 text-xs font-medium capitalize cursor-pointer ${
                    state.character.hairStyle === h
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/12 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <div>
              <p className="text-xs text-slate-400 mb-2">Hair Color</p>
              <div className="flex gap-2">
                {hairColors.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onUpdateCharacter({ hairColor: col })}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                      state.character.hairColor === col ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={col}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-2">Skin Tone</p>
              <div className="flex gap-2">
                {skinTones.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => onUpdateCharacter({ skinTone: tone })}
                    className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                      state.character.skinTone === tone ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: tone }}
                    aria-label={tone}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Equip owned outfits */}
          <div className="border-t border-white/10 pt-4">
            <p className="text-xs text-slate-400 mb-2">Owned Gear &amp; Skins</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onUpdateCharacter({ outfitId: 'default' })}
                className={`rounded-lg border px-3 py-1.5 text-xs cursor-pointer ${
                  state.character.outfitId === 'default' ? 'border-sky-400 text-white' : 'border-white/12 text-slate-300'
                }`}
              >
                Default Suit
              </button>
              {SHOP_ITEMS.filter((i) => i.slot && i.slot !== 'world' && state.ownedItems.includes(i.id)).map((item) => {
                const isEq =
                  (item.slot === 'outfit' && state.character.outfitId === item.visualKey) ||
                  (item.slot === 'shoes' && state.character.shoesId === item.visualKey) ||
                  (item.slot === 'accessory' && state.character.accessoryId === item.visualKey) ||
                  (item.slot === 'skin' && state.character.specialSkinId === item.visualKey);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.slot === 'outfit') onUpdateCharacter({ outfitId: item.visualKey });
                      if (item.slot === 'shoes') onUpdateCharacter({ shoesId: item.visualKey });
                      if (item.slot === 'accessory') onUpdateCharacter({ accessoryId: isEq ? 'none' : item.visualKey });
                      if (item.slot === 'skin') onUpdateCharacter({ specialSkinId: isEq ? 'none' : item.visualKey });
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      isEq ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-white/15 text-slate-200'
                    }`}
                  >
                    {isEq && <Check className="h-3.5 w-3.5" />}
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Home & Furniture Progress */}
        <div className="arena-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-white">Home &amp; Room Items</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {homeItems.filter((h) => state.ownedItems.includes(h.id)).length}/{homeItems.length} owned
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {homeItems.map((item) => {
              const owned = state.ownedItems.includes(item.id);
              const Icon = homeIcon(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                    owned ? 'border-emerald-400/35 bg-emerald-500/[0.07]' : 'border-white/10 bg-black/20 opacity-70'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      owned ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400">{owned ? 'Placed in world' : `${item.priceXp} XP in Shop`}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {state.mysteryRewards.length > 0 && (
            <div className="border-t border-white/10 pt-3">
              <p className="text-xs font-medium text-amber-300 inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                Mystery Box Rewards: {state.mysteryRewards.slice(0, 3).join(' · ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
