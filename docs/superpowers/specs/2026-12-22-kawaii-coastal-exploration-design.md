# Coastline: Compact Kawaii Coastal Exploration — Design

Date: 2026-12-22
Status: Approved direction; vertical-slice implementation in progress
Tracking: GitHub issue #189

## Product direction
Coastline becomes a compact, walk-first coastal exploration game with a consistent 8-bit kawaii visual identity. The goal is not to maximize map area or driving distance. The goal is to make each short walk rewarding through authored spaces, readable landmarks, enterable buildings, environmental storytelling, secrets, and optional puzzles.

Cherry remains a full companion. Her player-facing behavior is not replaced by her independent life. Her personal island and quest-gated portal are a later destination feature, not part of the first district prototype.

## Experience pillars
1. Walk-first density: connected footpaths, short sightlines, varied micro-spaces, and points of curiosity every short walk.
2. Kawaii pixel identity: pastel coastal palette, chunky silhouettes, nearest-neighbor textures, crisp pixel props, warm shop windows, playful signage, and original decoration.
3. Exploration over driving: no oversized parking lots or road-first block planning in the new slice. Vehicles remain optional and outside the core foot-exploration loop.
4. Secrets with fair clues: ambient finds, hidden approaches, small observation puzzles, and environmental stories; no spoiler pins or checklist HUD.
5. Believable walkability: visible routes, collision, interaction reach, and respawn positions must agree.
6. Companion continuity: Cherry accompanies the player when needed, remembers grounded observations, and remains available; the independent island is a later separate feature.
7. Incremental migration: preserve current world, save data, discovery systems, island transitions, and browser fallback while proving one compact district first.

## First slice: Shellwater Village
A 180 x 160 world-unit village organized around a harbor gate and timber boardwalk, shell-shaped square, short main street, old quarter and boathouse lane, planted garden route to a sunset overlook, coastal cove, and hidden tide-tunnel approach.

The layout contract defines nine connected route nodes, eight pedestrian links, seven building footprints, and five discovery pockets. It is renderer-agnostic and deterministic so one contract can drive rendering, collision, interactions, and tests.

## Visual system
Core palette: sea glass #73cbd0; deep lagoon #286b82; sea foam #e7fbeb; shell pink #ff9fbd; buttercream #ffe6a6; ink berry #49364f. Supporting accents: coral pop #ff6f79; lilac shade #9b8bd1; kelp green #69ad83.

Use existing shared retro-comic/toon materials as shading base, with pixel-block textures, repeated facade modules, chunky roofs, awnings, window boxes, flower pots, signs, benches, lamps, fences, and distinct roofline silhouettes. Keep HUD text crisp and separate from the 3D world. Avoid a global low-resolution post-process. Respect reduced-motion preferences, retain keyboard focus visibility, and keep mobile browser zoom available.

## Architecture and rollout
- Add renderer-agnostic district data first.
- Adapt a reversible preview/world root to consume the data.
- Keep route topology authoritative for visual paths and collision.
- Reuse existing discovery and secret graph systems for interactions.
- Add runtime modules to service-worker required precache and HTML5 packaging when runtime integration occurs.
- Do not migrate or delete the current city until the new slice is accepted.

## Non-goals for the first slice
Full-city rebuild; deleting existing content or saves; rewriting movement, camera, vehicle, NPC, or save systems; Cherry's island portal or autonomous construction runtime; new dependencies, paid services, third-party runtime assets, or always-on servers.

## Acceptance gates
- Deterministic layout and validation tests pass.
- Route nodes are in bounds and edges form one connected pedestrian network.
- Building footprints are in bounds and do not overlap.
- Rendered route and collision truth match.
- At least one interior and multiple foot-only discoveries work.
- Existing Cherry, discovery/secret, island transition, and save regressions pass.
- Desktop and phone browser smoke show no console errors, clipping, or unreadable clue props.
- HTML5 package and service-worker cache include new runtime modules.
- Low-power/mobile performance remains within existing quality guard.
