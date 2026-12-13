# 🎣 Tidewater Angler — One Cast at Dusk

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kopler12/kopler-tidewater-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kopler12/kopler-tidewater-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A cozy, fully hand-drawn canvas fishing game. You are the angler on the old
wooden dock, and the lake keeps its own hours: dawn mist, bright afternoon,
a pink dusk with fireflies and a lit lantern, then a starry night. Every hour
changes the sky, the water, and which of the **15 species** are biting.

## How to play

1. **Hold** mouse / Space to charge your cast — the power meter and dotted
   arc show where the bobber will land. **Release** to throw. Shallow, mid
   and deep water hold different fish.
2. **Watch the bobber.** A shadow circles underneath, nibbles telegraph the
   strike, then a splash and a red **!** — click / Space inside the shrinking
   hook window. Too early scares it off; too slow and it steals the bait.
3. **Reel it in.** Hold to reel, release to ease off. Keep the tension needle
   in the green: max it out and the line snaps, let it go slack and the fish
   shakes free. Fish surge, thrash and tire — their stamina bar tells you
   when to press your advantage.
4. **Spend your coins** in the tackle shop (**B**) on a better rod, line,
   bait and lure — every upgrade really changes the simulation (reel speed,
   hook window, snap threshold, bite speed, rarity, fish size, coin value).
5. Fill the **collection log** (**L**), finish the three daily quests, and
   see the day out: at 20:00 the lanterns win and you get a day summary.

Keys: **Space / mouse** cast & reel · **B** shop · **L** log · **M** mute ·
**P** pause · **R** restart day · **1–4** buy in shop.

## Features

- 15 original species from Pebble Minnow to the crowned Old King of the
  Tide, across Common → Legendary rarity, each with its own palette, pattern
  (bars, spots, patches, scales, glow dots, whiskers, armour plates, crown),
  weight range, coin value, depth preference, time-of-day bias and fight
  strength.
- A living lake: layered mountains and pines, a sun that sets behind the
  ridge and reflects on the water, drifting clouds, birds, light rays,
  bubbles, lily pads, reeds, fireflies and a lantern that lights at dusk.
- Ambient fish silhouettes cruise the underwater world; the fish that takes
  your bait visibly circles the bobber before striking.
- Procedural WebAudio soundscape — lake ambience, bird chirps, cast whoosh,
  splashes, bite alarm, reel clicks, tension warnings and rarity-scaled
  catch jingles. No audio files.
- Daily quests, today's catch/weight/earnings counters, best-catch tracking,
  toasts, pause, and a day cycle (06:00–20:00) with an end-of-day summary.
- Pure offline static files: `game/index.html` plus modular ES modules in
  `game/src/` (`main.js` state machine, `scene.js` lake renderer,
  `fishdraw.js` parametric fish, `fishdata.js` species/gear tables,
  `ui.js` HUD & panels, `audio.js` synth). No libraries, no network.
- Demo states for screenshots: `?demo=1` waiting, `?demo=2` reeling,
  `?demo=3` legendary catch card, `?demo=4` tackle shop.

## Run it

Serve the `game/` folder with any static server (or `node serve.ts` from the
repo root), then open the page in a desktop browser.
