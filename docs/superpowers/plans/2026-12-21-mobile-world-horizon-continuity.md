# Mobile World Horizon Continuity Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans and test-driven development task-by-task.

**Goal:** Keep distant roads and recognizable building silhouettes visible on mobile without increasing nearby model or shadow cost.

**Architecture:** Retain the existing Three.js scene and distance LOD. Extend only the normal mobile camera/fog horizon with a bounded spatial budget; preserve adaptive reductions and emergency mode.

**Tech Stack:** Existing browser JavaScript, Three.js, Node test runner, GitHub Actions, Vercel preview.

**Spec:** Approved request in the conversation: separate mobile-distance and road-continuity improvement; production unchanged pending preview verification.

## Global Constraints
- No dependencies, paid assets/services, engine changes, save-format changes, or gameplay changes.
- Keep detailed buildings and shadows close; extend inexpensive proxies.
- Preserve emergency GPU protection and adaptive quality reductions.
- Do not merge or deploy production; provide a preview for phone testing.

## Review Focus
- Sustained low FPS must still reduce view distance.
- Emergency mode must retain its shorter horizon.
- Existing road-layer center-point culling exemptions must remain intact.
- Desktop defaults must remain unchanged.
- Fog must not end before the active mobile camera horizon.

---

### Task 1: Regression coverage

**Files:** `tests/fog-distance-diagnostic.test.cjs`

- [x] Add assertions for normal mobile far=680, budgetFar=560, mobile budget recovery cap=620, fog horizon, and camera target.
- [x] Add assertions preserving adaptive slow-frame reductions and emergency values.
- [x] CI observed the new horizon assertion fail against the original runtime (129 passed, 1 failed).

### Task 2: Bounded mobile horizon

**Files:** `coastline-runtime-fix.js`

- [x] Raise normal mobile far from 460 to 680 and budgetFar from 390 to 560.
- [x] Raise mobile budget recovery cap from 430 to 620.
- [x] Leave desktop values, adaptive slow-frame reductions, and emergency-mode values unchanged.
- [ ] Verify full CI and preview deployment for the final commit.

