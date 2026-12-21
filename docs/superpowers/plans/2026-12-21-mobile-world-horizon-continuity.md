# Mobile World Horizon Continuity Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans and test-driven development task-by-task.

**Goal:** Make distant roads and building silhouettes remain visible on mobile without increasing nearby model/shadow cost or weakening emergency protection.

**Architecture:** Keep the existing Three.js scene and render-culling tiers. Raise only the normal mobile camera/fog budget in a bounded way, preserve adaptive reductions under load, and leave emergency mode unchanged.

**Tech Stack:** Existing browser JavaScript, Three.js, Node test runner, GitHub Actions, Vercel preview.

**Spec:** This plan and the approved request in the conversation: separate mobile-distance and road-continuity improvement; production unchanged pending preview validation.

## Global Constraints
- No new dependencies, paid assets/services, engine changes, save-format changes, or gameplay changes.
- Keep detailed buildings/shadows close; extend only inexpensive distant proxies.
- Preserve emergency GPU protection and adaptive quality reductions.
- Keep production unchanged; deliver a preview for phone testing.

## Review Focus
- Low-FPS mobile devices must still reduce view distance through existing adaptive logic.
- Emergency mode must retain its shorter horizon.
- Existing road-layer center-point culling exemptions must remain intact.
- Desktop defaults must not regress.
- Fog must not end before the mobile camera horizon.

---

### Task 1: Pin mobile horizon behavior with regression tests

**Files:**
- Modify: `tests/fog-distance-diagnostic.test.cjs`
- Modify: `tests/road-render-budget.spec.mjs`

**Interfaces:** Existing runtime state uses `far`, `budgetFar`, `camera.far`, and fog near/far.

- [ ] Assert normal mobile runtime starts with a longer but bounded far/budget horizon (target far 680, budgetFar 560).
- [ ] Assert the adaptive controller can still reduce far under sustained slow frames and emergency mode remains at 250/190.
- [ ] Assert mobile fog far is derived from the active budget and camera far can reach the normal mobile target.
- [ ] Run the focused Node tests and verify they fail against current source.

### Task 2: Implement bounded mobile horizon

**Files:**
- Modify: `coastline-runtime-fix.js`

**Interfaces:** Preserve the existing `window.__coastlineRuntimeSnapshot()` shape and `spatialBudget()` control flow.

- [ ] Set normal mobile `far` to 680 and `budgetFar` to 560; leave desktop defaults unchanged.
- [ ] Let the existing budget recover up to 620 on mobile when draw calls are low.
- [ ] Keep fog far just inside the active spatial budget and camera far at `min(state.far, state.budgetFar + 70)`.
- [ ] Keep adaptive slow-frame reductions and emergency mode values unchanged.
- [ ] Run focused tests, then the full engine/system/vehicle/browser workflow.

### Task 3: Preview and verify

- [ ] Open a Vercel preview for the exact resulting commit.
- [ ] Confirm preview commit SHA, deployment READY, CI green.
- [ ] Do not merge or deploy production; provide phone-test link and known limitations.
