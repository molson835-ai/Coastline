# Coastline Cave Threshold Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Derive all three cave doorway thresholds and CTM spawn positions from the transformed approved GLB and verify real collision clearance and round-trip behavior.

**Architecture:** Keep the approved GLB as the only exterior cave asset and keep the existing contextual E/USE interaction and transition manager. During Waterfront initialization, derive each threshold from its named mountain mesh bounds and the actual generated surface-collision index; register matching CTM pairs using those measured positions. The game reads the derived threshold metadata for interaction and exit checks.

**Tech Stack:** Existing Three.js runtime, JavaScript ES modules, Node test runner, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-03-three-entrance-cave-system.md`

## Global Constraints
- Preserve the approved three-mountain GLB and all three authored front-facing doorways.
- Use the existing contextual E/USE interaction path; do not add a cave polling loop.
- Keep the transition manager as the sole CTM authority.
- Keep the center Electric Lemonade purchase, glow, rocket-boots pickup, five-minute duration, and eligibility rules.
- Derive thresholds from transformed asset geometry; fail closed if a doorway cannot be found clear.
- Solid visible stone must block movement; open doorways and walkable paths must remain clear.
- Do not merge or deploy.

## Review Focus
- A GLB transform or asset revision shifts mesh bounds: thresholds must follow the transformed meshes.
- A candidate doorway point intersects visible stone: initialization must reject it rather than register a blocked CTM.
- The player spawns at the entry point: the return point must still be outside the same doorway.
- A cave transition is entered from each of left, center, and right: return must use that same doorway and face outward.
- A failed or unavailable cave asset: cave entry must remain disabled without stale thresholds or CTM registrations.

---

### Task 1: Runtime-derived cave thresholds and CTM registrations

**Files:**
- Modify: `coastline-island-regions.js`
- Modify: `coastline-world-transitions.js`
- Modify: `game-v3.html`

**Interfaces:**
- `COASTLINE_CAVE_ENTRANCES` supplies stable `id`, `label`, and interaction `radius` metadata only.
- Waterfront root `userData.coastlineCaveEntrances` supplies measured `{id,label,x,z,radius}` entries.
- CTM entry spawn is measured threshold `{x,y,z + 3,rotationY:0}`; return spawn is `{x,y,z - 4.5,rotationY:Math.PI}`.

- [x] Derive each cave center from its transformed named mountain mesh bounds.
- [x] Select a threshold on the front approach side only when the actual surface-collision index confirms a three-unit-wide player-clear corridor through the doorway and short inward approach.
- [x] Fail Waterfront cave preparation if any of the three doorways cannot be resolved safely.
- [x] Register each entry/return CTM pair once, using the derived threshold positions.
- [x] Switch game interaction and exit proximity checks to the Waterfront root's derived entrance metadata.

### Task 2: Browser regression coverage

**Files:**
- Modify: `tests/ctm-browser-regressions.spec.cjs`
- Modify: `tests/coastline-wildlife-assets.spec.mjs`

- [x] Add browser coverage verifying the loaded runtime exposes exactly three ordered derived thresholds.
- [x] Add browser coverage verifying each threshold, its three-unit clear width, inward spawn corridor, and outside return point against the actual GLB collision index.
- [x] Add browser coverage exercising contextual E/USE entry and return for left, center, and right; verify matching return position and outward heading.
- [x] Add static/unit coverage verifying no threshold is accepted without measured coordinates before cave preparation completes.
- [x] Run focused pure-helper tests locally: 7/7 passed.
- [ ] Run browser/regression tests, package build, and full CI on the exact final PR commit.

