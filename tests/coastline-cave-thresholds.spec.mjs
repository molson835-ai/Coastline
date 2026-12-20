import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveCaveEntranceThresholds, getCaveMountainIdFromNode, sortCaveMountainBoundsLeftToRight } from '../coastline-cave-thresholds.js';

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
  assert.throws(() => deriveCaveEntranceThresholds({ mountains, blocks: () => true }), /No clear doorway corridor found for left cave/);
});

test('fails closed when one authored mountain is missing or has invalid transformed bounds', () => {
  assert.throws(() => deriveCaveEntranceThresholds({ mountains: mountains.slice(1), blocks: () => false }), /Missing valid transformed bounds for left cave mountain/);
  assert.throws(() => deriveCaveEntranceThresholds({ mountains: mountains.map(item => item.id === 'center' ? { ...item, bounds: { minX: 1, maxX: 1, minZ: 2, maxZ: 3 } } : item), blocks: () => false }), /Missing valid transformed bounds for center cave mountain/);
});

test('finds a doorway offset from the mountain bounding-box center without using a guessed world coordinate', () => {
  const result = deriveCaveEntranceThresholds({
    mountains,
    blocks: (x, z) => {
      const doorwayX = x < 14 ? 10.2 : x < 24 ? 20.2 : 30.2;
      const front = x < 14 ? 100 : x < 24 ? 101 : 102;
      return !(Math.abs(x - doorwayX) < 1.6 && z >= front && z <= front + 3);
    },
  });
  assert.ok(result[0].x > 9 && result[0].x < 10);
  assert.ok(result[1].x > 19 && result[1].x < 20);
  assert.ok(result[2].x > 29 && result[2].x < 30);
});

test('finds authored doorways near either edge of a wide irregular mountain bound', () => {
  const wideMountains = [
    { id: 'left', bounds: { minX: 0, maxX: 20, minZ: 100, maxZ: 130 } },
    { id: 'center', bounds: { minX: 30, maxX: 50, minZ: 101, maxZ: 131 } },
    { id: 'right', bounds: { minX: 60, maxX: 80, minZ: 102, maxZ: 132 } },
  ];
  const doorways = [
    { x: 2.2, z: 100 },
    { x: 32.2, z: 101 },
    { x: 62.2, z: 102 },
  ];
  const blocks = (x, z) => {
    const index = x < 25 ? 0 : x < 55 ? 1 : 2;
    const doorway = doorways[index];
    return Math.abs(x - doorway.x) >= 1.6 || z < doorway.z || z > doorway.z + 4;
  };
  const result = deriveCaveEntranceThresholds({ mountains: wideMountains, blocks });
  assert.deepEqual(result.map(item => item.id), ['left', 'center', 'right']);
  result.forEach((item, index) => {
    assert.ok(Math.abs(item.x - doorways[index].x) < 0.5);
    assert.ok(Math.abs(item.z - doorways[index].z) < 0.5);
  });
});

test('uses the opposite exterior face when an authored cave doorway faces maxZ', () => {
  const backDoorways = [
    { x: 8, z: 130 },
    { x: 18, z: 131 },
    { x: 28, z: 132 },
  ];
  const blocks = (x, z) => {
    const index = x < 14 ? 0 : x < 24 ? 1 : 2;
    const doorway = backDoorways[index];
    if (z > doorway.z) return false; // outside the back face is a valid return area
    return !(Math.abs(x - doorway.x) < 1.4 && z >= doorway.z - 3 && z <= doorway.z);
  };
  const result = deriveCaveEntranceThresholds({ mountains, blocks });
  assert.deepEqual(result.map(item => item.directionZ), [-1, -1, -1]);
  assert.deepEqual(result.map(item => item.z), [130, 131, 132]);
});

test('rejects authored mountain meshes that no longer appear left-to-right', () => {
  const reversed = mountains.map((item, index) => ({ ...item, bounds: mountains[2 - index].bounds }));
  assert.throws(() => deriveCaveEntranceThresholds({ mountains: reversed, blocks: () => false }), /not arranged left-to-right/);
});

test('rejects a doorway that cannot provide the required three-unit clear width', () => {
  assert.throws(() => deriveCaveEntranceThresholds({
    mountains,
    blocks: (x, z) => Math.abs(x - ({ left: 8, center: 18, right: 28 }[x < 14 ? 'left' : x < 24 ? 'center' : 'right'])) > 0.4 || z < 100 || z > 132,
  }), /No clear doorway corridor found for left cave/);
});

test('orders transformed GLB bounds spatially instead of trusting numeric mesh suffixes', () => {
  const unordered = [
    { meshId: 2, bounds: { minX: 10, maxX: 20 } },
    { meshId: 1, bounds: { minX: 30, maxX: 40 } },
    { meshId: 3, bounds: { minX: -10, maxX: 0 } },
  ];
  assert.deepEqual(sortCaveMountainBoundsLeftToRight(unordered).map(item => item.meshId), [3, 2, 1]);
});


test('resolves authored cave mountain IDs from Sketchfab Object3D parents, not material-derived mesh names', () => {
  const formation = { name: 'coastline-waterfront-three-cave-formation', parent: null };
  const groups = [3, 2, 1].map(id => ({ name: `Cave_Rock_Mountain${id}`, parent: formation }));
  const meshes = groups.map((parent, index) => ({
    name: ['Cave_Rock_Mountain2_CaveMountain1_Merged0_LOD0_Bake_0', 'Cave_Rock_Mountain1_RockMountain3Material_0', 'Cave_Rock_Mountain3_RockMountain2_Merged0_LOD0_Bake_0'][index],
    parent,
    isMesh: true,
  }));
  assert.deepEqual(meshes.map(getCaveMountainIdFromNode), [3, 2, 1]);
});

test('does not classify the separate ladder or unrelated nested meshes as cave mountains', () => {
  const formation = { name: 'coastline-waterfront-three-cave-formation', parent: null };
  const ladder = { name: 'Ladder', parent: formation };
  const ladderMesh = { name: 'Ladder_Rust_PBR_Material_B_0', parent: ladder, isMesh: true };
  const unrelated = { name: 'Cave_Rock_Mountain4', parent: formation, isMesh: true };
  assert.equal(getCaveMountainIdFromNode(ladderMesh), null);
  assert.equal(getCaveMountainIdFromNode(unrelated), null);
});
