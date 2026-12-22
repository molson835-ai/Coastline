# Cherry — Persistent Coastline Companion Design

**Status:** Approved direction; Phase 1 implementation in progress  
**Owner decision:** The companion is named Cherry. She is an original kawaii 8-bit resident with a persistent life independent of player progression.

## Player-facing north star

Cherry is a small, expressive pixel-art companion who can accompany the explorer, chat, react to discoveries, keep a journal, and gradually develop her own interests, opinions, ambitions, and relationship with the world. She is a resident of Coastline, not a generic chatbot attached to the HUD.

Her personality must emerge gradually from experiences recorded by deterministic game systems. She may disagree with the player or propose ideas, but she must not invent observations or claim to have visited places without evidence.

## Persistence boundary

- Cherry's state is separate from the player's progression/save key. Resetting a player journey must not reset Cherry.
- Phase 1 uses a versioned local-browser record, separate from `coastline-world-memory-v1`. It survives normal in-game player resets and reloads in that same browser profile.
- **Phase 1 is not a globally shared Cherry.** Coastline currently ships as a browser-first static game without a persistent application backend or player identity service. A single canonical Cherry shared by every player/device requires a server-side persistence service, conflict handling, abuse controls, and an owner-approved cost/hosting decision. Do not pretend localStorage provides cross-player synchronization.
- Do not store names, email addresses, or other personal data. Player relationships are keyed only by a local opaque player key supplied by the game.
- Version snapshots, validate untrusted/corrupt stored data, cap memories/journal/event IDs, and fail safely if storage is unavailable.

## Phase 1 scope: deterministic companion core

Create a renderer-agnostic module with:
- stable character identity and authored default personality;
- a small allowlisted set of interest topics;
- evidence-backed observations with event IDs, source, location, timestamp, tags, and confidence;
- bounded episodic memory and journal entries;
- gradual, capped personality drift from meaningful events;
- interest ranking and small self-directed research goals derived from accumulated evidence;
- player relationship updates separated from world memories;
- versioned snapshot/restore and injectable storage adapters;
- deterministic tests for reset independence, duplicate event handling, caps, malformed data, and reproducibility.

No model calls, network calls, paid APIs, external assets, or per-frame decisions are part of this phase.

## Later phases

1. **Visible companion:** original tiny 8-bit kawaii Cherry sprite, idle/follow/curious/delight animations, touch-friendly chat and summon controls.
2. **Grounded conversation:** authored fallback dialogue first; optional model-assisted conversation only after a verified free/no-cost runtime and strict context grounding are approved.
3. **World awareness:** subscribe to actual discovery, location, interaction, weather, wildlife, and story events. No omniscient world scan.
4. **Independent life:** bounded off-screen schedules, home/research nook, visits to known points of interest, journal reflections, and interests that change from experience.
5. **Research studio:** public web/game-design/open-source research with source and license records; ideas enter a proposal board.
6. **Owner-reviewed development:** experiments in isolated branches; tests and review before any game change reaches production.

## Authority and safety

- Deterministic game systems remain authoritative for world state, movement, collision, inventory, currency, quests, discoveries, and player saves.
- Cherry may observe, remember, infer with uncertainty, converse, research, and propose. She cannot silently edit live game content or authoritative game state.
- Research claims must retain sources; code/assets must pass license review.
- No new subscriptions, metered services, paid assets, or external commitments.
- No model inference in the render loop. Routine behavior must be local and bounded.

## Acceptance criteria for Phase 1

- Cherry's identity, interests, personality, memories, journal, goals, and local player relationships serialize and restore.
- Player progression reset does not touch Cherry's separate storage record.
- Duplicate event IDs cannot inflate interests or personality.
- Unknown tags and malformed storage cannot corrupt the profile.
- Memory, journal, event history, and relationship counts remain bounded.
- Identical event sequences produce identical snapshots.
- Existing Coastline tests and the new focused tests pass.
