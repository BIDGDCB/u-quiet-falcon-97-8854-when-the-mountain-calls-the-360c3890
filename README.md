# When the Mountain Calls

An original desktop-browser ASCII roguelike. One `@` adventurer crosses a
seeded mountain pass of **nine connected regions**, one keyboard turn at a
time. Each seed sets exactly one quest — recover the Sun Relic, break the
Hollow Curse, or drive out the Pass Beast — with a true clue on the Trailhead
sign. Gear found in the pass gates the danger: crampons for the Icefall, a
rope for the chasm, a storm lantern for the gloom, an ice axe for cracked
rock. Settling the quest changes the pass behind you (rockfalls, meltwater,
return wraiths) for the journey home. Death ends the run; both outcomes are
reported with seed, turns and kills.

Ordinary encounters are about telegraphs: wolves lunge, spitter goats aim
down a line, shield marmots face you, wraiths drain — every intent is drawn
in red a turn ahead, and you choose: sidestep, brace, shove (into a chasm,
ideally), throw a stone, flash the lantern, rope-pull a foe off its line,
hide in brush, or take scree high ground.

## Play

`node serve.ts` then open http://localhost:8080 (`?seed=<text>` for a chosen
pass). Move with WASD/arrows/vi keys; `.` wait, `Z` brace, `V` shove facing,
`F` stone, `Q` gear ability, `P` potion, `E` interact, Shift+R restart,
Shift+N new seed.

## Layout

- `game/` — the static game (no build step, no network): `index.html` plus
  `src/` modules with one job each (`config`, `random`, `world`, `render`,
  `input`, `shots`, `main`).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via the vendored make.fun library.
- `screenshots/` — four real renders (`?shot=cover|gear|return|end&seed=7`).

Art credit: original ASCII art and code; no third-party assets. Glyphs are
the art. MIT licensed (see LICENSE).

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/BIDGDCB/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/BIDGDCB/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
<sub>Entered on [make.fun](https://make.fun/?ref=6s2kbv28&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
