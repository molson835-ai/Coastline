import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHERRY_STORAGE_KEY, CHERRY_STATE_VERSION, createCherryCompanion,
  loadCherryState, saveCherryState,
} from '../cherry-companion-engine.js';

function memoryStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

test('Cherry has a stable identity and an original evolving personality profile', () => {
  const cherry = createCherryCompanion();
  const profile = cherry.profile();
  assert.equal(profile.id, 'cherry');
  assert.equal(profile.name, 'Cherry');
  assert.equal(profile.appearance, 'kawaii-8bit-cherry-v1');
  assert.ok(profile.personality.curiosity > profile.personality.courage);
});

test('meaningful observations grow interests, journal, and personality gradually', () => {
  const cherry = createCherryCompanion();
  const before = cherry.profile();
  for (let index = 1; index <= 3; index++) {
    const result = cherry.observe({
      id: 'discovery-' + index, type: 'secret_discovered', tags: ['hidden_places', 'ocean'],
      summary: 'A narrow watercourse curves behind the cave wall.', location: 'waterfront-cave',
      source: 'secret-graph', confidence: 1, time: 40 + index,
    });
    assert.equal(result.status, 'recorded');
  }
  const after = cherry.profile();
  assert.ok(after.interests.hidden_places > before.interests.hidden_places);
  assert.ok(after.personality.curiosity > before.personality.curiosity);
  assert.equal(cherry.journal().length, 3);
  assert.equal(after.currentFocus, 'hidden_places');
  assert.equal(cherry.goals()[0].topic, 'hidden_places');
});

test('duplicate observations cannot inflate personality or interests', () => {
  const cherry = createCherryCompanion();
  const observation = { id: 'one-event', type: 'secret_discovered', tags: ['hidden_places'], time: 10 };
  cherry.observe(observation);
  const first = cherry.snapshot();
  assert.equal(cherry.observe(observation).reason, 'duplicate-event');
  assert.deepEqual(cherry.snapshot(), first);
});

test('unknown interest tags and low-confidence observations are safe', () => {
  const cherry = createCherryCompanion();
  cherry.observe({ id: 'unknown-tags', type: 'quiet_observation', tags: ['not-a-topic'], confidence: 0.2 });
  assert.equal(cherry.profile().interests.ocean, 0);
  assert.ok(cherry.profile().personality.patience > 0.62);
  assert.equal(cherry.memories()[0].tags.length, 0);
});

test('memory and journal are bounded and snapshots restore deterministically', () => {
  const cherry = createCherryCompanion({ maxMemories: 3, maxJournal: 2 });
  for (let i = 0; i < 8; i++) {
    cherry.observe({ id: 'event-' + i, type: 'secret_discovered', tags: ['hidden_places'], summary: 'Discovery ' + i, time: i + 1 });
  }
  assert.equal(cherry.memories().length, 3);
  assert.equal(cherry.journal().length, 2);
  const snapshot = cherry.snapshot();
  const restored = createCherryCompanion({ initialState: snapshot, maxMemories: 3, maxJournal: 2 });
  assert.deepEqual(restored.snapshot(), snapshot);
  assert.equal(restored.observe({ id: 'event-7', type: 'secret_discovered' }).reason, 'duplicate-event');
});

test('Cherry profile persists separately from player progress storage', () => {
  const storage = memoryStorage({ 'coastline-player-save-v1': JSON.stringify({ cash: 999 }) });
  const cherry = createCherryCompanion();
  cherry.observe({ id: 'first-meeting', type: 'quiet_observation', tags: ['ocean'], summary: 'We watched the tide.', time: 1 });
  assert.equal(saveCherryState(storage, cherry.snapshot()).status, 'saved');
  const loaded = loadCherryState(storage);
  assert.equal(loaded.status, 'loaded');
  assert.equal(loaded.state.character.id, 'cherry');
  assert.ok(storage.getItem('coastline-player-save-v1'));
  storage.removeItem('coastline-player-save-v1');
  assert.equal(loadCherryState(storage).state.character.id, 'cherry');
});

test('malformed, unsupported, and unavailable storage fail safely', () => {
  const corrupt = memoryStorage({ [CHERRY_STORAGE_KEY]: '{not-json' });
  assert.equal(loadCherryState(corrupt).status, 'unavailable-or-corrupt');
  const old = memoryStorage({ [CHERRY_STORAGE_KEY]: JSON.stringify({ version: 999 }) });
  assert.equal(loadCherryState(old).status, 'unsupported-version');
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(loadCherryState(blocked).status, 'unavailable-or-corrupt');
  assert.equal(saveCherryState(blocked, {}).status, 'unavailable');
});

test('relationships are local-keyed, bounded, and independent of world memories', () => {
  const cherry = createCherryCompanion();
  cherry.recordPlayerInteraction({ playerKey: 'local-abc', type: 'greeted', delta: 2, time: 10 });
  assert.equal(cherry.profile().relationships['local-abc'], 2);
  assert.equal(cherry.memories().length, 0);
  for (let i = 0; i < 20; i++) cherry.recordPlayerInteraction({ playerKey: 'player-' + i, delta: 1 });
  assert.ok(Object.keys(cherry.profile().relationships).length <= 12);
});

test('profile evolution is reproducible for the same event sequence', () => {
  const events = [
    { id: 'a', type: 'wildlife_observed', tags: ['wildlife'], time: 2 },
    { id: 'b', type: 'player_helped_resident', tags: ['local_people'], time: 4 },
    { id: 'c', type: 'playful_moment', tags: ['music'], time: 6 },
  ];
  const a = createCherryCompanion();
  const b = createCherryCompanion();
  for (const event of events) { a.observe(event); b.observe(event); }
  assert.deepEqual(a.snapshot(), b.snapshot());
  assert.equal(CHERRY_STATE_VERSION, 1);
});

test('resident, landmark, and environment observations evolve only their grounded interests', () => {
  const cherry = createCherryCompanion();
  const before = cherry.profile();
  cherry.observe({ id: 'talk-mara', type: 'resident_conversation', tags: ['local_people'], summary: 'I spoke with Mara on Main Street.', time: 10 });
  cherry.observe({ id: 'harbor-view', type: 'landmark_visited', tags: ['coastal_history'], summary: 'Harbor Overlook', time: 20 });
  cherry.observe({ id: 'first-sunset', type: 'environment_observed', tags: ['night_sky'], summary: 'I noticed sunset around the waterfront.', time: 30 });
  const after = cherry.profile();
  assert.ok(after.personality.kindness > before.personality.kindness);
  assert.ok(after.personality.curiosity > before.personality.curiosity);
  assert.ok(after.interests.local_people > 0);
  assert.ok(after.interests.coastal_history > 0);
  assert.ok(after.interests.night_sky > 0);
  assert.equal(cherry.journal().length, 3);
});
