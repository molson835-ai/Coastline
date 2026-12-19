# Coastline Hidden Discoveries — Design

## Intent

Make Coastline rewarding to explore by adding many independent, optional discoveries. The first playable slice adds six small, original discoveries to the existing City world and a private Field Notes notebook that records only what the player has actually found.

## Goals

- Add six distinct environmental discoveries that can be found in any order.
- Make each discovery a physical, visible world object with a meaningful on-foot interaction.
- Use the existing replayability memory and local save key so discoveries persist between sessions.
- Show only found entries in Field Notes; do not expose a checklist, remaining locations, quest chain, map pins, or compulsory objective.
- Place discoveries deterministically in safe, reachable off-road positions and fail closed if a valid position cannot be found.
- Keep the system data-driven so future discoveries can be added without rewriting interaction logic.

## Non-goals

- No master mystery, missions, currency rewards, vehicle unlocks, new world regions, procedural executable code, multiplayer, remote live-ops, paid APIs, or new dependencies.
- No edits to the active cave/CTM work in PRs #146 and #147.
- No changes to vehicle steering, driving, mobile controls, physics, or existing world transitions.
- No third-party art or audio assets in this slice.

## Player experience

The player notices a distinctive object while exploring. Getting close on foot enables the existing USE interaction. Interacting records a short original field note, hides the found object, and updates the Field Notes panel. The panel contains only discoveries already made. Players can ignore all six and continue playing normally.

The six initial discoveries are:
1. **Creekside Radio** — a weathered radio with a fragment of an old local broadcast.
2. **The Brass Key** — a small key with a note about a door that no longer exists.
3. **The Last Postcard** — an old postcard describing a familiar place from a different time.
4. **The Empty Birdhouse** — a birdhouse with a handwritten observation.
5. **The Railway Token** — a worn token and a short note about the old rail corridor.
6. **The Hilltop Viewfinder** — a simple viewing instrument and a note about the changing landscape.

These are independent discoveries, not sequential clues.

## Approaches considered

1. **Fixed world coordinates:** simplest, but fragile when buildings, trees, or roads change.
2. **Unconstrained random placement:** creates variety but risks blocked, unreachable, or arbitrary placements.
3. **Authored anchor zones with deterministic, collision-validated placement:** preserves the intended character of each discovery while allowing small seed-based variation and safe placement. **Selected.** It best fits Coastline's deterministic world and quality-gate architecture.

## Architecture and implementation calls

- Add a small pure module, `coastline-discovery-engine.js`, containing the frozen six-entry catalogue, deterministic candidate placement, and a helper that returns only discovered catalogue entries.
- Placement uses authored anchor zones, a stable seed, the existing `worldModel` region/bounds/road queries, and a caller-provided collision predicate. It enforces a minimum separation between placed objects. If no valid position is found for an entry, that entry is omitted rather than placed unsafely.
- The game shell creates lightweight Three.js props from primitive geometry; no external assets, per-frame generation, or new dependencies.
- Discoveries use the existing `replayability.memory` adapter and `coastline-world-memory-v1` localStorage snapshot. No new persistence mechanism is introduced.
- The existing USE interaction handles discovery before other nearby interactions, but only while on foot in the City world.
- Add a compact Field Notes toggle/panel. It lists found notes only and is keyboard-, touch-, and screen-reader-accessible.
- Add the new module to the service-worker core asset list and increment the static cache version.

## Constraints and acceptance criteria

- Existing game controls, transitions, caves, vehicles, NPC interactions, and saves remain intact.
- No added runtime dependencies, paid services, external accounts, or external assets.
- Same seed and world inputs produce the same positions.
- No placement may be out of bounds, on a road corridor, blocked by an existing collider, or too close to another discovery.
- Discovery cannot be recorded twice; reloading restores found state and hides found props.
- Field Notes never lists undiscovered entries.
- Unit tests cover catalogue validity, deterministic placement, collision/bounds/road rejection, spacing, fail-closed behavior, and discovered-only notes.
- Browser tests cover interaction availability, discovery recording, notebook privacy, and save/reload persistence.
- Run the relevant systems tests, the full repository test suite, and CI on the review branch. Do not merge or deploy as part of this work.

## Builder-owned details

The implementer may choose exact mesh proportions, material colors, small anchor offsets, and concise note wording, provided the six discovery identities, original tone, safety constraints, and acceptance criteria above remain true.
