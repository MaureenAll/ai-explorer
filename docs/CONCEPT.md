# ESA AI QUEST — Phase 1: Creative Concept & Visual Prototype

**Tagline:** Explore. Learn. Evolve.
**Formula:** retro-arcade gameplay × ESA space exploration × Mistral-inspired AI identity.
All characters, maze layouts and artwork are original.

## 1. Visual identity & palette

| Role | Color | Hex |
|---|---|---|
| Deep space background | space-950 | `#050B1A` |
| Cosmic blue surfaces | space-900/800/700 | `#0A1230` / `#111C4A` / `#1B2A6B` |
| Maze neon | neon blue | `#2E4BD7` |
| Luminous cyan accent | cyan | `#6EE7FF` |
| Violet accent | violet | `#8B7CFF` |
| AI portal / energy (Mistral-inspired, original) | coral / amber | `#FF7A3C` / `#FFB25E` |
| Retro arcade green | pixel | `#7CFC9A` |

Typography: **Press Start 2P** for pixel/arcade accents, **Space Grotesk** for readable body text.
A subtle scanline overlay and twinkling starfield give the "digital installation" atmosphere.

## 2. The maze (original layout)

A 21×17 neon maze generated with a seeded recursive-backtracker, floating in space inside
three concentric orbital rings. Corridors are glowing blue paths; walls are dark panels with
lit edges. Amber **knowledge pellets** pulse along corridors. Four glowing **answer gates**
(N/E/S/W) labelled A–D sit at the maze exits — when a question is live, participant avatars
pathfind through the maze (BFS) and cluster at the gate matching their answer. Gate pads
illuminate, grow and show live percentages.

## 3. The explorer character

Original bot/satellite-style avatar built from geometric shapes, customizable with:

- **6 silhouettes:** orb, pod, drone, sat, rover, astro
- **8 colors**
- **4 accessories:** none, antenna, visor, wings
- optional callsign (name)

Each avatar carries its name above it so participants can recognize themselves on the big screen.

## 4. Evolution stages

1. **AI ROOKIE** — base avatar
2. **AI EXPLORER** — soft glow
3. **AI PILOT** — amber orbit ring
4. **AI MASTER** — golden crown

Evolution is driven by participation and mission progression, not by correct answers.

## 5. Presenter screen layout

- Center: the PixiJS space-maze (occupies most of the screen)
- Top-left: ESA AI QUEST logo + current mission code/title
- Top-right: session timer + answers counter
- Top-center: current question banner (Motion-animated transitions)
- Bottom-center: answer zone legend A–D with animated percentages
- Bottom-left: QR code panel ("scan to join")
- Bottom-right: **SIMULATION MODE** badge (prototype only — clearly labelled simulated participants)

## 6. Smartphone participant flow

`#/join` → **Press Start** → callsign (optional) → avatar customization with live preview →
waiting room ("mission control will launch on the big screen") → question with big answer
buttons (multi-select supported) → **"Answer received!"** confirmation → progress →
final **AI Explorer profile** card (AI CURIOUS / EXPLORER / PRACTITIONER / NAVIGATOR) with
evolution badges. Learning profile only — never a performance evaluation.

## 7. Mistral-inspired elements (original artwork)

- Coral/amber **AI energy portals** as the recurring motif
- **AI MISSION CONTROL** assistant character planned for Phase 2 (introduces missions,
  explains LLM/hallucination concepts in simple language)
- No Mistral logos; no implication of official partnership or approved internal use

## 8. Motion & accessibility

- Motion (Framer) for UI transitions; PixiJS ticker for the world
- `prefers-reduced-motion` disables CSS animation/transition durations
- High-contrast large typography for projector readability

## 9. Prototype status & next phases

Phase 1 delivers the playable visual prototype with 14 clearly-labelled simulated explorers.
No real participant data is used or fabricated as live data.

- **Phase 2:** gameplay systems (collectibles, evolution unlocks, trainer controls)
- **Phase 3:** Node.js + Socket.IO backend, real sessions, QR join, ≥100 concurrent participants, SQLite→PostgreSQL
- **Phase 4:** full 10-question journey, explanations, final profiles, performance & mobile testing, deployment docs

## Run

```bash
npm install
npm run dev      # presenter screen on :5173, participant on :5173/#/join
npm run build
```
