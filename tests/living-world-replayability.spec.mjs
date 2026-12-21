import test from 'node:test';
import assert from 'node:assert/strict';
import { createLivingWorldReplayability } from '../living-world.js';

const complete = (runtime, stageId, type, targetId) => runtime.completeSecretStage({
  secretId: 'creekside-lights',
  stageId,
  action: { type, targetId },
  region: 'countryside',
});

test('living-world adapter exposes eligible clues without completing them', () => {
  const runtime = createLivingWorldReplayability();
  const available = runtime.availableSecretStages({ secretId: 'creekside-lights', region: 'countryside' });
  assert.deepEqual(available.map(stage => stage.stageId), ['distant-glimmer']);
  assert.deepEqual(runtime.completedSecretStageIds('creekside-lights'), []);
  assert.equal(runtime.memory.getFlag('coastline-secret-graph-v1', null), null);
});

test('completed secret stages persist through the existing world-memory snapshot', () => {
  const first = createLivingWorldReplayability();
  assert.equal(complete(first, 'distant-glimmer', 'observe', 'creekside-light').status, 'completed');

  const saved = first.snapshot();
  assert.equal(saved.flags['coastline-secret-graph-v1'].completed['creekside-lights'][0], 'distant-glimmer');
  assert.equal(saved.flags['coastline-secret-graph-v1'].flags['creekside-light-observed'], true);

  const restored = createLivingWorldReplayability({ initialMemory: saved });
  assert.deepEqual(
    restored.availableSecretStages({ secretId: 'creekside-lights', region: 'countryside' }).map(stage => stage.stageId),
    ['radio-fragment'],
  );
  assert.deepEqual(restored.completedSecretStageIds('creekside-lights'), ['distant-glimmer']);
  assert.equal(complete(restored, 'radio-fragment', 'inspect', 'creekside-radio').status, 'completed');

  const roundTrip = createLivingWorldReplayability({ initialMemory: restored.snapshot() });
  assert.deepEqual(
    roundTrip.availableSecretStages({ secretId: 'creekside-lights', region: 'countryside' }).map(stage => stage.stageId),
    ['old-access-road'],
  );
});

test('failed or duplicate actions do not mutate world memory progression', () => {
  const runtime = createLivingWorldReplayability();
  assert.equal(complete(runtime, 'distant-glimmer', 'inspect', 'creekside-light').status, 'invalid-action');
  assert.equal(runtime.snapshot().flags['coastline-secret-graph-v1'], undefined);
  assert.equal(complete(runtime, 'distant-glimmer', 'observe', 'creekside-light').status, 'completed');
  assert.equal(complete(runtime, 'distant-glimmer', 'observe', 'creekside-light').status, 'duplicate');
  assert.equal(runtime.completedSecretStageIds('creekside-lights').length, 1);
});

test('legacy world-memory fields and methods remain compatible', () => {
  const runtime = createLivingWorldReplayability({ initialMemory: { discoveries: ['old-note'], flags: { 'legacy-flag': true } } });
  assert.equal(runtime.memory.hasDiscovered('old-note'), true);
  assert.equal(runtime.memory.getFlag('legacy-flag'), true);
  runtime.memory.discover('new-note');
  assert.deepEqual(runtime.snapshot().discoveries, ['old-note', 'new-note']);
});

test('secret stage catalogue exposes authored clue text and action metadata without leaking mutable definitions', () => {
  const runtime = createLivingWorldReplayability();
  const stages = runtime.secretStages('creekside-lights');
  assert.deepEqual(stages.map(stage => stage.stageId), ['distant-glimmer', 'radio-fragment', 'old-access-road']);
  assert.equal(stages[0].noteTitle, 'A Light Beyond the Creek');
  assert.equal(stages[0].clue, 'A light appears where no road is marked.');
  assert.deepEqual(stages[1].action, { type: 'inspect', targetId: 'creekside-radio' });
  assert.equal(stages[2].title, 'Lights Beyond the Creek');
  assert.equal(stages[2].completed, false);
  assert.deepEqual(stages[0].regions, ['countryside']);
  assert.deepEqual(runtime.secretStages('missing'), []);
  assert.equal(Object.isFrozen(stages), true);
  assert.equal(Object.isFrozen(stages[0]), true);
  assert.equal(Object.isFrozen(stages[1].action), true);
});
