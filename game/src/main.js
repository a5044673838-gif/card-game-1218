// Ember Sigils — main.js
// Wiring: input (mouse + keyboard), turn flow with readable pacing,
// title / help / end screens, and deterministic screenshot states.

import { newDuel, playCard, canPlay, endRound, checkWinner } from './rules.js';
import { keeperTakeTurn } from './ai.js';
import { cardByUid, seededRandom } from './deck.js';
import * as view from './render.js';
import * as audio from './audio.js';

const ui = { selected: null, focusLane: 1, message: '', highlightUid: null, screen: 'title' };
let state = newDuel(1, 1218);
let levelIndex = 1;
let busy = false;

const handlers = { onCardClick: selectCard, onLaneClick: clickLane };

function refresh() { view.renderAll(state, ui, handlers); }

function say(text) {
  ui.message = text;
  const node = document.getElementById('message');
  if (node) node.textContent = text;
}

function selectCard(index) {
  if (busy || state.phase !== 'player' || ui.screen !== 'game') return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    say(card.name + ' costs ◆' + card.cost + ' — you have ◆' + state.player.energy + ' energy.');
    return;
  }
  ui.selected = ui.selected === index ? null : index;
  audio.sfxSelect();
  say(ui.selected == null ? 'Card put back.' : card.name + ' (power ' + card.power + ') selected — click a lane, or ←/→ + Enter.');
  refresh();
}

function clickLane(laneIndex) {
  ui.focusLane = laneIndex;
  if (ui.selected != null) playSelectedTo(laneIndex);
  else refresh();
}

function playSelectedTo(laneIndex) {
  if (busy || ui.selected == null || state.phase !== 'player') return;
  const before = state.player.hand[ui.selected];
  const check = canPlay(state, 'player', ui.selected, laneIndex);
  if (!check.ok) { say(check.reason); refresh(); return; }
  const comboBefore = state.playedThisTurn.player.some((c) => c.suit === before.suit);
  const result = playCard(state, 'player', ui.selected, laneIndex);
  if (!result.ok) { say(result.reason); return; }
  ui.selected = null;
  ui.highlightUid = result.card.uid;
  if (comboBefore) audio.sfxCombo(); else audio.sfxPlay();
  say('Played ' + result.card.name + ' to lane ' + (laneIndex + 1) + '. Energy left ◆' + state.player.energy + '.');
  if (checkWinner(state)) { finishDuel(); return; }
  refresh();
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function endTurn() {
  if (busy || state.phase !== 'player' || ui.screen !== 'game') return;
  busy = true;
  ui.selected = null;
  state.phase = 'keeper';
  audio.sfxTurn();
  say(state.keeper.name + ' studies the lanes…');
  refresh();
  await sleep(650);
  const played = keeperTakeTurn(state, seededRandom(state.round * 31 + 7));
  for (const move of played) {
    ui.highlightUid = move.card.uid;
    say(state.keeper.name + ' plays ' + move.card.name + ' (power ' + move.card.power + ') to lane ' + (move.laneIndex + 1) + '.');
    audio.sfxPlay();
    refresh();
    await sleep(700);
  }
  if (played.length === 0) say(state.keeper.name + ' holds back this round.');
  state.phase = 'clash';
  refresh();
  await sleep(550);
  const playerLifeBefore = state.player.life;
  const keeperLifeBefore = state.keeper.life;
  endRound(state);
  audio.sfxClash();
  if (state.player.life < playerLifeBefore) {
    view.flashSide('player');
    view.floatDamage('-' + (playerLifeBefore - state.player.life) + ' ♥', 'player');
    audio.sfxHurt();
  }
  if (state.keeper.life < keeperLifeBefore) {
    view.flashSide('keeper');
    view.floatDamage('-' + (keeperLifeBefore - state.keeper.life) + ' ♥', 'keeper');
  }
  ui.highlightUid = null;
  busy = false;
  if (state.winner) { finishDuel(); return; }
  say('Round ' + state.round + ' — energy refilled to ◆' + state.player.maxEnergy + '. Your move.');
  refresh();
}

function finishDuel() {
  ui.screen = 'end';
  if (state.winner === 'player') audio.sfxWin();
  else if (state.winner === 'keeper') audio.sfxLose();
  view.renderEndScreen(state,
    () => startDuel(levelIndex),
    () => startDuel(Math.min(2, levelIndex + 1)),
    showTitle);
  view.showOverlay('end-screen');
  refresh();
}

function startDuel(nextLevel) {
  levelIndex = nextLevel;
  state = newDuel(levelIndex);
  ui.selected = null;
  ui.focusLane = 1;
  ui.highlightUid = null;
  ui.screen = 'game';
  busy = false;
  view.showOverlay(null);
  say('Duel vs ' + state.keeper.name + ' — play sigils to the three lanes, then End Turn (E).');
  refresh();
}

function showTitle() {
  ui.screen = 'title';
  view.renderTitle(levelIndex, (i) => { levelIndex = i; showTitle(); }, () => startDuel(levelIndex));
  view.showOverlay('title-screen');
  refresh();
}

function toggleHelp(force) {
  const help = document.getElementById('help-screen');
  const open = force != null ? force : !help.classList.contains('visible');
  if (open) view.showOverlay('help-screen');
  else view.showOverlay(ui.screen === 'title' ? 'title-screen' : ui.screen === 'end' ? 'end-screen' : null);
}

function onKey(event) {
  const key = event.key;
  if (key === 'h' || key === 'H') { toggleHelp(); return; }
  if (key === 'm' || key === 'M') {
    audio.setMuted(!audio.isMuted());
    say(audio.isMuted() ? 'Sound muted (M to unmute).' : 'Sound on.');
    document.getElementById('mute-btn').textContent = audio.isMuted() ? '🔇 Muted (M)' : '🔊 Sound (M)';
    return;
  }
  if (ui.screen === 'title' && (key === 'Enter' || key === ' ')) { event.preventDefault(); startDuel(levelIndex); return; }
  if (ui.screen === 'end' && (key === 'r' || key === 'R' || key === 'Enter')) { startDuel(levelIndex); return; }
  if (ui.screen !== 'game') return;
  if (key >= '1' && key <= '5') selectCard(Number(key) - 1);
  else if (key === 'ArrowLeft' || key === 'a' || key === 'A') { ui.focusLane = Math.max(0, ui.focusLane - 1); refresh(); }
  else if (key === 'ArrowRight' || key === 'd' || key === 'D') { ui.focusLane = Math.min(2, ui.focusLane + 1); refresh(); }
  else if (key === 'Enter' || key === ' ') { event.preventDefault(); if (ui.selected != null) playSelectedTo(ui.focusLane); }
  else if (key === 'e' || key === 'E') endTurn();
  else if (key === 'r' || key === 'R') startDuel(levelIndex);
  else if (key === 'Escape') { ui.selected = null; toggleHelp(false); refresh(); }
}

// ---- deterministic screenshot states (?shot=table|title|win|loss) ----

function fixedCard(uid, bonus) {
  const card = cardByUid(uid);
  card.bonus = bonus || 0;
  return card;
}

function setupShotTable() {
  state = newDuel(1, 1218);
  state.round = 4;
  state.player.life = 14; state.player.shield = 2; state.player.score = 11;
  state.keeper.life = 12; state.keeper.shield = 0; state.keeper.score = 9;
  state.player.maxEnergy = 4; state.player.energy = 2;
  state.keeper.maxEnergy = 4; state.keeper.energy = 1;
  state.player.hand = [fixedCard('ember-6'), fixedCard('tide-3'), fixedCard('grove-7'), fixedCard('stone-1'), fixedCard('ember-2')];
  state.keeper.hand = [fixedCard('stone-5'), fixedCard('tide-6'), fixedCard('grove-2'), fixedCard('ember-4')];
  state.lanes = [
    { player: fixedCard('ember-5', 1), keeper: fixedCard('tide-4') },
    { player: fixedCard('grove-4'), keeper: fixedCard('stone-6') },
    { player: null, keeper: fixedCard('ember-3') },
  ];
  state.playedThisTurn.player = [state.lanes[0].player, state.lanes[1].player];
  state.log = [
    'Round 4 — energy 4. Your move.',
    'You play Pyre Stag (7) to lane 1. Suit combo +1!',
    'The Sigil Keeper plays Mountain Titan (7) to lane 2.',
    'Lane 3 waits: Ember Flame Dancer (4) stands unopposed.',
  ];
  ui.selected = 0;
  ui.focusLane = 2;
  ui.highlightUid = 'ember-5';
  ui.screen = 'game';
  say('Ember Magma Golem (7) selected — click lane 3 to contest the Flame Dancer, then End Turn (E).');
  view.showOverlay(null);
  refresh();
}

function setupShotEnd(winner) {
  state = newDuel(1, 1218);
  state.round = winner === 'player' ? 7 : 8;
  state.player.life = winner === 'player' ? 9 : 0;
  state.keeper.life = winner === 'player' ? 0 : 6;
  state.player.score = winner === 'player' ? 24 : 13;
  state.keeper.score = winner === 'player' ? 15 : 26;
  state.player.hand = [fixedCard('tide-7'), fixedCard('grove-3'), fixedCard('stone-4')];
  state.keeper.hand = [fixedCard('ember-6'), fixedCard('stone-2')];
  state.lanes = [
    { player: fixedCard('ember-8', 1), keeper: fixedCard('tide-5') },
    { player: fixedCard('grove-6'), keeper: fixedCard('stone-7') },
    { player: fixedCard('tide-4'), keeper: null },
  ];
  state.winner = winner;
  state.phase = 'over';
  state.log = winner === 'player'
    ? ['Lane 1: Heart of the Forge wins 10–6, 4 wounds the Keeper.', 'The Sigil Keeper falls. Victory!']
    : ['Lane 2: Crystal Oracle wins 8–7, 1 wounds you.', 'Your last sigil shatters. Defeat.'];
  ui.screen = 'end';
  say(winner === 'player' ? 'Victory — final score 24 to 15.' : 'Defeat — final score 13 to 26.');
  view.renderEndScreen(state, () => startDuel(levelIndex), () => startDuel(2), showTitle);
  view.showOverlay('end-screen');
  refresh();
}

function boot() {
  document.getElementById('end-turn').addEventListener('click', endTurn);
  document.getElementById('restart-btn').addEventListener('click', () => startDuel(levelIndex));
  document.getElementById('help-btn').addEventListener('click', () => toggleHelp());
  document.getElementById('help-close').addEventListener('click', () => toggleHelp(false));
  document.getElementById('mute-btn').addEventListener('click', () => onKey({ key: 'm' }));
  document.addEventListener('keydown', onKey);

  const shot = new URLSearchParams(window.location.search).get('shot');
  // Screenshot states must render settled, not mid-fade: style.css uses
  // this class to kill animations/transitions and pin overlays opaque.
  if (shot) document.body.classList.add('shot-mode');
  if (shot === 'table') setupShotTable();
  else if (shot === 'win') setupShotEnd('player');
  else if (shot === 'loss') setupShotEnd('keeper');
  else if (shot === 'title') { setupShotTable(); ui.screen = 'title'; showTitle(); }
  else showTitle();
}

boot();
