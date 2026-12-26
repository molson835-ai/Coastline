# CLG Island Scale and Exploration Flow

## Goal

Make the area beyond Coastline's compact city feel like a small, shaped place to explore instead of a wide, repetitive lawn. Preserve the city grid, player, vehicles, controls, existing interiors, and the north bridge contract.

## Evidence and direction

- The published game capture shows a broad, visibly tiled grass surface with no nearby destination in the player's forward view.
- The user reports that phone launches from GitHub and normal Chrome fail to render while Chrome incognito succeeds; this points to a stale service-worker/browser cache and motivates cache generation v84.
- The current CLG profile uses a 688–776 unit radial edge around a 480-unit street grid; most of the surface outside the city is low and visually uniform.
- The existing creek road, creek, waterfall cave, lighthouse, and plaza are not composed as a connected route.
- The user supplied the reference image during this revision: compact low-rise pastel town, rocky green cliff edge, turquoise water, central fountain, raised lighthouse, waterfall, and bridge connections. Use it as the visual target while preserving current controls and drivable bridge contracts.

## Scope

1. Reduce the ordinary island radius while keeping a narrow northern headland at the existing `z=-750` bridge landing.
2. Move the Monocacy creek and its approach into the compact island footprint, with the creek trail linking the city edge to the waterfall/cave route.
3. Add two low headlands that frame the north approach and give the lighthouse/bridge route a visible terrain silhouette.
4. Soften the discrete terrain texture sampling that reads as a checker pattern at normal play distance.
5. Reduce the dominating height of the city hall, market, hospital, and hotel; give the tallest roof silhouettes the pastel coastal palette from the reference image.
6. Keep every landmark footprint clear of the current roads and usable crossings; do not add a separate map, controller, or city preview.

## Files and systems

- `coastline-clg.js`: island radius profile, headland terrain, and vertex-color variation.
- `douglassville-layout.js`: creek and rural access coordinates.
- `coastline-city-reference-landmarks.js`: deterministic route geometry and landmark presentation.
- `coastline-retro-comic.js`: terrain-only texture filtering.
- `tests/coastline-clg.spec.mjs`, `tests/coastline-city-reference-landmarks.spec.mjs`, and `tests/coastline-retro-comic.spec.mjs`: footprint, route, and material contracts.

## Risk and verification

- Patch class: Large visual slice with a bounded acceptance boundary; highest risk is renderer/terrain grounding near the shoreline.
- Preserve the existing bridge edge and transition coordinates to avoid changing CTM behavior.
- Run focused Node tests first, then the full GitHub Actions workflows on the exact PR head.
- Inspect a browser capture of the candidate before requesting owner review. The repository has no `.game-dev` adapter and the local `game-dev` CLI is unavailable, so no sealed raster-diff evidence can be produced here.
- Keep the change in a draft PR until the owner reviews the visual result. Do not publish it to `main` as part of this patch.

## Acceptance

- Key civic buildings read as low-rise coastal landmarks with candy-color roof silhouettes.

- The island's normal edge radius is materially smaller than the current 688–776 units while the north bridge landing remains exactly supported.
- The creek, coast, and hills read as a connected exploration loop from the compact city.
- The terrain surface no longer presents a large checker pattern in ordinary play.
- Existing core roads, bridge approach, residential buildings, and landmarks remain traversable and collision-safe.
