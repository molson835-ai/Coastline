/**
 * Shared world-space contracts for the visible rope bridges.
 *
 * Rendering, grounding and movement must agree on these spans. Coordinates are
 * the authored deck centerlines; width is the physical plank envelope, not the
 * wider water/rope scenery bounds.
 */
export const COASTLINE_BRIDGE_SPANS = Object.freeze([
  Object.freeze({
    id: 'city-island',
    worlds: Object.freeze(['city', 'island']),
    axis: 'z',
    center: Object.freeze({ city: 0, island: 500 }),
    start: Object.freeze({ city: -710, island: 390 }),
    direction: -1,
    length: 100,
    width: 5.2,
  }),
  Object.freeze({
    id: 'island-waterfront',
    worlds: Object.freeze(['island', 'waterfront']),
    axis: 'x',
    center: 500,
    start: 610,
    direction: 1,
    length: 100,
    width: 5.2,
  }),
  Object.freeze({
    id: 'waterfront-port',
    worlds: Object.freeze(['waterfront', 'port']),
    axis: 'x',
    center: 500,
    start: 390,
    direction: -1,
    length: 100,
    width: 5.2,
  }),
]);

/** Return the authored bridge span and its local coordinates, or null off-deck. */
export function getCoastlineBridgeSpanAt(worldId, x, z, { lateralPadding = 0, longitudinalPadding = 0 } = {}) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  for (const span of COASTLINE_BRIDGE_SPANS) {
    if (!span.worlds.includes(worldId)) continue;
    const along = span.axis === 'x' ? x : z;
    const across = span.axis === 'x' ? z : x;
    const start = typeof span.start === 'number' ? span.start : span.start[worldId];
    if (!Number.isFinite(start)) continue;
    const t = ((along - start) * span.direction) / span.length;
    const center = typeof span.center === 'number' ? span.center : span.center[worldId];
    if (!Number.isFinite(center)) continue;
    const lateral = across - center;
    if (t < -longitudinalPadding / span.length || t > 1 + longitudinalPadding / span.length || Math.abs(lateral) > span.width / 2 + lateralPadding) continue;
    return Object.freeze({
      id: span.id,
      axis: span.axis,
      t,
      lateral,
      width: span.width,
      length: span.length,
    });
  }
  return null;
}

/**
 * Check the deck's walkable/occupiable envelope. Radius is the actor's
 * horizontal clearance; non-walking modes can be excluded by the caller.
 */
export function isCoastlineBridgeWalkable(worldId, x, z, { radius = 0, mode = 'on-foot' } = {}) {
  if (!['on-foot', 'vehicle'].includes(mode) || !Number.isFinite(radius) || radius < 0) return false;
  const span = getCoastlineBridgeSpanAt(worldId, x, z);
  if (!span) return false;
  return Math.abs(span.lateral) + radius + 0.08 <= span.width / 2;
}
/** Clamp an actor's lateral position to the authored deck envelope. */
export function clampCoastlineBridgePosition(worldId, x, z, radius = 0) {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return { x, z };
  const span = getCoastlineBridgeSpanAt(worldId, x, z, { lateralPadding: 12 });
  if (!span) return { x, z };
  const lane = Math.max(0.35, span.width / 2 - radius - 0.12);
  const across = span.axis === 'x' ? z : x;
  const center = across - span.lateral;
  const clamped = center + Math.max(-lane, Math.min(lane, span.lateral));
  return span.axis === 'x' ? { x, z: clamped } : { x: clamped, z };
}
