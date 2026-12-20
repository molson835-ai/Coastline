import { getCoastlineMountGait, getCoastlineMountProfile } from './coastline-mount-behavior.js';


/**
 * Lazy animal/cave visual assets for Coastline.
 *
 * The movement/collision system remains authoritative. Animal roots are registered
 * as rideable vehicles so the existing proximity Use action, steering, safe-exit,
 * world ownership and vehicle policy continue to apply.
 */
export const COASTLINE_WILDLIFE_COUNTS = Object.freeze({
  cityHorse: 3,
  cityOstrich: 3,
  perIsland: 1,
});

export const COASTLINE_WILDLIFE_ASSETS = Object.freeze({
  horse: Object.freeze({
    local: './assets/animals/warhorse-lite.glb',
    license: 'Warhorse Lite Free Licence — embedded in the game product, not redistributed as a standalone model',
  }),
  ostrich: Object.freeze({
    local: './assets/animals/ostrich.glb',
    source: 'https://www.innerscene.com/api/library/ostrich-a92752fd/download',
    proceduralFallback: true,
    license: 'CC0',
  }),
});

export function shouldUpdateCoastlineWildlife(instanceWorldId, activeWorldId, mountedInActiveWorld = false) {
  if (!activeWorldId) return true;
  return instanceWorldId === activeWorldId || mountedInActiveWorld === true;
}

export function rehomeCoastlineMountOwnership(v,{activeRoot,activeWorldId,attached}={}) {
  if(!v?.occupied||!activeRoot||!activeWorldId||v.g?.parent!==activeRoot)return false;
  if(v.worldRoot===activeRoot&&v.worldId===activeWorldId)return false;
  const previous=attached?.get?.(v.worldRoot);
  if(previous){const index=previous.indexOf(v);if(index>=0)previous.splice(index,1);}
  const destination=attached?.get?.(activeRoot);
  if(destination&&!destination.includes(v))destination.push(v);
  v.worldRoot=activeRoot;v.worldId=activeWorldId;v.homeX=v.x;v.homeZ=v.z;
  return true;
}


export function getCoastlineWildlifePlacementPlan(worldId) {
  if (worldId === 'city') {
    return [
      { kind: 'horse', x: -645, z: -642, key: 'city-horse-1' },
      { kind: 'horse', x: -520, z: 642, key: 'city-horse-2' },
      { kind: 'horse', x: 646, z: 642, key: 'city-horse-3' },
      { kind: 'ostrich', x: -645, z: 635, key: 'city-ostrich-1' },
      { kind: 'ostrich', x: 645, z: -642, key: 'city-ostrich-2' },
      { kind: 'ostrich', x: 530, z: -640, key: 'city-ostrich-3' },
    ];
  }
  if (worldId === 'island') return [{ kind: 'ostrich', x: 552, z: 555, key: 'residential-ostrich-1' }];
  if (worldId === 'waterfront') return [{ kind: 'horse', x: 546, z: 465, key: 'waterfront-horse-1' }];
  if (worldId === 'port') return [{ kind: 'ostrich', x: 550, z: 550, key: 'port-ostrich-1' }];
  return [];
}

export function getCoastlineTargetScale(kind, modelHeight) {
  if (!Number.isFinite(modelHeight) || modelHeight <= 0) return 1;
  const targetHeight = kind === 'cave' ? 5.35 : kind === 'horse' ? 2.05 : 2.25;
  return targetHeight / modelHeight;
}

export function isCoastlineCaveThreshold({ worldId, mode, x, z, threshold }) {
  if (worldId !== 'waterfront' || mode !== 'walk' || !Number.isFinite(x) || !Number.isFinite(z) ||
      !Number.isFinite(threshold?.x) || !Number.isFinite(threshold?.z) ||
      !Number.isFinite(threshold?.radius) || threshold.radius <= 0) return false;
  return Math.hypot(x - threshold.x, z - threshold.z) <= threshold.radius;
}

const LOADER_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
const SKELETON_UTILS_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/SkeletonUtils.js';
const BUFFER_UTILS_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/utils/BufferGeometryUtils.js';

async function loadGLTF(THREE, kind) {
  const config = COASTLINE_WILDLIFE_ASSETS[kind];
  // The available ostrich GLB is a 17 MB static, unrigged mesh. It has no
  // animation clips or skeleton, so downloading it only to reject it wastes
  // mobile bandwidth; use the compact animated procedural model instead.
  if (config?.proceduralFallback) return { gltf: null, skeletonUtils: {}, geometryUtils: {}, source: 'procedural-fallback' };
  const [{ GLTFLoader }, skeletonUtils, geometryUtils] = await Promise.all([
    import(LOADER_URL),
    import(SKELETON_UTILS_URL).catch(() => ({})),
    import(BUFFER_UTILS_URL).catch(() => ({})),
  ]);
  const loader = new GLTFLoader();
  const parse = buffer => new Promise((resolve, reject) => {
    loader.parse(buffer, '', resolve, reject);
  });
  const packagedAssets = typeof window !== 'undefined' && window.__COASTLINE_PACKAGED_ASSETS__ === true;

  // The itch builder extracts this licensed model to a standalone GLB. Development
  // and Vercel preview use the committed archive instead, so never probe a path
  // that is intentionally absent from those environments (the 404 pollutes console checks).
  if (kind === 'horse') {
    // The licensed GLB is supplied only by a local/release build. Public repository
    // previews and CI deliberately use the procedural fallback and never request a missing URL.
    const horseAssetAvailable = typeof window !== 'undefined'
      && window.__COASTLINE_WARHORSE_ASSET_AVAILABLE__ === true;
    if (horseAssetAvailable) {
      try {
        const response = await fetch(config.local, { mode: 'same-origin', cache: 'force-cache' });
        if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + config.local);
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength < 20 || new DataView(buffer).getUint32(0, true) !== 0x46546c67) {
          throw new Error('Not a binary glTF: ' + config.local);
        }
        return { gltf: await parse(buffer), skeletonUtils, geometryUtils, source: config.local };
      } catch (error) {
        console.warn('[Coastline] Local Warhorse GLB unavailable; keeping the lightweight visual fallback.', error);
      }
    }
    return { gltf: null, skeletonUtils, geometryUtils, source: 'fallback' };
  }

  const urls = config.source ? [config.local, config.source] : [config.local];
  for (const url of urls) {
    try {
      const response = await fetch(url, { mode: 'cors', cache: 'force-cache' });
      if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + url);
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 20 || new DataView(buffer).getUint32(0, true) !== 0x46546c67) throw new Error('Not a binary glTF: ' + url);
      return { gltf: await parse(buffer), skeletonUtils, geometryUtils, source: url };
    } catch (error) {
      if (url === urls[urls.length - 1]) console.warn('[Coastline] Optional ' + kind + ' asset unavailable; keeping the lightweight visual fallback.', error);
    }
  }
  return { gltf: null, skeletonUtils, geometryUtils, source: 'fallback' };
}

function makeFallbackHorse(THREE,variant=0) {
 const palettes=[
  {coat:0x805033,dark:0x4c2e21,mane:0x241915},
  {coat:0x4b3528,dark:0x261812,mane:0x15100d},
  {coat:0xb18b63,dark:0x77553a,mane:0x39271c}
 ];
 const colors=palettes[Math.abs(Math.floor(variant))%palettes.length];
 const g=new THREE.Group(),coat=new THREE.MeshStandardMaterial({color:colors.coat,roughness:.84}),darkCoat=new THREE.MeshStandardMaterial({color:colors.dark,roughness:.9}),mane=new THREE.MeshStandardMaterial({color:colors.mane,roughness:.96}),hoof=new THREE.MeshStandardMaterial({color:0x25201d,roughness:.82}),leather=new THREE.MeshStandardMaterial({color:0x3b2920,roughness:.76,metalness:.05}),brass=new THREE.MeshStandardMaterial({color:0xb18a4a,roughness:.42,metalness:.55}),blaze=new THREE.MeshStandardMaterial({color:0xe3d9c9,roughness:.92});
 const add=(parent,name,geo,mat,pos,scale=[1,1,1],rot=[0,0,0])=>{const m=new THREE.Mesh(geo,mat);m.name=name;m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
 const body=add(g,'horse-body',new THREE.CapsuleGeometry(.39,.8,7,16),coat,[0,1.12,-.04],[1,1,1],[Math.PI/2,0,0]);
 add(g,'horse-haunch-left',new THREE.SphereGeometry(.31,14,11),coat,[-.22,1.12,-.43],[.96,1.08,1.16]);
 add(g,'horse-haunch-right',new THREE.SphereGeometry(.31,14,11),coat,[.22,1.12,-.43],[.96,1.08,1.16]);
 add(g,'horse-chest',new THREE.SphereGeometry(.35,14,11),coat,[0,1.16,.43],[.92,1.08,.9]);
 const neck=add(g,'horse-neck',new THREE.CapsuleGeometry(.18,.62,7,14),coat,[0,1.57,.46],[1,1,1],[.36,0,0]);
 const head=add(g,'horse-head',new THREE.SphereGeometry(.205,14,12),coat,[0,1.99,.68],[.9,1.08,1.18]);
 add(g,'horse-muzzle',new THREE.SphereGeometry(.135,12,10),darkCoat,[0,1.89,.86],[.92,.72,.9]);
 for(const side of [-1,1]){
  add(g,'horse-eye',new THREE.SphereGeometry(.035,10,8),hoof,[side*.17,2.02,.77]);
  add(g,'horse-ear',new THREE.ConeGeometry(.055,.23,8),coat,[side*.105,2.2,.57],[1,1,1],[.12,0,side*-.16]);
  add(g,'horse-nostril',new THREE.SphereGeometry(.026,8,6),hoof,[side*.092,1.91,.976],[.8,.72,.45]);
 }
 add(g,'horse-blaze',new THREE.SphereGeometry(.035,8,6),blaze,[0,2.08,.868],[.48,1.5,.38],[.1,0,0]);
 const maneGeo=new THREE.CapsuleGeometry(.026,.2,3,6),maneStrands=new THREE.InstancedMesh(maneGeo,mane,10),dummy=new THREE.Object3D();
 for(let i=0;i<10;i++){dummy.position.set((i%3-1)*.045,1.62+i*.047,.51+i*.014);dummy.rotation.set(.36,0,(i%2?-.08:.08));dummy.scale.set(.9,1.05,.9);dummy.updateMatrix();maneStrands.setMatrixAt(i,dummy.matrix);}
 maneStrands.instanceMatrix.needsUpdate=true;maneStrands.name='horse-mane-strand-instances';g.add(maneStrands);
 add(g,'horse-mane-forelock',maneGeo,mane,[0,2.16,.72],[1.1,1.15,1.1],[.25,0,0]);
 const tail=new THREE.Group();tail.name='horse-tail';tail.position.set(0,1.32,-.72);g.add(tail);
 add(tail,'horse-tail-hair',new THREE.CapsuleGeometry(.075,.46,5,9),mane,[0,-.24,-.13],[1,1,1],[.38,0,0]);
 const tailStrands=new THREE.InstancedMesh(maneGeo,mane,7);tailStrands.name='horse-tail-strand-instances';
 for(let i=0;i<7;i++){dummy.position.set((i-3)*.035,-.3-i*.045,-.2-i*.025);dummy.rotation.set(.48,0,(i-3)*.075);dummy.scale.set(.85,1.1,.85);dummy.updateMatrix();tailStrands.setMatrixAt(i,dummy.matrix);}
 tailStrands.instanceMatrix.needsUpdate=true;tail.add(tailStrands);
 const legs=[],knees=[];
 for(const x of [-.23,.23])for(const z of [-.43,.43]){
  const leg=new THREE.Group();leg.name='horse-leg-'+(x<0?'left':'right')+'-'+(z>0?'front':'rear');leg.position.set(x,.78,z);g.add(leg);
  add(leg,'horse-upper-leg',new THREE.CylinderGeometry(.07,.095,.34,10),coat,[0,-.17,0]);
  const knee=new THREE.Group();knee.name='horse-knee';knee.position.y=-.34;leg.add(knee);knees.push(knee);
  add(knee,'horse-lower-leg',new THREE.CylinderGeometry(.045,.06,.32,9),coat,[0,-.16,0]);
  add(knee,'horse-fetlock',new THREE.SphereGeometry(.075,8,6),coat,[0,-.31,.015],[.9,.8,.9]);
  add(knee,'horse-hoof',new THREE.BoxGeometry(.15,.12,.19),hoof,[0,-.4,.025]);
  legs.push(leg);
 }
 add(g,'horse-saddle-pad',new THREE.BoxGeometry(.5,.1,.58),leather,[0,1.49,-.02]);
 add(g,'horse-saddle',new THREE.BoxGeometry(.4,.12,.42),darkCoat,[0,1.56,-.02]);
 add(g,'horse-saddle-front',new THREE.BoxGeometry(.42,.08,.08),brass,[0,1.61,.2]);
 add(g,'horse-saddle-girth',new THREE.BoxGeometry(.07,.34,.12),leather,[0,1.28,.02]);
 const seat=new THREE.Group();seat.name='saddle_socket';seat.position.set(0,1.62,-.03);g.add(seat);
 g.userData.coastlineProceduralRig={legs,knees,body,head,neck,tail,bodyBaseY:body.position.y,headBaseRotationX:head.rotation.x,neckBaseRotationX:neck.rotation.x,tailBaseRotationX:tail.rotation.x};
 g.userData.coastlineFallback=true;
 return{scene:g,animations:[],source:'procedural-fallback'};
}
function makeFallbackOstrich(THREE) {
 const g=new THREE.Group();
 const feathers=new THREE.MeshStandardMaterial({color:0x282b31,roughness:.96,flatShading:true});
 const featherShade=new THREE.MeshStandardMaterial({color:0x3a3c42,roughness:.98,flatShading:true});
 const wingMat=new THREE.MeshStandardMaterial({color:0x77736f,roughness:.97,flatShading:true});
 const white=new THREE.MeshStandardMaterial({color:0xe5e0d6,roughness:.94,flatShading:true});
 const skin=new THREE.MeshStandardMaterial({color:0xa98274,roughness:.88});
 const beak=new THREE.MeshStandardMaterial({color:0xd1a24c,roughness:.78});
 const dark=new THREE.MeshStandardMaterial({color:0x201c1b,roughness:.78});
 const add=(parent,name,geo,mat,pos,scale=[1,1,1],rot=[0,0,0])=>{const m=new THREE.Mesh(geo,mat);m.name=name;m.position.set(...pos);m.scale.set(...scale);m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
 const body=add(g,'ostrich-body',new THREE.SphereGeometry(.48,18,14),feathers,[0,1.12,-.04],[1.08,1.05,.86]);
 // Feather layers are instanced to add a soft, recognizable silhouette without
 // multiplying mobile draw calls.
 const plumeGeo=new THREE.CapsuleGeometry(.026,.15,2,5),bodyPlumes=new THREE.InstancedMesh(plumeGeo,featherShade,32),dummy=new THREE.Object3D();
 let plumeIndex=0;
 for(let row=0;row<4;row++)for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,z=-.34+row*.2,x=Math.cos(angle)*.39,y=1.12+Math.sin(angle)*.32;
   dummy.position.set(x,y,z);dummy.rotation.set(Math.sin(angle)*.34,0,Math.cos(angle)*.28);dummy.scale.set(.88,1.05,.9);dummy.updateMatrix();bodyPlumes.setMatrixAt(plumeIndex++,dummy.matrix);
 }
 bodyPlumes.instanceMatrix.needsUpdate=true;bodyPlumes.name='ostrich-body-feather-instances';g.add(bodyPlumes);
 const wings=[];
 for(const side of [-1,1]){
   const wing=new THREE.Group();wing.name=side<0?'ostrich-wing-left':'ostrich-wing-right';wing.position.set(side*.34,1.2,-.01);g.add(wing);
   add(wing,'ostrich-wing-cover',new THREE.SphereGeometry(.22,12,9),wingMat,[side*-.02,0,0],[.58,.82,1.12],[0,0,side*.18]);
   const wingPlumes=new THREE.InstancedMesh(plumeGeo,white,8);
   for(let i=0;i<8;i++){dummy.position.set(side*-.045,.02-i*.035,-.12-i*.045);dummy.rotation.set(Math.PI/2,0,side*.12);dummy.scale.set(.82,1.2,.72);dummy.updateMatrix();wingPlumes.setMatrixAt(i,dummy.matrix);}
   wingPlumes.instanceMatrix.needsUpdate=true;wing.add(wingPlumes);wings.push(wing);
 }
 const neck=new THREE.Group();neck.name='ostrich-neck';neck.position.set(0,1.4,.13);g.add(neck);
 add(neck,'ostrich-neck-shaft',new THREE.CapsuleGeometry(.095,.72,6,10),skin,[0,.42,0],[1,1,1],[-.08,0,0]);
 const head=new THREE.Group();head.name='ostrich-head-pivot';head.position.set(0,.82,.02);neck.add(head);
 add(head,'ostrich-head',new THREE.SphereGeometry(.14,14,10),skin,[0,.12,.02],[1.04,1,.98]);
 add(head,'ostrich-beak',new THREE.ConeGeometry(.072,.22,8),beak,[0,.08,.17],[1,1,1],[Math.PI/2,0,0]);
 for(const side of [-1,1]){
   add(head,'ostrich-eye-white',new THREE.SphereGeometry(.045,10,8),white,[side*.112,.17,.105]);
   add(head,'ostrich-eye',new THREE.SphereGeometry(.026,9,7),dark,[side*.112,.17,.143]);
 }
 for(let i=0;i<3;i++)add(head,'ostrich-crown-feather',new THREE.ConeGeometry(.027,.14,6),featherShade,[(i-1)*.045,.27,-.01],[1,1,1],[0,0,(i-1)*-.18]);
 const tail=new THREE.Group();tail.name='ostrich-tail';tail.position.set(0,1.27,-.47);g.add(tail);
 add(tail,'ostrich-tail-plume-base',new THREE.SphereGeometry(.16,10,8),white,[0,0,-.05],[.8,.55,1.1]);
 const tailPlumes=new THREE.InstancedMesh(plumeGeo,white,7);tailPlumes.name='ostrich-tail-feather-instances';
 for(let i=0;i<7;i++){dummy.position.set((i-3)*.045,.03,-.16-Math.abs(i-3)*.018);dummy.rotation.set(Math.PI/2,0,(i-3)*.06);dummy.scale.set(.8,1.1,.8);dummy.updateMatrix();tailPlumes.setMatrixAt(i,dummy.matrix);}
 tailPlumes.instanceMatrix.needsUpdate=true;tail.add(tailPlumes);
 const legs=[],knees=[];
 for(const x of [-.17,.17]){
   const leg=new THREE.Group();leg.name='ostrich-leg-'+(x<0?'left':'right');leg.position.set(x,.88,.02);g.add(leg);
   add(leg,'ostrich-upper-leg',new THREE.CylinderGeometry(.043,.052,.38,9),skin,[0,-.19,0]);
   const knee=new THREE.Group();knee.name='ostrich-knee';knee.position.y=-.38;leg.add(knee);knees.push(knee);
   add(knee,'ostrich-lower-leg',new THREE.CylinderGeometry(.027,.036,.35,8),skin,[0,-.175,0]);
   const foot=new THREE.Group();foot.name='ostrich-foot';foot.position.set(0,-.35,.015);knee.add(foot);
   add(foot,'ostrich-foot-pad',new THREE.SphereGeometry(.075,9,7),skin,[0,-.025,.045],[.72,.35,1.35]);
   for(const toe of [-1,0,1])add(foot,'ostrich-toe',new THREE.CylinderGeometry(.018,.025,.13,6),skin,[toe*.045,-.035,.14],[1,1,1],[Math.PI/2,0,0]);
   legs.push(leg);
 }
 const seat=new THREE.Group();seat.name='saddle_socket';seat.position.set(0,1.4,-.04);g.add(seat);
 g.userData.coastlineProceduralRig={legs,knees,body,head,neck,tail,wings,bodyBaseY:body.position.y,headBaseRotationX:head.rotation.x,neckBaseRotationX:neck.rotation.x,tailBaseRotationX:tail.rotation.x};
 g.userData.coastlineFallback=true;
 return{scene:g,animations:[],source:'procedural-fallback'};
}

function cloneAsset(THREE, template, skeletonUtils) {
  if (!template) return null;
  try {
    if (skeletonUtils?.clone) return skeletonUtils.clone(template);
    return template.clone(true);
  } catch { return template.clone(true); }
}

export function createCoastlineWildlifeAssets({ THREE, vehicles, wildlife, worldModel, groundY, avatar = null, isPlaceBlocked = () => false } = {}) {
  if (!THREE || !Array.isArray(vehicles) || !Array.isArray(wildlife)) throw new TypeError('THREE, vehicles and wildlife are required');
  const attached = new Map();
  const templates = { horse: null, ostrich: null };
  const diagnostics = {
    initialized: false,
    loaded: { horse: false, ostrich: false },
    source: { horse: 'pending', ostrich: 'pending' },
    errors: [],
    activeWorldId: null,
    lastUpdated: 0,
    skippedInactive: 0,
  };
  let templatesPromise = null;

  const boundsScale = (model, kind) => {
    const box = new THREE.Box3().setFromObject(model);
    const height = Math.max(.001, box.max.y - box.min.y);
    const scalar = getCoastlineTargetScale(kind, height);
    model.scale.multiplyScalar(scalar);
    model.position.y -= box.min.y * scalar;
    return { scale: scalar, height: height * scalar };
  };

  const makeAnimal = (root, worldId, spec, index) => {
    const g = new THREE.Group();
    g.name = 'coastline-' + spec.key;
    g.position.set(spec.x, Number.isFinite(root.userData?.coastlineGroundY) ? root.userData.coastlineGroundY : groundY(spec.x, spec.z), spec.z);
    g.rotation.y = worldId === 'city' ? (index * 1.17) % (Math.PI * 2) : Math.PI;
    g.userData.coastlineWildlife = true;
    g.userData.coastlineWorldId = worldId;
    const visual = new THREE.Group(); visual.name = 'coastline-' + spec.kind + '-visual';
    const fallback = spec.kind === 'horse' ? makeFallbackHorse(THREE,index%3) : makeFallbackOstrich(THREE);
    const fallbackScene = fallback.scene;
    if (spec.kind === 'ostrich') fallbackScene.rotation.y = -Math.PI / 2;
    visual.add(fallbackScene); g.add(visual); root.add(g);
    const seat = fallbackScene.getObjectByName('saddle_socket') || new THREE.Group();
    seat.name = 'saddle_socket';
    if (!seat.parent) { seat.position.set(0, spec.kind === 'horse' ? 1.50 : 1.30, -.03); visual.add(seat); }
    const v = {
      kind: spec.kind,
      mountKind: spec.kind,
      isMount: true,
      mountId: spec.key,
      id: spec.key,
      g, x: spec.x, z: spec.z, heading: g.rotation.y, speed: 0,
      parked: true, occupied: false, drivable: true, ai: false,
      collisionRadius: getCoastlineMountProfile(spec.kind)?.collisionRadius || (spec.kind === 'horse' ? 1.15 : 1.0),
      homeX: spec.x, homeZ: spec.z, phase: index * 1.71 + (worldId.length * .3),
      roam: worldId === 'city' ? 6 : 3.8,
      speedFactor: spec.kind === 'horse' ? .75 : 1.0,
      animationMixer: null, animationActions: {}, activeAction: null,
      mountSocket: seat, visual, proceduralRig: fallbackScene.userData.coastlineProceduralRig || null, templateSource: 'fallback',
      worldId, worldRoot: root, ownsGeometry: false,
    };
    vehicles.push(v); wildlife.push(v);
    return v;
  };

  const validPosition = (root, worldId, x, z, radius = 2.0) => {
    const colliders = root.userData?.coastlineColliders || [];
    if (colliders.some(c => Math.abs(x - c.x) <= (c.w || 0) / 2 + radius && Math.abs(z - c.z) <= (c.d || 0) / 2 + radius)) return false;
    if (worldId === 'city') {
      if (Math.abs(x) > 675 || Math.abs(z) > 675) return false;
      if (worldModel?.regionAt?.(x, z) !== 'countryside') return false;
      if (worldModel?.isRoadCorridor?.(x, z, 28)) return false;
    }
    return !isPlaceBlocked(x, z, radius, root, worldId);
  };

  const findOpenCityPosition = (root, spec, index) => {
    if (validPosition(root, 'city', spec.x, spec.z)) return { ...spec };
    const seedX = spec.x, seedZ = spec.z;
    for (let ring = 1; ring <= 8; ring++) {
      for (let a = 0; a < 16; a++) {
        const angle = a * Math.PI / 8 + index * .71;
        const x = seedX + Math.cos(angle) * ring * 11;
        const z = seedZ + Math.sin(angle) * ring * 11;
        if (validPosition(root, 'city', x, z)) return { ...spec, x, z };
      }
    }
    for (let x = -665; x <= 665; x += 37) for (let z = -665; z <= 665; z += 41) {
      if (validPosition(root, 'city', x, z)) return { ...spec, x, z };
    }
    return { ...spec };
  };

  const getTemplate = async kind => {
    if (templates[kind]) return templates[kind];
    if (kind === 'horse' || kind === 'ostrich') {
      const result = await loadGLTF(THREE, kind);
      diagnostics.source[kind] = result.source;
      if (result.gltf?.scene) {
        templates[kind] = { scene: result.gltf.scene, animations: result.gltf.animations || [], skeletonUtils: result.skeletonUtils, geometryUtils: result.geometryUtils, source: result.source };
        diagnostics.loaded[kind] = true;
        return templates[kind];
      }
      // The instance already owns its procedural fallback. A second fallback
      // template would duplicate all geometry/materials without ever being used.
      templates[kind] = { scene: null, animations: [], skeletonUtils: result.skeletonUtils, source: 'procedural-fallback' };
      diagnostics.source[kind] = 'procedural-fallback';
      return templates[kind];
    }
    return null;
  };

  const selectAnimation = (v, name) => {
    if (!v.animationMixer || !v.animationActions[name] || v.activeAction === name) return;
    const next = v.animationActions[name],current = v.activeAction && v.animationActions[v.activeAction];
    if (current === next) { v.activeAction = name; return; }
    next.reset().play();
    if (current) current.crossFadeTo(next, .18, true);
    v.activeAction = name;
  };

  const mergeStaticOstrichMeshes = (model, geometryUtils) => {
    if (!geometryUtils?.mergeGeometries || !model) return;
    model.updateMatrixWorld(true);
    const inverseRoot = model.matrixWorld.clone().invert();
    const groups = new Map();
    const removals = [];
    model.traverse(node => {
      if (!node.isMesh || node.isSkinnedMesh || Array.isArray(node.material) || !node.material || !node.geometry?.attributes?.position) return;
      const relative = inverseRoot.clone().multiply(node.matrixWorld);
      const geometry = node.geometry.clone();
      geometry.applyMatrix4(relative);
      // Group by material and attribute layout; keeping groups separate avoids
      // expensive or lossy conversions when a source mesh has unique attributes.
      const layout = Object.keys(geometry.attributes).sort().join(',');
      const key = node.material.uuid + '|' + layout + '|' + Boolean(geometry.index);
      if (!groups.has(key)) groups.set(key, { material: node.material, geometries: [] });
      groups.get(key).geometries.push(geometry);
      removals.push(node);
    });
    if (!removals.length) return;
    const mergedMeshes = [];
    for (const { material, geometries } of groups.values()) {
      if (geometries.length === 1) {
        const mesh = new THREE.Mesh(geometries[0], material);
        mesh.userData.coastlineSharedWildlifeAsset = true;
        mesh.userData.coastlineOwnedGeometry = true;
        mesh.castShadow = true; mesh.receiveShadow = true;
        mergedMeshes.push(mesh);
        continue;
      }
      let merged = null;
      try { merged = geometryUtils.mergeGeometries(geometries, false); } catch {}
      if (!merged) {
        // Preserve geometry if the source format has an unsupported attribute layout.
        for (const geometry of geometries) {
          const mesh = new THREE.Mesh(geometry, material);
          mesh.userData.coastlineSharedWildlifeAsset = true;
          mesh.userData.coastlineOwnedGeometry = true;
          mesh.castShadow = true; mesh.receiveShadow = true;
          mergedMeshes.push(mesh);
        }
        continue;
      }
      const mesh = new THREE.Mesh(merged, material);
      mesh.userData.coastlineSharedWildlifeAsset = true;
      mesh.userData.coastlineOwnedGeometry = true;
      mesh.castShadow = true; mesh.receiveShadow = true;
      mergedMeshes.push(mesh);
      for (const geometry of geometries) geometry.dispose();
    }
    for (const node of removals) node.parent?.remove(node);
    for (const mesh of mergedMeshes) model.add(mesh);
    model.updateMatrixWorld(true);
  };

  const installTemplate = (v, template) => {
    if (!template?.scene || !v?.visual) return false;
    const riderWasAttached = Boolean(v.occupied && avatar && v.mountSocket?.children.includes(avatar));
    const model = cloneAsset(THREE, template.scene, template.skeletonUtils);
    if (!model) return false;
    model.name = 'coastline-' + v.kind + '-glb';
    const localBase = new THREE.Group();
    localBase.name = 'coastline-' + v.kind + '-normalized';
    boundsScale(model, v.kind);
    // The uploaded ostrich faces along local +X; align its beak with Coastline's +Z travel axis.
    if (v.kind === 'ostrich') model.rotation.y += -Math.PI / 2;
    const proceduralNodes=[];model.traverse(node=>{if(node.isBone&&/(leg|thigh|shin|foot|neck|head|tail)/i.test(String(node.name||'')))proceduralNodes.push(node)});
    if(!template.animations?.length&&!proceduralNodes.length){disposeWildlifeInstance(model);v.templateSource='procedural-fallback-no-compatible-rig';return false;}
    // Preserve the authored hierarchy so animal joints remain available for animation.
    model.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = true; node.receiveShadow = true;
      // Shared template geometry/textures are immutable; do not dispose shared resources on world unload.
      node.userData.coastlineSharedWildlifeAsset = true;
    });
    localBase.add(model);
    for (const child of [...v.visual.children]) v.visual.remove(child);
    v.visual.add(localBase);
    v.mountSocket = model.getObjectByName('saddle_socket') || null;
    if (!v.mountSocket) {
      const seat = new THREE.Group(); seat.name = 'saddle_socket';
      seat.position.set(0, v.kind === 'horse' ? 1.45 : 1.32, -.02);
      localBase.add(seat); v.mountSocket = seat;
    }
    if (riderWasAttached && avatar) { v.mountSocket.add(avatar); avatar.position.set(0,0,0); avatar.rotation.set(0,0,0); }
    v.proceduralRig=proceduralNodes.length?{nodes:proceduralNodes}:null;
    if (template.animations?.length) {
      v.animationMixer = new THREE.AnimationMixer(model);
      for (const clip of template.animations) {
        const action = v.animationMixer.clipAction(clip);
        const key = String(clip.name || '').toLowerCase();
        if (key.includes('idle')) v.animationActions.idle = action;
        else if (key.includes('walk')) v.animationActions.walk = action;
        else if (key.includes('canter') || key.includes('run')) v.animationActions.run = action;
        else if (key.includes('rear')) v.animationActions.rear = action;
        else if (!v.animationActions.idle) v.animationActions.idle = action;
      }
      const firstAction=v.animationActions.idle||Object.values(v.animationActions)[0];
      if(firstAction)v.animationActions.idle||=firstAction;
      // Never alias an idle clip to walk/run: missing gait clips use the joint rig below.
      selectAnimation(v, 'idle');
    }
    v.templateSource = template.source;
    return true;
  };


  const attachWorld = (root, worldId) => {
    if (!root || !['city', 'island', 'waterfront', 'port'].includes(worldId)) return [];
    const previous = attached.get(root);
    if (previous) return previous;
    const basePlan = getCoastlineWildlifePlacementPlan(worldId);
    const placed = worldId === 'city'
      ? basePlan.map((spec, index) => findOpenCityPosition(root, spec, index))
      : basePlan.map((spec, index) => {
          const safe = validPosition(root, worldId, spec.x, spec.z, 2.0);
          if (safe) return { ...spec };
          const candidates = worldId === 'waterfront'
            ? [{ x: 545, z: 465 }, { x: 552, z: 476 }, { x: 540, z: 460 }]
            : worldId === 'port'
              ? [{ x: 550, z: 550 }, { x: 565, z: 540 }, { x: 540, z: 550 }]
              : [{ x: 552, z: 555 }, { x: 545, z: 552 }, { x: 555, z: 545 }];
          const alternative = candidates.find(p => validPosition(root, worldId, p.x, p.z, 2.0));
          return { ...spec, ...(alternative || {}) };
        });
    const records = placed.map((spec, index) => makeAnimal(root, worldId, spec, index));
    attached.set(root, records);
    return records;
  };

  const disposeWildlifeInstance = instanceRoot => instanceRoot?.traverse(node => {
    if (node.geometry && (!node.userData?.coastlineSharedWildlifeAsset || node.userData?.coastlineOwnedGeometry)) node.geometry.dispose();
    if (node.userData?.coastlineSharedWildlifeAsset) return;
    const materials = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const material of materials) material?.dispose?.();
  });

  const detachWorld = root => {
    const records = attached.get(root);
    if (!records) return;
    for (const v of records) {
      // The CTM may have reparented the currently ridden mount into the next world
      // before the old world unloads. Preserve that mount and re-register its ownership.
      if (v.g?.parent && v.g.parent !== root && v.occupied) {
        const destinationRoot = v.g.parent;
        const destinationId = window.__coastlineActiveWorldId || destinationRoot.userData?.coastlineRegionId || 'city';
        v.worldRoot = destinationRoot;
        v.worldId = destinationId;
        v.homeX = v.x; v.homeZ = v.z;
        const destinationRecords = attached.get(destinationRoot);
        if (destinationRecords && !destinationRecords.includes(v)) destinationRecords.push(v);
        continue;
      }
      disposeWildlifeInstance(v.g);
      if (v.g?.parent) v.g.parent.remove(v.g);
      const vi = vehicles.indexOf(v); if (vi >= 0) vehicles.splice(vi, 1);
      const wi = wildlife.indexOf(v); if (wi >= 0) wildlife.splice(wi, 1);
    }
    attached.delete(root);
  };

  const initialize = async () => {
    if (templatesPromise) return templatesPromise;
    templatesPromise = Promise.allSettled([getTemplate('horse'), getTemplate('ostrich')]).then(() => {
      for (const records of attached.values()) {
        for (const v of records) {
          const template = templates[v.kind];
          if (template?.source === 'procedural-fallback') {
            // The fallback scene is already attached to this instance. Do not
            // clone and dispose it: cloned groups share geometry/materials.
            v.templateSource = 'procedural-fallback';
          } else if (template) installTemplate(v, template);
        }
      }
      diagnostics.initialized = true;
      return getState();
    }).catch(error => {
      diagnostics.errors.push(String(error?.message || error));
      diagnostics.initialized = true;
      return getState();
    });
    return templatesPromise;
  };

  const update = (dt = 0, now = performance.now()) => {
    const activeWorldId = typeof window !== 'undefined' ? window.__coastlineActiveWorldId : null;
    const activeRoot = typeof window !== 'undefined' ? window.__coastlineActiveWorldRoot : null;
    let updated = 0, skippedInactive = 0;
    for (const v of wildlife) {
      rehomeCoastlineMountOwnership(v,{activeRoot,activeWorldId,attached});
      const mountedInActiveWorld = Boolean(v.occupied && activeRoot && v.g?.parent === activeRoot);
      if (!shouldUpdateCoastlineWildlife(v.worldId, activeWorldId, mountedInActiveWorld)) { skippedInactive++; continue; }
      updated++;
      if (v.occupied || v.g?.parent !== v.worldRoot) { updateMountAnimation(v,dt); continue; }
      const oldX=v.x,oldZ=v.z;
      v.phase += dt * (.42 + (v.kind === 'ostrich' ? .16 : 0));
      const tx = v.homeX + Math.sin(v.phase) * v.roam;
      const tz = v.homeZ + Math.cos(v.phase * .73) * v.roam;
      if (validPosition(v.worldRoot, v.worldId, tx, tz, v.collisionRadius || 1)) {
        v.x += (tx - v.x) * dt * .15;
        v.z += (tz - v.z) * dt * .15;
      }
      v.speed=dt>0?Math.hypot(v.x-oldX,v.z-oldZ)/dt:0;
      const floor = Number.isFinite(v.worldRoot?.userData?.coastlineGroundY) && v.worldId !== 'city'
        ? v.worldRoot.userData.coastlineGroundY
        : groundY(v.x, v.z);
      v.g.position.set(v.x, floor + (v.kind === 'ostrich' ? Math.abs(Math.sin(v.phase * 4)) * .035 : 0), v.z);
      v.g.rotation.y = Math.atan2(tx - v.x, tz - v.z);
      updateMountAnimation(v,dt);
    }
    diagnostics.activeWorldId = activeWorldId ?? null;
    diagnostics.lastUpdated = updated;
    diagnostics.skippedInactive = skippedInactive;
  };

  const updateMountAnimation=(v,dt)=>{
    if(!v)return;// Do not apply Warhorse clips to the ostrich; use each animal's own clips and procedural joints for missing walk/run clips.
    const gait=getCoastlineMountGait(v.kind,v.speed||0),state=gait?.state||'idle';
    if(v.animationMixer){
      if(v.animationActions[state]){selectAnimation(v,state);v.animationMixer.update(dt);return;}
      const current=v.activeAction&&v.animationActions[v.activeAction];
      if(current){current.fadeOut(.14);v.activeAction=null;}
      v.animationMixer.update(dt);
    }
    const rig=v.proceduralRig;
    if(rig?.legs?.length){v.proceduralGaitPhase=(v.proceduralGaitPhase||0)+dt*(gait?.rate||1);const phase=v.proceduralGaitPhase,amp=gait?.amplitude||.02;
      rig.legs.forEach((leg,index)=>{const offset=v.kind==='horse'?(index===0||index===3?0:Math.PI):(index===0?0:Math.PI);leg.rotation.x=Math.sin(phase+offset)*amp;});
      rig.knees?.forEach((knee,index)=>{const offset=v.kind==='horse'?(index===0||index===3?0:Math.PI):index*Math.PI;knee.rotation.x=gait?.moving?Math.max(0,Math.sin(phase*2+offset))*amp*.82:0;});
      rig.wings?.forEach((wing,index)=>{wing.rotation.z=Math.sin(phase+index*Math.PI)*(gait?.moving?.055:.012);});
      if(rig.body)rig.body.position.y=rig.bodyBaseY+(gait?.moving?Math.abs(Math.sin(phase*2))*.045:Math.sin(phase)*.008);
      if(rig.head)rig.head.rotation.x=(rig.headBaseRotationX??0)+Math.sin(phase*.5)*.025;if(rig.neck)rig.neck.rotation.x=(rig.neckBaseRotationX??0)+Math.sin(phase*.5)*.018;if(rig.tail)rig.tail.rotation.x=(rig.tailBaseRotationX??0)+Math.sin(phase*.7)*.12;return;}
    const nodes=rig?.nodes||[];if(!nodes.length)return;v.proceduralGaitPhase=(v.proceduralGaitPhase||0)+dt*(gait?.rate||1);
    for(const node of nodes){const name=String(node.name||'').toLowerCase(),base=node.userData.coastlineProceduralBaseRotation||(node.userData.coastlineProceduralBaseRotation=node.rotation.clone());node.rotation.copy(base);if(!gait?.moving)continue;const side=/left|\.l\b|_l\b/.test(name)?1:/right|\.r\b|_r\b/.test(name)?-1:(name.length%2?1:-1),stride=Math.sin(v.proceduralGaitPhase*2+side*Math.PI/2);if(/leg|thigh|shin|foot/.test(name))node.rotation.x=base.x+stride*(gait?.amplitude||.35);else if(/neck/.test(name))node.rotation.x=base.x+Math.sin(v.proceduralGaitPhase)*.035;else if(/head/.test(name))node.rotation.x=base.x+Math.sin(v.proceduralGaitPhase*.5)*.025;}
  };

  const getState = () => ({
    initialized: diagnostics.initialized,
    loaded: { ...diagnostics.loaded },
    source: { ...diagnostics.source },
    errors: [...diagnostics.errors],
    activeWorldId: diagnostics.activeWorldId,
    lastUpdated: diagnostics.lastUpdated,
    skippedInactive: diagnostics.skippedInactive,
    cityCount: attached.get(typeof window !== 'undefined' && window.__coastlineActiveWorldRoot?.name === 'coastline-city-root' ? window.__coastlineActiveWorldRoot : null)?.length || 0,
    totalInstances: wildlife.length,
    instances: wildlife.map(v => ({ kind: v.kind, id: v.id, worldId: v.worldId, source: v.templateSource, x: v.x, z: v.z, rideable: v.drivable !== false })),
  });

  return Object.freeze({ attachWorld, detachWorld, initialize, update, updateMountAnimation, getState });
}
