# Waterfront Cave and Hidden Route — Design

**Status:** Proposed for owner approval  
**Base:** `main` at `26fc96f977eb0972bea45252149456618453b667`

## Intent

Make the existing Waterfront cave feel like a place worth exploring: a believable walk-in, a readable but mysterious interior, and one optional hidden route whose discovery rewards observation. The cave should reinforce Coastline's exploration-first identity rather than become a three-door checklist or a combat dungeon.

## Current state

- Waterfront already has one procedural mountain, a visible cave mouth, a shaped approach path, instanced rubble/plants, and explicit portal collision.
- The current Electric Lemonade dungeon is a single rectangular floor-and-wall volume with a sequence of box maze walls, a few stone landmarks, obscuring rocks, and the existing rocket-boots pickup.
- The existing transition manager owns entry/exit, and the existing Electric Lemonade state owns glow and boots behavior.
- Existing browser tests cover entry, exit, darkness/glow, boots pickup, and wall blocking.
- The earlier three-cave asset investigation found that the proposed GLB does not support three valid cave openings. Its unmerged PRs are not a sound foundation for this milestone.

## Goals

1. Keep one genuine, front-facing cave entrance and make the exterior approach, visible opening, collision, and entry spawn agree.
2. Make the interior read as a natural cave rather than a rectangular room with box partitions, while retaining clear navigation and low-power compatibility.
3. Add one optional side passage/loop that reconnects to the main route and provides a useful shortcut or alternate approach to the existing boot alcove.
4. Teach the player to notice the passage through environmental evidence—light reflection, mineral markings, water/drip cues, or sound—without map pins, HUD counters, or a permanent arrow.
5. Use the existing Electric Lemonade glow as a helpful exploration aid, not as a mandatory paywall or new purchase. The cave remains enterable without it; the clue must still have a fair non-purchase fallback.
6. Record the discovery using the existing secret graph/world-memory/Field Notes patterns, with stable IDs and save/reload behavior.
7. Preserve mobile controls, current transitions, cash, Electric Lemonade purchase behavior, rocket boots, and existing saves.

## Non-goals

- No three-entrance cave system, new world, combat, enemies, new currency, paid assets, runtime CDN, new dependency, or new hosted service.
- No engine rewrite, save-format replacement, broad art-style change, or unrelated vehicle/control changes.
- No merge or production deployment before the feature's automated gates and owner review are satisfied.

## Approaches considered

### A. Adopt the unfinished three-cave GLB/maze work

This would add more entrances and route volume, but the asset geometry does not provide three verified openings and the related PRs remain unmerged. It increases collision, spawn, asset, and mobile validation risk without improving the one cave players can reliably enter.

**Decision:** Rejected.

### B. Replace the cave with a new external asset kit

This could create a more authored interior, but requires license/provenance review, art-direction fit, package/cache work, and more geometry than this focused milestone needs.

**Decision:** Deferred. Reconsider only if the existing procedural geometry cannot meet the visual target.

### C. Upgrade the existing procedural cave and add one authored hidden loop

Keep the current world, entry/exit CTMs, cave floor, and Electric Lemonade state. Improve the interior using shared low-poly rock forms/materials and a small number of reusable meshes; shape a clearly walkable optional branch that reconnects near the boot alcove. Use an environmental clue and the existing persistence/Field Notes pipeline.

**Decision:** Recommended. It is the smallest reversible change and builds on systems already in the game.

## Player-facing design

The player approaches the same cave from the Waterfront path and enters on foot. The entrance remains visually obvious enough to understand, but the interior quickly becomes less regular than the current box maze.

The main passage leads toward the existing rocket-boots alcove. A side wall has a subtle seam, damp mineral streaks, and a faint reflection that becomes easier to notice when the player's Electric Lemonade glow is active. Following the sound/reflection leads to a narrow, walkable side passage. The passage bends behind a natural rock rib and reconnects with the main cave near the boot alcove, creating a genuine loop rather than a dead-end collectible pocket.

The side passage contains one small authored discovery and a short Field Note. The clue can be noticed without purchasing Electric Lemonade: ambient reflected light/water cues remain visible at low intensity, while the glow makes them clearer. The player is never blocked from the main cave or boots by missing the secret.

## Technical constraints and acceptance

- Reuse `coastline-world-transitions.js`, `coastline-island-regions.js`, `coastline-secret-graph.js`, `living-world.js`, and existing memory/Field Notes adapters where appropriate.
- Keep stable world IDs and transition IDs; do not change the persisted key or existing secret IDs.
- The cave floor, walls, landmarks, side route, and collision blockers must describe the same traversable footprint. No invisible wall may seal a visible opening; no visible solid rock may be walk-through.
- Validate player-radius clearance through the main path, side passage, loop junctions, boot alcove, and exit. Check spawn and return positions, repeated entry/exit, rapid re-entry, and failed-load recovery.
- Test both no-glow and glow states, with no free purchase or balance mutation.
- Test discovery gating, wrong-action safety, duplicate interaction, save/reload, and old-save compatibility.
- Keep mesh count and material count bounded; reuse geometry/materials and avoid per-frame clue logic.
- Automated browser checks are not a substitute for a real Android playtest. Phone readability and traversal remain an explicit release gate.

## Implementation choices left to the builder

- Choose exact world-space route coordinates only after mapping the current floor/wall layout and proving player-capsule clearance.
- Prefer existing low-poly Three.js geometry and instancing; do not add a third-party asset unless a demonstrated gap justifies it and its license is verified.
- Add the minimum secret-graph stage(s) needed for the optional route and reuse the current world-memory serialization.
- Keep test hooks deterministic and avoid changing production gameplay state solely for tests.
