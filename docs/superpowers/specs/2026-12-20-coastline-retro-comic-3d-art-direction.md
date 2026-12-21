# Coastline Retro Comic 3D Art Direction — Design

Date: 2026-12-20

## Intent

Give Coastline one coherent, memorable visual identity: a fully three-dimensional coastal adventure rendered with a retro comic-book / 8-bit-inspired visual language. The game should feel like a playable illustrated adventure, not a flat 2D pixel game and not a realistic simulator.

The owner approved this direction on 2026-12-20.

## Player-facing result

- The island, city, coast, roads, caves, buildings, vegetation, water, wildlife, vehicles, characters, effects, and interface share one visual language.
- Geometry and camera remain genuinely 3D. Players retain free exploration, driving, walking, caves, vertical spaces, and CTM world transitions.
- Surfaces use bold, readable color blocks, restrained palettes, chunky low-resolution texture detail, and selective pixel/halftone patterns.
- Lighting uses a small number of clear tonal bands (cel/toon shading) with comic-style highlights and shadows.
- Important silhouettes receive clean ink-like outlines. Avoid outlining every mesh edge; use selective outlines so dense scenes remain readable and do not incur unnecessary draw calls.
- Discovery cues use the existing semantic color families (blue, green, yellow, orange, purple, red, gold/white) and redundant shape, lighting, animation, and audio cues. Color is never the only signal.
- HUD and interaction text remain crisp and readable on phones; the world can have pixel texture without making small UI text blurry.

## Approaches considered

### A. Render the entire game at a very low resolution and upscale it

- Advantages: strong immediate pixel-art effect; potentially lower fill-rate and pixel workload.
- Trade-offs: blurs or aliases fine geometry, can make phone controls and visual clues harder to read, and does not itself simplify expensive scene construction or draw calls.
- Decision: not the default. It may be an optional, measured effect for selected scenes or a future quality mode.

### B. Replace the game with newly modeled low-poly/pixel assets

- Advantages: strongest art-direction control and potentially lower asset complexity.
- Trade-offs: large asset-production effort; risks replacing working landmarks, cave geometry, vehicles, characters, and exploration content; requires broad visual and gameplay revalidation.
- Decision: not the first step. Upgrade existing assets incrementally and replace only where a specific asset fails the style or performance target.

### C. Hybrid 3D comic rendering and asset treatment (recommended)

Keep the existing Three.js runtime and world geometry. Introduce a small, shared stylization layer: controlled toon/cel shading, a restrained palette, selective outlines, and low-resolution texture/pixel treatments on world materials. Keep UI crisp. Apply the treatment incrementally through shared material/render helpers and asset families, not through a risky whole-engine rewrite.

- Advantages: delivers the approved look while preserving world content and gameplay; can be tested in slices; allows measured performance trade-offs.
- Trade-offs: existing asset/material diversity means the style will need gradual normalization; shader and outline costs must be budgeted on mobile.
- Decision: recommended and selected as the implementation direction.

## Goals

1. Establish shared palette, material, shading, outline, and texture rules.
2. Apply them consistently to the active world and all major visual categories.
3. Preserve 3D depth, silhouettes, landmarks, and readability.
4. Keep mobile HUD, controls, and discovery clues legible.
5. Improve or at least preserve measured startup reliability and frame-time behavior.
6. Reuse existing assets and free/open-source tools; do not add paid asset services, paid APIs, subscriptions, or runtime CDN dependencies.
7. Preserve existing exploration, secret, vehicle, character, wildlife, cave, and CTM functionality.

## Non-goals

- No engine rewrite.
- No flattening the game into 2D.
- No change to world coordinates, collision, traversal, vehicle physics, controls, CTM lifecycle, discovery logic, or save data as part of the art pass.
- No broad asset replacement before a visual and gameplay review.
- No global resolution reduction as a substitute for diagnosing startup or rendering defects.
- No copied third-party characters, brands, or protected visual assets.

## Technical constraints and implementation calls

- Active game shell: `game-v3.html`, using Three.js 0.170.0, with existing cinematic/post-processing code and a separate low-power path.
- Preserve the current renderer and adaptive quality behavior. Do not add an always-on heavyweight post-processing pass to mobile without measurement.
- Prefer shared, reusable material helpers and shader code. Apply changes in small asset-family slices.
- Use selective silhouette outlines or baked/geometry-based treatments where cheaper than a full-screen edge pass.
- Use low-resolution, tileable, palette-limited textures and procedural patterns where suitable. Keep UI assets/text separate from world texture scaling.
- Retain existing shadows, water, fog, and bloom only where they support the comic palette; tune rather than blindly remove.
- Keep the existing service-worker cache/versioning and local asset precache contracts correct whenever runtime modules change.
- Any new third-party asset must have a verified compatible license and attribution. Prefer existing project assets and original procedural treatments.

## Delivery sequence

1. **Stability gate:** resolve the reported startup/input regressions and validate the separate cave/CTM work. Art changes must not mask these issues. The current steering correction is in PR #171 and remains unmerged while browser checks run.
2. **Style foundation:** define shared palette/material utilities and deterministic style-state diagnostics; add tests before applying broadly.
3. **Vertical slice:** apply the style to one representative area containing terrain, road, vegetation, a building, water, a vehicle, and a character. Compare identical camera/viewport captures.
4. **World rollout:** extend the approved style to the rest of the island/city, cave exteriors/interiors, landmarks, wildlife, vehicles, and characters.
5. **Effects and UI:** restyle discovery feedback, comic effects, HUD, menus, and map while preserving mobile legibility.
6. **Acceptance:** run browser/system tests, compare same-scene captures, inspect Android/mobile and desktop sizes, and measure startup/frame-time/memory where existing telemetry supports it.

## Acceptance criteria

- The game remains genuinely 3D and retains existing gameplay and world content.
- The vertical slice visibly demonstrates a consistent retro-comic palette, cel-shaded tonal bands, selective outlines, and pixel-textured surfaces.
- HUD text, map labels, and touch controls remain crisp and usable at phone sizes.
- No new page errors, shader compilation errors, missing assets, or service-worker cache failures.
- Existing gameplay, CTM, cave, vehicle, character, and exploration regression tests remain green.
- Compare candidate and baseline at identical scene, camera, viewport, renderer mode, and device class; report measured results rather than assuming the style improves performance.
- No paid services, usage-based billing, subscriptions, or automatic upgrades are introduced.
- No production deployment or merge occurs without the normal review and verification gates.
