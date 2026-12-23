// Playable-world landmarks inspired by the supplied coastal-town reference.
// Geometry is deliberately lightweight and stays clear of the existing road grid,
// building footprints, and the full bridge-approach corridor.
export const CITY_REFERENCE_LANDMARKS = Object.freeze([
  Object.freeze({ id: 'lighthouse', x: -90, z: -680, width: 18, depth: 18, kind: 'coastal-landmark' }),
  Object.freeze({ id: 'fountain-plaza', x: 60, z: 60, width: 22, depth: 22, kind: 'town-plaza' }),
  Object.freeze({ id: 'heart-flower-garden', x: -60, z: -60, width: 30, depth: 26, kind: 'garden' }),
  Object.freeze({ id: 'waterfall-cave', x: 0, z: 340, width: 46, depth: 42, kind: 'exploration-landmark' }),
]);

export const CITY_REFERENCE_SOLID_COLLIDERS = Object.freeze([
  Object.freeze({ id: 'lighthouse-base', x: -90, z: -680, width: 9, depth: 9 }),
  Object.freeze({ id: 'fountain-basin', x: 60, z: 60, width: 20, depth: 20 }),
  Object.freeze({ id: 'waterfall-rock-west', x: -18, z: 340, width: 10, depth: 26 }),
  Object.freeze({ id: 'waterfall-rock-east', x: 18, z: 340, width: 10, depth: 26 }),
]);

export const CITY_REFERENCE_BRIDGE_CLEARANCE = Object.freeze({
  id: 'bridge-landing-clearance',
  axis: 'north-south',
  centerX: 0,
  startZ: -750,
  endZ: -240,
  clearanceWidth: 18,
});

const ROAD_LINES = Object.freeze([
  ...[-240, -120, 0, 120, 240].map(x => ({ axis: 'x', value: x, start: -240, end: 240, width: x === 0 ? 12 : 9 })),
  ...[-240, -120, 0, 120, 240].map(z => ({ axis: 'z', value: z, start: -240, end: 240, width: z === 0 ? 12 : 9 })),
  { axis: 'x', value: 0, start: -750, end: -240, width: 9 },
]);
const FUNCTIONAL_BUILDINGS = Object.freeze([
  { x: -180, z: 60, width: 59, depth: 52 }, { x: 180, z: 60, width: 59, depth: 52 },
  { x: -180, z: -60, width: 59, depth: 52 }, { x: -60, z: -180, width: 52, depth: 49 },
  { x: 60, z: -180, width: 56, depth: 49 }, { x: 180, z: -180, width: 55, depth: 50 },
  { x: 180, z: 180, width: 66, depth: 60 }, { x: -180, z: 180, width: 59, depth: 52 },
  { x: 60, z: 180, width: 56, depth: 52 }, { x: -60, z: 180, width: 59, depth: 55 },
  { x: -60, z: 60, width: 79, depth: 72 }, { x: 60, z: -60, width: 72, depth: 72 },
]);
const overlaps = (a, b, padding = 0) =>
  Math.abs(a.x - b.x) < (a.width + b.width) / 2 + padding &&
  Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 + padding;

export function validateCityReferenceLandmarks() {
  const errors = [];
  for (const landmark of CITY_REFERENCE_LANDMARKS) {
    for (const road of ROAD_LINES) {
      const distance = road.axis === 'x'
        ? Math.abs(landmark.x - road.value) - landmark.width / 2
        : Math.abs(landmark.z - road.value) - landmark.depth / 2;
      const along = road.axis === 'x' ? landmark.z : landmark.x;
      if (along >= road.start - landmark.depth / 2 && along <= road.end + landmark.depth / 2 && distance < road.width / 2 + 4) {
        errors.push(landmark.id + ' obstructs road ' + road.axis + '=' + road.value);
      }
    }
    for (const building of FUNCTIONAL_BUILDINGS) {
      if (overlaps(landmark, building, 4)) errors.push(landmark.id + ' overlaps a functional building');
    }
  }
  for (const collider of CITY_REFERENCE_SOLID_COLLIDERS) {
    for (const road of ROAD_LINES) {
      const distance = road.axis === 'x'
        ? Math.abs(collider.x - road.value) - collider.width / 2
        : Math.abs(collider.z - road.value) - collider.depth / 2;
      const along = road.axis === 'x' ? collider.z : collider.x;
      if (along >= road.start - collider.depth / 2 && along <= road.end + collider.depth / 2 && distance < road.width / 2 + 4) {
        errors.push(collider.id + ' obstructs road ' + road.axis + '=' + road.value);
      }
    }
    for (const building of FUNCTIONAL_BUILDINGS) {
      if (overlaps(collider, building, 2)) errors.push(collider.id + ' overlaps a functional building');
    }
  }
  for (let i = 0; i < CITY_REFERENCE_LANDMARKS.length; i++) {
    for (let j = i + 1; j < CITY_REFERENCE_LANDMARKS.length; j++) {
      if (overlaps(CITY_REFERENCE_LANDMARKS[i], CITY_REFERENCE_LANDMARKS[j], 3)) {
        errors.push(CITY_REFERENCE_LANDMARKS[i].id + ' overlaps ' + CITY_REFERENCE_LANDMARKS[j].id);
      }
    }
  }
  return errors;
}

export function createCityReferenceLandmarks({ THREE, scene, groundY }) {
  if (!THREE || !scene || typeof groundY !== 'function') throw new TypeError('THREE, scene, and groundY are required');
  const roots = [];
  const mat = (hex, roughness = 0.9, transparent = false, opacity = 1) =>
    new THREE.MeshStandardMaterial({ color: hex, roughness, transparent, opacity, depthWrite: !transparent });
  const add = (root, geometry, material, x, y, z, name) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const groupAt = (id, x, z) => {
    const root = new THREE.Group();
    root.name = 'coastline-reference-' + id;
    root.position.set(x, groundY(x, z), z);
    scene.add(root);
    roots.push(root);
    return root;
  };

  // Red-and-white striped lighthouse at the ocean-side bridge approach.
  {
    const root = groupAt('lighthouse', -90, -680);
    const stone = mat(0xe8d9b9), red = mat(0xd94f50), white = mat(0xfff4df), dark = mat(0x39434a);
    add(root, new THREE.CylinderGeometry(5.1, 7.1, 2.2, 12), stone, 0, 1.1, 0, 'lighthouse-stone-base');
    add(root, new THREE.CylinderGeometry(2.8, 4.3, 16, 12), white, 0, 10, 0, 'lighthouse-tower');
    for (const y of [5.2, 9.2, 13.2]) add(root, new THREE.CylinderGeometry(3.65 - y * .045, 3.95 - y * .045, 1.15, 12), red, 0, y, 0, 'lighthouse-red-band');
    add(root, new THREE.CylinderGeometry(3.4, 3.4, 2.8, 12), dark, 0, 19.4, 0, 'lighthouse-gallery');
    add(root, new THREE.CylinderGeometry(2.9, 3.2, 2.5, 12), red, 0, 22, 0, 'lighthouse-lantern-room');
    add(root, new THREE.ConeGeometry(3.6, 2.5, 12), red, 0, 24.5, 0, 'lighthouse-roof');
    const glow = new THREE.PointLight(0xffe5a1, 1.2, 36);
    glow.position.set(0, 21, 0); root.add(glow);
  }

  // Small central fountain, placed inside the open block rather than on a road.
  {
    const root = groupAt('fountain-plaza', 60, 60);
    const stone = mat(0xf1e5ce), water = mat(0x65cbd4, .25), gold = mat(0xf0bf68);
    add(root, new THREE.CylinderGeometry(11, 11, .55, 24), stone, 0, .28, 0, 'fountain-plaza-basin');
    add(root, new THREE.CylinderGeometry(8.9, 8.9, .16, 24), water, 0, .65, 0, 'fountain-water');
    add(root, new THREE.CylinderGeometry(1.2, 1.8, 2.3, 12), stone, 0, 1.8, 0, 'fountain-pedestal');
    add(root, new THREE.SphereGeometry(1.2, 12, 8), gold, 0, 3.1, 0, 'fountain-finial');
    add(root, new THREE.TorusGeometry(3.1, .12, 6, 20), gold, 0, 2.6, 0, 'fountain-rim').rotation.x = Math.PI / 2;
  }

  // Heart-shaped flower bed, built from small low-cost repeated blooms.
  {
    const root = groupAt('heart-flower-garden', -60, -60);
    const soil = mat(0x8a654e), pink = mat(0xf28fb5), yellow = mat(0xffd66e), green = mat(0x5f9e67);
    add(root, new THREE.BoxGeometry(30, .28, 26), soil, 0, .14, 0, 'heart-garden-soil');
    const border = mat(0xe8d8ba);
    add(root, new THREE.BoxGeometry(32, .18, 1.1), border, 0, .2, -13.5, 'heart-garden-border-north');
    add(root, new THREE.BoxGeometry(32, .18, 1.1), border, 0, .2, 13.5, 'heart-garden-border-south');
    add(root, new THREE.BoxGeometry(1.1, .18, 26), border, -15.5, .2, 0, 'heart-garden-border-west');
    add(root, new THREE.BoxGeometry(1.1, .18, 26), border, 15.5, .2, 0, 'heart-garden-border-east');
    for (let i = 0; i < 48; i++) {
      const t = i / 47 * Math.PI * 2;
      const x = 8 * Math.pow(Math.sin(t), 3);
      const z = -6 * Math.cos(t) + 2.5 * Math.cos(2*t) + 1.2 * Math.cos(3*t) + .5 * Math.cos(4*t);
      add(root, new THREE.CylinderGeometry(.07, .09, .55, 5), green, x, .55, z, 'heart-garden-stem');
      add(root, new THREE.SphereGeometry(.42, 7, 6), i % 3 ? pink : yellow, x, .94, z, 'heart-garden-bloom');
    }
  }

  // Forested hill, waterfall, cave mouth and a short stone approach path.
  {
    const root = groupAt('waterfall-cave', 0, 340);
    const rock = mat(0x887b73), rockLight = mat(0xa79586), foliage = mat(0x4e8b55), water = mat(0x78d8ec, .2, true, .78), cave = mat(0x171e27);
    add(root, new THREE.DodecahedronGeometry(1, 1), rock, 0, 12, 0, 'waterfall-hill-core').scale.set(24, 15, 21);
    for (const [x,z,s] of [[-16,-4,9],[-7,-12,11],[9,-9,13],[18,2,9],[-13,9,8],[12,12,8]]) {
      add(root, new THREE.DodecahedronGeometry(1, 1), foliage, x, 22 + (s % 4), z, 'waterfall-hill-tree-canopy').scale.set(s, s * .75, s);
    }
    add(root, new THREE.BoxGeometry(6, 17, .8), water, 0, 12, -20, 'waterfall-ribbon');
    add(root, new THREE.BoxGeometry(9, .6, 5), water, 0, 3.2, -16, 'waterfall-pool');
    add(root, new THREE.CircleGeometry(5.2, 16), cave, 0, 5.2, 20.2, 'waterfall-cave-mouth');
    add(root, new THREE.TorusGeometry(5.5, .85, 7, 18), rockLight, 0, 5.2, 20, 'waterfall-cave-rock-arch');
    for (let i = 0; i < 9; i++) {
      const step = add(root, new THREE.BoxGeometry(5.5, .2, 10.5), mat(0xb9a58a), 0, .12 + i * .03, -92 + i * 10.5, 'waterfall-stone-path');
      step.rotation.y = (i % 2 ? .04 : -.04);
    }
  }
  return Object.freeze({ roots: Object.freeze(roots), dispose() {
    for (const root of roots) {
      root.traverse(object => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach(material => material.dispose?.());
        else object.material?.dispose?.();
      });
      scene.remove(root);
    }
  } });
}
