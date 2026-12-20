# Coastline Living World Foundations — Design

## Goal
Make enterable businesses feel like distinct places that fit their exterior footprints, and make landscape dressing feel geographically and physically believable without sacrificing mobile performance.

## Current evidence
- `game-v3.html` creates a fixed 22×20 interior for every generated building in `createInterior(b)`, regardless of the building's `w`, `d`, `h`, or rotation.
- The current interior generator has broad branches for hotels, healthcare, retail/entertainment, and industrial/service buildings, but several unrelated businesses share the same furniture arrangement.
- Building exteriors can be much larger than the interior room; infill buildings can also be rotated independently.
- City vegetation uses a regular 55-unit grid, a single `palm` tree variant, and separate grid-based ground-cover placement. Existing checks exclude roads and some building footprints but do not consistently use terrain slope, natural clusters, district ecology, or all relevant clearances.
- The Homey house and garage interiors provide a more detailed project-native reference. The residential backshore also demonstrates locally meaningful beachgrass, shrubs, and driftwood.

## Design
### Business interiors
- Introduce a pure, testable business-archetype blueprint module.
- Classify recognizable business names into restaurant, residential, hospitality, healthcare, entertainment, retail, automotive, agricultural, industrial, civic, and general-service categories.
- Derive room dimensions from exterior dimensions with safe minimum/maximum bounds; retain a minimum doorway width and an unobstructed entry route.
- Return a district-neutral layout contract containing material palette, named fixtures, interaction/service zones, and walkways.
- Integrate the blueprint with the runtime interior renderer. Align the interior group with the exterior building rotation and keep the room inside the exterior footprint.
- Give each archetype a recognizably different room plan; do not treat every shop, restaurant, arcade, or service business as a counter plus shelves.
- Keep interiors lazily visible/activated as they are today; avoid adding paid assets or dependencies.

### Landscape placement
- Introduce a deterministic, pure placement sampler with district profiles.
- Use locally plausible species/prop palettes for downtown, residential, waterfront, port/industrial, and rural settings; palms are reserved for the resort/waterfront profile.
- Use clustered, jittered placement rather than a uniform grid.
- Validate bounds, terrain slope, ground height, road/building/path/shoreline blockers, and minimum spacing through injected callbacks.
- Preserve deterministic seeds so placement is reproducible and testable.
- Use instancing and existing shared geometry/materials when rendering repetitive static props.

### Cohesion and playful discoveries
- Keep architectural material families, lighting temperature, signage scale, and prop scale coherent within each district.
- Add outlandish content as authored attractions and secret interactions, not random clutter. Examples include an oversized crab sculpture with a hidden clue, an eccentric roadside attraction, and a concealed arcade back room.
- Keep these additions staged after the interior and placement foundations.

## Non-goals
- No new paid services, subscriptions, external infrastructure, or third-party runtime dependencies.
- No indiscriminate graphics downgrade.
- No changes to Cloudflare Workers or deployment settings.
- No replacement of the Homey interiors that already work.
- No publication, customer contact, spending, or external commitments.

## Acceptance criteria
- Every generated building gets an interior plan scaled to its actual exterior dimensions and orientation.
- The named business categories have different fixture plans and material palettes.
- Entry corridors and walkable circulation remain clear.
- Landscape placement is deterministic, cluster-based, slope-aware, bounded, and blocker-aware.
- District profiles use distinct locally appropriate vegetation.
- Existing world, cave, Homey, and mobile browser tests remain green.
- Standalone HTML packaging includes any new runtime modules.


## Mount and avatar polish (added 2026-12-20)
- Keep horses and ostriches on animal-specific movement profiles and gait states rather than car defaults.
- Never alias an idle clip to a walk/run clip. Use the asset's compatible clip or a procedural joint rig.
- Use hoof/footfall audio and mute engine/road noise while mounted.
- Transfer ridden-mount ownership to the active world root before the previous island unloads.
- Do not download the 17 MB unrigged ostrich source at runtime; use a compact procedural model with instanced feather details.
- Fit player hairstyles to measured head bounds and the named head pivot so the cap is proportional to the head itself.
