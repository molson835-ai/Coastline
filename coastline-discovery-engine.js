// Coastline's optional discovery catalogue and deterministic, collision-aware placement.
// This module is deliberately independent of Three.js and browser persistence.
const freezeEntry = entry => Object.freeze({
  ...entry,
  anchor: Object.freeze({ ...entry.anchor }),
  requires: Object.freeze([]),
});

export const DISCOVERY_CATALOG = Object.freeze([
  freezeEntry({
    id: 'creekside-radio', title: 'Creekside Radio', visual: 'radio', region: 'countryside',
    anchor: { x: -565, z: 545 },
    note: 'The radio still catches a fragment of a local broadcast. A calm voice reads a road number, then thanks someone for keeping the creek crossing clear.',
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
  entries = DISCOVERY_CATALOG,
} = {}) {
  if (!worldModel || typeof worldModel.inBounds !== 'function'
    || typeof worldModel.regionAt !== 'function'
    || typeof worldModel.isRoadCorridor !== 'function'
    || typeof isBlocked !== 'function') return [];

  const spacing = Number.isFinite(minSpacing) ? Math.max(0, minSpacing) : 64;
  const placed = [];
  const rings = 12;
  const spokes = 24;

  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim()
      || typeof entry.title !== 'string' || !entry.title.trim()
      || typeof entry.visual !== 'string' || !entry.visual.trim()
      || typeof entry.note !== 'string' || !entry.note.trim()
      || typeof entry.region !== 'string' || !entry.region.trim() || !entry.anchor
      || !Number.isFinite(entry.anchor.x) || !Number.isFinite(entry.anchor.z)) continue;
    const rotation = seededUnit(seed, `${entry.id}:angle`) * Math.PI * 2;
    let accepted = null;

    for (let ring = 0; ring <= rings && !accepted; ring++) {
      const radius = ring * 12;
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
