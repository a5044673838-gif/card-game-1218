// Ember Sigils — ai.js
// The Sigil Keeper's brain: readable, counterable choices. It contests
// lanes it can win, takes lethal when offered, and banks big sigils
// early only when the lane is empty and the price is right.

import { canPlay, playCard, effectivePower, LANE_COUNT } from './rules.js';

// Score one candidate play from the Keeper's point of view.
export function scoreKeeperPlay(state, handIndex, laneIndex) {
  const card = state.keeper.hand[handIndex];
  const opposing = state.lanes[laneIndex].player;
  const foePower = effectivePower(opposing);
  const myPower = card.power;
  let score = 0;

  if (!opposing) {
    // Empty lane: an unopposed sigil strikes the gate for half power.
    const gateHit = Math.ceil(myPower / 2);
    score += gateHit * 2;
    if (gateHit >= state.player.life + state.player.shield) score += 100; // lethal
  } else if (myPower > foePower) {
    score += 10 + (myPower - foePower) * 3; // win the lane, wound by excess
    if (myPower - foePower >= state.player.life) score += 100; // lethal
  } else if (myPower === foePower) {
    score += 4; // trade: shatter both, deny the player's wound
  } else {
    score -= 6 + (foePower - myPower); // losing play, only as a last resort
  }

  // Abilities the Keeper values.
  if (card.ability === 'shield' && state.keeper.life <= 8) score += 5;
  if (card.ability === 'mend' && state.keeper.life <= 10) score += 5;
  if (card.ability === 'surge') score += 2;
  if (card.ability === 'spark') score += 3;
  if (card.ability === 'pierce' && state.player.shield > 0) score += 4;

  // Same-suit combo the Keeper already started this turn.
  const combo = state.playedThisTurn.keeper.some((c) => c.suit === card.suit);
  if (combo) score += 3;

  // Efficiency: prefer not to burn a 4-energy giant to beat a 2.
  score -= card.cost * 0.6;
  if (opposing && myPower - foePower > 4) score -= 3; // overkill tax
  return score;
}

export function bestKeeperPlay(state) {
  let best = null;
  for (let h = 0; h < state.keeper.hand.length; h++) {
    for (let lane = 0; lane < LANE_COUNT; lane++) {
      if (!canPlay(state, 'keeper', h, lane).ok) continue;
      const score = scoreKeeperPlay(state, h, lane);
      if (!best || score > best.score) best = { handIndex: h, laneIndex: lane, score };
    }
  }
  return best;
}

// Play the Keeper's whole turn. Apprentice sometimes passes a weak play
// so new players can learn; Archon always takes the best line.
export function keeperTakeTurn(state, rng) {
  const played = [];
  const caution = state.levelIndex === 0 ? 2 : state.levelIndex === 2 ? -10 : 0;
  for (let guard = 0; guard < 6; guard++) {
    const best = bestKeeperPlay(state);
    if (!best || best.score <= caution) break;
    if (state.levelIndex === 0 && rng && rng() < 0.18 && played.length > 0) break;
    const result = playCard(state, 'keeper', best.handIndex, best.laneIndex);
    if (!result.ok) break;
    played.push({ card: result.card, laneIndex: best.laneIndex });
    if (state.player.life <= 0) break;
  }
  return played;
}
