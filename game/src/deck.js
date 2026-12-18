// Ember Sigils — deck.js
// The four suits, the named sigil cards, and deck building.
// A suit is told apart by colour AND shape AND name, never by text alone.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', glyph: '▲', colour: '#ff6a3d', deep: '#7a1e08', soft: '#ffd9c4' },
  tide:  { id: 'tide',  name: 'Tide',  glyph: '●', colour: '#35a7ff', deep: '#0b3d6e', soft: '#cfeaff' },
  grove: { id: 'grove', name: 'Grove', glyph: '✿', colour: '#3ecf6e', deep: '#14532a', soft: '#d2f5dd' },
  stone: { id: 'stone', name: 'Stone', glyph: '■', colour: '#b18cff', deep: '#3b2766', soft: '#e8defc' },
};

export const SUIT_ORDER = ['ember', 'tide', 'grove', 'stone'];

// Ability glossary shown on the card face and in the help panel.
export const ABILITIES = {
  shield: { name: 'Shield', glyph: '⛨', text: 'Gain shield' },
  surge:  { name: 'Surge',  glyph: '➤', text: 'Draw a card' },
  pierce: { name: 'Pierce', glyph: '✦', text: 'Ignores shield' },
  mend:   { name: 'Mend',   glyph: '✚', text: 'Heal life' },
  spark:  { name: 'Spark',  glyph: '⚡', text: 'Direct damage' },
  none:   { name: '',       glyph: '·', text: '' },
};

// Named creatures per suit, weakest to strongest. Rank i (0..8) -> power i+1.
const CREATURES = {
  ember: ['Cinder Imp', 'Ember Fox', 'Coal Hound', 'Flame Dancer', 'Ash Knight', 'Pyre Stag', 'Magma Golem', 'Solar Phoenix', 'Heart of the Forge'],
  tide:  ['Mist Sprite', 'Tide Otter', 'Reef Singer', 'Wave Rider', 'Pearl Guard', 'Storm Eel', 'Deep Leviathan', 'Moon Current', 'Heart of the Sea'],
  grove: ['Seedling', 'Grove Hare', 'Thorn Sprite', 'Moss Bear', 'Briar Archer', 'Elder Treant', 'Bloom Hydra', 'Worldroot Warden', 'Heart of the Grove'],
  stone: ['Pebble Golem', 'Stone Mole', 'Quartz Bat', 'Granite Ram', 'Rune Scribe', 'Obsidian Wolf', 'Mountain Titan', 'Crystal Oracle', 'Heart of the Mountain'],
};

// Which ranks carry which ability, per suit flavour.
const ABILITY_BY_SUIT_RANK = {
  ember: { 1: 'spark', 4: 'pierce', 7: 'spark', 8: 'pierce' },
  tide:  { 1: 'surge', 3: 'shield', 6: 'surge', 8: 'shield' },
  grove: { 1: 'mend', 4: 'shield', 6: 'mend', 8: 'surge' },
  stone: { 0: 'shield', 3: 'shield', 5: 'pierce', 8: 'shield' },
};

export function energyCostForPower(power) {
  if (power <= 2) return 1;
  if (power <= 5) return 2;
  if (power <= 7) return 3;
  return 4;
}

export function makeCard(suitId, rank) {
  const power = rank + 1;
  const ability = ABILITY_BY_SUIT_RANK[suitId][rank] || 'none';
  return {
    uid: suitId + '-' + rank,
    suit: suitId,
    rank,
    power,
    cost: energyCostForPower(power),
    ability,
    name: CREATURES[suitId][rank],
    bonus: 0,
  };
}

// One full sigil deck: 4 suits x 9 ranks = 36 named cards.
export function buildDeck() {
  const deck = [];
  for (const suitId of SUIT_ORDER) {
    for (let rank = 0; rank < 9; rank++) deck.push(makeCard(suitId, rank));
  }
  return deck;
}

export function cardByUid(uid) {
  const [suitId, rankText] = uid.split('-');
  return makeCard(suitId, Number(rankText));
}

// Deterministic seeded shuffle (mulberry32) so screenshot states and
// replays are stable; live games seed from the clock.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(deck, rng) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function abilityLine(card) {
  const a = ABILITIES[card.ability];
  if (!a || card.ability === 'none') return 'Plain sigil';
  return a.glyph + ' ' + a.name + ' — ' + a.text;
}
