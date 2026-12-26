Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
/**
 * CLG — Coastline Landscape Generation.
 *
 * Deterministic, seedable 3D landform profile for the primary City Island.
 * The renderer samples this profile into its existing Three.js terrain mesh;
 * collision uses the same shoreline predicate, and terrain grounding is then
 * taken from the rendered mesh sampler.
 */

export const CLG_CITY_ISLAND_PROFILE = Object.freeze({
  seed: 271828,
  centerX: 0,
  centerZ: 0,
  northBridgeLandingZ: -750,
  seaLevel: 0.2,
  plateauHeight: 3.05,
  shorelineSlopeWidth: 38,
  // Keep the city inside a compact island. The long north reach is a narrow
  // bridge headland, not a full-size ring of empty grass around every side.
  nominalRadius: 480,
  minRadius: 425,
  maxRadius: 760,
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smoothstep = (edge0, edge1, value) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const gaussian = (x, z, cx, cz, radius, height) => {
  const dx = x - cx, dz = z - cz;
  return height * Math.exp(-(dx * dx + dz * dz) / (2 * radius * radius));
};
const seededNoise = (x, z, seed) => {
  const value = Math.sin(x * 0.017 + z * 0.013 + seed * 0.001) *
    Math.cos(z * 0.019 - x * 0.011 + seed * 0.002);
  return value;
};

/** Keep the north bridge landing at z=-750 while drawing the rest of the shore inward. */
export function clgCityIslandRadiusAtAngle(angle) {
  const north = -Math.PI / 2;
  const northDelta = Math.atan2(Math.sin(angle - north), Math.cos(angle - north));
  const bridgeHeadland = 270 * Math.exp(-0.5 * (northDelta / 0.32) ** 2);
  const radius = CLG_CITY_ISLAND_PROFILE.nominalRadius +
    bridgeHeadland +
    18 * (Math.sin(3 * angle) - Math.sin(3 * north)) +
    13 * (Math.cos(2 * angle) - Math.cos(2 * north)) +
    9 * (Math.sin(5 * angle) - Math.sin(5 * north));
  return clamp(radius, CLG_CITY_ISLAND_PROFILE.minRadius, CLG_CITY_ISLAND_PROFILE.maxRadius);
}

export function sampleCLGCityIsland(x, z, { baseHeight = CLG_CITY_ISLAND_PROFILE.plateauHeight, seed = CLG_CITY_ISLAND_PROFILE.seed } = {}) {
  if (![x, z, baseHeight, seed].every(Number.isFinite)) {
    throw new TypeError('CLG terrain inputs must be finite numbers');
  }
  const dx = x - CLG_CITY_ISLAND_PROFILE.centerX;
  const dz = z - CLG_CITY_ISLAND_PROFILE.centerZ;
  const distance = Math.hypot(dx, dz);
  const angle = distance < 1e-8 ? -Math.PI / 2 : Math.atan2(dz, dx);
  const shorelineRadius = clgCityIslandRadiusAtAngle(angle);
  const edgeDistance = shorelineRadius - distance;
  const isLand = edgeDistance >= -CLG_CITY_ISLAND_PROFILE.shorelineSlopeWidth;
  const coast = smoothstep(-CLG_CITY_ISLAND_PROFILE.shorelineSlopeWidth, 0, edgeDistance);

  // Keep the compact urban core level; hills rise in the outer green belt and
  // form distinct silhouettes without burying roads, buildings or entrances.
  const rolling = seededNoise(x, z, seed) * 0.72 +
    Math.sin(x * 0.008 + seed * 0.0001) * Math.cos(z * 0.009) * 0.42;
  const hills =
    gaussian(x, z, -330, -285, 82, 10.5) +
    gaussian(x, z, 330, -260, 76, 9.2) +
    gaussian(x, z, 315, 315, 88, 8.4) +
    gaussian(x, z, -320, 305, 74, 7.8) +
    gaussian(x, z, -155, -395, 70, 11.5) +
    gaussian(x, z, 155, -395, 70, 11.5);
  const urbanDamp = 1 - smoothstep(320, 410, distance);
  const landHeight = Math.max(baseHeight, baseHeight + (rolling + hills) * (1 - urbanDamp));
  const height = isLand
    ? CLG_CITY_ISLAND_PROFILE.seaLevel + (landHeight - CLG_CITY_ISLAND_PROFILE.seaLevel) * coast
    : CLG_CITY_ISLAND_PROFILE.seaLevel - 4.5;

  // Linear RGB vertex colors: warm sand at the shoreline, fresh grass inland,
  // and deeper leafy green around the sculpted hills.
  const sand = [0.66, 0.52, 0.32];
  const grass = [0.28, 0.49, 0.31];
  const hillGreen = [0.22, 0.40, 0.27];
  const beachBlend = smoothstep(-CLG_CITY_ISLAND_PROFILE.shorelineSlopeWidth, 30, edgeDistance);
  const hillBlend = clamp((hills + Math.max(0, rolling) * 2.8) / 16, 0, 0.72) * (1 - urbanDamp);
  const meadow = [0.34, 0.53, 0.33];
  const inland = grass.map((channel, i) => {
    const hillChannel = channel + (hillGreen[i] - channel) * hillBlend;
    return hillChannel + (meadow[i] - hillChannel) * clamp((rolling + 1) * 0.11, 0, 0.18) * (1 - urbanDamp);
  });
  const color = sand.map((channel, i) => channel + (inland[i] - channel) * beachBlend);

  return Object.freeze({
    isLand,
    distance,
    shorelineRadius,
    edgeDistance,
    coastBlend: coast,
    height,
    color: Object.freeze(color),
  });
}

/** Shared movement boundary; positive padding keeps actors safely inland. */
export function isCLGCityIslandLand(x, z, padding = 0) {
  if (![x, z, padding].every(Number.isFinite) || padding < 0) return false;
  const dx = x - CLG_CITY_ISLAND_PROFILE.centerX;
  const dz = z - CLG_CITY_ISLAND_PROFILE.centerZ;
  const distance = Math.hypot(dx, dz);
  const angle = distance < 1e-8 ? -Math.PI / 2 : Math.atan2(dz, dx);
  return distance + padding <= clgCityIslandRadiusAtAngle(angle) + CLG_CITY_ISLAND_PROFILE.shorelineSlopeWidth;
}

/** Evenly sampled coastline points for visible shore/cliff dressing. */
export function getCLGCityIslandShorelinePoints(count = 256) {
  if (!Number.isInteger(count) || count < 32 || count > 4096) {
    throw new RangeError('CLG shoreline point count must be an integer from 32 to 4096');
  }
  return Array.from({ length: count }, (_, index) => {
    const angle = index / count * Math.PI * 2;
    const radius = clgCityIslandRadiusAtAngle(angle);
    return Object.freeze({
      x: CLG_CITY_ISLAND_PROFILE.centerX + Math.cos(angle) * radius,
      z: CLG_CITY_ISLAND_PROFILE.centerZ + Math.sin(angle) * radius,
      angle,
      radius,
    });
  });
}
