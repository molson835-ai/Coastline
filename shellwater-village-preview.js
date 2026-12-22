import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { createKawaiiCoastalDistrict, validateKawaiiCoastalDistrict } from './coastline-kawaii-district.js';
import { createRetroComicRamp, createRetroComicMaterial } from './coastline-retro-comic.js';

const district = createKawaiiCoastalDistrict();
const validationErrors = validateKawaiiCoastalDistrict(district);
if (validationErrors.length) throw new Error('Invalid Shellwater Village layout: ' + validationErrors.join('; '));
const palette = district.palette;
const color = hex => new THREE.Color(hex);
const scene = new THREE.Scene();
scene.background = color('#bce9e4');
scene.fog = new THREE.Fog('#bce9e4', 110, 245);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 300);
const lowPower = innerWidth <= 760 || (navigator.hardwareConcurrency || 8) <= 4;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: !lowPower, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !lowPower;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const ramp = createRetroComicRamp(THREE);
const material = (hex, extra = {}) => createRetroComicMaterial(THREE, { gradientMap: ramp, color: color(hex), ...extra });
const basic = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: color(hex), roughness: .92, ...extra });
scene.add(new THREE.HemisphereLight(0xfff0e8, 0x477c78, 2.1));
const sun = new THREE.DirectionalLight(0xfff1cb, 2.2);
sun.position.set(-55, 90, 45);
sun.castShadow = !lowPower;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const outdoorRoot = new THREE.Group(); outdoorRoot.name = 'shellwater-outdoor-world'; scene.add(outdoorRoot);
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(280, 250), basic(palette.deepLagoon));
ocean.rotation.x = -Math.PI / 2; ocean.position.y = -2.2; outdoorRoot.add(ocean);
const land = new THREE.Mesh(new THREE.PlaneGeometry(district.bounds.width, district.bounds.depth), material('#a7d99d'));
land.rotation.x = -Math.PI / 2; land.position.y = -.15; outdoorRoot.add(land);

const pathMaterials = {
  timber: material('#dcae83'), stone: material(palette.seaFoam),
  cobble: material('#ffe6a6'), 'garden-path': material('#f5c5c9'), sand: material('#f4d8a0'),
};
const nodeById = new Map(district.routes.nodes.map(node => [node.id, node]));
for (const edge of district.routes.edges) {
  const a = nodeById.get(edge.from), b = nodeById.get(edge.to);
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
  const path = new THREE.Mesh(new THREE.BoxGeometry(edge.width, .16, length), pathMaterials[edge.surface]);
  path.position.set((a.x + b.x) / 2, .02, (a.z + b.z) / 2);
  path.rotation.y = Math.atan2(dx, dz);
  path.receiveShadow = true;
  path.userData.routeId = edge.id;
  outdoorRoot.add(path);
}
for (const node of district.routes.nodes) {
  const tile = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .12, 8), material('#fff0d5'));
  tile.position.set(node.x, .02, node.z); outdoorRoot.add(tile);
}

const buildings = [];
const trimMaterial = material(palette.inkBerry);
const windowMaterial = new THREE.MeshBasicMaterial({ color: color('#fff1bd') });
const roofColors = ['#ff9fbd', '#ffbd72', '#9b8bd1', '#73cbd0', '#69ad83'];
district.buildings.forEach((site, index) => {
  const group = new THREE.Group();
  group.name = 'shellwater-building-' + site.id;
  group.position.set(site.x, 0, site.z);
  const accent = palette[site.accent];
  const body = new THREE.Mesh(new THREE.BoxGeometry(site.width, site.height, site.depth), material(accent));
  body.position.y = site.height / 2; body.castShadow = true; body.receiveShadow = true; group.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(site.width, site.depth) * .76, Math.min(5, site.height * .32 + 1.4), 4), material(roofColors[index % roofColors.length]));
  roof.position.y = site.height + 1.2; roof.rotation.y = Math.PI / 4; roof.scale.z = site.depth / site.width; roof.castShadow = true; group.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, .18), trimMaterial);
  door.position.set(0, 1.25, site.depth / 2 + .11); group.add(door);
  for (const side of [-1, 1]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, .12), windowMaterial);
    window.position.set(side * Math.min(site.width * .29, 4.2), Math.min(4.5, site.height * .55), site.depth / 2 + .1);
    group.add(window);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.1, .28, 1.25), material(side < 0 ? palette.coralPop : palette.buttercream));
    awning.position.set(side * Math.min(site.width * .29, 4.2), 3.3, site.depth / 2 + .55); group.add(awning);
  }
  const signCanvas = document.createElement('canvas'); signCanvas.width = 256; signCanvas.height = 64;
  const signCtx = signCanvas.getContext('2d'); signCtx.fillStyle = palette.inkBerry; signCtx.fillRect(0, 0, 256, 64);
  signCtx.fillStyle = '#fff1d9'; signCtx.font = 'bold 22px system-ui'; signCtx.textAlign = 'center'; signCtx.textBaseline = 'middle';
  signCtx.fillText(site.name, 128, 32, 244);
  const signTexture = new THREE.CanvasTexture(signCanvas); signTexture.magFilter = THREE.NearestFilter; signTexture.minFilter = THREE.NearestFilter; signTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(site.width * .8, 11), 2.4), new THREE.MeshBasicMaterial({ map: signTexture, side: THREE.DoubleSide }));
  sign.position.set(0, Math.min(site.height - 1, 5), site.depth / 2 + .2); group.add(sign);
  outdoorRoot.add(group);
  buildings.push({ ...site, group, signTexture, doorX: site.x, doorZ: site.z + site.depth / 2 + 2.1, interior: false });
});

function addTree(x, z, size = 1) {
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(.65 * size, 2.1 * size, .65 * size), material('#9a684f'));
  trunk.position.set(x, 1.05 * size, z); outdoorRoot.add(trunk);
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0 * size, 0), material('#69ad83'));
  crown.position.set(x, 3.1 * size, z); crown.scale.set(1.1, .9, 1); crown.castShadow = true; outdoorRoot.add(crown);
  const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(.75 * size, 0), material('#ff9fbd'));
  bloom.position.set(x + .85 * size, 3.45 * size, z + .2 * size); outdoorRoot.add(bloom);
}
[[-82,-48],[-78,-36],[78,-48],[82,-28],[65,70],[42,68],[-12,70],[-84,4]].forEach(([x,z],i)=>addTree(x,z,.72+(i%3)*.12));

function addFlower(x, z, petal) {
  const stem = new THREE.Mesh(new THREE.BoxGeometry(.12, .9, .12), material('#69ad83')); stem.position.set(x, .45, z); outdoorRoot.add(stem);
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(.48, 0), material(petal)); head.position.set(x, 1, z); outdoorRoot.add(head);
}
for (let i = 0; i < 26; i++) {
  const x = -5 + (i % 7) * 2.1, z = 34 + Math.floor(i / 7) * 2.3;
  addFlower(x, z, i % 2 ? palette.shellPink : palette.buttercream);
}
const lighthouse = buildings.find(item => item.id === 'tiny-lighthouse');
const lampMaterial = new THREE.MeshBasicMaterial({ color: color('#ffe6a6') });
for (const nodeId of ['boardwalk','shell-square','main-street','garden-lane','old-quarter']) {
  const node = nodeById.get(nodeId);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(.22, 3.2, .22), material(palette.inkBerry));
  pole.position.set(node.x + 4.4, 1.6, node.z); outdoorRoot.add(pole);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.55, 6, 5), lampMaterial);
  lamp.position.set(node.x + 4.4, 3.4, node.z); outdoorRoot.add(lamp);
}

const discoveryMeshes = new Map();
for (const item of district.discoveries) {
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.7, 0), new THREE.MeshBasicMaterial({ color: color(palette.buttercream) }));
  gem.position.set(item.x, 1.25, item.z); gem.name = 'discovery-' + item.id; outdoorRoot.add(gem);
  const glow = new THREE.PointLight(color(palette.shellPink), .8, 6); glow.position.copy(gem.position); outdoorRoot.add(glow);
  discoveryMeshes.set(item.id, { gem, glow, found: false, data: item });
}

const interiorRoot = new THREE.Group();
interiorRoot.name = 'shellwater-pearl-cafe-interior';
interiorRoot.visible = false;
const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(16, .35, 12), material('#f4d8a0'));
interiorFloor.position.y = -.2; interiorRoot.add(interiorFloor);
const wallMaterial = material('#fff0d5');
const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6, .35), wallMaterial);
backWall.position.set(0, 3, -6); interiorRoot.add(backWall);
for (const side of [-1, 1]) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(.35, 6, 12), wallMaterial);
  wall.position.set(side * 8, 3, 0); interiorRoot.add(wall);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(.65, 3.4, 4.8), material('#9a684f'));
  shelf.position.set(side * 6.8, 1.8, -1.8); interiorRoot.add(shelf);
  for (let level = 0; level < 3; level++) for (let jar = 0; jar < 3; jar++) {
    const item = new THREE.Mesh(new THREE.BoxGeometry(.55, .65, .55), material(jar % 2 ? palette.seaGlass : palette.shellPink));
    item.position.set(side * 6.25, .8 + level * 1.05, -3.6 + jar * 1.45); interiorRoot.add(item);
  }
}
const counter = new THREE.Mesh(new THREE.BoxGeometry(7, 1.3, 1.3), material('#9a684f'));
counter.position.set(0, .65, -3.8); interiorRoot.add(counter);
const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.3, .18, 1.5), material(palette.coralPop));
counterTop.position.set(0, 1.38, -3.8); interiorRoot.add(counterTop);
const table = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .2, 8), material(palette.buttercream));
table.position.set(0, 1.25, 2); interiorRoot.add(table);
const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 1.25, 6), material('#9a684f'));
tableLeg.position.set(0, .62, 2); interiorRoot.add(tableLeg);
for (const x of [-1.7, 1.7]) {
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(.58, .58, .28, 8), material(palette.shellPink));
  stool.position.set(x, .85, 2); interiorRoot.add(stool);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, .8, 5), material('#9a684f'));
  leg.position.set(x, .4, 2); interiorRoot.add(leg);
}
const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.5), new THREE.MeshBasicMaterial({ color: color('#b9e8e1') }));
windowGlow.position.set(0, 3.7, -5.78); interiorRoot.add(windowGlow);
const interiorSign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.1), new THREE.MeshBasicMaterial({ color: color(palette.shellPink) }));
interiorSign.position.set(0, 5.1, -5.78); interiorRoot.add(interiorSign);
scene.add(interiorRoot);

const playerCanvas = document.createElement('canvas'); playerCanvas.width = 16; playerCanvas.height = 24;
const px = playerCanvas.getContext('2d'); px.imageSmoothingEnabled = false;
const pixel = (x,y,w,h,c) => { px.fillStyle = c; px.fillRect(x,y,w,h); };
pixel(5,1,6,2,'#49364f'); pixel(4,3,8,6,'#ffcfaa'); pixel(5,4,2,2,'#49364f'); pixel(10,4,2,2,'#49364f');
pixel(6,7,4,1,'#ff9fbd'); pixel(3,9,10,7,'#73cbd0'); pixel(2,10,2,5,'#49364f'); pixel(12,10,2,5,'#49364f');
pixel(4,16,3,6,'#49364f'); pixel(9,16,3,6,'#49364f'); pixel(3,21,4,2,'#ffe6a6'); pixel(9,21,4,2,'#ffe6a6');
const playerTexture = new THREE.CanvasTexture(playerCanvas); playerTexture.magFilter = THREE.NearestFilter; playerTexture.minFilter = THREE.NearestFilter; playerTexture.colorSpace = THREE.SRGBColorSpace;
const player = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.2), new THREE.MeshBasicMaterial({ map: playerTexture, transparent: true, side: THREE.DoubleSide }));
player.position.set(0, 1.6, -70); scene.add(player);
const playerState = { x: 0, z: -70, speed: 12, discovered: [], inside: null, returnPosition: null };
const keys = new Set();
const directions = new Set();
const toast = document.getElementById('toast');
const hint = document.getElementById('hint');
let toastUntil = 0;
function announce(message) { toast.textContent = message; toast.classList.add('show'); toastUntil = performance.now() + 2600; }
function blocked(x,z) {
  const b = district.bounds;
  if (x < b.minX + 2 || x > b.maxX - 2 || z < b.minZ + 2 || z > b.maxZ - 2) return true;
  return buildings.some(item => Math.abs(x-item.x) < item.width/2 + .9 && Math.abs(z-item.z) < item.depth/2 + .9);
}
function nearestBuilding() {
  return buildings.map(item => ({ item, distance: Math.hypot(playerState.x-item.doorX, playerState.z-item.doorZ) })).sort((a,b)=>a.distance-b.distance)[0];
}
function interact() {
  if (playerState.inside) { exitInterior(); return 'exited'; }
  const nearby = [...discoveryMeshes.values()].filter(entry => !entry.found).map(entry => ({ entry, distance: Math.hypot(playerState.x-entry.data.x, playerState.z-entry.data.z) })).sort((a,b)=>a.distance-b.distance)[0];
  if (nearby && nearby.distance <= 4.5) {
    nearby.entry.found = true; nearby.entry.gem.visible = false; nearby.entry.glow.visible = false;
    playerState.discovered.push(nearby.entry.data.id);
    announce(nearby.entry.data.kind === 'secret-approach' ? 'A hidden tide tunnel! Something is tucked beyond the rocks.' : 'A little discovery: ' + nearby.entry.data.id.replaceAll('-', ' ') + '.');
    updateHint(); return 'discovered';
  }
  const building = nearestBuilding();
  if (building && building.distance <= 5.5 && building.item.id === 'pearl-cafe') {
    playerState.inside = building.item.id;
    playerState.returnPosition = { x: playerState.x, z: playerState.z };
    outdoorRoot.visible = false;
    interiorRoot.visible = true;
    playerState.x = 0; playerState.z = 2.5;
    player.position.set(0, 1.6, 2.5);
    announce('Welcome to Pearl Cafe. Have a look around, then press E to head outside.');
    updateHint();
    return 'entered';
  }
  if (building && building.distance <= 5.5) announce('This little shop is not open in the preview yet.');
  else announce('Nothing close by yet. Try the boardwalk, little shops, or the cove path.');
  return 'nothing';
}
function exitInterior() {
  if (!playerState.inside) return 'outside';
  playerState.inside = null;
  interiorRoot.visible = false;
  outdoorRoot.visible = true;
  if (playerState.returnPosition) {
    playerState.x = playerState.returnPosition.x; playerState.z = playerState.returnPosition.z;
  }
  playerState.returnPosition = null;
  player.position.set(playerState.x, 1.6, playerState.z);
  announce('Back outside in Shellwater Village.');
  updateHint();
  return 'exited';
}
function updateHint() {
  if (playerState.inside) hint.textContent = 'Inside Pearl Cafe · E to leave';
  else {
    const d = nearestBuilding();
    const discovery = [...discoveryMeshes.values()].some(entry => !entry.found && Math.hypot(playerState.x-entry.data.x, playerState.z-entry.data.z) < 5);
    hint.textContent = discovery ? 'A tiny detail caught your eye · press E' : d?.distance < 6 ? 'A little shop is nearby · press E' : 'WASD / arrows to walk · E to inspect';
  }
}
document.getElementById('inspect-button').addEventListener('click', interact);
window.addEventListener('keydown', event => { if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key)) event.preventDefault(); keys.add(event.key.toLowerCase()); if (event.key.toLowerCase() === 'e' && !event.repeat) interact(); });
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
for (const button of document.querySelectorAll('[data-dir]')) {
  const dir = button.dataset.dir;
  button.addEventListener('pointerdown', event => { event.preventDefault(); directions.add(dir); try { button.setPointerCapture?.(event.pointerId); } catch {} });
  const release = () => directions.delete(dir);
  button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
}
function move(dt) {
  if (playerState.inside) return;
  let x = (keys.has('a') || keys.has('arrowleft') || directions.has('left') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') || directions.has('right') ? 1 : 0);
  let z = (keys.has('w') || keys.has('arrowup') || directions.has('up') ? -1 : 0) + (keys.has('s') || keys.has('arrowdown') || directions.has('down') ? 1 : 0);
  const length = Math.hypot(x,z);
  if (length) { x /= length; z /= length; const nx = playerState.x + x * playerState.speed * dt, nz = playerState.z + z * playerState.speed * dt;
    if (!blocked(nx, playerState.z)) playerState.x = nx;
    if (!blocked(playerState.x, nz)) playerState.z = nz;
  }
  player.position.set(playerState.x, 1.6, playerState.z);
  player.visible = true;
}
let hintRefreshAt = 0;
const outdoorCameraOffset = new THREE.Vector3(1, 15, 19);
const interiorCameraOffset = new THREE.Vector3(0, 8, 13);
const cameraTargetPosition = new THREE.Vector3();
const cameraLookTarget = new THREE.Vector3();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(.05, Math.max(0, (now - (animate.last || now)) / 1000)); animate.last = now;
  move(dt);
  const cameraOffset = playerState.inside ? interiorCameraOffset : outdoorCameraOffset;
  cameraTargetPosition.set(playerState.x + cameraOffset.x, 1.3 + cameraOffset.y, playerState.z + cameraOffset.z);
  cameraLookTarget.set(playerState.x, 1.3, playerState.z);
  camera.position.lerp(cameraTargetPosition, .12);
  camera.lookAt(cameraLookTarget);
  player.quaternion.copy(camera.quaternion);
  for (const entry of discoveryMeshes.values()) {
    const distance = Math.hypot(playerState.x-entry.data.x, playerState.z-entry.data.z);
    entry.gem.visible = !entry.found && distance < 18;
    entry.glow.visible = !entry.found && distance < 10;
    if (entry.gem.visible && !prefersReducedMotion) entry.gem.rotation.y += dt * 1.5;
  }
  if (now >= hintRefreshAt) { updateHint(); hintRefreshAt = now + 300; }
  if (performance.now() > toastUntil) toast.classList.remove('show');
  renderer.render(scene, camera);
}
camera.position.set(0, 15, -51); camera.lookAt(0, 0, -70);
window.__shellwaterTest = {
  ready: true,
  districtId: district.id,
  getState: () => ({ x: playerState.x, z: playerState.z, discovered: [...playerState.discovered], inside: playerState.inside, interiorVisible: interiorRoot.visible }),
  setPlayerPosition: (x,z) => { playerState.x=x; playerState.z=z; player.position.set(x,1.6,z); updateHint(); },
  interact,
  exitInterior,
  validationErrors,
  buildingCount: buildings.length,
  discoveryCount: discoveryMeshes.size,
};
window.addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.35)); });
requestAnimationFrame(animate);
