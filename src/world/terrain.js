import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG, Spatial Noise, Trails, Streams & Habitat Queries
// ---------------------------------------------------------------------------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRandomSeed() {
  return ((Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
}

let worldSeed = generateRandomSeed();

export function getWorldSeed() {
  return worldSeed;
}

export function setWorldSeed(seed) {
  worldSeed = seed >>> 0;
  return worldSeed;
}

export function chunkSeed(cx, cz) {
  let h = (worldSeed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (cx * 374761393), 668265263) >>> 0;
  h = Math.imul(h ^ (cz * 2147483647), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + worldSeed * 0.0137) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

export function getPathBlend(x, z) {
  const mainX = Math.sin(z * 0.052 + 0.3) * 7.5 + Math.cos(z * 0.023 - 0.8) * 4.2;
  const dMain = Math.abs(x - mainX);
  const mainPath = 1 - THREE.MathUtils.smoothstep(dMain, 0.85, 2.55);

  const n = fbm2D(x * 0.017 + 19.3, z * 0.017 - 11.7, 2);
  const sidePath = 1 - THREE.MathUtils.smoothstep(Math.abs(n), 0.015, 0.068);

  return Math.max(mainPath, sidePath * 0.85);
}

export function getClearingFactor(x, z) {
  const spawnDist = Math.hypot(x, z);
  const spawnGlade = 1 - THREE.MathUtils.smoothstep(spawnDist, 3.8, 10.5);
  const n = valueNoise2D(x * 0.028 - 4.1, z * 0.028 + 7.3);
  const naturalGlade = THREE.MathUtils.smoothstep(n, 0.64, 0.84);
  return Math.max(spawnGlade, naturalGlade);
}

export function getGroveType(x, z) {
  return valueNoise2D(x * 0.022 + 31.4, z * 0.022 - 18.2);
}

// ---------------------------------------------------------------------------
// Infinite Procedural Winding Woodland Streams (meandering every ~116m band)
// ---------------------------------------------------------------------------
const STREAM_BAND_PERIOD = 128;

export function getStreamCenterZ(x, bandIndex = 0) {
  const seedPhase = ((worldSeed & 0xffff) / 65536) * Math.PI * 2;
  const bandPhase = bandIndex * 1.93;
  // Offset by -20m on band 0 so a lively babbling stream is an easy stroll north of spawn
  const baseZ = bandIndex * STREAM_BAND_PERIOD - 20;
  return (
    baseZ +
    Math.sin(x * 0.031 + seedPhase + bandPhase) * 14.5 +
    Math.cos(x * 0.068 - seedPhase * 0.7 + bandPhase * 1.3) * 5.8
  );
}

export function getStreamSignedDist(x, z) {
  const approxBand = Math.round((z + 20) / STREAM_BAND_PERIOD);
  let bestDz = Infinity;
  let bestCenterZ = z;
  let bestBand = approxBand;

  for (let b = approxBand - 1; b <= approxBand + 1; b++) {
    const cz = getStreamCenterZ(x, b);
    const dz = z - cz;
    if (Math.abs(dz) < Math.abs(bestDz)) {
      bestDz = dz;
      bestCenterZ = cz;
      bestBand = b;
    }
  }
  return { dz: bestDz, dist: Math.abs(bestDz), centerZ: bestCenterZ, band: bestBand };
}

// 1.0 inside the active water channel (~3.4m wide), tapering smoothly to 0 across the banks
export function getStreamBlend(x, z) {
  const { dist } = getStreamSignedDist(x, z);
  return 1 - THREE.MathUtils.smoothstep(dist, 1.35, 3.6);
}

// Peaks along the damp mossy stream banks (great for kingfishers, herons, otters, salamanders)
export function getStreamBankFactor(x, z) {
  const { dist } = getStreamSignedDist(x, z);
  return THREE.MathUtils.smoothstep(dist, 1.3, 2.4) * (1 - THREE.MathUtils.smoothstep(dist, 3.1, 6.4));
}

function getBaseTerrainHeight(x, z) {
  const rolling = fbm2D(x * 0.024, z * 0.024, 4) * 3.8;
  const medium = fbm2D(x * 0.075 + 11.2, z * 0.075 - 5.4, 3) * 0.95;
  const micro = fbm2D(x * 0.22 - 3.7, z * 0.22 + 8.9, 2) * 0.16;
  const path = getPathBlend(x, z);
  return rolling + medium * (1 - path * 0.55) + micro * (1 - path * 0.7) - path * 0.14;
}

export function getStreamWaterY(x, z) {
  const { centerZ } = getStreamSignedDist(x, z);
  const rollingCenter = fbm2D(x * 0.024, centerZ * 0.024, 3) * 3.8;
  return rollingCenter - 0.34;
}

export function getTerrainHeight(x, z) {
  const baseH = getBaseTerrainHeight(x, z);
  const { dist, centerZ } = getStreamSignedDist(x, z);
  if (dist >= 5.6) return baseH;

  const valleyBlend = 1 - THREE.MathUtils.smoothstep(dist, 1.8, 5.6);
  const channelBlend = 1 - THREE.MathUtils.smoothstep(dist, 0.95, 2.55);
  const waterY = fbm2D(x * 0.024, centerZ * 0.024, 3) * 3.8 - 0.34;

  const bankedH = THREE.MathUtils.lerp(baseH, waterY + 0.22, valleyBlend * 0.82);
  return THREE.MathUtils.lerp(bankedH, waterY - 0.56, channelBlend);
}

export function getTerrainNormal(x, z, out = new THREE.Vector3()) {
  const eps = 0.28;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return out.set(hL - hR, 2 * eps, hD - hU).normalize();
}

// ---------------------------------------------------------------------------
// Micro-Habitat Classifier for Wildlife Spawning, HUD & Photo Scoring
// ---------------------------------------------------------------------------
export const HABITAT_LABELS = {
  stream: 'Woodland Stream',
  streamBank: 'Mossy Creek Bank',
  clearing: 'Sunlit Glade',
  birchGrove: 'Silver Birch Grove',
  oakForest: 'Deep Oak Woodland',
  trail: 'Woodland Trail',
  ruins: 'Ancient Mossy Ruins',
};

export function getHabitatAt(x, z, nearestLandmark = null) {
  if (nearestLandmark && nearestLandmark.dist < 8.5) {
    if (nearestLandmark.kind === 'woodland-ruins') return 'ruins';
  }
  const stream = getStreamBlend(x, z);
  if (stream > 0.45) return 'stream';
  const bank = getStreamBankFactor(x, z);
  if (bank > 0.32 || getStreamSignedDist(x, z).dist < 6.2) return 'streamBank';
  const clearing = getClearingFactor(x, z);
  if (clearing > 0.38) return 'clearing';
  const path = getPathBlend(x, z);
  if (path > 0.42) return 'trail';
  const grove = getGroveType(x, z);
  if (grove > 0.5) return 'birchGrove';
  return 'oakForest';
}
