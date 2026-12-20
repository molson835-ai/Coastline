const ENTRANCE_ORDER = Object.freeze(['left', 'center', 'right']);

/**
 * Resolve front-side cave thresholds from transformed GLB mesh bounds and the
 * same surface-collision index used by gameplay. The first usable point on the
 * front side must have a clear player-radius corridor into the opening.
 */
export function deriveCaveEntranceThresholds({ mountains, blocks, radius = 2.25, playerRadius = 0.45, clearWidth = 3.0, inwardDepth = 2.0, sampleStep = 0.25 } = {}) {
  if (!Array.isArray(mountains) || typeof blocks !== 'function') {
    throw new TypeError('mountains and blocks are required');
  }
  if (![radius, playerRadius, clearWidth, inwardDepth, sampleStep].every(Number.isFinite) || radius <= 0 || playerRadius <= 0 || clearWidth <= playerRadius * 2 || inwardDepth < 0 || sampleStep <= 0) {
    throw new RangeError('Cave doorway clearance settings are invalid');
  }
  const portalHalfExtent = clearWidth / 2 - 0.1;
  const lateralClearance = portalHalfExtent - playerRadius;
  const byId = new Map(mountains.map(mountain => [mountain.id, mountain]));
  const resolved = ENTRANCE_ORDER.map(id => {
    const mountain = byId.get(id);
    const bounds = mountain?.bounds;
    if (!bounds || !['minX', 'maxX', 'minZ', 'maxZ'].every(key => Number.isFinite(bounds[key])) ||
        bounds.maxX <= bounds.minX || bounds.maxZ <= bounds.minZ) {
      throw new Error(`Missing valid transformed bounds for ${id} cave mountain`);
    }
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const width = bounds.maxX - bounds.minX;
    const xStep = Math.max(0.25, Math.min(0.5, width / 24));
    const xCandidates = [centerX];
    for (let x = bounds.minX + width * 0.2; x <= bounds.maxX - width * 0.2 + 1e-8; x += xStep) xCandidates.push(x);
    xCandidates.sort((a, b) => Math.abs(a - centerX) - Math.abs(b - centerX));

    // The imported GLB is rotated before placement. Its authored doorway
    // side is not guaranteed to remain minZ after that transform. Probe both
    // exterior faces against the real triangle collision index; never infer
    // an opening from bounds alone.
    const faces = [
      { directionZ: 1, faceZ: bounds.minZ, scanEnd: Math.min(bounds.maxZ, bounds.minZ + Math.min(8, (bounds.maxZ - bounds.minZ) * 0.45)) },
      { directionZ: -1, faceZ: bounds.maxZ, scanEnd: Math.max(bounds.minZ, bounds.maxZ - Math.min(8, (bounds.maxZ - bounds.minZ) * 0.45)) },
    ];
    const candidates = [];
    const scanDiagnostics = [];
    for (const face of faces) {
      for (const x of xCandidates) {
        if (x - portalHalfExtent < bounds.minX || x + portalHalfExtent > bounds.maxX) continue;
        let blockedCount = 0;
        let firstBlocked = null;
        for (let candidate = face.faceZ; face.directionZ > 0 ? candidate <= face.scanEnd + 1e-8 : candidate >= face.scanEnd - 1e-8; candidate += sampleStep * face.directionZ) {
          let clear = true;
          for (let offset = 0; offset <= inwardDepth + 1e-8; offset += sampleStep) {
            for (const lateral of [-lateralClearance, 0, lateralClearance]) {
              const sample = { x: Number((x + lateral).toFixed(2)), z: Number((candidate + offset * face.directionZ).toFixed(2)) };
              if (blocks(sample.x, sample.z, playerRadius)) {
                blockedCount++;
                if (!firstBlocked) firstBlocked = sample;
                clear = false;
                break;
              }
            }
            if (!clear) break;
          }
          if (clear) {
            candidates.push({ x: Number(x.toFixed(3)), z: Number(candidate.toFixed(3)), directionZ: face.directionZ,
              score: Math.abs(x - centerX) + Math.abs(candidate - face.faceZ) * 0.1 });
            break;
          }
        }
        scanDiagnostics.push({ directionZ: face.directionZ, x: Number(x.toFixed(2)), blockedCount, firstBlocked });
      }
      // Prefer the authored front (minZ) when it has a genuinely clear path.
      if (candidates.some(candidate => candidate.directionZ === face.directionZ)) break;
    }
    candidates.sort((a, b) => a.score - b.score);
    const selected = candidates[0];
    if (!selected) {
      const diagnosticSummary = scanDiagnostics.slice(0, 12).map(item =>
        `${item.directionZ > 0 ? 'minZ' : 'maxZ'}:${item.x}:${item.blockedCount}@${item.firstBlocked ? `${item.firstBlocked.x},${item.firstBlocked.z}` : 'clear'}`
      ).join('; ');
      throw new Error(`No clear doorway corridor found for ${id} cave (bounds x=${bounds.minX.toFixed(2)}..${bounds.maxX.toFixed(2)}, z=${bounds.minZ.toFixed(2)}..${bounds.maxZ.toFixed(2)}; blocked samples: ${diagnosticSummary})`);
    }
    return Object.freeze({ id, label: mountain.label || `${id[0].toUpperCase()}${id.slice(1)} Cave`, x: selected.x, z: selected.z, directionZ: selected.directionZ, radius });
  });
  for (let index = 1; index < resolved.length; index++) {
    if (resolved[index].x <= resolved[index - 1].x) throw new Error('Approved cave mountain meshes are not arranged left-to-right');
  }
  return resolved;
}

export function sortCaveMountainBoundsLeftToRight(mountains) {
  if (!Array.isArray(mountains) || mountains.some(item => !item?.bounds || !Number.isFinite(item.bounds.minX) || !Number.isFinite(item.bounds.maxX))) {
    throw new TypeError('mountains with valid horizontal bounds are required');
  }
  return [...mountains].sort((a, b) =>
    ((a.bounds.minX + a.bounds.maxX) / 2) - ((b.bounds.minX + b.bounds.maxX) / 2)
  );
}


/**
 * Resolve an authored cave mountain ID from the GLB node hierarchy.
 * Sketchfab exports the mountain identity on an Object3D parent (for example
 * "Cave_Rock_Mountain2"), while the renderable mesh below it has a material-
 * derived name. Walk ancestors and match only the exact authored group name.
 */
export function getCaveMountainIdFromNode(node) {
  for (let current = node; current; current = current.parent) {
    const match = String(current.name || '').match(/^Cave[_\s]+Rock[_\s]+Mountain([123])$/i);
    if (match) return Number(match[1]);
  }
  return null;
}
