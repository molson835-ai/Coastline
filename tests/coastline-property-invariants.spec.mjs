import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import {
  deriveCaveEntranceThresholds,
  sortCaveMountainBoundsLeftToRight,
} from '../coastline-cave-thresholds.js';

const permutations = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2],
  [1, 2, 0], [2, 0, 1], [2, 1, 0],
];

test('property: cave bound sorting is stable across generated positions and input permutations', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: -10000, max: 10000 }),
      fc.integer({ min: 1, max: 500 }),
      fc.integer({ min: 1, max: 500 }),
      fc.constantFrom(...permutations),
      (origin, firstGap, secondGap, permutation) => {
        const x = [origin, origin + 20 + firstGap, origin + 40 + firstGap + secondGap];
        const mountains = x.map((minX, index) => ({
          id: ['left', 'center', 'right'][index],
          bounds: { minX, maxX: minX + 20 },
        }));
        const shuffled = permutation.map(index => mountains[index]);
        const sorted = sortCaveMountainBoundsLeftToRight(shuffled);
        assert.deepEqual(sorted.map(item => item.id), ['left', 'center', 'right']);
        for (let index = 1; index < sorted.length; index++) {
          assert.ok(sorted[index].bounds.minX > sorted[index - 1].bounds.maxX);
        }
      },
    ),
    { numRuns: 200, seed: 20261220 },
  );
});

test('property: open cave collision surfaces always produce three ordered finite entrance thresholds', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: -5000, max: 5000 }),
      fc.integer({ min: 1, max: 500 }),
      fc.integer({ min: 90, max: 500 }),
      (origin, gap, frontZ) => {
        const mountains = ['left', 'center', 'right'].map((id, index) => {
          const minX = origin + index * (20 + gap);
          return {
            id,
            bounds: { minX, maxX: minX + 20, minZ: frontZ + index, maxZ: frontZ + index + 30 },
          };
        });
        const result = deriveCaveEntranceThresholds({ mountains, blocks: () => false });
        assert.deepEqual(result.map(item => item.id), ['left', 'center', 'right']);
        assert.ok(result.every(item => Number.isFinite(item.x) && Number.isFinite(item.z)));
        assert.ok(result[0].x < result[1].x && result[1].x < result[2].x);
        assert.ok(result.every((item, index) => item.z === frontZ + index));
      },
    ),
    { numRuns: 150, seed: 20261221 },
  );
});
