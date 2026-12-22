# Cherry Visible Companion Implementation Plan

> **For agentic workers:** Execute this plan inline, task by task, using test-driven development and a final whole-branch review.

**Goal:** Make the single persistent Cherry visible beside the explorer as an original kawaii 8-bit companion, with a touch-friendly local chat that reflects her actual saved memories, interests, and goals.

**Architecture:** A small renderer adapter creates a pixel-art billboard attached to the player avatar so it follows the explorer through world-root changes. A DOM chat panel presents grounded deterministic dialogue from the existing Cherry profile. The game remains authoritative; no network or model calls are introduced.

**Tech Stack:** Existing Three.js module, browser CanvasTexture, DOM/CSS, existing Cherry engine, Node test runner and Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-cherry-persistent-companion-design.md`

## Global Constraints
- One Cherry profile and one continuous resident identity for the current owner/player.
- Cherry's profile remains separate from player progression under `coastline-cherry-memory-v1`.
- Use original, locally drawn pixel art; no paid or remote assets.
- No model calls, network calls, new dependencies, or per-frame AI.
- Preserve Cherry as an avatar child when player models are swapped; hide her when the player is driving.
- Dialogue may summarize only actual stored memories, interests, and goals; never fabricate discoveries.
- All interactions remain optional and mobile-accessible.

## Review Focus
- Character asset load succeeds or fails: Cherry must remain attached in either case.
- Player enters a vehicle or mounts an animal: Cherry must not appear detached in the world or break the player model.
- Player changes active world/root: Cherry must follow because she is parented to the avatar.
- Local storage is blocked/corrupt: the companion UI still opens with a safe default profile.
- Very narrow mobile viewport: chat panel and input remain usable and do not cover critical movement controls.

---

### Task 1: Dialogue and follow geometry

**Files:**
- Create: `cherry-companion-view.js`
- Create: `tests/cherry-companion-view.spec.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces `getCherryFollowOffset(heading, distance, side)` and `buildCherryReply({ text, profile, journal, goals })`.
- Produces `createCherryCompanionView({ THREE, avatar, companion, documentRef, onSave })`, returning `update(timeMs)`, `dispose()`, and `open()`.

- [ ] Write tests for heading-relative follow offsets and grounded responses for greeting, interests, journal, goals, and unknown questions.
- [ ] Run `node --test tests/cherry-companion-view.spec.mjs`; expected initial failure because the module does not exist.
- [ ] Implement the minimal pure helpers and renderer adapter.
- [ ] Run focused tests; expected all assertions pass.
- [ ] Add focused test file to `test:systems` and run the complete system suite.

### Task 2: Game integration and persistence

**Files:**
- Modify: `game-v3.html`
- Modify: `tests/gameplay-watchdog.spec.mjs` (or the existing browser smoke test file discovered during implementation)

**Interfaces:**
- Import Cherry engine and view adapter.
- Load and save one profile using `CHERRY_STORAGE_KEY`.
- Keep the Cherry sprite when `attachNeutralCharacter` and `attachCozyCharacter` replace avatar children.
- Observe newly completed discoveries only once and persist Cherry's journal/interests.
- Add a browser test proving Cherry UI mounts, opens, responds from her profile, and remains present after the player model asset swap.

- [ ] Write browser assertions before integration and verify they fail.
- [ ] Add one Cherry view to the avatar and a chat toggle/panel that is usable by touch and keyboard.
- [ ] Connect newly completed discovery events to Cherry's observation engine with stable event IDs.
- [ ] Run focused browser smoke test and the complete system suite.
- [ ] Run full gameplay watchdog, HTML package validation, and graphics guard.

### Task 3: Review and handoff

- [ ] Review the exact diff for player-model lifecycle, world transitions, mobile overlap, storage failure, and truthful dialogue.
- [ ] Resolve Critical/Important findings with tests.
- [ ] Report verified results and preserve owner Android playtest as an explicit release check.
