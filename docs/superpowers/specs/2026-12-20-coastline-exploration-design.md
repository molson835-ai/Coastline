# Coastline Exploration and Secrets — Design

Date: 2026-12-20

## Intent

Make Coastline feel like a place worth wandering through, not simply a road network with collectibles. The central loop is: notice something unusual, investigate it, connect clues, reach a place or understand a story, and sometimes unlock a new route or meaningful world change. Driving and walking should both be useful ways to explore.

The current Coastline identity remains: coastal open-world driving/adventure, a cinematic graphic-novel visual direction, a living world, browser-first delivery, and mobile playability. The user has approved a broad overhaul in pursuit of the best overall look and feel, with exploration and secrets as the priority.

## What exists today

- `game-v3.html` is the active Three.js game shell and still owns substantial scene construction, interactions, player movement, and rendering.
- `world-model.js` provides deterministic terrain, regional, road-corridor, and spatial data, but rendered surfaces, collision, walkable areas, and some placements are not yet one fully authoritative topology.
- `world-engine.js` provides renderer-agnostic spatial/entity services and simulation/render LOD concepts.
- `coastline-discovery-engine.js` contains six deterministic, independent discoveries with safe placement checks. Field Notes are intended to reveal only entries already found.
- `replayability-engine.js` contains world memory, sparse encounter selection, rumors, and two multi-stage mystery seeds; not all of those concepts are integrated into the playable game.
- `coastline-world-transitions.js` and `coastline-island-regions.js` provide world roots, islands, cave thresholds, and transition-related geometry contracts. The current three-cave work still needs complete walkability and transition validation.
- `docs/ART_DIRECTION.md` defines Coastline's original graphic-novel treatment over a believable coastal foundation.
- Existing tests cover deterministic discovery placement, memory, transitions, and selected browser scenarios.

## Player experience

A player can:
1. Drive along a coast road and notice a landmark, unusual light, damaged sign, animal trail, radio fragment, or a place that looks reachable.
2. Stop, leave the vehicle, and investigate on foot without fighting invisible collision or ambiguous controls.
3. Find clues that are understandable in hindsight. A clue may suggest a direction, time, sound, object, route, or person—not a glowing quest marker.
4. Follow an optional chain of observations to a hidden location, a shortcut, a cave chamber, a rare encounter, or a story fragment.
5. Record discoveries in Field Notes after meaningful player action. Notes preserve what was learned without exposing undiscovered content.
6. Return later and see persistent consequences: a shortcut stays known, an NPC remembers, a light changes, or a previously inaccessible path becomes usable.

### Experience sketch

- **From the road:** a distant light flickers behind a ridge; a small roadside object is visible only from a particular approach.
- **On foot:** a faint trail, a sound, or a physical clue makes the player curious. The player can inspect or interact.
- **Connecting clues:** a note, landmark silhouette, environmental pattern, or rumor points toward a plausible next step.
- **Payoff:** the player reaches a hidden overlook/cove/cave, discovers a route, or learns a short environmental story. No forced popup or map checklist is required.

## Design principles

1. **Curiosity before checklist completion.** Do not expose all secrets as pins, counters, or a remaining-items list.
2. **Fair clues.** Each mystery has a readable signal, a plausible interpretation, a player action that tests it, and a satisfying payoff.
3. **Multiple ways to notice.** Combine silhouette, lighting, sound, environmental props, route geometry, wildlife behavior, and NPC rumors. Never rely on a single tiny visual detail on a phone.
4. **Traversal is content.** Hidden footpaths, climbable approaches, cave portals, bridges, overlooks, and shortcuts must be physically walkable and share collision truth with their visible geometry.
5. **Optional, not obscure for obscurity's sake.** Secrets can be missed without blocking the main game. Clues should reward attention rather than require pixel hunting or external guides.
6. **World reacts causally.** NPCs, wildlife, weather, time, and player history may alter what is seen, but must not create unfair or random dead ends.
7. **Authored quality with systemic variation.** Signature mysteries and landmarks are hand-authored; sparse encounters can recombine a small, tested set of authored parts deterministically.
8. **Mobile-first readability.** Interactions, clue props, contrast, camera framing, and touch controls must work at phone viewport sizes.
9. **Performance is a design constraint.** No per-frame story generation; evaluate encounters on bounded cadence; use shared geometry/materials, LOD, and region streaming.
10. **Original work.** Keep Coastline's own world, characters, clues, art, and audio. Third-party code and assets require verified compatible licenses and attribution.

## Secret categories

- **Ambient finds:** a self-contained object, view, or short environmental story.
- **Linked mysteries:** several clues that form a fair optional chain.
- **Traversal secrets:** hidden paths, cave entrances, bridges, ledges, tunnels, or shortcuts.
- **Environmental puzzles:** simple observations and interactions that alter a door, route, mechanism, light, or world state.
- **Living-world encounters:** rare wildlife behavior, roadside events, rumors, or NPC follow-ups that depend on time, region, weather, and player history.

## Approaches considered

### A. Full engine rewrite
Replace the current runtime and world systems in one large migration.

- **Trade-off:** could create a cleaner architecture, but it risks breaking the existing browser game, controls, assets, and tests before the new experience is proven.
- **Decision:** rejected for now. The current game has useful systems and existing browser coverage; a rewrite is not the smallest safe route.

### B. Add more standalone collectibles and map markers
Increase the number of objects and show their locations in the HUD/map.

- **Trade-off:** quick content volume, but it turns discovery into checklist cleanup and does not solve traversal or world consistency.
- **Decision:** rejected as the primary direction. Small ambient finds remain useful, but they should not dominate the exploration loop.

### C. Staged, integrated exploration overhaul
Keep the browser-first Three.js runtime and selectively strengthen the shared world topology, secret/mystery model, traversal, Field Notes, and sparse living-world encounters.

- **Trade-off:** progress is incremental and the monolithic shell remains during early stages, but every slice can be playable, tested, and reviewed independently.
- **Decision:** chosen. It best protects the existing game while making exploration and secrets the defining experience.

## Scope

### Goals
- Reliable startup and complete local module loading in persistent browser profiles.
- One trustworthy source for terrain, visible paths, collision, cave thresholds, valid spawns, and transition corridors.
- A reusable data-driven secret/mystery progression model with deterministic state and versioned persistence.
- At least one polished multi-stage mystery with a meaningful traversal payoff.
- More discoverable hidden routes and cave spaces, with all entrances and returns walkable.
- Field Notes that record discoveries only after meaningful actions.
- Sparse, contextual, repeatable living-world encounters.
- Distinct coastal landmarks and readable environmental storytelling.
- Automated regression tests plus explicit real-phone playtest gates.

### Non-goals
- Replacing Three.js or the browser delivery model in the first milestones.
- Turning Coastline into a combat-heavy game or a conventional quest-marker map.
- Requiring a paid backend, hosted AI, new subscriptions, or always-online account.
- Copying proprietary game assets, characters, dialogue, maps, or code.
- Treating headless browser tests as proof of visual quality or real-device performance.

## Constraints and quality gates

- Preserve the playable main branch and keep changes in focused pull requests.
- The owner has granted standing authorization to merge and deploy Coastline changes once the applicable acceptance gates pass; unfinished, failing, or unverified work must remain out of production.
- No paid services or dependencies without approval.
- Keep mobile controls and low-power quality paths.
- Seed procedural placement and encounter selection so failures are reproducible.
- A secret is not complete until its approach, interaction, state persistence, and payoff work on foot and, where relevant, by vehicle.
- A cave is not complete until every intended portal can be entered, traversed, exited, and re-entered without invisible walls or invalid spawn points.
- Every third-party asset/code license must be checked independently before adoption.
- Automated checks must retain logs/screenshots/traces for failures where supported; visual art direction still requires a real-device review.


## Cave asset audit (verified 2026-12-20)

The current Waterfront GLB is titled **3 Evil Rock Mountains with Cave (Stylized)** and is licensed CC BY 4.0. Inspecting its actual GLB node/mesh metadata shows three mountain groups, but only one renderable mesh is named as a cave mesh (`CaveMountain1`); the other two renderable meshes are named with rock-mountain materials. Therefore, mountain count is not a valid proxy for cave-entrance count. The current three-entrance implementation incorrectly assigns one entrance to each mountain group, which explains why the side entrances have no genuine opening. The center entrance is also rejected by the current mesh-surface corridor probe, so its threshold/collision treatment still needs a real geometry and browser test rather than a guessed offset.

- Existing asset source/license: https://sketchfab.com/3d-models/3-evil-rock-mountains-with-cave-stylized-c41cba36d5dd48b1a07241c353689709 — CC BY 4.0; the model page reports 149.8k triangles.
- Candidate exterior: https://tevy.dev/models/cave-entrance — CC0 1.0; published LODs include 4,999-triangle and 1,296-triangle versions; its cave mouth is described as 6 m wide by 4 m high, with a passage that narrows and closes about 8 m in.
- Candidate exterior: https://www.innerscene.com/tools/library/3d-parts/cave-entrance-rock-formation-598c765a — CC0; 2.7 MB GLB, 3.4 m wide by 2.7 m high cave mouth, 11.4 × 5.4 × 5.1 m overall.
- Candidate modular interior kit: https://3dassets.dev/packs/cave-and-crystal-networks — CC0 1.0; 94 GLBs, 4.1 MB total, 76,614 triangles. It includes 2.9 m clear-width tunnels, T-junctions, chambers, and cave-mouth modules. All 94 assets are reported as AI-generated and use a pixel-textured style, so visual fit must be reviewed before adoption.

No new asset has been copied into the repository or adopted. Treat these as candidates until geometry, visual fit, mobile cost, attribution, and local-cache behavior are independently verified. Prefer local vendoring over a new runtime CDN dependency when a supported binary-upload path is available.

## Implementation calls left to the builder

- Keep current world coordinates and migrate one world consumer at a time.
- Prefer pure deterministic modules for placement, clue progression, and memory; keep rendering and audio adapters in the game shell.
- Use existing `createWorldModel`, `createWorldMemory`, `advanceMystery`, `chooseDiscoveryPlacements`, and transition APIs where they fit; do not duplicate them.
- Start with one fully polished mystery and one traversal secret before multiplying content.
- Do not add dependencies until the existing platform and modules prove insufficient.
