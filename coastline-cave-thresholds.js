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
    const firstValidX = bounds.minX + portalHalfExtent;
    const lastValidX = bounds.maxX - portalHalfExtent;
    const xSamples = [];
    if (firstValidX <= lastValidX) {
      for (let x = firstValidX; x <= lastValidX + 1e-8; x += xStep) xSamples.push(x);
      xSamples.push(lastValidX);
      if (centerX >= firstValidX && centerX <= lastValidX) xSamples.push(centerX);
    }
    const xCandidates = [...new Set(xSamples.map(x => Number(x.toFixed(3))))]
      .sort((a, b) => Math.abs(a - centerX) - Math.abs(b - centerX));
    const depth = bounds.maxZ - bounds.minZ;
    const faces = [
      { directionZ: 1, faceZ: bounds.minZ, scanEnd: Math.min(bounds.maxZ, bounds.minZ + Math.min(8, depth * 0.45)) },
      { directionZ: -1, faceZ: bounds.maxZ, scanEnd: Math.max(bounds.minZ, bounds.maxZ - Math.min(8, depth * 0.45)) },
    ];
    const candidates = [];
    let testedSamples = 0;
    let blockedSamples = 0;
    let firstBlockedSample = null;
    // Prefer the minZ face when it has a valid route. Some authored cave
    // meshes face the opposite way, so test maxZ before declaring failure.
    for (const face of faces) {
      const faceCandidates = [];
      for (const x of xCandidates) {
        if (x - portalHalfExtent < bounds.minX || x + portalHalfExtent > bounds.maxX) continue;
        for (let candidate = face.faceZ;
          face.directionZ > 0 ? candidate <= face.scanEnd + 1e-8 : candidate >= face.scanEnd - 1e-8;
          candidate += sampleStep * face.directionZ) {
          let clear = true;
          for (let offset = 0; offset <= inwardDepth + 1e-8; offset += sampleStep) {
            for (const lateral of [-lateralClearance, 0, lateralClearance]) {
              const sample = {
                x: Number((x + lateral).toFixed(3)),
                z: Number((candidate + offset * face.directionZ).toFixed(3)),
              };
              testedSamples++;
              if (blocks(sample.x, sample.z, playerRadius)) {
                blockedSamples++;
                if (!firstBlockedSample) firstBlockedSample = { ...sample, directionZ: face.directionZ };
                clear = false;
                break;
              }
            }
            if (!clear) break;
          }
          // The exterior return point must also be clear; this prevents a
          // doorway from being accepted when its matching exit spawn hits rock.
          if (clear && blocks(x, candidate - face.directionZ * 4.5, playerRadius)) {
            testedSamples++;
            blockedSamples++;
            if (!firstBlockedSample) firstBlockedSample = {
              x: Number(x.toFixed(3)),
              z: Number((candidate - face.directionZ * 4.5).toFixed(3)),
              directionZ: face.directionZ,
              returnSpawn: true,
            };
            clear = false;
          }
          if (clear) {
            faceCandidates.push({
              x: Number(x.toFixed(3)),
              z: Number(candidate.toFixed(3)),
              directionZ: face.directionZ,
              score: Math.abs(x - centerX) + Math.abs(candidate - face.faceZ) * 0.1,
            });
            break;
          }
        }
      }
      if (faceCandidates.length) {
        candidates.push(...faceCandidates);
        break;
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    const selected = candidates[0];
    if (!selected) {
      throw new Error(`No clear doorway corridor found for ${id} cave (bounds x=${bounds.minX.toFixed(2)}..${bounds.maxX.toFixed(2)}, z=${bounds.minZ.toFixed(2)}..${bounds.maxZ.toFixed(2)}; tested=${testedSamples}, blocked=${blockedSamples}, firstBlocked=${JSON.stringify(firstBlockedSample)})`);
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
