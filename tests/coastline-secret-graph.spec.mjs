import test from 'node:test';
import assert from 'node:assert/strict';
import { COASTLINE_SECRET_GRAPHS, createSecretGraph } from '../coastline-secret-graph.js';

const action = (type, targetId) => ({ type, targetId });

test('signature mystery exposes only the first clue and does not progress merely by being offered', () => {
  const graph = createSecretGraph();
  const available = graph.availableStages({ secretId: 'creekside-lights', region: 'countryside' });
  assert.deepEqual(available.map(stage => stage.stageId), ['distant-glimmer']);
  assert.equal(available[0].clue, COASTLINE_SECRET_GRAPHS[0].stages[0].clue);
  assert.deepEqual(graph.completedStageIds('creekside-lights'), []);
});

test('clues are scoped to their authored region and prerequisites', () => {
  const graph = createSecretGraph();
  assert.deepEqual(graph.availableStages({ secretId: 'creekside-lights', region: 'city' }), []);
  assert.deepEqual(graph.availableStages({ secretId: 'creekside-lights', region: 'countryside' }).map(stage => stage.stageId), ['distant-glimmer']);
  const result = graph.completeStage({
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('observe', 'creekside-light'), region: 'countryside',
  });
  assert.equal(result.status, 'completed');
  assert.deepEqual(graph.availableStages({ secretId: 'creekside-lights', region: 'countryside' }).map(stage => stage.stageId), ['radio-fragment']);
});

test('Missing Mile Marker progresses only through its three matching actions', () => {
  const graph = createSecretGraph();
  const context = { secretId: 'missing-mile-marker', region: 'countryside' };
  const action = (type, targetId) => ({ type, targetId });
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['odd-marker']);
  assert.equal(graph.completeStage({
    secretId: 'missing-mile-marker', stageId: 'handwritten-map',
    action: action('inspect', 'handwritten-map'), region: 'countryside',
  }).status, 'locked');
  assert.equal(graph.completeStage({
    secretId: 'missing-mile-marker', stageId: 'odd-marker',
    action: action('inspect', 'odd-mile-marker'), region: 'countryside',
  }).status, 'completed');
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['handwritten-map']);
  assert.equal(graph.completeStage({
    secretId: 'missing-mile-marker', stageId: 'handwritten-map',
    action: action('inspect', 'handwritten-map'), region: 'countryside',
  }).status, 'completed');
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['forgotten-overlook']);
  assert.equal(graph.completeStage({
    secretId: 'missing-mile-marker', stageId: 'forgotten-overlook',
    action: action('discover', 'forgotten-overlook'), region: 'countryside',
  }).status, 'completed');
  assert.deepEqual(graph.completedStageIds('missing-mile-marker'), ['odd-marker', 'handwritten-map', 'forgotten-overlook']);
  assert.deepEqual(graph.availableStages(context), []);
});

test('wrong actions and wrong targets fail without changing progression', () => {
  const graph = createSecretGraph();
  assert.equal(graph.completeStage({
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('interact', 'creekside-light'), region: 'countryside',
  }).status, 'invalid-action');
  assert.equal(graph.completeStage({
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('observe', 'some-other-light'), region: 'countryside',
  }).status, 'invalid-action');
  assert.deepEqual(graph.completedStageIds('creekside-lights'), []);
});

test('later stages remain locked until their explicit prerequisites are completed', () => {
  const graph = createSecretGraph();
  assert.equal(graph.completeStage({
    secretId: 'creekside-lights', stageId: 'old-access-road',
    action: action('discover', 'old-access-road'), region: 'countryside',
  }).status, 'locked');
  graph.completeStage({
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('observe', 'creekside-light'), region: 'countryside',
  });
  assert.equal(graph.completeStage({
    secretId: 'creekside-lights', stageId: 'old-access-road',
    action: action('discover', 'old-access-road'), region: 'countryside',
  }).status, 'locked');
  graph.completeStage({
    secretId: 'creekside-lights', stageId: 'radio-fragment',
    action: action('inspect', 'creekside-radio'), region: 'countryside',
  });
  const result = graph.completeStage({
    secretId: 'creekside-lights', stageId: 'old-access-road',
    action: action('discover', 'old-access-road'), region: 'countryside',
  });
  assert.equal(result.status, 'completed');
  assert.deepEqual(result.unlockedFlags, ['discover-hidden-place', 'creekside-shortcut-open', 'creekside-overlook-revealed']);
});

test('duplicate actions are idempotent and never grant unlocks twice', () => {
  const graph = createSecretGraph();
  const input = {
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('observe', 'creekside-light'), region: 'countryside',
  };
  assert.equal(graph.completeStage(input).status, 'completed');
  assert.equal(graph.completeStage(input).status, 'duplicate');
  assert.deepEqual(graph.completedStageIds('creekside-lights'), ['distant-glimmer']);
});

test('snapshot and restore preserve deterministic stage IDs, completion, and flags', () => {
  const first = createSecretGraph();
  first.completeStage({
    secretId: 'creekside-lights', stageId: 'distant-glimmer',
    action: action('observe', 'creekside-light'), region: 'countryside',
  });
  first.completeStage({
    secretId: 'creekside-lights', stageId: 'radio-fragment',
    action: action('inspect', 'creekside-radio'), region: 'countryside',
  });
  const saved = first.snapshot();
  const restored = createSecretGraph({ initialState: saved });
  assert.deepEqual(restored.snapshot(), saved);
  assert.deepEqual(restored.completedStageIds('creekside-lights'), ['distant-glimmer', 'radio-fragment']);
  assert.deepEqual(restored.availableStages({ secretId: 'creekside-lights', region: 'countryside' }).map(stage => stage.stageId), ['old-access-road']);
  assert.equal(restored.getFlag('creekside-radio-decoded'), true);
});

test('unknown stages and unknown mysteries fail closed', () => {
  const graph = createSecretGraph();
  assert.deepEqual(graph.availableStages({ secretId: 'missing', region: 'countryside' }), []);
  assert.equal(graph.completeStage({
    secretId: 'creekside-lights', stageId: 'not-a-stage',
    action: action('observe', 'not-a-stage'), region: 'countryside',
  }).status, 'unknown-stage');
});

test('invalid definitions, duplicate stage IDs, and prerequisite cycles are rejected', () => {
  assert.throws(() => createSecretGraph({ definitions: [{ id: 'bad', stages: [] }] }), /stages/);
  assert.throws(() => createSecretGraph({ definitions: [{
    id: 'duplicate', stages: [
      { id: 'same', action: action('observe', 'a') },
      { id: 'same', action: action('observe', 'b') },
    ],
  }] }), /duplicate stage/);
  assert.throws(() => createSecretGraph({ definitions: [{
    id: 'cycle', stages: [
      { id: 'a', requires: ['b'], action: action('observe', 'a') },
      { id: 'b', requires: ['a'], action: action('observe', 'b') },
    ],
  }] }), /cycle/);
});

test('Waterfront cave exposes its mineral seam first and gates the hidden watercourse', () => {
  const graph = createSecretGraph();
  const context = { secretId: 'waterfront-cave', region: 'waterfront' };
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['mineral-seam']);
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'hidden-watercourse',
    action: action('discover', 'waterfront-hidden-watercourse'), region: 'waterfront',
  }).status, 'locked');
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'mineral-seam',
    action: action('observe', 'waterfront-mineral-seam'), region: 'city',
  }).status, 'wrong-region');
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'mineral-seam',
    action: action('observe', 'wrong-target'), region: 'waterfront',
  }).status, 'invalid-action');
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'mineral-seam',
    action: action('observe', 'waterfront-mineral-seam'), region: 'waterfront',
  }).status, 'completed');
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['hidden-watercourse']);
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'hidden-watercourse',
    action: action('discover', 'waterfront-hidden-watercourse'), region: 'waterfront',
  }).status, 'completed');
  assert.equal(graph.completeStage({
    secretId: 'waterfront-cave', stageId: 'hidden-watercourse',
    action: action('discover', 'waterfront-hidden-watercourse'), region: 'waterfront',
  }).status, 'duplicate');
  assert.deepEqual(graph.completedStageIds('waterfront-cave'), ['mineral-seam', 'hidden-watercourse']);
});

test('Shellwater whispers is a three-step city mystery with a persistent courtyard reward', () => {
  const graph = createSecretGraph();
  const context = { secretId: 'shellwater-whispers', region: 'city' };
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['blue-door-bell']);
  assert.equal(graph.completeStage({
    secretId: 'shellwater-whispers', stageId: 'three-shell-mosaic',
    action: action('inspect', 'shellwater-mosaic'), region: 'city',
  }).status, 'locked');
  assert.equal(graph.completeStage({
    secretId: 'shellwater-whispers', stageId: 'blue-door-bell',
    action: action('observe', 'shellwater-bell'), region: 'city',
  }).status, 'completed');
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['three-shell-mosaic']);
  assert.equal(graph.completeStage({
    secretId: 'shellwater-whispers', stageId: 'three-shell-mosaic',
    action: action('inspect', 'shellwater-mosaic'), region: 'city',
  }).status, 'completed');
  assert.deepEqual(graph.availableStages(context).map(stage => stage.stageId), ['hidden-courtyard']);
  assert.equal(graph.completeStage({
    secretId: 'shellwater-whispers', stageId: 'hidden-courtyard',
    action: action('discover', 'shellwater-courtyard'), region: 'city',
  }).status, 'completed');
  assert.equal(graph.getFlag('shellwater-courtyard-found'), true);
  const restored = createSecretGraph({ initialState: graph.snapshot() });
  assert.deepEqual(restored.completedStageIds('shellwater-whispers'), ['blue-door-bell', 'three-shell-mosaic', 'hidden-courtyard']);
});
