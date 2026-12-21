// Shared retro-comic rendering primitives for Coastline.
// The caller creates and owns one ramp texture, shares it across materials,
// and disposes it with the renderer-owned style resources.
export const RETRO_COMIC_STYLE_VERSION = 'retro-comic-3d-v1';

export const RETRO_COMIC_PALETTE = Object.freeze({
  ocean: '#176b86',
  coastalTeal: '#38a6a3',
  sunlitSand: '#f2cf91',
  sunsetCoral: '#e87961',
  shadowIndigo: '#26365b',
  discoveryPurple: '#9662b5',
  discoveryGold: '#f5c451',
});

const TOON_RAMP = Object.freeze([
  38, 52, 76, 255,
  96, 111, 128, 255,
  174, 186, 177, 255,
  255, 239, 207, 255,
]);

export function createRetroComicRamp(THREE) {
  if (!THREE?.DataTexture || !THREE?.RGBAFormat || !THREE?.UnsignedByteType || !THREE?.NearestFilter) {
    throw new TypeError('Retro-comic ramp requires Three.js DataTexture, RGBAFormat, UnsignedByteType and NearestFilter');
  }
  const texture = new THREE.DataTexture(
    new Uint8Array(TOON_RAMP),
    4,
    1,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createRetroComicMaterial(THREE, {
  gradientMap,
  color = 0xffffff,
  map = null,
  vertexColors = false,
} = {}) {
  if (!THREE?.MeshToonMaterial) {
    throw new TypeError('Retro-comic material requires Three.js MeshToonMaterial');
  }
  if (!gradientMap) {
    throw new TypeError('Retro-comic material requires a shared gradientMap');
  }
  return new THREE.MeshToonMaterial({
    color,
    map,
    vertexColors,
    gradientMap,
    flatShading: true,
  });
}
