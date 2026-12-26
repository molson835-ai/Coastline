// Geometry-independent contracts for the hidden Creekside trail and overlook.
export const CREEKSIDE_ACCESS_ROUTE = Object.freeze({
  width: 2.8,
  points: Object.freeze([
    Object.freeze({ x: -370, z: 100 }),
    Object.freeze({ x: -360, z: 145 }),
    Object.freeze({ x: -330, z: 195 }),
    Object.freeze({ x: -280, z: 245 }),
    Object.freeze({ x: -235, z: 295 }),
    Object.freeze({ x: -180, z: 340 }),
  ]),
});

export const CREEKSIDE_OVERLOOK = Object.freeze({
  position: Object.freeze({ x: -180, z: 340 }),
  deck: Object.freeze({ width: 8, depth: 6, height: 0.34 }),
  interactionRadius: 4.2,
  rewardId: 'creekside-overlook',
  title: 'The Overlook Above the Creek',
  note: 'The old trail ends at a quiet timber platform above the creek valley. Scratched into the railing: “If you can still find this place, it means the path was worth keeping.” From here, the creek bends through the trees and the old road disappears beneath the ridge.',
});

const REQUIRED_STAGES = Object.freeze(['distant-glimmer', 'radio-fragment', 'old-access-road']);

export function canRevealCreeksideOverlook(completedStageIds = []) {
  if (!Array.isArray(completedStageIds)) return false;
  const completed = new Set(completedStageIds);
  return REQUIRED_STAGES.every(stage => completed.has(stage));
}

export function distanceToCreeksideOverlook(x, z, targetX = CREEKSIDE_OVERLOOK.position.x, targetZ = CREEKSIDE_OVERLOOK.position.z) {
  if (![x, z, targetX, targetZ].every(Number.isFinite)) return Infinity;
  return Math.hypot(x - targetX, z - targetZ);
}
