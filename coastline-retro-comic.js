Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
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

function blockNoise(x, y, seed) {
  let hash = (Math.imul(x + seed, 374761393) ^ Math.imul(y + seed, 668265263)) >>> 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
  hash = (hash ^ (hash >>> 16)) >>> 0;
  return hash / 4294967295 - 0.5;
}

const byte = value => Math.max(0, Math.min(255, Math.round(value)));

export function createRetroComicSurfaceTexture(THREE, {
  kind = 'terrain',
  size = 192,
  blockSize = 4,
  anisotropy = 1,
} = {}) {
  if (!THREE?.DataTexture || !THREE?.RGBAFormat || !THREE?.UnsignedByteType ||
      !THREE?.NearestFilter || !THREE?.NearestMipmapLinearFilter ||
      !THREE?.RepeatWrapping || !THREE?.SRGBColorSpace) {
    throw new TypeError('Retro-comic surface texture requires Three.js DataTexture, format, filtering, wrapping and color-space constants');
  }
  if (kind !== 'terrain' && kind !== 'asphalt') {
    throw new TypeError('Retro-comic surface kind must be terrain or asphalt');
  }
  if (!Number.isInteger(size) || size < 1 || !Number.isInteger(blockSize) || blockSize < 1) {
    throw new RangeError('Retro-comic texture size and blockSize must be positive integers');
  }

  const data = new Uint8Array(size * size * 4);
  const seed = kind === 'asphalt' ? 17 : 31;
  for (let by = 0; by < size; by += blockSize) {
    for (let bx = 0; bx < size; bx += blockSize) {
      const gx = Math.floor(bx / blockSize);
      const gy = Math.floor(by / blockSize);
      const noise = blockNoise(gx, gy, seed);
      let red, green, blue;
      if (kind === 'asphalt') {
        const value = byte(108 + noise * 28);
        red = value; green = byte(value + 2); blue = byte(value + 3);
      } else {
        const patch = Math.sin(gx * 0.13 + Math.sin(gy * 0.09) * 2) * Math.cos(gy * 0.11) * 7;
        const value = 154 + noise * 30 + patch;
        red = byte(value); green = byte(value + 8); blue = byte(value - 5);
      }
      for (let y = by; y < Math.min(size, by + blockSize); y++) {
        for (let x = bx; x < Math.min(size, bx + blockSize); x++) {
          const index = (y * size + x) * 4;
          data[index] = red;
          data[index + 1] = green;
          data[index + 2] = blue;
          data[index + 3] = 255;
        }
      }
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const softTerrainSampling = kind === 'terrain' && THREE.LinearFilter && THREE.LinearMipmapLinearFilter;
  texture.magFilter = softTerrainSampling ? THREE.LinearFilter : THREE.NearestFilter;
  texture.minFilter = softTerrainSampling ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = Math.max(1, Math.floor(anisotropy || 1));
  texture.userData.coastlinePixelBlockSize = blockSize;
  const repeat = kind === 'asphalt' ? 5 : 32;
  texture.repeat.set(repeat, repeat);
  texture.needsUpdate = true;
  return texture;
}
