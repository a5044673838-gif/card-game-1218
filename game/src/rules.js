// Ember Sigils — rules.js
// Duel state and the rules engine: play cards to three lanes, the Keeper
// answers, lanes clash, excess power wounds the losing duelist.

import { buildDeck, shuffle, seededRandom } from './deck.js';

export const LEVELS = [
  { id: 'apprentice', name: 'Apprentice', keeperName: 'Pell the Apprentice', keeperLife: 16, keeperEnergyBonus: 0, blurb: 'A gentle first duel. Keeper life 16.' },
  { id: 'keeper', name: 'Keeper', keeperName: 'The Sigil Keeper', keeperLife: 18, keeperEnergyBonus: 0, blurb: 'The true duel. Keeper life 18.' },
  { id: 'archon', name: 'Archon', keeperName: 'Archon of Four Suits', keeperLife: 22, keeperEnergyBonus: 1, blurb: 'Brutal. Keeper life 22 and +1 energy.' },
];

export const HAND_SIZE = 5;
export const LANE_COUNT = 3;

export function energyForRound(round) {
  return Math.min(5, 3 + Math.floor((round - 1) / 2));
}

function makeDuelist(name, life) {
  return {
    name, life, maxLife: life, shield: 0, score: 0,
    hand: [], deck: [], discard: [], energy: 3, maxEnergy: 3,
  };
}

export function newDuel(levelIndex, seed) {
  const level = LEVELS[levelIndex] || LEVELS[1];
  const rng = seededRandom(seed == null ? (Date.now() % 2147483647) : seed);
  const player = makeDuelist('You', 20);
  const keeper = makeDuelist(level.keeperName, level.keeperLife);
  player.deck = shuffle(buildDeck(), rng);
  keeper.deck = shuffle(buildDeck(), rng);
  const state = {
    levelIndex, level, round: 1, phase: 'player',
    player, keeper,
    lanes: [null, null, null].map(() => ({ player: null, keeper: null })),
    playedThisTurn: { player: [], keeper: [] },
    log: [], lastClash: [], winner: null, rngState: seed,
  };
  drawUp(state, player);
  drawUp(state, keeper);
  refillEnergy(state);
  logLine(state, 'Round 1 — play sigils to the lanes, then End Turn.');
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

export function refillEnergy(state) {
  const base = energyForRound(state.round);
  state.player.maxEnergy = base;
  state.player.energy = base;
  state.keeper.maxEnergy = base + state.level.keeperEnergyBonus;
  state.keeper.energy = state.keeper.maxEnergy;
}

export function drawUp(state, duelist) {
  while (duelist.hand.length < HAND_SIZE) {
    if (duelist.deck.length === 0) {
      if (duelist.discard.length === 0) break;
      const rng = seededRandom((state.round * 7919 + duelist.discard.length * 31) >>> 0);
      duelist.deck = shuffle(duelist.discard, rng);
      duelist.discard = [];
      logLine(state, duelist.name + ' reshuffles the discard pile.');
    }
    duelist.hand.push(duelist.deck.pop());
  }
}

export function drawCards(state, duelist, count) {
  for (let i = 0; i < count; i++) {
    if (duelist.deck.length === 0 && duelist.discard.length > 0) {
      duelist.deck = shuffle(duelist.discard, seededRandom(state.round * 104729 + i));
      duelist.discard = [];
    }
    if (duelist.deck.length === 0) break;
    duelist.hand.push(duelist.deck.pop());
  }
}

// Same-suit combo: the second (and later) card of a suit played in one
// turn grants +1 power to every card of that suit played this turn.
export function comboBonusFor(state, side, card) {
  const played = state.playedThisTurn[side];
  const sameSuit = played.filter((c) => c.suit === card.suit).length;
  return sameSuit >= 1 ? 1 : 0;
}

export function effectivePower(card) {
  return card ? card.power + (card.bonus || 0) : 0;
}

export function canPlay(state, side, handIndex, laneIndex) {
  const duelist = state[side];
  const card = duelist.hand[handIndex];
  if (!card) return { ok: false, reason: 'No card there.' };
  if (state.lanes[laneIndex][side]) return { ok: false, reason: 'That lane is taken.' };
  if (card.cost > duelist.energy) return { ok: false, reason: 'Not enough energy.' };
  return { ok: true };
}

export function playCard(state, side, handIndex, laneIndex) {
  const check = canPlay(state, side, handIndex, laneIndex);
  if (!check.ok) return check;
  const duelist = state[side];
  const foe = side === 'player' ? state.keeper : state.player;
  const [card] = duelist.hand.splice(handIndex, 1);
  duelist.energy -= card.cost;
  card.bonus = comboBonusFor(state, side, card);
  if (card.bonus > 0) {
    for (const other of state.playedThisTurn[side]) {
      if (other.suit === card.suit && other.bonus === 0) other.bonus = 1;
    }
    logLine(state, 'Suit combo! ' + card.suit + ' sigils gain +1 power.');
  }
  state.lanes[laneIndex][side] = card;
  state.playedThisTurn[side].push(card);
  applyAbility(state, side, card, duelist, foe);
  logLine(state, duelist.name + ' plays ' + card.name + ' (' + effectivePower(card) + ') to lane ' + (laneIndex + 1) + '.');
  return { ok: true, card };
}

function applyAbility(state, side, card, duelist, foe) {
  if (card.ability === 'shield') {
    duelist.shield += 2;
    logLine(state, card.name + ': +' + 2 + ' shield for ' + duelist.name + '.');
  } else if (card.ability === 'surge') {
    drawCards(state, duelist, 1);
    logLine(state, card.name + ': ' + duelist.name + ' draws a card.');
  } else if (card.ability === 'mend') {
    const healed = Math.min(2, duelist.maxLife - duelist.life);
    duelist.life += healed;
    logLine(state, card.name + ': ' + duelist.name + ' mends ' + healed + ' life.');
  } else if (card.ability === 'spark') {
    const dealt = dealDamage(state, foe, 1, false);
    logLine(state, card.name + ': spark deals ' + dealt + ' to ' + foe.name + '.');
  }
  // pierce is resolved during the lane clash.
}

export function dealDamage(state, duelist, amount, pierce) {
  let remaining = amount;
  if (!pierce && duelist.shield > 0) {
    const absorbed = Math.min(duelist.shield, remaining);
    duelist.shield -= absorbed;
    remaining -= absorbed;
  }
  duelist.life -= remaining;
  return remaining;
}

// Resolve all three lanes. Higher power wins the lane; the excess wounds
// the loser (shield absorbs unless the winner pierces). Ties destroy both.
// An unopposed sigil strikes the gate for only half its power, rounded up:
// leaving a lane empty hurts, but a single giant cannot end a duel alone,
// and duels last long enough for combos and abilities to matter.
export function resolveClash(state) {
  const events = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    // Lanes clash left to right; a lethal wound ends the duel on the
    // spot, so lane order is a real decision and mutual death is rare.
    if (state.player.life <= 0 || state.keeper.life <= 0) break;
    const mine = state.lanes[lane].player;
    const theirs = state.lanes[lane].keeper;
    if (!mine && !theirs) continue;
    const pPow = effectivePower(mine);
    const kPow = effectivePower(theirs);
    if (mine && theirs && pPow === kPow) {
      events.push({ lane, kind: 'tie', text: 'Lane ' + (lane + 1) + ': ' + pPow + ' vs ' + kPow + ' — both sigils shatter.' });
      state.player.discard.push(mine);
      state.keeper.discard.push(theirs);
    } else if (pPow > kPow) {
      const excess = theirs ? pPow - kPow : Math.ceil(pPow / 2);
      const pierce = mine.ability === 'pierce';
      const dealt = dealDamage(state, state.keeper, excess, pierce);
      state.player.score += excess;
      events.push({ lane, kind: 'player', amount: dealt, text: 'Lane ' + (lane + 1) + ': ' + mine.name + (theirs ? ' wins ' + pPow + '–' + kPow : ' strikes the gate unopposed') + ', ' + dealt + ' wounds the Keeper' + (pierce ? ' (pierce!)' : '') + '.' });
      state.player.discard.push(mine);
      if (theirs) state.keeper.discard.push(theirs);
    } else {
      const excess = mine ? kPow - pPow : Math.ceil(kPow / 2);
      const pierce = theirs.ability === 'pierce';
      const dealt = dealDamage(state, state.player, excess, pierce);
      state.keeper.score += excess;
      events.push({ lane, kind: 'keeper', amount: dealt, text: 'Lane ' + (lane + 1) + ': ' + theirs.name + (mine ? ' wins ' + kPow + '–' + pPow : ' strikes your gate unopposed') + ', ' + dealt + ' wounds you' + (pierce ? ' (pierce!)' : '') + '.' });
      state.keeper.discard.push(theirs);
      if (mine) state.player.discard.push(mine);
    }
    state.lanes[lane] = { player: null, keeper: null };
  }
  state.lastClash = events;
  for (const e of events) logLine(state, e.text);
  return events;
}

export function checkWinner(state) {
  const pDead = state.player.life <= 0;
  const kDead = state.keeper.life <= 0;
  if (pDead && kDead) state.winner = 'draw';
  else if (kDead) state.winner = 'player';
  else if (pDead) state.winner = 'keeper';
  else state.winner = null;
  if (state.winner) state.phase = 'over';
  return state.winner;
}

export function endRound(state) {
  resolveClash(state);
  checkWinner(state);
  state.playedThisTurn = { player: [], keeper: [] };
  if (state.winner) return state.winner;
  state.round += 1;
  drawUp(state, state.player);
  drawUp(state, state.keeper);
  refillEnergy(state);
  state.phase = 'player';
  logLine(state, 'Round ' + state.round + ' — energy ' + state.player.maxEnergy + '. Your move.');
  return null;
}

export function finalScore(state) {
  return {
    player: state.player.score,
    keeper: state.keeper.score,
    rounds: state.round,
    playerLife: Math.max(0, state.player.life),
    keeperLife: Math.max(0, state.keeper.life),
  };
}
