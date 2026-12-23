import test from 'node:test';
import assert from 'node:assert/strict';
import { createTerrainGridSampler } from '../coastline-ground-surface.js';

test('terrain sampling matches the rendered triangle mesh, not the continuous height function', () => {
  const sampler = createTerrainGridSampler({
    minX: 0, minZ: 0, stepX: 1, stepZ: 1, segmentsX: 1, segmentsZ: 1,
    heights: [0, 10, 20, 30],
  });
  assert.equal(sampler.heightAt(0, 0), 0);
  assert.equal(sampler.heightAt(1, 0), 10);
  assert.equal(sampler.heightAt(0, 1), 20);
  assert.equal(sampler.heightAt(1, 1), 30);
  assert.equal(sampler.heightAt(0.25, 0.25), 7.5);
  assert.equal(sampler.heightAt(0.75, 0.75), 22.5);
});

test('terrain sampling clamps safely to the visible mesh boundary', () => {
  const sampler = createTerrainGridSampler({ minX: 0, minZ: 0, stepX: 1, stepZ: 1, segmentsX: 1, segmentsZ: 1, heights: [2, 4, 6, 8] });
  assert.equal(sampler.heightAt(-10, -10), 2);
  assert.equal(sampler.heightAt(10, 10), 8);
});

test('terrain sampler rejects malformed grids instead of returning invalid heights', () => {
  assert.throws(() => createTerrainGridSampler({ minX: 0, minZ: 0, stepX: 1, stepZ: 1, segmentsX: 1, segmentsZ: 1, heights: [1] }), /Invalid terrain grid/);
});
