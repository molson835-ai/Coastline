Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
# CLG — Coastline Landscape Generation

Date: 2026-12-23
Status: Active visual and technical direction
Tracking: GitHub issue #193

## Definition

**CLG (Coastline Landscape Generation)** is Coastline's reusable approach for building real, playable 3D environments in a lush, colorful, polished animated-adventure style, with kawaii and cartoon charm. When the owner says "make this in CLG", the request means to create the actual in-game 3D environment, not just a concept image or a decorative overlay.

## Visual direction

- Saturated but harmonious coastal colors: sea-glass water, warm sand, vivid grass, pastel flowers, coral, buttercream, lilac, and friendly deep greens.
- Organic, sculpted silhouettes: coves, beaches, headlands, rolling hills, cliffs, rock shelves, waterfalls, and distinctive landmarks.
- Layered vegetation and readable environmental detail; use rounded, playful shapes without making the world visually noisy.
- Kawaii/cartoon accents should feel integrated into the world: friendly flowers, whimsical props, charming signs, soft-edged rocks, colorful rooftops, and memorable points of interest.
- Keep the existing retro-comic/toon rendering identity compatible with the new direction.

## Non-negotiable implementation rules

1. **Actual 3D:** landscape elements must be real Three.js geometry, meshes, materials, and objects. A flat image is not a substitute for traversable terrain.
2. **One source of truth:** rendered terrain, height sampling, collision boundaries, bridge approaches, and navigation must agree.
3. **Playable first:** roads, beaches, cliffs, caves, bridges, and paths must have deliberate collision and traversal behavior. Decorative geometry must not accidentally block intended routes.
4. **Deterministic generation:** use seeded, controlled variation so a world can be reproduced and regression-tested.
5. **Performance-aware:** prefer shared geometry, instancing, sensible segment counts, level-of-detail/culling, and mobile-safe shadow/draw-call budgets.
6. **Incremental adoption:** build a representative area, test it, review it in the real game, then extend the same generator and style system.
7. **Project continuity:** preserve existing player, vehicles, Cherry, interiors, secrets, saves, world transitions, and gameplay systems unless a specific integration change is required.
8. **Free-first:** use existing Three.js and project tooling, open-source resources, and original procedural geometry. No paid assets, APIs, subscriptions, or new runtime dependencies without owner approval.

## Current City Island profile

- The city core remains centered at world origin and keeps its functional 480-unit street grid.
- The ordinary irregular shoreline is now about 425–535 units from the city center. A narrow northern headland preserves the existing bridge landing at z=-750 without carrying a full ring of empty grass around the city.
- A 38-unit sandy slope forms the beach/water transition. The old 1,500-unit square terrain plane remains only as a sampling grid; terrain outside the CLG island is lowered below the ocean plane and is not walkable land.
- The creek and cove trail loop stays inside the smaller island and reaches the waterfall cave; the lighthouse marks the north bridge approach.
- The shoreline is dressed with instanced rock formations, and outer green areas receive sculpted headlands, hill color variation, and kawaii flower clusters.
- City bridge deck width is 9.5 units and the city approach flares to 16 units.

## City Island acceptance

- Core roads and buildings remain supported by a level, walkable surface.
- The island's outer grassy area is materially smaller than the previous square landmass.
- Beach, shoreline, ocean, and hills form a coherent 3D silhouette from the player camera.
- The north bridge landing aligns with the terrain and supports comfortable vehicle entry.
- Movement collision blocks travel into open water while allowing the bridge corridor and beach shelf.
- Trees and ground cover do not spawn underwater or outside the island.
- The landscape generator ships in the offline service-worker core and downloadable HTML5 package.
- Engine, system, browser, packaging, and mobile preview checks pass before owner review.
