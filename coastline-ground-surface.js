const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Mirrors THREE.PlaneGeometry's a-b-d / b-c-d triangle split after rotateX(-PI/2).
export function createTerrainGridSampler({ minX, minZ, stepX, stepZ, segmentsX, segmentsZ, heights }) {
  const width = segmentsX + 1;
  if (![minX, minZ, stepX, stepZ].every(Number.isFinite) || stepX <= 0 || stepZ <= 0 ||
      !Number.isInteger(segmentsX) || !Number.isInteger(segmentsZ) || segmentsX < 1 || segmentsZ < 1 ||
      !heights || heights.length !== width * (segmentsZ + 1) ||
      Array.from(heights).some(value => !Number.isFinite(value))) {
    throw new TypeError('Invalid terrain grid');
  }
  const heightAt = (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw new TypeError('Terrain coordinates must be finite');
    const gx = clamp((x - minX) / stepX, 0, segmentsX);
    const gz = clamp((z - minZ) / stepZ, 0, segmentsZ);
    const ix = Math.min(segmentsX - 1, Math.floor(gx));
    const iz = Math.min(segmentsZ - 1, Math.floor(gz));
    const tx = gx - ix, tz = gz - iz;
    const a = ix + width * iz, b = ix + width * (iz + 1);
    const c = ix + 1 + width * (iz + 1), d = ix + 1 + width * iz;
    const ha = heights[a], hb = heights[b], hc = heights[c], hd = heights[d];
    if (tx + tz <= 1) return ha + tx * (hd - ha) + tz * (hb - ha);
    return hb * (1 - tx) + hc * (tx + tz - 1) + hd * (1 - tz);
  };
  return Object.freeze({ heightAt });
}
