# Coastline: Kawaii Coastal Architecture and Exploration — Design

Date: 2026-12-22
Status: Integrated vertical slice with compact-city redesign in progress
Tracking: GitHub issue #189

## Product direction

Keep Coastline recognizably Coastline. The existing world, terrain, roads, landscape rendering, lighting, player character, camera, movement, vehicles, Cherry companion, interiors, and world-transition systems remain authoritative. The kawaii direction is an art and exploration layer applied inside that game, not a replacement world or a second player controller.

The strongest visual change belongs in the buildings and small environmental details: friendly coastal storefronts, rounded pastel rooflines, playful roof ornaments, flower boxes, warm windows, readable signs, and small landmarks. The existing landscape and retro-comic rendering style should remain intact so the result feels like Coastline wearing a more charming architectural identity.

## Experience pillars

1. **Coastline continuity:** reuse the current renderer, terrain, landscape, player asset, camera, movement, collision, interaction, and save systems.
2. **Kawaii architecture:** a deliberate sea-glass, shell-pink, buttercream, lilac, coral, and kelp palette; soft roof silhouettes; chunky trim; flower boxes; warm windows; playful storefront details.
3. **Landscape restraint:** do not repaint or replace the existing terrain, roads, trees, hills, sky, or lighting language to imitate a separate demo.
4. **Exploration over pop-ups:** discoveries should use the existing clue, Field Notes, secret graph, and persistence systems. Clues should be readable in-world and unlock in sequence.
5. **Meaningful secrets:** multi-stage environmental mysteries should reward observation and walking. Later stages remain hidden until their prerequisites are completed.
6. **Companion continuity:** Cherry's existing follow, observation, memory, and dialogue behavior remains intact. Her independent island and portal remain a later feature.
7. **Incremental migration:** keep the production world safe; review the integrated slice before extending the same building language to more districts.

## Current integrated slice

- `coastline-kawaii-district.js` owns the deterministic shared palette and building-style selection.
- The live `game-v3.html` building generator uses the style selection to give low-rise buildings pastel facades, rounded roof caps, small roof ornaments, and flower-box details.
- Building positions, footprints, doors, interiors, collision records, and interaction flow remain owned by the existing game.
- A three-stage city mystery, **Whispers of Shellwater**, uses the existing discovery and secret progression systems:
  1. Observe the bell above the blue door.
  2. Inspect the three-shell pavement mosaic after stage one.
  3. Discover the hidden courtyard after stage two.
- The bell and mosaic use authored 3D discovery props in the live world. The final courtyard is currently a persistent discovery/reward flag, not yet a traversable hidden interior or shortcut.

## Visual system

Shared palette:
- Sea glass #73cbd0
- Deep lagoon #286b82
- Sea foam #e7fbeb
- Shell pink #ff9fbd
- Coral pop #ff6f79
- Buttercream #ffe6a6
- Lilac shade #9b8bd1
- Kelp green #69ad83
- Ink berry #49364f

Use the existing retro-comic/toon materials and current Coastline lighting. Favor a small number of distinctive architectural forms over a global filter or wholesale landscape restyle. Keep signage legible and decorative props sparse enough to protect mobile performance.

## Architecture and rollout

- Reuse the current Three.js 0.170 scene and world systems.
- Keep the current player asset and heading/camera behavior; do not use a screen-facing player plane.
- Keep existing terrain and roads as the visual baseline.
- Make the kawaii building style deterministic and renderer-independent at its data boundary.
- Add clues through the existing discovery catalogue and secret graph.
- Keep service-worker cache and package references synchronized with runtime modules.
- Do not merge or deploy to production before owner review.

## Acceptance gates

- Deterministic style and discovery tests pass.
- Shellwater stages are gated, action-validated, and persisted by the existing secret graph.
- The live game loads the shared style module and renders all authored clue props without console errors.
- Existing player character, heading rotation, camera, movement, collision, vehicle, Cherry, interior, and world-transition behavior remains unchanged.
- Desktop and Android review show readable kawaii buildings and clue props without landscape-style drift, clipping, or unacceptable frame-rate loss.
- Production remains unchanged until the owner approves the integrated preview.

## Compact city and island-based expansion

The previous city street grid was visually oversized for its actual gameplay footprint. The city is now designed as a compact, walkable hub:

- Five street coordinates at -240, -120, 0, 120, and 240 form a 480-unit core.
- Each of the ten block streets terminates at the outer block corners; no street mesh continues hundreds of units beyond the last useful block.
- The only long city-exit road is the clearly marked approach to the Residential Island bridge. Outside the compact core, the only remaining regional road is Monocacy Creek Road, which leads to the active Creekside Overlook / Monocacy Hill exploration area; boundary dead ends, inactive bypass roads, and the non-playable rail corridor are removed.
- Buildings and parking are moved into the compact footprint while retaining the same twelve functional destinations and their interiors/garage links.
- Sidewalks, curbs, drains, and road markings are sized from the same compact grid so they do not preserve the old oversized layout.
- Dynamic weather remains disabled; clear sky/day-night visuals remain.

Future world expansion should favor separate, smaller islands or districts activated through the existing world-root/transition system. Each new island should be a dense gameplay space with its own purpose, discoveries, traversal loop, and functional destinations, rather than increasing the size or simultaneous render load of the main city. This phase does not add an empty island placeholder; new islands should arrive with playable content.

## Compact-city acceptance

- All ten city streets have explicit destinations and stop at +/-240.
- The bridge approach is the only long city-exit road and names Residential Island as its destination; the sole regional road leads to the active Creekside Overlook discovery.
- The city road coordinates, building positions, sidewalks, parking, street lighting, traffic signals, parked cars, traffic, and pedestrians remain within the compact hub.
- All twelve functional buildings remain enterable/visible and the three garage sites remain assigned to their intended buildings.
- Road, node, building, and render counts are exposed to browser regression tests.
- Service-worker core cache includes the city-road module and uses a bumped cache version.
