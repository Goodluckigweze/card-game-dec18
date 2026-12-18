// DEADHAND content forge: every card, boss and omen in the game is generated here,
// and the counts the title screen shouts are read straight from these arrays.
export const SUITS = [
  { id: 'debt',   name: 'Debt',   glyph: '⬢', hue: 42,  motto: 'owed' },
  { id: 'ash',    name: 'Ash',    glyph: '✦', hue: 18,  motto: 'burned' },
  { id: 'tide',   name: 'Tide',   glyph: '≋', hue: 199, motto: 'drowned' },
  { id: 'thorn',  name: 'Thorn',  glyph: '♣', hue: 132, motto: 'pricked' },
  { id: 'glass',  name: 'Glass',  glyph: '◇', hue: 178, motto: 'shattered' },
  { id: 'moth',   name: 'Moth',   glyph: '🦋', hue: 278, motto: 'drawn to flame' },
  { id: 'iron',   name: 'Iron',   glyph: '⚔', hue: 222, motto: 'forged' },
  { id: 'honey',  name: 'Honey',  glyph: '⬣', hue: 36,  motto: 'sweetened' },
  { id: 'grave',  name: 'Grave',  glyph: '☠', hue: 262, motto: 'buried' },
  { id: 'storm',  name: 'Storm',  glyph: '⚡', hue: 52,  motto: 'struck' },
  { id: 'velvet', name: 'Velvet', glyph: '♥', hue: 338, motto: 'seduced' },
  { id: 'mirror', name: 'Mirror', glyph: '◐', hue: 190, motto: 'reflected' },
];
export const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
export const EFFECTS = [
  { id: 'strike',  name: 'Strike',  icon: '⚔', verb: 'Deal',        unit: 'damage' },
  { id: 'guard',   name: 'Guard',   icon: '🛡', verb: 'Gain',        unit: 'guard' },
  { id: 'drain',   name: 'Drain',   icon: '🩸', verb: 'Steal',       unit: 'life' },
  { id: 'venom',   name: 'Venom',   icon: '☣', verb: 'Poison for',  unit: 'per turn' },
  { id: 'insight', name: 'Insight', icon: '👁', verb: 'Draw',        unit: 'cards, deal 2' },
  { id: 'shatter', name: 'Shatter', icon: '💥', verb: 'Pierce for',  unit: 'through guard' },
  { id: 'mend',    name: 'Mend',    icon: '✚', verb: 'Heal',        unit: 'life' },
  { id: 'hex',     name: 'Hex',     icon: '🌙', verb: 'Weaken rival by', unit: 'and deal 2' },
];
const EPITHETS = ['the Creditor', 'the Undertaker'];
const BOSS_NAMES = ['Vex','Marrow','Sable','Ondine','Bramble','Vitrea','Lumen','Amber','Hollow','Tempest','Scarlet','Echo'];
const MOONS = ['Blood Moon','Glass Moon','Hollow Moon','Honey Moon'];
const TIDES = ['rising tide','falling tide','still tide','black tide'];

/** The full generated pool: 12 suits x 13 ranks x 8 effects = 1,248 distinct cards. */
export function forgeCardPool() {
  const pool = [];
  for (const suit of SUITS) for (let r = 0; r < RANKS.length; r++) for (const fx of EFFECTS) {
    const power = 2 + r + (fx.id === 'insight' || fx.id === 'hex' ? -1 : 0);
    const amount = fx.id === 'drain' ? Math.ceil(power / 2) : fx.id === 'venom' ? Math.ceil(power / 3)
      : fx.id === 'insight' || fx.id === 'hex' ? 2 : power;
    pool.push({
      id: `${suit.id}-${RANKS[r]}-${fx.id}`, suit, rank: RANKS[r], rankValue: r + 2, effect: fx,
      power, amount, cost: r < 4 ? 0 : r < 8 ? 1 : r < 11 ? 2 : 3,
      name: `${RANKS[r]} of ${suit.name} · ${fx.name}`,
      text: fx.id === 'insight' ? 'Draw 2 cards, deal 2' : fx.id === 'hex' ? 'Weaken rival by 2, deal 2'
        : `${fx.verb} ${amount} ${fx.unit}`,
      foil: r >= 11 ? 'royal' : r >= 8 ? 'gilded' : 'plain',
    });
  }
  return pool;
}
/** 24 rival bosses: one Creditor and one Undertaker for every suit of debt. */
export function forgeBosses() {
  return SUITS.flatMap((suit, i) => EPITHETS.map((ep, j) => ({
    name: `${BOSS_NAMES[i]} ${ep}`, suit, tier: i * 2 + j + 1,
    hp: 26 + i * 4 + j * 9, aggression: 2 + Math.floor((i + j) / 3),
    taunt: [`Play your best card. I insist — it comes to me.`, `Every card you spend, I collect.`, `Your hand feeds mine, ${suit.motto} one.`][(i + j) % 3],
  })));
}
/** 16 omens: 4 moons over 4 tides, one dealt face-up each battle. */
export function forgeOmens() {
  return MOONS.flatMap((moon, i) => TIDES.map((tide, j) => ({
    name: `${moon}, ${tide}`, moon, tide,
    text: ['Guard cards +3', 'Strike cards +2', 'Burning also heals 3', 'First card each turn is free'][(i + j) % 4],
    rule: ['guardPlus','strikePlus','burnHeal','firstFree'][(i + j) % 4],
  })));
}
export const POOL = forgeCardPool();
export const BOSSES = forgeBosses();
export const OMENS = forgeOmens();
export const COUNTS = { cards: POOL.length, suits: SUITS.length, ranks: RANKS.length,
  effects: EFFECTS.length, bosses: BOSSES.length, omens: OMENS.length };
export const TITLE_LINE = `DEADHAND — ${COUNTS.cards.toLocaleString('en-GB')} cards, ${COUNTS.suits} suits of debt, ${COUNTS.bosses} bosses, ${COUNTS.omens} omens: every card you play is dealt to your rival`;
