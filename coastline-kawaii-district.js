// Deterministic, renderer-agnostic layout contract for Coastline's first
// compact, walk-first kawaii coastal district.
export const KAWAII_COASTAL_STYLE_VERSION = 'coastline-kawaii-coastal-v1';
export const KAWAII_COASTAL_PALETTE = Object.freeze({
  seaGlass: '#73cbd0', deepLagoon: '#286b82', seaFoam: '#e7fbeb',
  shellPink: '#ff9fbd', coralPop: '#ff6f79', buttercream: '#ffe6a6',
  lilacShade: '#9b8bd1', kelpGreen: '#69ad83', inkBerry: '#49364f',
});
const BOUNDS = Object.freeze({ minX: -90, maxX: 90, minZ: -80, maxZ: 80 });
const ROUTE_NODES = Object.freeze([
  { id: 'harbor-gate', x: 0, z: -70, kind: 'arrival' },
  { id: 'boardwalk', x: 0, z: -48, kind: 'promenade' },
  { id: 'shell-square', x: 0, z: -22, kind: 'plaza' },
  { id: 'main-street', x: 0, z: 2, kind: 'street' },
  { id: 'garden-lane', x: 34, z: 34, kind: 'garden' },
  { id: 'sunset-overlook', x: 58, z: 64, kind: 'overlook' },
  { id: 'old-quarter', x: -36, z: 10, kind: 'lane' },
  { id: 'cove-path', x: -58, z: 42, kind: 'coastal-trail' },
  { id: 'tide-tunnel', x: -78, z: 62, kind: 'secret-approach' },
]);
const ROUTE_EDGES = Object.freeze([
  { id: 'harbor-boardwalk', from: 'harbor-gate', to: 'boardwalk', width: 4.5, surface: 'timber' },
  { id: 'boardwalk-square', from: 'boardwalk', to: 'shell-square', width: 4, surface: 'stone' },
  { id: 'square-main-street', from: 'shell-square', to: 'main-street', width: 5, surface: 'cobble' },
  { id: 'main-garden', from: 'main-street', to: 'garden-lane', width: 3.5, surface: 'garden-path' },
  { id: 'garden-overlook', from: 'garden-lane', to: 'sunset-overlook', width: 3, surface: 'garden-path' },
  { id: 'main-old-quarter', from: 'main-street', to: 'old-quarter', width: 3.5, surface: 'cobble' },
  { id: 'old-cove', from: 'old-quarter', to: 'cove-path', width: 3, surface: 'sand' },
  { id: 'cove-tunnel', from: 'cove-path', to: 'tide-tunnel', width: 2.5, surface: 'stone' },
]);
const BUILDING_SITES = Object.freeze([
  { id: 'pearl-cafe', name: 'Pearl Cafe', kind: 'cafe', x: -25, z: -44, width: 13, depth: 10, height: 8, accent: 'shellPink', floors: 1 },
  { id: 'little-fish-market', name: 'Little Fish Market', kind: 'market', x: 25, z: -44, width: 15, depth: 11, height: 9, accent: 'buttercream', floors: 1 },
  { id: 'postcard-shop', name: 'Postcard and Things', kind: 'shop', x: -27, z: -8, width: 12, depth: 10, height: 8, accent: 'seaGlass', floors: 1 },
  { id: 'flower-nook', name: 'Flower Nook', kind: 'florist', x: 27, z: -8, width: 12, depth: 10, height: 8, accent: 'shellPink', floors: 1 },
  { id: 'old-boathouse', name: 'Old Boathouse', kind: 'heritage', x: -68, z: 3, width: 14, depth: 12, height: 9, accent: 'kelpGreen', floors: 1 },
  { id: 'garden-library', name: 'Garden Library', kind: 'library', x: 20, z: 54, width: 14, depth: 12, height: 10, accent: 'lilacShade', floors: 1 },
  { id: 'tiny-lighthouse', name: 'Tiny Lighthouse', kind: 'landmark', x: 72, z: 42, width: 10, depth: 10, height: 24, accent: 'coralPop', floors: 2 },
]);
const DISCOVERIES = Object.freeze([
  { id: 'harbor-message-bottle', x: 12, z: -64, kind: 'ambient', signal: 'glint', footOnly: true },
  { id: 'shell-square-mosaic', x: -12, z: -18, kind: 'inspect', signal: 'pattern', footOnly: true },
  { id: 'old-quarter-chime', x: -50, z: 18, kind: 'audio-clue', signal: 'sound', footOnly: true },
  { id: 'cove-tide-mark', x: -66, z: 48, kind: 'puzzle-clue', signal: 'tide-mark', footOnly: true },
  { id: 'tide-tunnel-secret', x: -82, z: 69, kind: 'secret-approach', signal: 'glow', footOnly: true },
]);
const freezeRecords = records => Object.freeze(records.map(record => Object.freeze({ ...record })));
const finite = value => Number.isFinite(value);
export function createKawaiiCoastalDistrict({ originX = 0, originZ = 0, scale = 1 } = {}) {
  if (![originX, originZ, scale].every(finite) || scale <= 0) throw new TypeError('District origin must be finite and scale must be positive');
  const point = item => ({ ...item, x: originX + item.x * scale, z: originZ + item.z * scale });
  const rect = item => ({ ...item, x: originX + item.x * scale, z: originZ + item.z * scale, width: item.width * scale, depth: item.depth * scale, height: item.height * scale });
  const bounds = Object.freeze({
    minX: originX + BOUNDS.minX * scale, maxX: originX + BOUNDS.maxX * scale,
    minZ: originZ + BOUNDS.minZ * scale, maxZ: originZ + BOUNDS.maxZ * scale,
    width: (BOUNDS.maxX - BOUNDS.minX) * scale, depth: (BOUNDS.maxZ - BOUNDS.minZ) * scale,
  });
  return Object.freeze({
    id: 'kawaii-coastal-village', title: 'Shellwater Village',
    styleVersion: KAWAII_COASTAL_STYLE_VERSION, palette: KAWAII_COASTAL_PALETTE,
    origin: Object.freeze({ x: originX, z: originZ }), scale, bounds,
    routes: Object.freeze({ nodes: freezeRecords(ROUTE_NODES.map(point)), edges: freezeRecords(ROUTE_EDGES) }),
    buildings: freezeRecords(BUILDING_SITES.map(rect)),
    discoveries: freezeRecords(DISCOVERIES.map(point)),
  });
}
export function validateKawaiiCoastalDistrict(district) {
  const errors = [];
  if (!district || !district.bounds || !district.routes) return ['District layout is missing required structure'];
  const { bounds, routes } = district;
  const inside = (x, z) => finite(x) && finite(z) && x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
  const nodes = new Map(routes.nodes.map(node => [node.id, node]));
  if (nodes.size !== routes.nodes.length) errors.push('Route node ids must be unique');
  for (const node of routes.nodes) if (!inside(node.x, node.z)) errors.push('Route node outside district bounds: ' + node.id);
  const adjacency = new Map([...nodes.keys()].map(id => [id, []]));
  for (const edge of routes.edges) {
    if (!nodes.has(edge.from) || !nodes.has(edge.to)) { errors.push('Route edge references an unknown node: ' + edge.id); continue; }
    if (!finite(edge.width) || edge.width <= 0) errors.push('Route edge width must be positive: ' + edge.id);
    adjacency.get(edge.from).push(edge.to); adjacency.get(edge.to).push(edge.from);
  }
  if (nodes.size) {
    const visited = new Set(), queue = [nodes.keys().next().value];
    while (queue.length) { const id = queue.shift(); if (visited.has(id)) continue; visited.add(id); for (const next of adjacency.get(id) ?? []) if (!visited.has(next)) queue.push(next); }
    if (visited.size !== nodes.size) errors.push('All pedestrian route nodes must belong to one connected network');
  }
  const buildings = district.buildings ?? [];
  for (const building of buildings) {
    if (!inside(building.x - building.width / 2, building.z - building.depth / 2) || !inside(building.x + building.width / 2, building.z + building.depth / 2)) errors.push('Building footprint outside district bounds: ' + building.id);
    if (![building.width, building.depth, building.height].every(value => finite(value) && value > 0)) errors.push('Building dimensions must be positive: ' + building.id);
  }
  for (let i = 0; i < buildings.length; i++) for (let j = i + 1; j < buildings.length; j++) {
    const a = buildings[i], b = buildings[j];
    if (Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2) errors.push('Building footprints overlap: ' + a.id + ' and ' + b.id);
  }
  for (const discovery of district.discoveries ?? []) if (!inside(discovery.x, discovery.z)) errors.push('Discovery outside district bounds: ' + discovery.id);
  return errors;
}

// Deterministic architectural palette used by the live Coastline building generator.
const KAWAII_BUILDING_PALETTES = Object.freeze([
  Object.freeze({ facade: 0xf5b7c8, roof: 0xd97891, trim: 0xffe8d5, accent: 0x6fc4c4, sign: 0x9a5571 }),
  Object.freeze({ facade: 0xa8d9d0, roof: 0x5b9f9c, trim: 0xe8f5df, accent: 0xf2b56b, sign: 0x376e72 }),
  Object.freeze({ facade: 0xf4dda1, roof: 0xd99a5b, trim: 0xfff3d4, accent: 0x8fc6a0, sign: 0x856044 }),
  Object.freeze({ facade: 0xc9b9e9, roof: 0x8c79ba, trim: 0xf0eaff, accent: 0xf39ab4, sign: 0x5e4b85 }),
  Object.freeze({ facade: 0xb9d8f0, roof: 0x719fc5, trim: 0xe8f5ff, accent: 0xf1c56e, sign: 0x456a91 }),
  Object.freeze({ facade: 0xf0c5a5, roof: 0xc77d67, trim: 0xffebd9, accent: 0x80bfa0, sign: 0x875545 }),
]);
export function chooseKawaiiBuildingStyle(name, index = 0) {
  const safeIndex = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  const lowerName = String(name ?? '').toLowerCase();
  const palette = KAWAII_BUILDING_PALETTES[safeIndex % KAWAII_BUILDING_PALETTES.length];
  const landmark = /lighthouse|aquarium|library|hotel|city hall/.test(lowerName);
  return Object.freeze({ ...palette, landmark, styleVersion: KAWAII_COASTAL_STYLE_VERSION });
}
