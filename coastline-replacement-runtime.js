/*
 * Coastline replacement runtime integration.
 *
 * This module is loaded by the existing Electric Lemonade module so the
 * replacement fixes can attach to the already-running game without duplicating
 * vehicle physics, wardrobe, NPC, or CTM systems.
 */
function installReplacementRuntimeCorrections() {
  if (typeof window === 'undefined' || window.__coastlineReplacementRuntimeInstalled) return;
  window.__coastlineReplacementRuntimeInstalled = true;

  const patchVehicleVisuals = () => {
    // Keep the original vehicle model orientation and camera-follow relationship.
    // Steering correction is intentionally out of scope for this replacement PR.
    return;
  };

  const patchAuthoredHair = () => {
    const root = window.__coastlineAvatar?.userData?.cozyActor?.root;
    if (!root?.traverse) return;
    root.traverse(node => {
      if (!node.isMesh || node.userData.coastlineAuthoredHairCorrected) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      if (!materials.some(material => String(material?.name || '').toLowerCase() === 'hair')) return;
      // Expand the authored hair mesh itself so it covers the measured scalp bounds.
      // No cap/sphere replacement is created, preserving skinning and hair controls.
      node.scale.x *= 1.98;
      node.scale.z *= 1.98;
      node.scale.y *= 1.35;
      node.userData.coastlineAuthoredHairCorrected = true;
      node.userData.coastlineHairCorrection = { authored: true, xz: 1.98, y: 1.35 };
    });
  };

  let caveReplacementPromise = null;
  const loadReplacementCave = async root => {
    if (!root || root.userData?.coastlineReplacementCaveLoaded || root.userData?.coastlineReplacementCaveLoading) return;
    root.userData.coastlineReplacementCaveLoading = true;
    try {
      const mouth = root.getObjectByName('coastline-electric-lemonade-cave-mouth');
      if (!mouth) return;
      const mountain = root.getObjectByName('coastline-waterfront-cave-mountain');
      // Keep the authored procedural cave visible as a safe fallback while the
      // 24 MB replacement formation is fetched and parsed. Swap only after success.
      const fallbackChildren = [...mouth.children];

      if (!caveReplacementPromise) {
        caveReplacementPromise = (async () => {
          const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js');
          const loader = new GLTFLoader();
          // The canonical repository/package location is assets/. Resolve from the
          // document base so the same asset works from game-v3.html, index.html,
          // Vercel subpaths, and the packaged itch build without moving the GLB.
          const assetUrl = new URL('assets/3_evil_rock_mountains_with_cave_stylized.glb', document.baseURI).href;
          const response = await fetch(assetUrl, { mode: 'same-origin', cache: 'force-cache' });
          if (!response.ok) throw new Error('HTTP ' + response.status + ' for replacement cave GLB at ' + assetUrl);
          const buffer = await response.arrayBuffer();
          if (buffer.byteLength < 20 || new DataView(buffer).getUint32(0, true) !== 0x46546c67) throw new Error('Replacement cave is not a binary glTF');
          return new Promise((resolve, reject) => loader.parse(buffer, '', resolve, reject));
        })();
      }
      const gltf = await caveReplacementPromise;
      const cave = gltf?.scene?.clone?.(true);
      if (!cave) throw new Error('Replacement cave GLB has no scene');
      cave.name = 'coastline-waterfront-cave-replacement-glb';
      // Keep the asset's authored orientation: its open mouth faces the lemonade-stand approach (-Z).
      cave.rotation.y = 0;
      const THREE = window.__coastlineThree;
      if (!THREE) throw new Error('Three.js runtime unavailable for cave replacement');
      cave.updateMatrixWorld(true);
      const sourceBounds = new THREE.Box3().setFromObject(cave);
      const sourceHeight = Math.max(0.001, sourceBounds.max.y - sourceBounds.min.y);
      const targetHeight = 12;
      const scale = targetHeight / sourceHeight;
      cave.scale.multiplyScalar(scale);
      cave.updateMatrixWorld(true);
      const scaledBounds = new THREE.Box3().setFromObject(cave);
      // The GLB is a three-mountain formation. Centering its overall bounds
      // places the cave-bearing mountain 1.65 units west and 4.4 units behind
      // the authored portal. Align that specific mesh to the actual doorway.
      let caveBearingMesh = null;
      cave.traverse(node => {
        if (node.isMesh && String(node.name || '').includes('CaveMountain1_Merged0_LOD0_Bake_0')) {
          caveBearingMesh = node;
        }
      });
      if (!caveBearingMesh) throw new Error('Replacement cave GLB has no cave-bearing mountain mesh');
      const caveMountainBounds = new THREE.Box3().setFromObject(caveBearingMesh);
      const caveCenterX = (caveMountainBounds.min.x + caveMountainBounds.max.x) / 2;
      const caveFrontZ = caveMountainBounds.min.z;
      const floorY = Number.isFinite(root.userData?.coastlineGroundY) ? root.userData.coastlineGroundY : 6;
      cave.position.x += 520 - caveCenterX;
      cave.position.z += 543.4 - caveFrontZ;
      cave.position.y += floorY - scaledBounds.min.y;
      cave.updateMatrixWorld(true);
      cave.traverse(node => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
        node.userData.coastlineReplacementCave = true;
      });
      mouth.add(cave);
      cave.updateMatrixWorld(true);

      // The source GLB's cave-bearing mountain has a shallow solid face where
      // the doorway belongs. Measure that face from the actual -Z approach,
      // then seat a dark arched aperture and its stone trim just in front of it.
      // World collision/CTM still owns traversal; this overlay makes the visible
      // opening read as a cave instead of showing the solid back of the mesh.
      const approachRay = new THREE.Raycaster(
        new THREE.Vector3(520, floorY + 2.15, 537),
        new THREE.Vector3(0, 0, 1),
        0,
        12
      );
      const faceHit = approachRay.intersectObject(caveBearingMesh, false).find(hit => hit.face);
      if (!faceHit) throw new Error('Replacement cave mountain has no measurable front face for its doorway');
      const portalZ = faceHit.point.z - 0.08;
      const portal = new THREE.Group();
      portal.name = 'coastline-waterfront-cave-portal-overlay';
      portal.userData.coastlineAlwaysVisible = true;
      const apertureShape = new THREE.Shape();
      apertureShape.moveTo(-1.75, 0);
      apertureShape.lineTo(1.75, 0);
      apertureShape.lineTo(1.75, 2.15);
      apertureShape.absarc(0, 2.15, 1.75, 0, Math.PI, false);
      apertureShape.lineTo(-1.75, 0);
      const aperture = new THREE.Mesh(
        new THREE.ShapeGeometry(apertureShape, 18),
        new THREE.MeshBasicMaterial({ color: 0x010203, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
      );
      aperture.name = 'coastline-waterfront-cave-dark-aperture';
      aperture.position.set(520, floorY, portalZ);
      aperture.renderOrder = 12;
      portal.add(aperture);
      const portalStone = new THREE.MeshStandardMaterial({ color: 0x343733, roughness: 0.98, flatShading: true });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.34, 7, 20, Math.PI), portalStone);
      arch.name = 'coastline-waterfront-cave-portal-arch';
      arch.position.set(520, floorY + 2.15, portalZ - 0.08);
      arch.renderOrder = 13;
      portal.add(arch);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.15, 0.56), portalStone);
        jamb.name = side < 0 ? 'coastline-waterfront-cave-portal-left-jamb' : 'coastline-waterfront-cave-portal-right-jamb';
        jamb.position.set(520 + side * 1.75, floorY + 1.075, portalZ - 0.08);
        jamb.renderOrder = 13;
        portal.add(jamb);
      }
      mouth.add(portal);
      root.userData.coastlineCavePortalZ = portalZ;
      root.userData.coastlineCavePortalOverlay = portal;
      for (const child of fallbackChildren) child.visible = false;
      if (mountain) mountain.visible = false;
      root.userData.coastlineCaveVisualOwner = 'replacement-glb';
      root.userData.coastlineReplacementCaveLoaded = true;
      root.userData.coastlineReplacementCave = cave;
    } catch (error) {
      root.userData.coastlineReplacementCaveError = String(error?.message || error);
      root.userData.coastlineCaveVisualOwner = 'procedural-fallback';
      console.warn('[Coastline] Replacement cave GLB unavailable; leaving existing cave visuals in place.', error);
      // Do not leave the old cave hidden if the requested replacement asset is absent.
      const mountain = root.getObjectByName('coastline-waterfront-cave-mountain');
      if (mountain) mountain.visible = true;
      const mouth = root.getObjectByName('coastline-electric-lemonade-cave-mouth');
      for (const child of mouth?.children || []) child.visible = true;
    } finally {
      delete root.userData.coastlineReplacementCaveLoading;
    }
  };

  const patchCaveAndVendor = () => {
    const root = window.__coastlineRegionRoot;
    if (!root || window.__coastlineActiveWorldId !== 'waterfront') return;
    void loadReplacementCave(root);

    const actor = root.userData?.coastlineLemonadeVendorActor || window.__coastlineWaterfrontVendorActor;
    if (actor?.root) {
      actor.root.userData.coastlineLivingWorldVendor = true;
      actor.root.userData.coastlineWorldId = 'waterfront';
      actor.root.userData.coastlineVendorRole = 'electric-lemonade';
      actor.root.visible = true;
      actor.root.position.x = 520;
      actor.root.position.z = 528.8;
      actor.root.rotation.y = Math.PI;
      if (actor.mixer) actor.mixer.update(1 / 60);
      if (actor.root.parent !== root) root.add(actor.root);
      window.__coastlineWaterfrontVendorActor = actor;
    }
  };

  window.__coastlineReplacementVisualPatch = () => {
    patchVehicleVisuals();
    patchAuthoredHair();
    patchCaveAndVendor();
    let authoredHairCorrected = false;
    window.__coastlineAvatar?.userData?.cozyActor?.root?.traverse?.(node => { if (node.userData?.coastlineAuthoredHairCorrected) authoredHairCorrected = true; });
    const root = window.__coastlineRegionRoot;
    return {
      vehicles: Array.isArray(window.__coastlineVehicleRegistry) ? window.__coastlineVehicleRegistry.filter(v => v?.g?.userData?.coastlineRgsdevForwardCorrection).length : 0,
      authoredHairCorrected,
      lemonadeVendorLivingWorld: Boolean(window.__coastlineWaterfrontVendorActor?.root?.userData?.coastlineLivingWorldVendor),
      replacementCaveLoaded: Boolean(root?.userData?.coastlineReplacementCaveLoaded),
      replacementCaveError: root?.userData?.coastlineReplacementCaveError || null,
    };
  };

  window.addEventListener('coastline:wardrobe-applied', patchAuthoredHair);
  let attempts = 0;
  const timer = setInterval(() => {
    patchVehicleVisuals();
    patchAuthoredHair();
    patchCaveAndVendor();
    if (++attempts >= 240) clearInterval(timer);
  }, 250);

  // Behavioral probe retained for diagnostics only; it does not alter steering.
  window.__coastlineReplacementSteeringProbe = (key, reverse = false, frames = 30) => {
    const api = window.__coastlineTest;
    const vehicles = window.__coastlineVehicleRegistry;
    const vehicle = Array.isArray(vehicles) ? vehicles.find(v => v?.kind === 'car') : null;
    const THREE = window.__coastlineThree;
    if (!api || !vehicle || !THREE) throw new Error('Coastline runtime steering probe unavailable');
    const player = window.__coastlinePlayer;
    const before = { mode: player?.mode, vehicle: player?.vehicle, x: vehicle.x, z: vehicle.z, heading: vehicle.heading, speed: vehicle.speed, px: player?.x, pz: player?.z };
    try {
      api.setVehiclePosition(0, 0, 0);
      vehicle.speed = reverse ? -12 : 12;
      api.keyDown(key);
      api.advanceTestFrame(1 / 60, frames);
      api.keyUp(key);
      const q = vehicle.g?.getWorldQuaternion?.(new THREE.Quaternion());
      const nose = q ? new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize() : null;
      return { key, reverse, displacement: { x: vehicle.x, z: vehicle.z }, heading: vehicle.heading, visualNose: nose ? { x: nose.x, z: nose.z } : null };
    } finally {
      api.keyUp(key);
      vehicle.x = before.x;
      vehicle.z = before.z;
      vehicle.heading = before.heading;
      vehicle.speed = before.speed;
      if (vehicle.g) vehicle.g.rotation.y = before.heading;
      if (player) { player.mode = before.mode; player.vehicle = before.vehicle; player.x = before.px; player.z = before.pz; }
    }
  };
}

installReplacementRuntimeCorrections();
