# cloudburst-mail-flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Zehna/cloudburst-mail-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Zehna/cloudburst-mail-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Cloudburst Mail** is an original offline 3D seaplane courier flight game built with Three.js r175 (dual-file vendored ESM, zero CDN, zero build step). Pilot the **Kestrel M-4** vermilion-and-cream float biplane across a sunlit tropical archipelago through **3 distinct sorties** (*Reef Ring Express*, *Archipelago Mail Drop*, and *Golden Squall Beacon*), managing fuel, hull integrity, wind gusts, glowing wind boost rings, parachute barge drops, harbor fuel-buoy refueling, and precision cliffside landings on Beacon Bluff **RWY 35** guided by live 4-lamp PAPI glideslope lights and six illuminated brass 3D cockpit instruments.

## Features

- **Hand-built 3D Float Biplane & Panoramic Open Cockpit (`game/src/aircraft.js`)** — Tapered riveted fuselage, 7-cylinder radial engine, airfoil upper/lower wings with slim varnished-spruce struts & crossed rigging cables, curved glass windscreen, twin pontoon floats, spinning mahogany propeller + motion-blur disc, fluttering scarf pilot, brass throttle quadrant, and **6 live backlit brass cockpit instruments** (Airspeed, Artificial Horizon, Altimeter, Heading Compass, Fuel, Hull).
- **Rich Tropical Archipelago & Custom GLSL (`game/src/world.js`, `game/src/shaders.js`)** — 4-zone height+slope terrain with horizontal cliff strata, Beacon Bluff harbor village (terracotta cottages, blinking radio mast, dressed cargo pier, dirt footpath), 3 cruising sailboats with analytical **Kelvin V-wake** foam ribbons, Ghibli multi-cluster broadleaf trees + 6-frond coconut palms + shoreline boulders, 2-deck flat-bottom Henyey-Greenstein cumulus clouds, and Fresnel reef ocean.
- **3 Distinct Missions, Real Colliders & Seaplane Aerodynamics (`game/src/physics.js`)** — Energy-trading pitch/speed exchange, bank lift-loss & adverse yaw, `<18m` ground-effect flare cushion, `±π`-safe `dampAngle`, 3D obstacle colliders (Lighthouse, Tower, Hangar, Radio Mast, Sea Arch piers + `+500 THREAD THE NEEDLE` arch bonus), physical glancing bounce + 60 ms hitstop + progressive hull smoke/sparks, and true **seaplane water splashdown & sea takeoff**.
- **Tactical Baked Minimap & Unified Aviation HUD (`game/src/hud.js`)** — Pre-baked 256×256 hillshaded archipelago radar (player-centered north-up with RWY 35, active ring pulse, wind vector & player heading), unified `RWY 35 THR` threshold distance & live 4-lamp PAPI glideslope, scrolling HDG tape, `0.32s` spring Chase ↔ Cockpit transitions, boost speed-lines, cloud-pass mist, and `S/A/B/C` debrief ratings.
- **Offline Procedural Audio (`game/src/audio.js`)** — Web Audio piston hum, wind rush, rising pentatonic ring chimes, water splashdown burst, spark impact scrape, Sea Arch fanfare, stall/pull-up warnings, and touchdown chords.

## Controls

| Key | Action |
| --- | --- |
| `W / S` or `↑ / ↓` | Pitch nose down / up (or click & drag canvas) |
| `A / D` or `← / →` | Bank & coordinated turn |
| `Q / E` | Rudder yaw |
| `U / J` or `+ / -` | Throttle up / down |
| `Shift` / `Space` | Overdrive Boost |
| `F` / `Enter` | Drop Mail Sack (Sortie 2) |
| `B` | Runway Rollout Brake |
| `C` | Cycle Camera (`Chase` / `Open Cockpit` / `Wingtip`) |
| `1 / 2 / 3` | Switch Sortie |
| `M` / `P` / `R` | Mute / Pause / Restart |

## Run it

```sh
node serve.ts
# Then open http://localhost:8080 in desktop Chrome
```

Build and verify the deterministic `make.fun` dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qktnr34t&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
