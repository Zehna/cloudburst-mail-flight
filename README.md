# cloudburst-mail-flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Zehna/cloudburst-mail-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Zehna/cloudburst-mail-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Cloudburst Mail** is an original offline 3D seaplane courier flight game built with Three.js r175 (dual-file vendored ESM, zero CDN, zero build step). Pilot the **Kestrel M-4** vermilion-and-cream float biplane across a sunlit tropical archipelago through **3 distinct sorties** (*Reef Ring Express*, *Archipelago Mail Drop*, and *Golden Squall Beacon*), managing fuel, hull integrity, wind gusts, glowing wind boost rings, parachute barge drops, harbor fuel-buoy refueling, and precision cliffside landings on Beacon Bluff **RWY 35** guided by live 4-lamp PAPI glideslope lights and six illuminated brass 3D cockpit instruments.

## Features

- **Hand-built 3D Float Biplane (`game/src/aircraft.js`)** — Tapered fuselage with riveted livery decal, 7-cylinder radial engine, airfoil upper/lower wings, moving ailerons/elevator/rudder, twin curved pontoon floats, spinning mahogany propeller + motion-blur disc, fluttering scarf pilot, and **6 live backlit brass cockpit instruments** (Airspeed, Artificial Horizon, Altimeter, Heading Compass, Fuel, Hull).
- **Custom GLSL Atmosphere & Reef Ocean (`game/src/shaders.js`)** — Rayleigh/Mie sky dome with cirrus wisps, Henyey-Greenstein-inspired sunlit cumulus clouds, volumetric rotating lighthouse beam, and animated Fresnel turquoise lagoon water with per-island shallow reefs and surf foam rings.
- **3 Distinct Missions + Resource Loop (`game/src/physics.js`)** — Trade Winds ring run, Archipelago parachute Mail Drop over floating bullseye barges (`F`/`Enter`), and crosswind Sunset Golden Squall with rain streaks; fuel consumption vs boost overdrive, hull damage & smoke, harbor buoy refueling, and detailed touchdown/crash telemetry.
- **Offline Procedural Audio (`game/src/audio.js`)** — Web Audio piston hum, wind rush, rising pentatonic ring chimes, drop whistle, refuel chime, stall/pull-up warnings, and touchdown chords.
- **Clean Glassmorphic Avionics HUD (`game/src/hud.js`)** — Scrolling HDG compass tape with target bug, ALT (M/FT), SPD (KT), VSI, Fuel/Hull/Throttle bars, mini brass attitude backup card, SVG pitch ladder, 3D-projected waypoint bracket, and PAPI glideslope readout.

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
