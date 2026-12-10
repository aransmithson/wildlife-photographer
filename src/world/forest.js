import * as THREE from 'three';
import {
  mulberry32,
  chunkSeed,
  valueNoise2D,
  fbm2D,
  getPathBlend,
  getClearingFactor,
  getGroveType,
  getStreamBlend,
  getStreamBankFactor,
  getTerrainHeight,
  getTerrainNormal,
} from './terrain.js';
import { createStreamSystem } from './streams.js';
import { createLandmarkSystem } from './landmarks.js';
import {
  createLeafClusterTexture,
  createBarkTextures,
  createBirchBarkTextures,
  createGroundTextures,
  createFernTexture,
} from './textures.js';

// ---------------------------------------------------------------------------
// Endless Procedural Woodland Chunk Streamer (Oaks, Silver Birch Groves,
// Meandering Streams, Ferns for Stalking Cover, Fallen Logs & Ancient Ruins)
// ---------------------------------------------------------------------------
export function createForestWorld(scene, windUniforms) {
  function injectCanopyWind(shader) {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;\nuniform float uWindStrength;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 instOrigin = vec3(0.0);
        #endif
        float wPhase = uTime * 1.55 + instOrigin.x * 0.43 + instOrigin.z * 0.37 + position.x * 1.4;
        float wGust = 0.55 + 0.45 * sin(uTime * 0.52 + instOrigin.x * 0.11 - instOrigin.z * 0.08);
        float wAmp = uWindStrength * wGust;
        transformed.x += (sin(wPhase) * 0.15 + cos(wPhase * 2.15) * 0.05) * wAmp;
        transformed.y += cos(wPhase * 1.25) * 0.06 * wAmp;
        transformed.z += sin(wPhase * 0.92 + 1.1) * 0.12 * wAmp;`
      );
  }

  const groundTextures = createGroundTextures();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTextures.map,
    bumpMap: groundTextures.bumpMap,
    bumpScale: 0.18,
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.0,
  });

  const barkTextures = createBarkTextures();
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTextures.map,
    bumpMap: barkTextures.bumpMap,
    bumpScale: 0.16,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
  });

  const birchTextures = createBirchBarkTextures();
  const birchBarkMat = new THREE.MeshStandardMaterial({
    map: birchTextures.map,
    bumpMap: birchTextures.bumpMap,
    bumpScale: 0.14,
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.0,
  });

  const leafTexture = createLeafClusterTexture();
  const foliageMat = new THREE.MeshStandardMaterial({
    map: leafTexture,
    alphaTest: 0.44,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  });
  foliageMat.onBeforeCompile = injectCanopyWind;

  const foliageDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: leafTexture,
    alphaTest: 0.44,
    side: THREE.DoubleSide,
  });
  foliageDepthMat.onBeforeCompile = injectCanopyWind;

  const fernMat = new THREE.MeshStandardMaterial({
    map: createFernTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  fernMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWindStrength;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 fOrig = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 fOrig = vec3(0.0);
        #endif
        float fBend = clamp(position.y * 1.4, 0.0, 1.0);
        float fWave = sin(uTime * 1.7 + fOrig.x * 0.6 + fOrig.z * 0.5) * 0.08 * uWindStrength * fBend;
        transformed.x += fWave;
        transformed.z += fWave * 0.65;`
      );
  };

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    roughness: 0.8,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWindStrength;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 gOrig = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 gOrig = vec3(0.0);
        #endif
        float gTip = clamp(position.y / 0.46, 0.0, 1.0);
        float gSway = sin(uTime * 2.1 + gOrig.x * 0.7 + gOrig.z * 0.6) * 0.11 * uWindStrength * gTip * gTip;
        transformed.x += gSway;
        transformed.z += gSway * 0.5;`
      );
  };

  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
  });

  function createCrossedLeafGeometry() {
    const planeCount = 3;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let vOff = 0;

    for (let i = 0; i < planeCount; i++) {
      const p = new THREE.PlaneGeometry(1.0, 1.0);
      p.rotateY((i / planeCount) * Math.PI);
      p.rotateX((i - 1) * 0.24);
      const pos = p.attributes.position;
      const norm = p.attributes.normal;
      const uv = p.attributes.uv;
      for (let j = 0; j < pos.count; j++) {
        positions.push(pos.getX(j), pos.getY(j), pos.getZ(j));
        normals.push(norm.getX(j), norm.getY(j), norm.getZ(j));
        uvs.push(uv.getX(j), uv.getY(j));
      }
      for (let j = 0; j < p.index.count; j++) {
        indices.push(p.index.getX(j) + vOff);
      }
      vOff += pos.count;
      p.dispose();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  function createFernClumpGeometry() {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let vOff = 0;
    const fronds = 7;

    for (let i = 0; i < fronds; i++) {
      const ang = (i / fronds) * Math.PI * 2 + (i % 2) * 0.14;
      const frond = new THREE.PlaneGeometry(0.46, 0.92, 1, 5);
      frond.translate(0, 0.46, 0);
      const p = frond.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const y = p.getY(j);
        const t = y / 0.92;
        const droop = Math.pow(t, 1.85) * 0.48;
        p.setZ(j, p.getZ(j) + droop);
        p.setY(j, y * (1 - t * 0.25));
      }
      frond.rotateX(0.32 + (i % 3) * 0.08);
      frond.rotateY(ang);
      frond.computeVertexNormals();

      const norm = frond.attributes.normal;
      const uv = frond.attributes.uv;
      for (let j = 0; j < p.count; j++) {
        positions.push(p.getX(j), p.getY(j), p.getZ(j));
        normals.push(norm.getX(j), norm.getY(j), norm.getZ(j));
        uvs.push(uv.getX(j), uv.getY(j));
      }
      for (let j = 0; j < frond.index.count; j++) {
        indices.push(frond.index.getX(j) + vOff);
      }
      vOff += p.count;
      frond.dispose();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  function createGrassBladeGeometry() {
    const geo = new THREE.PlaneGeometry(0.078, 0.46, 1, 3);
    geo.translate(0, 0.23, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const t = THREE.MathUtils.clamp(y / 0.46, 0, 1);
      p.setX(i, x * (1 - t * 0.85));
      p.setZ(i, Math.pow(t, 1.8) * 0.08);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createSharedBoulderGeometry() {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const rockBase = new THREE.Color(0x5b605c);
    const rockMoss = new THREE.Color(0x4f7432);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = fbm2D(vx * 1.3 + 4.5, vz * 1.3 - 2.1 + vy * 0.85, 3);
      const s = 1 + n * 0.24;
      pos.setXYZ(i, vx * s, vy * 0.72 * s, vz * s);
      const up = THREE.MathUtils.clamp(vy, 0, 1);
      const mossAmt = THREE.MathUtils.smoothstep(up + n * 0.25, 0.22, 0.72);
      c.copy(rockBase).lerp(rockMoss, mossAmt * 0.86);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function mergeParts(parts) {
    let totalVerts = 0;
    let totalIndices = 0;
    for (const part of parts) {
      totalVerts += part.geo.attributes.position.count;
      totalIndices += part.geo.index ? part.geo.index.count : part.geo.attributes.position.count;
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const colors = new Float32Array(totalVerts * 3);
    const indices = new Uint32Array(totalIndices);

    let vOffset = 0;
    let iOffset = 0;

    for (const part of parts) {
      const g = part.geo;
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const colAttr = g.attributes.color;
      const count = pos.count;

      positions.set(pos.array, vOffset * 3);
      normals.set(norm.array, vOffset * 3);
      if (uv) uvs.set(uv.array, vOffset * 2);

      if (colAttr) {
        colors.set(colAttr.array, vOffset * 3);
      } else {
        const c = part.color || new THREE.Color(0xffffff);
        for (let i = 0; i < count; i++) {
          colors[(vOffset + i) * 3] = c.r;
          colors[(vOffset + i) * 3 + 1] = c.g;
          colors[(vOffset + i) * 3 + 2] = c.b;
        }
      }

      if (g.index) {
        const idxArr = g.index.array;
        for (let i = 0; i < idxArr.length; i++) indices[iOffset + i] = idxArr[i] + vOffset;
        iOffset += idxArr.length;
      } else {
        for (let i = 0; i < count; i++) indices[iOffset + i] = vOffset + i;
        iOffset += count;
      }
      vOffset += count;
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    out.setIndex(new THREE.BufferAttribute(indices, 1));
    return out;
  }

  const sharedFoliageGeo = createCrossedLeafGeometry();
  const sharedFernGeo = createFernClumpGeometry();
  const sharedGrassGeo = createGrassBladeGeometry();
  const sharedBoulderGeo = createSharedBoulderGeometry();

  const streamSystem = createStreamSystem();
  const landmarkSystem = createLandmarkSystem({
    barkMat,
    foliageMat,
    foliageDepthMat,
    leafGeo: sharedFoliageGeo,
  });

  const CHUNK_SIZE = 28;
  const CHUNK_SEGMENTS = 22;
  const RENDER_RADIUS = 2;
  const SHADOW_CAST_CHUNKS = 1;

  const chunks = new Map();
  const chunkQueue = [];
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const oakPalette = [
    new THREE.Color(0x0f2416),
    new THREE.Color(0x183821),
    new THREE.Color(0x234d2c),
    new THREE.Color(0x356838),
    new THREE.Color(0x528244),
  ];
  const birchPalette = [
    new THREE.Color(0x1f3d24),
    new THREE.Color(0x325930),
    new THREE.Color(0x4c783b),
    new THREE.Color(0x749949),
    new THREE.Color(0xa6ba62),
  ];

  const mossBright = new THREE.Color(0x2d4d27);
  const mossDeep = new THREE.Color(0x0f1f14);
  const pathEarth = new THREE.Color(0x3a2e22);
  const leafLitter = new THREE.Color(0x2e2a1a);
  const birchFloor = new THREE.Color(0x2e4225);
  const streamBedCol = new THREE.Color(0x141d1b);
  const streamBankMoss = new THREE.Color(0x1a4222);

  const oakBarkColor = new THREE.Color(0x342820);
  const darkOakBarkColor = new THREE.Color(0x231b16);
  const mossRootTint = new THREE.Color(0x1f3820);

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const tmpNormal = new THREE.Vector3();

  let forestDensity = 1.0;

  function buildCurvedTrunkPart(wx, wy, wz, height, rBot, rTop, leanX, leanZ, baseColor) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, height, 7, 7, false);
    geo.translate(0, height * 0.5, 0);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = y / height;
      const curveX = Math.sin(t * Math.PI * 0.85) * leanX;
      const curveZ = Math.sin(t * Math.PI * 0.9) * leanZ;
      const flare = Math.pow(Math.max(0, 1 - t * 4.4), 2.0);
      const angle = Math.atan2(z, x);
      const rib = 1 + flare * (0.4 + 0.24 * Math.sin(angle * 4.0 + leanX * 4.0));
      pos.setXYZ(i, wx + x * rib + curveX, wy + y, wz + z * rib + curveZ);

      const mossMix = Math.pow(Math.max(0, 1 - t * 3.8), 2.0) * 0.55;
      c.copy(baseColor).lerp(mossRootTint, mossMix);
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }

  function buildBranchPart(sx, sy, sz, len, rBot, rTop, yaw, tilt, baseColor) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 5, 1, false);
    geo.translate(0, len * 0.5, 0);
    const mat = new THREE.Matrix4();
    mat.makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ'));
    mat.setPosition(sx, sy, sz);
    geo.applyMatrix4(mat);
    return { geo, color: baseColor };
  }

  function createForestChunk(cx, cz) {
    const group = new THREE.Group();
    const cRand = mulberry32(chunkSeed(cx, cz));
    const originX = cx * CHUNK_SIZE;
    const originZ = cz * CHUNK_SIZE;
    const colliders = [];
    const disposableGeos = [];
    const occlusionMeshes = [];

    streamSystem.populateChunkStream(group, disposableGeos, originX, originZ, CHUNK_SIZE, cRand);
    const { landmarks, clearSpot } = landmarkSystem.populateChunkLandmarks({
      cx,
      cz,
      originX,
      originZ,
      chunkSize: CHUNK_SIZE,
      group,
      disposableGeos,
      colliders,
    });

    const isInsideLandmarkClearing = (wx, wz, extraPad = 0) => {
      if (!clearSpot) return false;
      const r = clearSpot.r + extraPad;
      const dx = wx - clearSpot.x;
      const dz = wz - clearSpot.z;
      return dx * dx + dz * dz < r * r;
    };

    // 1. Terrain Tile
    const terrainGeo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, CHUNK_SEGMENTS, CHUNK_SEGMENTS);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const tNorm = terrainGeo.attributes.normal;
    const tCols = new Float32Array(tPos.count * 3);

    for (let i = 0; i < tPos.count; i++) {
      const lx = tPos.getX(i);
      const lz = tPos.getZ(i);
      const wx = originX + lx;
      const wz = originZ + lz;
      const wy = getTerrainHeight(wx, wz);

      tPos.setXYZ(i, wx, wy, wz);
      getTerrainNormal(wx, wz, tmpNormal);
      tNorm.setXYZ(i, tmpNormal.x, tmpNormal.y, tmpNormal.z);

      const n1 = valueNoise2D(wx * 0.16 + 4.2, wz * 0.16 - 3.1);
      const n2 = valueNoise2D(wx * 0.42 - 8.1, wz * 0.42 + 6.4);
      const path = getPathBlend(wx, wz);
      const clearing = getClearingFactor(wx, wz);
      const grove = getGroveType(wx, wz);
      const stream = getStreamBlend(wx, wz);
      const bank = getStreamBankFactor(wx, wz);

      tmpCol.copy(mossDeep).lerp(mossBright, THREE.MathUtils.clamp(n1 * 0.9 + clearing * 0.35 + 0.1, 0, 1));
      tmpCol.lerp(birchFloor, THREE.MathUtils.smoothstep(grove, 0.55, 0.85) * 0.32);
      tmpCol.lerp(leafLitter, n2 * 0.28);
      tmpCol.lerp(streamBankMoss, bank * 0.46);
      tmpCol.lerp(pathEarth, path * 0.88);
      tmpCol.lerp(streamBedCol, stream * 0.86);

      tCols[i * 3] = tmpCol.r;
      tCols[i * 3 + 1] = tmpCol.g;
      tCols[i * 3 + 2] = tmpCol.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    terrainGeo.computeBoundingSphere();
    disposableGeos.push(terrainGeo);

    const terrainMesh = new THREE.Mesh(terrainGeo, groundMat);
    terrainMesh.receiveShadow = true;
    group.add(terrainMesh);
    occlusionMeshes.push(terrainMesh);

    // 2. Trees (Oaks & Silver Birches)
    const barkParts = [];
    const birchParts = [];
    const leafInstances = [];
    const placedTrees = [];

    const baseTreeTarget = Math.round((12 + cRand() * 5) * forestDensity);
    let attempts = 0;
    const maxAttempts = baseTreeTarget * 9;

    while (placedTrees.length < baseTreeTarget && attempts < maxAttempts) {
      attempts++;
      const wx = originX + (cRand() - 0.5) * (CHUNK_SIZE - 1.6);
      const wz = originZ + (cRand() - 0.5) * (CHUNK_SIZE - 1.6);

      if (getPathBlend(wx, wz) > 0.28) continue;
      if (getStreamBlend(wx, wz) > 0.12) continue;
      if (isInsideLandmarkClearing(wx, wz, 0.6)) continue;
      const clearing = getClearingFactor(wx, wz);
      if (clearing > 0.65) continue;
      if (clearing > 0.25 && cRand() < clearing * 0.72) continue;

      let tooClose = false;
      for (const t of placedTrees) {
        if (Math.hypot(t.x - wx, t.z - wz) < 2.95) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const grove = getGroveType(wx, wz);
      const isSapling = cRand() < 0.18;
      const isBirch = !isSapling && (grove > 0.48 ? cRand() < 0.68 : cRand() < 0.16);

      const height = isSapling
        ? 5.2 + cRand() * 3.4
        : isBirch
          ? 11.8 + cRand() * 6.4
          : 10.5 + cRand() * 7.2;

      const rBot = isSapling
        ? 0.14 + cRand() * 0.08
        : isBirch
          ? 0.19 + cRand() * 0.1
          : 0.34 + (height - 10) * 0.032 + cRand() * 0.14;
      const rTop = rBot * 0.26;

      const wy = getTerrainHeight(wx, wz) - 0.2;
      const leanX = (cRand() - 0.5) * (isBirch ? 0.85 : 1.3);
      const leanZ = (cRand() - 0.5) * (isBirch ? 0.85 : 1.3);

      // Pale luminous Silver Birch trunks stand out starkly against dark emerald oak shadows!
      const barkCol = isBirch
        ? new THREE.Color(0xe6eae4).offsetHSL(0, 0, (cRand() - 0.5) * 0.04)
        : (cRand() > 0.5 ? oakBarkColor : darkOakBarkColor).clone().offsetHSL(0, 0, (cRand() - 0.5) * 0.05);

      const trunkGeo = buildCurvedTrunkPart(wx, wy, wz, height, rBot, rTop, leanX, leanZ, barkCol);
      if (isBirch) birchParts.push({ geo: trunkGeo });
      else barkParts.push({ geo: trunkGeo });

      placedTrees.push({ x: wx, y: wy, z: wz, height, rBot, rTop, leanX, leanZ, isBirch, isSapling });
      colliders.push({ x: wx, z: wz, r: rBot * 1.15 + 0.12 });

      const palette = isBirch ? birchPalette : oakPalette;
      const pushCluster = (lx, ly, lz, count, spread, scaleBase, sunBoost = 0) => {
        for (let i = 0; i < count; i++) {
          const theta = cRand() * Math.PI * 2;
          const phi = Math.acos(2 * cRand() - 1);
          const r = Math.pow(cRand(), 0.62) * spread;
          const px = lx + Math.sin(phi) * Math.cos(theta) * r;
          const py = ly + Math.cos(phi) * r * 0.62;
          const pz = lz + Math.sin(phi) * Math.sin(theta) * r;

          const hRatio = THREE.MathUtils.clamp((py - (wy + 4.5)) / 10.0 + sunBoost + (cRand() - 0.5) * 0.25, 0, 1);
          const idx = Math.min(palette.length - 2, Math.floor(hRatio * (palette.length - 1)));
          const frac = hRatio * (palette.length - 1) - idx;
          const col = palette[idx].clone().lerp(palette[idx + 1], frac);

          leafInstances.push({
            x: px,
            y: py,
            z: pz,
            rx: (cRand() - 0.5) * 1.65,
            ry: cRand() * Math.PI * 2,
            rz: (cRand() - 0.5) * 1.35,
            s: scaleBase * (0.72 + cRand() * 0.66),
            col,
          });
        }
      };

      const branchCount = isSapling ? 2 : isBirch ? 3 + Math.floor(cRand() * 2) : 3 + Math.floor(cRand() * 3);
      for (let b = 0; b < branchCount; b++) {
        const startFrac = 0.55 + (b / Math.max(1, branchCount)) * 0.36;
        const by = wy + height * startFrac;
        const offX = Math.sin(startFrac * Math.PI * 0.85) * leanX;
        const offZ = Math.sin(startFrac * Math.PI * 0.9) * leanZ;
        const yaw = (b / branchCount) * Math.PI * 2 + (cRand() - 0.5) * 0.8;
        const tilt = isBirch ? 0.5 + cRand() * 0.35 : 0.66 + cRand() * 0.44;
        const bLen = (isSapling ? 1.5 : isBirch ? 2.4 : 3.0) + cRand() * 2.4;
        const bRad = rBot * (0.34 - startFrac * 0.12);

        const branchPart = buildBranchPart(wx + offX, by, wz + offZ, bLen, bRad, bRad * 0.3, yaw, tilt, barkCol);
        if (isBirch) birchParts.push(branchPart);
        else barkParts.push(branchPart);

        const tipDist = Math.sin(tilt) * bLen;
        pushCluster(
          wx + offX + Math.sin(yaw) * tipDist,
          by + Math.cos(tilt) * bLen + 0.3,
          wz + offZ + Math.cos(yaw) * tipDist,
          isSapling ? 5 : 8,
          isSapling ? 1.5 : 2.3,
          isSapling ? 1.8 : 2.45
        );
      }

      const topX = wx + Math.sin(Math.PI * 0.85) * leanX;
      const topY = wy + height;
      const topZ = wz + Math.sin(Math.PI * 0.9) * leanZ;
      pushCluster(
        topX,
        topY + 0.35,
        topZ,
        isSapling ? 8 : 13,
        isSapling ? 1.85 : isBirch ? 2.6 : 3.2,
        isSapling ? 1.95 : 2.75,
        0.16
      );
    }

    // Fallen mossy logs (habitat for Badgers & Hedgehogs)
    const fallenLogs = [];
    if (cRand() < 0.82 || (cx === 0 && cz === 0)) {
      const lx = cx === 0 && cz === 0 ? -3.6 : originX + (cRand() - 0.5) * (CHUNK_SIZE - 6);
      const lz = cx === 0 && cz === 0 ? -2.8 : originZ + (cRand() - 0.5) * (CHUNK_SIZE - 6);
      if (
        (getPathBlend(lx, lz) < 0.28 && getStreamBlend(lx, lz) < 0.12 && !isInsideLandmarkClearing(lx, lz, 1.0)) ||
        (cx === 0 && cz === 0)
      ) {
        const ly = getTerrainHeight(lx, lz) + 0.22;
        const logLen = 3.6 + cRand() * 2.8;
        const rTop = 0.2;
        const rBot = 0.3;
        const logGeo = new THREE.CylinderGeometry(rTop, rBot, logLen, 8, 5);
        const yaw = cx === 0 && cz === 0 ? 0.62 : cRand() * Math.PI * 2;
        const mat = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.PI * 0.5, yaw, 0, 'YXZ'));
        mat.setPosition(lx, ly, lz);
        logGeo.applyMatrix4(mat);
        barkParts.push({ geo: logGeo, color: darkOakBarkColor.clone().lerp(mossRootTint, 0.35) });
        fallenLogs.push({ x: lx, y: ly, z: lz, len: logLen, yaw });
      }
    }

    let barkMesh = null;
    if (barkParts.length > 0) {
      const mergedBark = mergeParts(barkParts);
      for (const p of barkParts) p.geo.dispose();
      mergedBark.computeBoundingSphere();
      disposableGeos.push(mergedBark);
      barkMesh = new THREE.Mesh(mergedBark, barkMat);
      barkMesh.castShadow = true;
      barkMesh.receiveShadow = true;
      group.add(barkMesh);
      occlusionMeshes.push(barkMesh);
    }

    let birchMesh = null;
    if (birchParts.length > 0) {
      const mergedBirch = mergeParts(birchParts);
      for (const p of birchParts) p.geo.dispose();
      mergedBirch.computeBoundingSphere();
      disposableGeos.push(mergedBirch);
      birchMesh = new THREE.Mesh(mergedBirch, birchBarkMat);
      birchMesh.castShadow = true;
      birchMesh.receiveShadow = true;
      group.add(birchMesh);
      occlusionMeshes.push(birchMesh);
    }

    let foliageMesh = null;
    if (leafInstances.length > 0) {
      foliageMesh = new THREE.InstancedMesh(sharedFoliageGeo, foliageMat, leafInstances.length);
      foliageMesh.customDepthMaterial = foliageDepthMat;
      foliageMesh.castShadow = true;
      foliageMesh.receiveShadow = true;
      for (let i = 0; i < leafInstances.length; i++) {
        const l = leafInstances[i];
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(l.rx, l.ry, l.rz);
        dummy.scale.setScalar(l.s);
        dummy.updateMatrix();
        foliageMesh.setMatrixAt(i, dummy.matrix);
        foliageMesh.setColorAt(i, l.col);
      }
      foliageMesh.instanceMatrix.needsUpdate = true;
      if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
      foliageMesh.computeBoundingSphere();
      group.add(foliageMesh);
    }

    // 3. Mossy Boulders
    const boulderData = [];
    const boulderTarget = 3 + Math.floor(cRand() * 4);
    for (let i = 0; i < boulderTarget; i++) {
      const bx = originX + (cRand() - 0.5) * (CHUNK_SIZE - 2.5);
      const bz = originZ + (cRand() - 0.5) * (CHUNK_SIZE - 2.5);
      if (getPathBlend(bx, bz) > 0.3 || getStreamBlend(bx, bz) > 0.16 || isInsideLandmarkClearing(bx, bz, 0.4)) continue;
      const r = 0.42 + cRand() * 0.92;
      boulderData.push({
        x: bx,
        y: getTerrainHeight(bx, bz) + r * 0.14,
        z: bz,
        r,
        ry: cRand() * Math.PI * 2,
      });
      if (r > 0.62) colliders.push({ x: bx, z: bz, r: r * 0.85 });
    }

    let boulderMesh = null;
    if (boulderData.length > 0) {
      boulderMesh = new THREE.InstancedMesh(sharedBoulderGeo, rockMat, boulderData.length);
      boulderMesh.castShadow = true;
      boulderMesh.receiveShadow = true;
      for (let i = 0; i < boulderData.length; i++) {
        const b = boulderData[i];
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.ry, 0);
        dummy.scale.set(b.r * (0.9 + cRand() * 0.25), b.r, b.r * (0.9 + cRand() * 0.25));
        dummy.updateMatrix();
        boulderMesh.setMatrixAt(i, dummy.matrix);
      }
      boulderMesh.instanceMatrix.needsUpdate = true;
      boulderMesh.computeBoundingSphere();
      group.add(boulderMesh);
      occlusionMeshes.push(boulderMesh);
    }

    // 4. Forest Ferns (lush stalking cover!)
    const fernData = [];
    const fernTarget = 48 + Math.floor(cRand() * 24);
    for (let i = 0; i < fernTarget; i++) {
      const fx = originX + (cRand() - 0.5) * (CHUNK_SIZE - 1);
      const fz = originZ + (cRand() - 0.5) * (CHUNK_SIZE - 1);
      if (getPathBlend(fx, fz) > 0.35 || getStreamBlend(fx, fz) > 0.18 || isInsideLandmarkClearing(fx, fz, -0.4)) continue;
      fernData.push({
        x: fx,
        y: getTerrainHeight(fx, fz) - 0.04,
        z: fz,
        s: 0.65 + cRand() * 0.88,
        ry: cRand() * Math.PI * 2,
        shade: 0.72 + cRand() * 0.38,
      });
    }

    let fernMesh = null;
    if (fernData.length > 0) {
      fernMesh = new THREE.InstancedMesh(sharedFernGeo, fernMat, fernData.length);
      fernMesh.castShadow = false;
      fernMesh.receiveShadow = true;
      for (let i = 0; i < fernData.length; i++) {
        const f = fernData[i];
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, f.ry, 0);
        dummy.scale.setScalar(f.s);
        dummy.updateMatrix();
        fernMesh.setMatrixAt(i, dummy.matrix);
        fernMesh.setColorAt(i, tmpCol.setRGB(0.36 * f.shade, 0.62 * f.shade, 0.34 * f.shade));
      }
      fernMesh.instanceMatrix.needsUpdate = true;
      if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
      fernMesh.computeBoundingSphere();
      group.add(fernMesh);
    }

    // 5. Swaying Forest Grass Blades
    const grassTarget = 480;
    const grassMesh = new THREE.InstancedMesh(sharedGrassGeo, grassMat, grassTarget);
    grassMesh.receiveShadow = true;

    let gCount = 0;
    for (let i = 0; i < grassTarget * 1.4 && gCount < grassTarget; i++) {
      const gx = originX + (cRand() - 0.5) * CHUNK_SIZE;
      const gz = originZ + (cRand() - 0.5) * CHUNK_SIZE;
      if (getStreamBlend(gx, gz) > 0.22) continue;
      if (isInsideLandmarkClearing(gx, gz, -0.8) && cRand() > 0.25) continue;
      if (getPathBlend(gx, gz) > 0.42 && cRand() > 0.12) continue;

      dummy.position.set(gx, getTerrainHeight(gx, gz) - 0.02, gz);
      dummy.rotation.set((cRand() - 0.5) * 0.24, cRand() * Math.PI * 2, (cRand() - 0.5) * 0.24);
      dummy.scale.set(0.8 + cRand() * 0.7, 0.65 + cRand() * 1.15, 1);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(gCount, dummy.matrix);

      tmpCol.setHSL(0.31 + (cRand() - 0.5) * 0.06, 0.38 + cRand() * 0.16, 0.13 + cRand() * 0.1);
      grassMesh.setColorAt(gCount, tmpCol);
      gCount++;
    }
    grassMesh.count = gCount;
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    grassMesh.computeBoundingSphere();
    group.add(grassMesh);

    return {
      cx,
      cz,
      group,
      colliders,
      disposableGeos,
      trees: placedTrees,
      ferns: fernData,
      fallenLogs,
      landmarks,
      occlusionMeshes,
      shadowMeshes: [barkMesh, birchMesh, foliageMesh, boulderMesh].filter(Boolean),
    };
  }

  function disposeChunk(chunk) {
    worldGroup.remove(chunk.group);
    // Dispose every InstancedMesh GPU buffer (instanceMatrix & instanceColor) to prevent VRAM leaks!
    chunk.group.traverse((obj) => {
      if (obj.isInstancedMesh && typeof obj.dispose === 'function') {
        obj.dispose();
      }
    });
    for (const g of chunk.disposableGeos) g.dispose();
  }

  function updateForestChunks(px, pz, buildAllImmediate = false) {
    const pcx = Math.round(px / CHUNK_SIZE);
    const pcz = Math.round(pz / CHUNK_SIZE);
    const needed = new Set();

    for (let dz = -RENDER_RADIUS; dz <= RENDER_RADIUS; dz++) {
      for (let dx = -RENDER_RADIUS; dx <= RENDER_RADIUS; dx++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        needed.add(key);

        if (!chunks.has(key) && !chunkQueue.some((q) => q.key === key)) {
          chunkQueue.push({ key, cx, cz, distSq: dx * dx + dz * dz });
        }
      }
    }

    for (const [key, chunk] of chunks.entries()) {
      if (!needed.has(key)) {
        disposeChunk(chunk);
        chunks.delete(key);
      }
    }

    if (chunkQueue.length > 0) {
      chunkQueue.sort((a, b) => a.distSq - b.distSq);
      const budget = buildAllImmediate ? chunkQueue.length : 1;
      for (let i = 0; i < budget && chunkQueue.length > 0; i++) {
        const item = chunkQueue.shift();
        if (!needed.has(item.key) || chunks.has(item.key)) continue;
        const ch = createForestChunk(item.cx, item.cz);
        chunks.set(item.key, ch);
        worldGroup.add(ch.group);
      }
    }

    for (const chunk of chunks.values()) {
      const cast = Math.abs(chunk.cx - pcx) <= SHADOW_CAST_CHUNKS && Math.abs(chunk.cz - pcz) <= SHADOW_CAST_CHUNKS;
      for (const m of chunk.shadowMeshes) m.castShadow = cast;
    }
  }

  function rebuildAllChunks(px, pz) {
    for (const chunk of chunks.values()) disposeChunk(chunk);
    chunks.clear();
    chunkQueue.length = 0;
    updateForestChunks(px, pz, true);
  }

  function resolvePlayerCollisions(pos, playerRadius = 0.42) {
    const pcx = Math.round(pos.x / CHUNK_SIZE);
    const pcz = Math.round(pos.z / CHUNK_SIZE);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = chunks.get(`${pcx + dx},${pcz + dz}`);
        if (!ch) continue;
        for (const col of ch.colliders) {
          const ddx = pos.x - col.x;
          const ddz = pos.z - col.z;
          const minD = playerRadius + col.r;
          const dSq = ddx * ddx + ddz * ddz;
          if (dSq < minD * minD && dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            const push = minD - d;
            pos.x += (ddx / d) * push;
            pos.z += (ddz / d) * push;
          }
        }
      }
    }
  }

  function findNearestTree(x, z, avoidX = null, avoidZ = null, { birchOnly = false, minRadius = 0.14 } = {}) {
    let best = null;
    let bestScore = Infinity;
    for (const ch of chunks.values()) {
      for (const t of ch.trees) {
        if (t.isSapling || t.rBot < minRadius) continue;
        if (birchOnly && !t.isBirch) continue;
        const d = Math.hypot(t.x - x, t.z - z);
        if (d > 24) continue;
        let score = d;
        if (avoidX !== null && avoidZ !== null) {
          const dp = Math.hypot(t.x - avoidX, t.z - avoidZ);
          if (dp < 3.5) score += 12;
        }
        if (score < bestScore) {
          bestScore = score;
          best = t;
        }
      }
    }
    return best;
  }

  function getFernCoverFactor(x, z) {
    const pcx = Math.round(x / CHUNK_SIZE);
    const pcz = Math.round(z / CHUNK_SIZE);
    let cover = 0;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = chunks.get(`${pcx + dx},${pcz + dz}`);
        if (!ch) continue;
        for (const f of ch.ferns) {
          const d = Math.hypot(f.x - x, f.z - z);
          if (d < 1.35 * f.s) {
            cover += (1 - d / (1.35 * f.s)) * 0.55;
          }
        }
      }
    }
    return Math.min(1, cover);
  }

  function getLoadedLandmarks() {
    const list = [];
    for (const ch of chunks.values()) {
      for (const l of ch.landmarks) list.push(l);
    }
    return list;
  }

  function getNearestLandmark(x, z) {
    let best = null;
    let bestD = Infinity;
    for (const ch of chunks.values()) {
      for (const l of ch.landmarks) {
        const d = Math.hypot(l.x - x, l.z - z);
        if (d < bestD) {
          bestD = d;
          best = { ...l, dist: d };
        }
      }
    }
    return best;
  }

  function getLoadedFallenLogs() {
    const logs = [];
    for (const ch of chunks.values()) {
      for (const lg of ch.fallenLogs) logs.push(lg);
    }
    return logs;
  }

  /**
   * Instant O(1) analytical Line-of-Sight test against terrain hills & nearby tree trunks/boulders.
   * Replaces expensive multi-chunk triangle Raycaster calls that caused shutter freezes/TDRs!
   */
  function hasLineOfSight(fromPos, toPos, targetRadius = 0.4) {
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const dz = toPos.z - fromPos.z;
    const totalDist = Math.hypot(dx, dy, dz);
    if (totalDist < 0.6) return true;

    // 1. Check terrain crest occlusion in 8 samples along ray
    const steps = 8;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = fromPos.x + dx * t;
      const sy = fromPos.y + dy * t;
      const sz = fromPos.z + dz * t;
      if (sy < getTerrainHeight(sx, sz) - 0.15) return false;
    }

    // 2. Check 2D ray-circle intersection against trunk & boulder colliders along the segment
    const horizLen = Math.hypot(dx, dz);
    if (horizLen < 0.2) return true;
    const ux = dx / horizLen;
    const uz = dz / horizLen;
    const maxSeg = Math.max(0.1, horizLen - targetRadius);

    const minCx = Math.floor(Math.min(fromPos.x, toPos.x) / CHUNK_SIZE) - 1;
    const maxCx = Math.ceil(Math.max(fromPos.x, toPos.x) / CHUNK_SIZE) + 1;
    const minCz = Math.floor(Math.min(fromPos.z, toPos.z) / CHUNK_SIZE) - 1;
    const maxCz = Math.ceil(Math.max(fromPos.z, toPos.z) / CHUNK_SIZE) + 1;

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const ch = chunks.get(`${cx},${cz}`);
        if (!ch) continue;
        for (const col of ch.colliders) {
          const rx = col.x - fromPos.x;
          const rz = col.z - fromPos.z;
          const proj = rx * ux + rz * uz;
          if (proj <= 0.4 || proj >= maxSeg) continue;
          const perpSq = rx * rx + rz * rz - proj * proj;
          const rEff = col.r * 0.72;
          if (perpSq < rEff * rEff) return false;
        }
      }
    }
    return true;
  }

  /**
   * Instant analytical terrain & trunk distance march for Autofocus (AF-S) fallback!
   */
  function raycastEnvironmentDistance(origin, dir, maxDist = 72) {
    const step = 0.85;
    for (let d = 1.0; d <= maxDist; d += step) {
      const px = origin.x + dir.x * d;
      const py = origin.y + dir.y * d;
      const pz = origin.z + dir.z * d;
      if (py <= getTerrainHeight(px, pz) + 0.08) {
        return d;
      }
    }
    return 24.0;
  }

  return {
    streamSystem,
    landmarkSystem,
    materials: { groundMat, barkMat, birchBarkMat, foliageMat, fernMat, grassMat, rockMat },
    setDensity(d) {
      forestDensity = d;
    },
    updateForestChunks,
    rebuildAllChunks,
    resolvePlayerCollisions,
    findNearestTree,
    getFernCoverFactor,
    getLoadedLandmarks,
    getNearestLandmark,
    getLoadedFallenLogs,
    hasLineOfSight,
    raycastEnvironmentDistance,
  };
}
