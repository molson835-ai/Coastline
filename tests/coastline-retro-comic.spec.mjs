Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RETRO_COMIC_PALETTE,
  RETRO_COMIC_STYLE_VERSION,
  createRetroComicRamp,
  createRetroComicMaterial,
  createRetroComicSurfaceTexture,
} from '../coastline-retro-comic.js';

class DataTexture {
  constructor(data, width, height, format, type) {
    this.image = { data, width, height };
    this.format = format;
    this.type = type;
    this.repeat = { set: (x, y) => { this.repeat.x = x; this.repeat.y = y; } };
    this.userData = {};
  }
}
class MeshToonMaterial {
  constructor(options) { this.options = options; }
}
const THREE = {
  DataTexture,
  MeshToonMaterial,
  RGBAFormat: 'rgba',
  UnsignedByteType: 'unsigned-byte',
  NearestFilter: 'nearest',
  NoColorSpace: '',
  RepeatWrapping: 'repeat',
  SRGBColorSpace: 'srgb',
  NearestMipmapNearestFilter: 'nearest-mipmap-nearest',
  NearestMipmapLinearFilter: 'nearest-mipmap-linear',
  LinearFilter: 'linear',
  LinearMipmapLinearFilter: 'linear-mipmap-linear',
};

test('retro-comic palette is a frozen set of readable Coastline color tokens', () => {
  assert.equal(RETRO_COMIC_STYLE_VERSION, 'retro-comic-3d-v1');
  assert.ok(Object.isFrozen(RETRO_COMIC_PALETTE));
  for (const key of ['ocean', 'coastalTeal', 'sunlitSand', 'sunsetCoral', 'shadowIndigo', 'discoveryPurple', 'discoveryGold']) {
    assert.match(RETRO_COMIC_PALETTE[key], /^#[0-9a-f]{6}$/i);
  }
});

test('toon ramp contains four discrete nearest-sampled lighting bands', () => {
  const ramp = createRetroComicRamp(THREE);
  assert.equal(ramp.image.width, 4);
  assert.equal(ramp.image.height, 1);
  assert.equal(ramp.image.data.length, 16);
  assert.equal(ramp.magFilter, THREE.NearestFilter);
  assert.equal(ramp.minFilter, THREE.NearestFilter);
  assert.equal(ramp.generateMipmaps, false);
  assert.equal(ramp.colorSpace, THREE.NoColorSpace);
  assert.equal(ramp.needsUpdate, true);
});

test('toon material forwards shared ramp and surface texture without taking ownership', () => {
  const gradientMap = createRetroComicRamp(THREE);
  const map = { marker: 'caller-owned-texture' };
  const material = createRetroComicMaterial(THREE, {
    gradientMap, color: 0x789abc, map, vertexColors: true,
  });
  assert.ok(material instanceof MeshToonMaterial);
  assert.deepEqual(material.options, {
    color: 0x789abc, map, vertexColors: true, gradientMap,
    flatShading: true,
  });
  assert.equal(map.marker, 'caller-owned-texture');
});

test('terrain texture blends block colors while asphalt keeps crisp comic sampling', () => {
  const texture = createRetroComicSurfaceTexture(THREE, { kind: 'terrain', size: 8, blockSize: 4 });
  const pixel = (x, y) => Array.from(texture.image.data.slice((y * 8 + x) * 4, (y * 8 + x) * 4 + 4));
  assert.equal(texture.image.width, 8);
  assert.equal(texture.image.height, 8);
  assert.deepEqual(pixel(0, 0), pixel(3, 3));
  assert.notDeepEqual(pixel(0, 0), pixel(4, 0));
  assert.equal(texture.magFilter, THREE.LinearFilter);
  assert.equal(texture.minFilter, THREE.LinearMipmapLinearFilter);
  assert.equal(texture.generateMipmaps, true);
  assert.equal(texture.colorSpace, THREE.SRGBColorSpace);
  assert.equal(texture.wrapS, THREE.RepeatWrapping);
  assert.equal(texture.wrapT, THREE.RepeatWrapping);
  assert.equal(texture.userData.coastlinePixelBlockSize, 4);
  assert.equal(texture.repeat.x, 32);
  assert.equal(texture.repeat.y, 32);
  const asphalt = createRetroComicSurfaceTexture(THREE, { kind: 'asphalt', size: 8, blockSize: 4 });
  assert.equal(asphalt.magFilter, THREE.NearestFilter);
  assert.equal(asphalt.minFilter, THREE.NearestMipmapLinearFilter);
});
