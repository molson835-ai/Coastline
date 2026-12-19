import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveCaveEntranceThresholds } from '../coastline-cave-thresholds.js';

const mountains = [
  { id: 'left', label: 'Left Cave', bounds: { minX: 4, maxX: 12, minZ: 100, maxZ: 130 } },
  { id: 'center', label: 'Center Cave', bounds: { minX: 14, maxX: 22, minZ: 101, maxZ: 131 } },
  { id: 'right', label: 'Right Cave', bounds: { minX: 24, maxX: 32, minZ: 102, maxZ: 132 } },
];

test('derives ordered doorway centers from transformed mesh bounds and finds the first clear inward corridor', () => {
  const result = deriveCaveEntranceThresholds({
    mountains,
    blocks: (x, z) => z < ({ 8: 100, 18: 101, 28: 102 }[x] ?? 0),
  });
  assert.deepEqual(result.map(item => item.id), ['left', 'center', 'right']);
  assert.deepEqual(result.map(item => item.x), [8, 18, 28]);
  assert.deepEqual(result.map(item => item.z), [100, 101, 102]);
  assert.ok(result.every(item => item.radius === 2.25));
});

test('does not invent a doorway when the collision surface blocks the entire front corridor', () => {
  assert.throws(() => deriveCaveEntranceThresholds({ mountains, blocks: () => true }), /No clear front-side doorway corridor found for left cave/);
});

test('fails closed when one authored mountain is missing or has invalid transformed bounds', () => {
  assert.throws(() => deriveCaveEntranceThresholds({ mountains: mountains.slice(1), blocks: () => false }), /Missing valid transformed bounds for left cave mountain/);
  assert.throws(() => deriveCaveEntranceThresholds({ mountains: mountains.map(item => item.id === 'center' ? { ...item, bounds: { minX: 1, maxX: 1, minZ: 2, maxZ: 3 } } : item), blocks: () => false }), /Missing valid transformed bounds for center cave mountain/);
});
