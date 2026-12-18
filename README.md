# card-game-1218

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/a5044673838-gif/card-game-1218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/a5044673838-gif/card-game-1218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ember Sigils — Duel of Four Suits** is an original lane-duelling card game
for the browser. You face the Sigil Keeper across a candle-lit felt table:
play named sigil cards into three lanes, the Keeper answers with its own,
and every lane clashes — higher power wins the lane and the excess wounds
the loser. Shatter the Keeper's life total before yours falls.

The deck is built from four suits, each told apart by colour, shape and
name: ▲ Ember (red), ● Tide (blue), ✿ Grove (green) and ■ Stone (violet).
Each suit has nine named creatures of power 1–9 (Cinder Imp up to Heart of
the Forge), an energy cost of ◆1–◆4, and abilities: ⛨ Shield absorbs
wounds, ➤ Surge draws a card, ✦ Pierce ignores shield, ✚ Mend heals, and
⚡ Spark deals direct damage. Playing two cards of the same suit in one
turn combos them for +1 power each.

## How to play

- You start with 20 life, a hand of 5 cards, and ◆3 energy. Energy grows
  by 1 every two rounds, up to ◆5.
- On your turn, spend energy to play cards into the three lanes (one card
  per lane per side). Unspent energy is lost.
- Press **End Turn**: the Keeper plays its sigils (it contests lanes it can
  win, takes lethal when offered, and banks big cards in empty lanes), then
  all lanes clash. Higher power wins; the difference wounds the losing
  duelist, shield absorbs first unless the winner pierces, and ties
  shatter both cards. An unopposed sigil strikes the gate for half its
  power, rounded up — leaving a lane empty hurts, but no single giant
  ends a duel alone.
- Both duelists draw back up to 5 cards; empty decks reshuffle their
  discard pile. Score tracks total lane excess dealt.
- Win by reducing the Keeper to 0 life; lose if yours reaches 0 first
  (both at once is a draw).

## Controls

- Mouse: click a card in your hand, then click a lane. Buttons for End
  Turn, Restart, How to play and Sound.
- Keyboard: `1`–`5` select a card, `←`/`→` (or `A`/`D`) choose a lane,
  `Enter`/`Space` play, `E` end turn, `R` restart, `H` help, `M` mute.

## Levels

Three duels on the title screen: **Apprentice** (Pell, 16 life, cautious),
**Keeper** (the Sigil Keeper, 18 life) and **Archon** (Archon of Four
Suits, 22 life and +1 energy every round). Winning unlocks a one-click
next-duel button on the victory screen.

## Run it

The game is static files under `game/` with no build step and no network
requests. Either open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts
# then open http://localhost:8080/
```

Screenshot states (deterministic renders used for `screenshots/`):
`?shot=table` (mid-duel table), `?shot=title` (title screen),
`?shot=win` (victory screen) and `?shot=loss` (defeat screen), as mapped
in `shots.json`.

To build the hand-in dossier the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes
`out/dossier.json`. Source layout: `game/src/deck.js` (suits and cards),
`rules.js` (duel state and lane clashes), `ai.js` (the Keeper's choices),
`render.js` (DOM table), `audio.js` (synthesized WebAudio effects) and
`main.js` (input, turn flow, screenshot states).
