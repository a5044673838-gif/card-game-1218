// Ember Sigils — render.js
// DOM rendering: HUD bars, both hands, the three clash lanes, overlays.
// Cards are real DOM so values stay crisp and readable at thumbnail size.

import { SUITS, abilityLine } from './deck.js';
import { effectivePower, LEVELS } from './rules.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function cardElement(card, options) {
  const opts = options || {};
  const suit = SUITS[card.suit];
  const node = el('div', 'card suit-' + card.suit + (opts.extraClass ? ' ' + opts.extraClass : ''));
  node.style.setProperty('--suit', suit.colour);
  node.style.setProperty('--suit-deep', suit.deep);
  node.style.setProperty('--suit-soft', suit.soft);
  node.dataset.uid = card.uid;
  if (opts.handIndex != null) node.dataset.handIndex = String(opts.handIndex);

  const top = el('div', 'card-top');
  const power = el('span', 'card-power', String(effectivePower(card)));
  if (card.bonus) power.classList.add('boosted');
  top.appendChild(power);
  top.appendChild(el('span', 'card-glyph', suit.glyph));
  const cost = el('span', 'card-cost', '◆' + card.cost);
  cost.title = 'Energy cost ' + card.cost;
  top.appendChild(cost);
  node.appendChild(top);

  const art = el('div', 'card-art');
  art.appendChild(el('span', 'card-art-glyph', suit.glyph));
  art.appendChild(el('span', 'card-art-ring', ''));
  node.appendChild(art);

  node.appendChild(el('div', 'card-name', card.name));
  node.appendChild(el('div', 'card-suitline', suit.glyph + ' ' + suit.name + ' · power ' + effectivePower(card)));
  const ability = el('div', 'card-ability' + (card.ability === 'none' ? ' plain' : ''), abilityLine(card));
  node.appendChild(ability);
  if (opts.keyHint) node.appendChild(el('div', 'card-key', opts.keyHint));
  return node;
}

export function cardBackElement(label) {
  const node = el('div', 'card card-back');
  node.appendChild(el('div', 'back-sigil', '✦'));
  node.appendChild(el('div', 'back-runes', '▲ ● ✿ ■'));
  if (label) node.appendChild(el('div', 'back-label', label));
  return node;
}

function lifeBar(duelist) {
  const wrap = el('div', 'lifebar');
  const pct = Math.max(0, Math.min(100, (duelist.life / duelist.maxLife) * 100));
  const fill = el('div', 'lifebar-fill');
  fill.style.width = pct + '%';
  if (pct <= 30) fill.classList.add('low');
  wrap.appendChild(fill);
  wrap.appendChild(el('span', 'lifebar-text', '♥ ' + Math.max(0, duelist.life) + ' / ' + duelist.maxLife));
  return wrap;
}

function energyPips(duelist) {
  const wrap = el('span', 'energy');
  wrap.title = 'Energy ' + duelist.energy + ' of ' + duelist.maxEnergy;
  for (let i = 0; i < duelist.maxEnergy; i++) {
    wrap.appendChild(el('span', 'pip' + (i < duelist.energy ? ' on' : ''), '◆'));
  }
  wrap.appendChild(el('span', 'energy-num', duelist.energy + '/' + duelist.maxEnergy));
  return wrap;
}

export function renderHud(state, ui) {
  const keeperHud = document.getElementById('keeper-hud');
  const playerHud = document.getElementById('player-hud');
  keeperHud.replaceChildren();
  playerHud.replaceChildren();

  const kName = el('div', 'hud-name', '♜ ' + state.keeper.name);
  const kStats = el('div', 'hud-stats');
  kStats.appendChild(el('span', 'hud-score', 'Score ' + state.keeper.score));
  if (state.keeper.shield > 0) kStats.appendChild(el('span', 'hud-shield', '⛨ Shield ' + state.keeper.shield));
  kStats.appendChild(el('span', 'hud-deck', 'Deck ' + state.keeper.deck.length + ' · Hand ' + state.keeper.hand.length));
  keeperHud.append(kName, lifeBar(state.keeper), kStats, energyPips(state.keeper));

  const pName = el('div', 'hud-name', '♞ You — Sigil Duelist');
  const pStats = el('div', 'hud-stats');
  pStats.appendChild(el('span', 'hud-score', 'Score ' + state.player.score));
  if (state.player.shield > 0) pStats.appendChild(el('span', 'hud-shield', '⛨ Shield ' + state.player.shield));
  pStats.appendChild(el('span', 'hud-deck', 'Deck ' + state.player.deck.length + ' · Discard ' + state.player.discard.length));
  playerHud.append(pName, lifeBar(state.player), pStats, energyPips(state.player));

  document.getElementById('round-label').textContent =
    'Round ' + state.round + ' · ' + state.level.name + ' duel';
  document.getElementById('phase-label').textContent =
    state.phase === 'player' ? 'Your move — pick a card, then a lane'
    : state.phase === 'keeper' ? state.keeper.name + ' is playing…'
    : state.phase === 'clash' ? 'The lanes clash!'
    : 'Duel over';
  if (ui && ui.message) document.getElementById('message').textContent = ui.message;
}

export function renderKeeperHand(state, revealed) {
  const row = document.getElementById('keeper-hand');
  row.replaceChildren();
  state.keeper.hand.forEach(() => row.appendChild(cardBackElement('')));
  if (state.keeper.hand.length === 0) row.appendChild(el('div', 'empty-hand', 'Keeper hand empty'));
  const count = document.getElementById('keeper-hand-count');
  if (count) count.textContent = 'Keeper hand: ' + state.keeper.hand.length + ' cards (face down)';
  if (revealed) row.dataset.revealed = revealed;
}

export function renderLanes(state, ui, onLaneClick) {
  const wrap = document.getElementById('lanes');
  wrap.replaceChildren();
  state.lanes.forEach((lane, i) => {
    const laneNode = el('div', 'lane' + (ui.focusLane === i ? ' focused' : '') + (ui.selected != null && !lane.player ? ' open' : ''));
    laneNode.dataset.lane = String(i);
    laneNode.appendChild(el('div', 'lane-title', 'Lane ' + (i + 1)));
    const kSlot = el('div', 'slot keeper-slot');
    if (lane.keeper) kSlot.appendChild(cardElement(lane.keeper, { extraClass: 'in-lane' }));
    else kSlot.appendChild(el('div', 'slot-empty', 'Keeper slot'));
    const pPow = effectivePower(lane.player);
    const kPow = effectivePower(lane.keeper);
    const edge = pPow > kPow ? ' edge-player' : kPow > pPow ? ' edge-keeper' : '';
    const vs = el('div', 'lane-vs' + edge, lane.player || lane.keeper
      ? pPow + ' ⚔ ' + kPow + (pPow !== kPow ? '  ·  ' + (pPow > kPow ? 'you +' : 'Keeper +') + Math.abs(pPow - kPow) : '  ·  tied')
      : '⚔');
    const pSlot = el('div', 'slot player-slot');
    if (lane.player) pSlot.appendChild(cardElement(lane.player, { extraClass: 'in-lane' + (ui.highlightUid === lane.player.uid ? ' highlighted' : '') }));
    else pSlot.appendChild(el('div', 'slot-empty', ui.selected != null ? 'Play here ↓' : 'Your slot'));
    laneNode.append(kSlot, vs, pSlot);
    laneNode.addEventListener('click', () => onLaneClick(i));
    wrap.appendChild(laneNode);
  });
}

export function renderPlayerHand(state, ui, onCardClick) {
  const row = document.getElementById('player-hand');
  row.replaceChildren();
  state.player.hand.forEach((card, i) => {
    const affordable = card.cost <= state.player.energy && state.phase === 'player';
    const node = cardElement(card, {
      handIndex: i,
      keyHint: 'Key ' + (i + 1),
      extraClass: (ui.selected === i ? 'selected ' : '') + (affordable ? 'playable' : 'unaffordable'),
    });
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', card.name + ', power ' + card.power + ', cost ' + card.cost);
    node.addEventListener('click', () => onCardClick(i));
    row.appendChild(node);
  });
  if (state.player.hand.length === 0) row.appendChild(el('div', 'empty-hand', 'No cards in hand — End Turn to draw up.'));
}

export function renderLog(state) {
  const log = document.getElementById('battle-log');
  log.replaceChildren();
  for (const line of state.log.slice(-4)) log.appendChild(el('div', 'log-line', line));
}

export function renderAll(state, ui, handlers) {
  renderHud(state, ui);
  renderKeeperHand(state);
  renderLanes(state, ui, handlers.onLaneClick);
  renderPlayerHand(state, ui, handlers.onCardClick);
  renderLog(state);
  const endBtn = document.getElementById('end-turn');
  endBtn.disabled = state.phase !== 'player';
  endBtn.textContent = state.phase === 'player' ? 'End Turn ⏎ (E)' : 'Waiting…';
}

export function showOverlay(id) {
  for (const oid of ['title-screen', 'end-screen', 'help-screen']) {
    document.getElementById(oid).classList.toggle('visible', oid === id);
  }
  document.getElementById('overlay-backdrop').classList.toggle('visible', Boolean(id));
}

export function renderTitle(levelIndex, onPickLevel, onStart) {
  const list = document.getElementById('level-list');
  list.replaceChildren();
  LEVELS.forEach((level, i) => {
    const btn = el('button', 'level-btn' + (i === levelIndex ? ' chosen' : ''));
    btn.type = 'button';
    btn.appendChild(el('span', 'level-name', (i + 1) + '. ' + level.name + ' — ' + level.keeperName));
    btn.appendChild(el('span', 'level-blurb', level.blurb));
    btn.addEventListener('click', () => onPickLevel(i));
    list.appendChild(btn);
  });
  document.getElementById('start-duel').onclick = onStart;
}

export function renderEndScreen(state, onRestart, onNextLevel, onTitle) {
  const title = document.getElementById('end-title');
  const detail = document.getElementById('end-detail');
  const stats = document.getElementById('end-stats');
  if (state.winner === 'player') {
    title.textContent = '✦ Victory — the sigils are yours!';
    detail.textContent = 'You defeated ' + state.keeper.name + ' in round ' + state.round + '. The four suits bow to a new Keeper.';
  } else if (state.winner === 'keeper') {
    title.textContent = '☠ Defeat — the Keeper holds the table';
    detail.textContent = state.keeper.name + ' shattered your last sigil in round ' + state.round + '. Shuffle up and duel again.';
  } else {
    title.textContent = '⚖ Draw — both duelists fall';
    detail.textContent = 'Ember and stone alike are spent. The table demands a rematch.';
  }
  stats.replaceChildren();
  const rows = [
    ['Your life', Math.max(0, state.player.life) + ' / ' + state.player.maxLife],
    ['Keeper life', Math.max(0, state.keeper.life) + ' / ' + state.keeper.maxLife],
    ['Your score', String(state.player.score)],
    ['Keeper score', String(state.keeper.score)],
    ['Rounds played', String(state.round)],
    ['Difficulty', state.level.name],
  ];
  for (const [k, v] of rows) {
    const row = el('div', 'end-stat');
    row.appendChild(el('span', 'end-stat-key', k));
    row.appendChild(el('span', 'end-stat-value', v));
    stats.appendChild(row);
  }
  document.getElementById('end-restart').onclick = onRestart;
  const next = document.getElementById('end-next');
  const hasNext = state.winner === 'player' && state.levelIndex < LEVELS.length - 1;
  next.style.display = hasNext ? '' : 'none';
  if (hasNext) {
    next.textContent = 'Next duel: ' + LEVELS[state.levelIndex + 1].name + ' →';
    next.onclick = onNextLevel;
  }
  document.getElementById('end-title-btn').onclick = onTitle;
}

export function floatDamage(text, side) {
  const layer = document.getElementById('float-layer');
  const node = el('div', 'float-damage ' + side, text);
  node.style.left = (side === 'keeper' ? 62 : 30) + '%';
  node.style.top = (side === 'keeper' ? 16 : 62) + '%';
  layer.appendChild(node);
  setTimeout(() => node.remove(), 1500);
}

export function flashSide(side) {
  const hud = document.getElementById(side === 'keeper' ? 'keeper-hud' : 'player-hud');
  hud.classList.remove('hurt');
  void hud.offsetWidth;
  hud.classList.add('hurt');
}
