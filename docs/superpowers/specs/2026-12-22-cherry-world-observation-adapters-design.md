# Cherry World Observation Adapters — Design

## Intent
Help the single persistent Cherry resident develop interests and personality from real Coastline play. The player should notice that Cherry remembers meaningful wildlife encounters, conversations, landmark discoveries, and environmental moments without making her omniscient or allowing her to control gameplay.

## Goals
- Record only events that deterministic Coastline systems can verify.
- Feed wildlife observations, resident conversations, landmark discoveries, and meaningful weather/daylight changes into Cherry's existing bounded memory.
- Deduplicate stable events and avoid recording every frame or every nearby NPC.
- Keep Cherry's identity separate from player progression and preserve the current local-browser persistence model.
- Keep the game authoritative: Cherry observes but never changes player, NPC, world, or quest state.

## Non-goals
- No LLM, network calls, external APIs, paid services, new dependencies, or background agent.
- No cross-device sync or multiplayer identity model.
- No fabricated wildlife, resident, landmark, or weather events.
- No new home/research nook UI in this slice.

## Approaches
1. Add small deterministic event adapters at existing gameplay boundaries — chosen. Reuse the existing `recordCherryObservation` persistence function and connect to the wildlife proximity update, actual resident interaction, existing discovery completion, and weather/daylight transition logic. This keeps sources grounded and avoids duplicating world state.
2. Add a generic event bus and migrate all game systems to publish events. Rejected for this slice: broad architectural change with unnecessary regression risk.
3. Infer experiences from periodic world snapshots. Rejected: risks treating mere presence or background simulation as something Cherry personally experienced.

## Constraints
- Use existing Three.js/gameplay systems and current browser localStorage key.
- Event identifiers must be stable and duplicate-safe.
- Observation sampling must be throttled and must not add per-frame work.
- Use the existing Cherry event types/interests where possible; extend only for clearly distinct resident/landmark experiences.
- Keep storage bounded by the existing engine limits.
- All new behavior must have deterministic unit/system coverage and browser smoke coverage where practical.

## Acceptance
- Wildlife memory is recorded only when the player is on foot and close enough to an active-world animal; one animal cannot flood the journal.
- A real resident interaction creates one grounded conversation memory.
- Existing discovery/secret completion remains the only source for landmark/secret memory; no proximity-only false discoveries.
- A meaningful environment transition creates one grounded observation, with duplicate protection.
- Existing Cherry persistence, chat honesty, gameplay authority, and performance remain unchanged.
