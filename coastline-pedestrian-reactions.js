const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function choosePedestrianEvasion({ id = 0, distance, vehicleSpeed, closingSpeed = vehicleSpeed, awayX = 0, awayZ = 1 } = {}) {
  if (![distance, vehicleSpeed, closingSpeed].every(Number.isFinite) || distance > 8 || distance < 0 ||
      Math.abs(vehicleSpeed) < 10 || closingSpeed < 2) return null;
  const index = Math.abs(Math.trunc(id)) % 3;
  const style = ['sidestep', 'dive', 'scramble'][index];
  const urgency = clamp((Math.abs(vehicleSpeed) - 8) / 20, 0.35, 1.25);
  const lateral = id % 2 === 0 ? 1 : -1;
  const away = Math.max(0.7, 1 - distance / 10);
  const length = Math.hypot(awayX, awayZ) || 1;
  const nx = awayX / length, nz = awayZ / length;
  const sideX = -nz * lateral, sideZ = nx * lateral;
  const sideForce = style === 'sidestep' ? 4.2 : style === 'scramble' ? 1.2 : 0.55;
  const awayForce = style === 'dive' ? 2.8 : 1.8;
  return Object.freeze({
    style, duration: style === 'dive' ? 0.72 : 0.58,
    vx: sideX * sideForce * urgency + nx * awayForce * urgency * away,
    vz: sideZ * sideForce * urgency + nz * awayForce * urgency * away,
    lift: style === 'dive' ? 0.62 : style === 'scramble' ? 0.18 : 0.04,
    rotationX: style === 'dive' ? 1.05 : style === 'scramble' ? 0.42 : 0.08,
    rotationZ: style === 'sidestep' ? lateral * 0.82 : lateral * 0.24,
  });
}

export function createPedestrianImpactReaction({ id = 0, heading = 0, speed = 0 } = {}) {
  const index = Math.abs(Math.trunc(id)) % 4;
  const styles = ['stumble', 'spin', 'knockback', 'tumble'];
  const intensity = clamp(Math.abs(speed) * 0.12, 0.45, 2.2);
  const forward = [1.5, 2.5, 3.8, 4.4][index] * intensity;
  const lateral = [0.5, -1.8, 1.1, -2.4][index] * intensity;
  return Object.freeze({
    style: styles[index], duration: [0.9, 1.1, 1.25, 1.45][index],
    vx: Math.sin(heading) * forward + Math.cos(heading) * lateral,
    vz: Math.cos(heading) * forward - Math.sin(heading) * lateral,
    lift: [0.12, 0.45, 0.2, 0.88][index] * intensity,
    rotationX: [0.45, -0.9, 0.28, 1.35][index],
    rotationZ: [-0.3, 0.75, -0.2, -1.1][index],
  });
}

export function chooseResidentDestination({ id = 0, visit = 0, x = 0, z = 0, destinations = [], maxDistance = 90 } = {}) {
  if (!Array.isArray(destinations) || destinations.length === 0) return null;
  const candidates = destinations.filter(item => Number.isFinite(item?.x) && Number.isFinite(item?.z))
    .map(item => ({ ...item, distance: Math.hypot(item.x - x, item.z - z) }))
    .filter(item => item.distance > 8 && item.distance <= maxDistance)
    .sort((a, b) => a.distance - b.distance || String(a.id).localeCompare(String(b.id)));
  if (!candidates.length) return null;
  const window = candidates.slice(0, Math.min(5, candidates.length));
  return Object.freeze(window[(Math.abs(Math.trunc(id)) * 7 + Math.abs(Math.trunc(visit)) * 3) % window.length]);
}
