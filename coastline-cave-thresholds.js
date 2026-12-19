const ENTRANCE_ORDER = Object.freeze(['left', 'center', 'right']);

/**
 * Resolve front-side cave thresholds from transformed GLB mesh bounds and the
 * same surface-collision index used by gameplay. The first usable point on the
 * front side must have a clear player-radius corridor into the opening.
 */
export function deriveCaveEntranceThresholds({ mountains, blocks, radius = 2.25, playerRadius = 0.45, inwardDepth = 2.0, sampleStep = 0.25 } = {}) {
  if (!Array.isArray(mountains) || typeof blocks !== 'function') {
    throw new TypeError('mountains and blocks are required');
  }
  const byId = new Map(mountains.map(mountain => [mountain.id, mountain]));
  return ENTRANCE_ORDER.map(id => {
    const mountain = byId.get(id);
    const bounds = mountain?.bounds;
    if (!bounds || !['minX', 'maxX', 'minZ', 'maxZ'].every(key => Number.isFinite(bounds[key])) ||
        bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ) {
      throw new Error(`Missing valid transformed bounds for ${id} cave mountain`);
    }
    const x = (bounds.minX + bounds.maxX) / 2;
    const frontZ = bounds.minZ;
    const scanEnd = Math.min(bounds.maxZ, frontZ + Math.min(8, (bounds.maxZ - frontZ) * 0.45));
    let z = null;
    for (let candidate = frontZ; candidate <= scanEnd + 1e-8; candidate += sampleStep) {
      let clear = true;
      for (let offset = 0; offset <= inwardDepth + 1e-8; offset += sampleStep) {
        if (blocks(x, candidate + offset, playerRadius)) { clear = false; break; }
      }
      if (clear) { z = Number(candidate.toFixed(3)); break; }
    }
    if (z === null) throw new Error(`No clear front-side doorway corridor found for ${id} cave`);
    return Object.freeze({ id, label: mountain.label || `${id[0].toUpperCase()}${id.slice(1)} Cave`, x, z, radius });
  });
}
