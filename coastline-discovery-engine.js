// Coastline's optional discovery catalogue and deterministic, collision-aware placement.
// This module is deliberately independent of Three.js and browser persistence.
const freezeEntry = entry => Object.freeze({
  ...entry,
  anchor: Object.freeze({ ...entry.anchor }),
  requires: Object.freeze([]),
  secretStage: entry.secretStage ? Object.freeze({ ...entry.secretStage, action: Object.freeze({ ...entry.secretStage.action }) }) : null,
});

export const DISCOVERY_CATALOG = Object.freeze([
  freezeEntry({
    id: 'creekside-light', title: 'The Creekside Glimmer', visual: 'glimmer', region: 'countryside',
    anchor: { x: -550, z: 470 }, maxPlacementDrift: 24,
    note: 'A cold blue light flickers beyond the last marked road. There is no engine, no building, and no obvious source — only a faint pulse between the trees.',
    secretStage: { secretId: 'creekside-lights', stageId: 'distant-glimmer', action: { type: 'observe', targetId: 'creekside-light' } },
  }),
  freezeEntry({
    id: 'creekside-radio', title: 'Creekside Radio', visual: 'radio', region: 'countryside',
    anchor: { x: -565, z: 545 },
    note: 'The radio still catches a fragment of a local broadcast. A calm voice reads a road number, then thanks someone for keeping the creek crossing clear.',
    secretStage: { secretId: 'creekside-lights', stageId: 'radio-fragment', action: { type: 'inspect', targetId: 'creekside-radio' } },
  }),
  freezeEntry({
    id: 'old-access-road', title: 'The Old Access Road', visual: 'trail-marker', region: 'countryside',
    anchor: { x: -350, z: 640 },
    note: 'A weathered marker points toward a neglected access road. The track is easy to miss, but the view beyond the trees suggests someone once kept it open for a reason.',
    secretStage: { secretId: 'creekside-lights', stageId: 'old-access-road', action: { type: 'discover', targetId: 'old-access-road' } },
  }),
  freezeEntry({
    id: 'creekside-overlook', title: 'The Overlook Above the Creek', visual: 'viewfinder', region: 'countryside',
    anchor: { x: -288, z: 654 }, secretReward: true,
    note: 'The old trail ends at a quiet timber platform above the creek valley. Scratched into the railing: “If you can still find this place, it means the path was worth keeping.” From here, the creek bends through the trees and the old road disappears beneath the ridge.',
  }),
  freezeEntry({
    id: 'odd-mile-marker', title: 'The New Mile Marker', visual: 'trail-marker', region: 'countryside',
    anchor: { x: 560, z: -360 },
    note: 'The marker is newer than the cracked pavement around it. Its number has been carefully scratched away, but a faint outline remains beneath the paint.',
    secretStage: { secretId: 'missing-mile-marker', stageId: 'odd-marker', action: { type: 'inspect', targetId: 'odd-mile-marker' } },
  }),
  freezeEntry({
    id: 'handwritten-map', title: 'The Folded Road Map', visual: 'postcard', region: 'countryside',
    anchor: { x: 300, z: -560 },
    note: 'A pencil line leaves the old highway and runs toward a place with no printed name. Someone circled the end point twice.',
    secretStage: { secretId: 'missing-mile-marker', stageId: 'handwritten-map', action: { type: 'inspect', targetId: 'handwritten-map' } },
  }),
  freezeEntry({
    id: 'forgotten-overlook', title: 'The Forgotten Overlook', visual: 'viewfinder', region: 'countryside',
    anchor: { x: 140, z: -650 },
    note: 'The viewfinder is still aimed toward the coast. A brass plate reads: “The road was never the destination.” The view opens across the old highway and the distant water.',
    secretStage: { secretId: 'missing-mile-marker', stageId: 'forgotten-overlook', action: { type: 'discover', targetId: 'forgotten-overlook' } },
  }),
  freezeEntry({
    id: 'brass-key', title: 'The Brass Key', visual: 'key', region: 'countryside',
    anchor: { x: -435, z: 275 },
    note: 'A small tag is tied to the key: “For the door by the old steps.” The steps are still here. The door is not.',
  }),
  freezeEntry({
    id: 'last-postcard', title: 'The Last Postcard', visual: 'postcard', region: 'countryside',
    anchor: { x: 480, z: -600 },
    note: 'The postcard shows a view that is almost unchanged. On the back, someone wrote: “I thought I would remember this place without needing a picture.”',
  }),
  freezeEntry({
    id: 'empty-birdhouse', title: 'The Empty Birdhouse', visual: 'birdhouse', region: 'countryside',
    anchor: { x: 560, z: 500 },
    note: 'The little house is empty, but its roof has been repaired more than once. Someone kept looking after it, even after the birds stopped coming.',
  }),
  freezeEntry({
    id: 'railway-token', title: 'The Railway Token', visual: 'token', region: 'countryside',
    anchor: { x: 100, z: -560 },
    note: 'A worn token bears no company name. Its edge is polished smooth, as if it spent years being carried for luck.',
  }),
  freezeEntry({
    id: 'hilltop-viewfinder', title: 'The Hilltop Viewfinder', visual: 'viewfinder', region: 'countryside',
    anchor: { x: -620, z: -100 },
    note: 'The viewfinder frames the road, the tree line, and the distant roofs. A pencilled note says: “It all looks different when you stop for a minute.”',
  }),

  freezeEntry({
    id: 'waterfront-hidden-watercourse', title: 'The Watercourse Behind the Stone', visual: 'mineral-seam', region: 'waterfront',
    placeable: false, anchor: { x: 520, z: 560 },
    note: 'A narrow seam in the rock opened onto a hidden watercourse. The air was cool and carried the sound of water through stone; the passage curved back toward the deeper chamber, as if the cave had kept a second route out of sight.',
    secretStage: { secretId: 'waterfront-cave', stageId: 'hidden-watercourse', action: { type: 'discover', targetId: 'waterfront-hidden-watercourse' } },
  }),


  // A three-part city mystery: small environmental details reward walking the side streets.
  freezeEntry({
    id: 'shellwater-bell', title: 'The Bell Above the Blue Door', visual: 'bell', region: 'city',
    anchor: { x: -170, z: 80 }, maxPlacementDrift: 48,
    note: 'A tiny brass bell hangs above a faded blue side door. When the sea breeze catches it, it rings twice, pauses, then rings once. Someone has tied a little pink ribbon around its clapper.',
    secretStage: { secretId: 'shellwater-whispers', stageId: 'blue-door-bell', action: { type: 'observe', targetId: 'shellwater-bell' } },
  }),
  freezeEntry({
    id: 'shellwater-mosaic', title: 'Three Shells in the Pavement', visual: 'mosaic', region: 'city',
    anchor: { x: 160, z: -160 }, maxPlacementDrift: 48,
    note: 'Three different shells are set into the pavement beside a shop wall. The middle shell points toward a narrow lane; the grout is newer than the surrounding stones.',
    secretStage: { secretId: 'shellwater-whispers', stageId: 'three-shell-mosaic', action: { type: 'inspect', targetId: 'shellwater-mosaic' } },
  }),
  freezeEntry({
    id: 'shellwater-courtyard', title: 'The Courtyard Behind the Tide Wall', visual: 'glimmer', region: 'city',
    anchor: { x: 80, z: 160 }, maxPlacementDrift: 48,
    note: 'A tucked-away courtyard sits behind the old tide wall. A painted shell on the bricks matches the three-shell mosaic. The quiet little place feels deliberately kept out of sight.',
    secretStage: { secretId: 'shellwater-whispers', stageId: 'hidden-courtyard', action: { type: 'discover', targetId: 'shellwater-courtyard' } },
  }),

]);

function hashText(value) {
  let hash = 2166136261;
  for (const char of String(value)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededUnit(seed, key) {
  let value = (hashText(seed) ^ hashText(key) ^ 0x9e3779b9) >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return (value >>> 0) / 4294967296;
}

export function chooseDiscoveryPlacements({
  seed = 'coastline-discoveries-v1',
  worldModel,
  isBlocked,
  minSpacing = 64,
} = {}) {
  if (!worldModel || typeof worldModel.inBounds !== 'function'
    || typeof worldModel.regionAt !== 'function'
    || typeof worldModel.isRoadCorridor !== 'function'
    || typeof isBlocked !== 'function') return [];

  const spacing = Number.isFinite(minSpacing) ? Math.max(0, minSpacing) : 64;
  const placed = [];
  const rings = 12;
  const spokes = 24;

  for (const entry of DISCOVERY_CATALOG) {
    if (entry.secretReward || entry.placeable === false) continue;
    const rotation = seededUnit(seed, `${entry.id}:angle`) * Math.PI * 2;
    let accepted = null;

    for (let ring = 0; ring <= rings && !accepted; ring++) {
      const radius = ring * 12;
      const maxDrift = Number.isFinite(entry.maxPlacementDrift) ? Math.max(0, entry.maxPlacementDrift) : rings * 12;
      if (radius > maxDrift) continue;
      const count = ring === 0 ? 1 : spokes;
      for (let spoke = 0; spoke < count; spoke++) {
        const angle = rotation + (spoke / spokes) * Math.PI * 2;
        const x = Number((entry.anchor.x + Math.cos(angle) * radius).toFixed(3));
        const z = Number((entry.anchor.z + Math.sin(angle) * radius).toFixed(3));
        try {
          if (!worldModel.inBounds(x, z, 16)) continue;
          if (worldModel.regionAt(x, z) !== entry.region) continue;
          if (worldModel.isRoadCorridor(x, z, 12)) continue;
          if (isBlocked(x, z, 1.2)) continue;
          if (placed.some(other => Math.hypot(other.x - x, other.z - z) < spacing)) continue;
        } catch {
          // An uncertain world/collision query must never create an unsafe placement.
          continue;
        }
        accepted = Object.freeze({ ...entry, x, z });
        break;
      }
    }

    if (accepted) placed.push(accepted);
  }

  return placed;
}

export function getDiscoveredEntries(memory) {
  if (typeof memory?.hasDiscovered !== 'function') return [];
  return DISCOVERY_CATALOG.filter(entry => {
    try { return memory.hasDiscovered(entry.id) === true; }
    catch { return false; }
  });
}
