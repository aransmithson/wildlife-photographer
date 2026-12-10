import * as THREE from 'three';
import {
  mulberry32,
  getWorldSeed,
  getTerrainHeight,
  getPathBlend,
  getStreamBlend,
} from './terrain.js';

// ---------------------------------------------------------------------------
// Procedural Woodland Landmarks (Ruins, Hollow Grandfather Oak, Standing Stones, Camp Hearth)
// Also exposes perch/roost spots for Tawny Owls, Red Foxes, and Hedgehogs!
// ---------------------------------------------------------------------------
export function createLandmarkSystem({ barkMat, foliageMat, foliageDepthMat, leafGeo }) {
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x6f756b,
    roughness: 0.9,
    metalness: 0.02,
  });
  const agedStoneMat = new THREE.MeshStandardMaterial({
    color: 0x5c6359,
    roughness: 0.94,
    metalness: 0.02,
  });
  const mossCapMat = new THREE.MeshStandardMaterial({
    color: 0x4b7433,
    roughness: 0.95,
    metalness: 0.0,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x6b4d33,
    roughness: 0.88,
    metalness: 0.02,
  });
  const darkHollowMat = new THREE.MeshStandardMaterial({
    color: 0x16120e,
    roughness: 0.98,
    metalness: 0.0,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x402216,
    emissive: 0xff5e1a,
    emissiveIntensity: 1.15,
    roughness: 0.85,
  });

  function macroHash(mx, mz) {
    let h = (getWorldSeed() ^ 0x517cc1b7) >>> 0;
    h = Math.imul(h ^ (mx * 73856093), 19349663) >>> 0;
    h = Math.imul(h ^ (mz * 83492791), 2654435761) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function addColliderLocal(colliders, originX, originZ, yaw, lx, lz, r) {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const wx = originX + lx * cosY + lz * sinY;
    const wz = originZ - lx * sinY + lz * cosY;
    colliders.push({ x: wx, z: wz, r });
  }

  function buildWoodlandRuins(group, disposableGeos, lx, lz, cRand, colliders) {
    const ly = getTerrainHeight(lx, lz) - 0.06;
    const ruinGroup = new THREE.Group();
    const yaw = cRand() * Math.PI * 2;
    ruinGroup.position.set(lx, ly, lz);
    ruinGroup.rotation.y = yaw;

    const variant = Math.floor(cRand() * 3);
    const blockGeo = new THREE.BoxGeometry(0.72, 0.44, 0.56);
    const slabGeo = new THREE.BoxGeometry(0.95, 0.14, 0.82);
    const rubbleGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const mossBlobGeo = new THREE.SphereGeometry(0.36, 7, 5);
    disposableGeos.push(blockGeo, slabGeo, rubbleGeo, mossBlobGeo);

    let perchY = ly + 3.0;

    const flagCount = 6 + Math.floor(cRand() * 4);
    for (let i = 0; i < flagCount; i++) {
      const fx = (cRand() - 0.5) * 4.8;
      const fz = (cRand() - 0.5) * 4.8;
      const slab = new THREE.Mesh(slabGeo, i % 3 === 0 ? agedStoneMat : stoneMat);
      slab.position.set(fx, 0.02 + cRand() * 0.04, fz);
      slab.rotation.set((cRand() - 0.5) * 0.08, cRand() * Math.PI, (cRand() - 0.5) * 0.08);
      slab.scale.set(0.75 + cRand() * 0.65, 1.0, 0.7 + cRand() * 0.6);
      slab.receiveShadow = true;
      ruinGroup.add(slab);
    }

    if (variant === 0) {
      const pierGeo = new THREE.BoxGeometry(0.74, 2.65, 0.74);
      const plinthGeo = new THREE.BoxGeometry(0.96, 0.34, 0.96);
      const voussoirGeo = new THREE.BoxGeometry(0.56, 0.44, 0.68);
      disposableGeos.push(pierGeo, plinthGeo, voussoirGeo);

      const halfSpan = 1.55;
      for (const side of [-1, 1]) {
        const plinth = new THREE.Mesh(plinthGeo, agedStoneMat);
        plinth.position.set(side * halfSpan, 0.16, 0);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        ruinGroup.add(plinth);

        const pier = new THREE.Mesh(pierGeo, stoneMat);
        pier.position.set(side * halfSpan, 1.48, 0);
        pier.rotation.z = side * (0.015 + cRand() * 0.025);
        pier.castShadow = true;
        pier.receiveShadow = true;
        ruinGroup.add(pier);

        addColliderLocal(colliders, lx, lz, yaw, side * halfSpan, 0, 0.56);
      }

      const archSteps = 7;
      for (let i = 0; i < archSteps; i++) {
        const a = Math.PI - (i / (archSteps - 1)) * Math.PI;
        const ax = Math.cos(a) * halfSpan;
        const ay = 2.68 + Math.sin(a) * 1.18;
        const vBlock = new THREE.Mesh(voussoirGeo, i % 2 === 0 ? stoneMat : agedStoneMat);
        vBlock.position.set(ax, ay, 0);
        vBlock.rotation.z = a - Math.PI * 0.5;
        vBlock.castShadow = true;
        vBlock.receiveShadow = true;
        ruinGroup.add(vBlock);

        if (i % 2 === 1) {
          const moss = new THREE.Mesh(mossBlobGeo, mossCapMat);
          moss.position.set(ax, ay + 0.22, 0);
          moss.scale.set(1.05, 0.34, 0.95);
          ruinGroup.add(moss);
        }
      }
      perchY = ly + 4.08;
    } else if (variant === 1) {
      const wallColsX = 6;
      for (let col = 0; col < wallColsX; col++) {
        const maxRows = col < 2 ? 5 : col < 4 ? 4 : col === 4 ? 3 : 2;
        const wx = -1.6 + col * 0.72;
        const wz = -1.5;
        for (let row = 0; row < maxRows; row++) {
          if ((col === 2 || col === 3) && row === 2) continue;
          const b = new THREE.Mesh(blockGeo, (col + row) % 2 === 0 ? stoneMat : agedStoneMat);
          b.position.set(wx + (row % 2) * 0.08, 0.22 + row * 0.43, wz);
          b.rotation.y = (cRand() - 0.5) * 0.06;
          b.castShadow = true;
          b.receiveShadow = true;
          ruinGroup.add(b);
        }
        addColliderLocal(colliders, lx, lz, yaw, wx, wz, 0.44);
      }
      const lintelGeo = new THREE.BoxGeometry(1.75, 0.18, 0.46);
      disposableGeos.push(lintelGeo);
      const lintel = new THREE.Mesh(lintelGeo, timberMat);
      lintel.position.set(-1.6 + 2.5 * 0.72, 0.22 + 2.68 * 0.43, -1.5);
      lintel.castShadow = true;
      ruinGroup.add(lintel);
      perchY = ly + 2.4;
    } else {
      const colGeo = new THREE.CylinderGeometry(0.32, 0.37, 1.0, 9);
      const baseGeo = new THREE.BoxGeometry(0.92, 0.28, 0.92);
      disposableGeos.push(colGeo, baseGeo);

      const colCount = 5;
      const radius = 3.1;
      for (let i = 0; i < colCount; i++) {
        const a = (i / colCount) * Math.PI * 1.45 - Math.PI * 0.72;
        const cx = Math.cos(a) * radius;
        const cz = Math.sin(a) * radius;
        const colH = 1.2 + ((i * 37) % 10) * 0.22 + cRand() * 0.4;

        const base = new THREE.Mesh(baseGeo, agedStoneMat);
        base.position.set(cx, 0.14, cz);
        base.rotation.y = a;
        base.castShadow = true;
        base.receiveShadow = true;
        ruinGroup.add(base);

        const shaft = new THREE.Mesh(colGeo, i % 2 === 0 ? stoneMat : agedStoneMat);
        shaft.position.set(cx, 0.28 + colH * 0.5, cz);
        shaft.scale.set(1.0, colH, 1.0);
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        ruinGroup.add(shaft);

        const moss = new THREE.Mesh(mossBlobGeo, mossCapMat);
        moss.position.set(cx, 0.28 + colH + 0.06, cz);
        moss.scale.set(0.95, 0.34, 0.95);
        ruinGroup.add(moss);

        addColliderLocal(colliders, lx, lz, yaw, cx, cz, 0.52);
      }
      perchY = ly + 2.85;
    }

    for (let r = 0; r < 6; r++) {
      const ra = cRand() * Math.PI * 2;
      const rd = 1.2 + cRand() * 2.8;
      const rub = new THREE.Mesh(rubbleGeo, r % 3 === 0 ? mossCapMat : agedStoneMat);
      rub.position.set(Math.cos(ra) * rd, 0.12, Math.sin(ra) * rd);
      rub.rotation.set(cRand(), cRand() * Math.PI, cRand());
      rub.scale.set(0.8 + cRand() * 0.9, 0.55 + cRand() * 0.5, 0.8 + cRand() * 0.8);
      rub.castShadow = true;
      rub.receiveShadow = true;
      ruinGroup.add(rub);
    }

    group.add(ruinGroup);
    return { perch: { x: lx, y: perchY, z: lz } };
  }

  function buildHollowOak(group, disposableGeos, lx, lz, cRand, colliders) {
    const ly = getTerrainHeight(lx, lz) - 0.15;
    const oakGroup = new THREE.Group();
    oakGroup.position.set(lx, ly, lz);

    const trunkGeo = new THREE.CylinderGeometry(0.86, 1.42, 11.5, 11, 5);
    const pos = trunkGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const baseCol = new THREE.Color(0x634d39);
    const mossCol = new THREE.Color(0x4c6e34);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const flute = 1 + Math.sin(ang * 5 + vy * 0.3) * 0.11 * Math.max(0, 1 - (vy + 5.75) / 8);
      pos.setXYZ(i, vx * flute, vy + 5.75, vz * flute);
      const mT = THREE.MathUtils.clamp(1 - (vy + 5.75) / 4.2, 0, 1) * 0.55;
      tmp.copy(baseCol).lerp(mossCol, mT);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    trunkGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    trunkGeo.computeVertexNormals();
    disposableGeos.push(trunkGeo);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    oakGroup.add(trunk);

    const hollowYaw = cRand() * Math.PI * 2;
    const hollowGeo = new THREE.CapsuleGeometry(0.46, 0.85, 6, 10);
    disposableGeos.push(hollowGeo);
    const hollow = new THREE.Mesh(hollowGeo, darkHollowMat);
    hollow.position.set(Math.sin(hollowYaw) * 1.05, 1.05, Math.cos(hollowYaw) * 1.05);
    hollow.scale.set(1.0, 1.15, 0.42);
    hollow.rotation.y = hollowYaw;
    oakGroup.add(hollow);

    const rootGeo = new THREE.CylinderGeometry(0.16, 0.42, 2.8, 7);
    rootGeo.rotateZ(Math.PI / 2);
    const rCols = new Float32Array(rootGeo.attributes.position.count * 3);
    for (let i = 0; i < rootGeo.attributes.position.count; i++) {
      rCols[i * 3] = 0.34;
      rCols[i * 3 + 1] = 0.30;
      rCols[i * 3 + 2] = 0.21;
    }
    rootGeo.setAttribute('color', new THREE.BufferAttribute(rCols, 3));
    disposableGeos.push(rootGeo);
    for (let r = 0; r < 5; r++) {
      const a = hollowYaw + 0.65 + (r / 5) * Math.PI * 2;
      const root = new THREE.Mesh(rootGeo, barkMat);
      root.position.set(Math.cos(a) * 1.55, 0.38, Math.sin(a) * 1.55);
      root.rotation.y = -a;
      root.rotation.z = -0.32;
      root.castShadow = true;
      root.receiveShadow = true;
      oakGroup.add(root);
    }

    // Low sturdy side bough (great owl roost perch!)
    const boughGeo = new THREE.CylinderGeometry(0.11, 0.19, 2.6, 7);
    boughGeo.rotateZ(-Math.PI * 0.42);
    const bCols = new Float32Array(boughGeo.attributes.position.count * 3).fill(0.35);
    boughGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
    disposableGeos.push(boughGeo);
    const bough = new THREE.Mesh(boughGeo, barkMat);
    const bAng = hollowYaw + 0.5;
    bough.position.set(Math.sin(bAng) * 1.85, 3.6, Math.cos(bAng) * 1.85);
    bough.rotation.y = bAng - Math.PI * 0.5;
    bough.castShadow = true;
    oakGroup.add(bough);

    if (leafGeo && foliageMat) {
      const crownCount = 34;
      const crownMesh = new THREE.InstancedMesh(leafGeo, foliageMat, crownCount);
      if (foliageDepthMat) crownMesh.customDepthMaterial = foliageDepthMat;
      const dummy = new THREE.Object3D();
      const leafPalette = [0x4c7a30, 0x628e36, 0x7ba13f, 0x95b84b];
      for (let i = 0; i < crownCount; i++) {
        const a = cRand() * Math.PI * 2;
        const rad = Math.pow(cRand(), 0.55) * 5.2;
        dummy.position.set(Math.cos(a) * rad, 9.8 + (cRand() - 0.35) * 4.2, Math.sin(a) * rad);
        dummy.rotation.set((cRand() - 0.5) * 0.9, cRand() * Math.PI * 2, (cRand() - 0.5) * 0.9);
        dummy.scale.setScalar(2.6 + cRand() * 1.5);
        dummy.updateMatrix();
        crownMesh.setMatrixAt(i, dummy.matrix);
        crownMesh.setColorAt(i, tmp.setHex(leafPalette[Math.floor(cRand() * leafPalette.length)]));
      }
      crownMesh.castShadow = true;
      crownMesh.receiveShadow = true;
      crownMesh.instanceMatrix.needsUpdate = true;
      if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
      oakGroup.add(crownMesh);
    }

    group.add(oakGroup);
    colliders.push({ x: lx, z: lz, r: 1.48 });

    return {
      perch: {
        x: lx + Math.sin(bAng) * 2.35,
        y: ly + 3.92,
        z: lz + Math.cos(bAng) * 2.35,
      },
    };
  }

  function buildFairyRing(group, disposableGeos, lx, lz, cRand, colliders) {
    const stoneCount = 5;
    const radius = 4.2;
    const baseStoneGeo = new THREE.CylinderGeometry(0.28, 0.44, 1.85, 6);
    const capGeo = new THREE.SphereGeometry(0.32, 6, 5);
    disposableGeos.push(baseStoneGeo, capGeo);

    for (let i = 0; i < stoneCount; i++) {
      const a = (i / stoneCount) * Math.PI * 2 + cRand() * 0.28;
      const sx = lx + Math.cos(a) * radius;
      const sz = lz + Math.sin(a) * radius;
      const sy = getTerrainHeight(sx, sz);
      const hScale = 0.8 + cRand() * 0.65;

      const stone = new THREE.Mesh(baseStoneGeo, stoneMat);
      stone.position.set(sx, sy + 0.72 * hScale, sz);
      stone.rotation.set((cRand() - 0.5) * 0.16, a, (cRand() - 0.5) * 0.16);
      stone.scale.set(0.9 + cRand() * 0.35, hScale, 0.65 + cRand() * 0.3);
      stone.castShadow = true;
      stone.receiveShadow = true;
      group.add(stone);

      const moss = new THREE.Mesh(capGeo, mossCapMat);
      moss.position.set(sx, sy + 1.56 * hScale, sz);
      moss.scale.set(1.0, 0.36, 0.8);
      group.add(moss);

      colliders.push({ x: sx, z: sz, r: 0.48 });
    }
    return { perch: null };
  }

  function buildCampHearth(group, disposableGeos, lx, lz, cRand, colliders) {
    const ly = getTerrainHeight(lx, lz);
    const campGroup = new THREE.Group();
    campGroup.position.set(lx, ly, lz);

    const rockGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const emberGeo = new THREE.DodecahedronGeometry(0.36, 1);
    const logGeo = new THREE.CylinderGeometry(0.18, 0.21, 1.9, 8);
    logGeo.rotateZ(Math.PI / 2);
    const stumpGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.54, 8);
    disposableGeos.push(rockGeo, emberGeo, logGeo, stumpGeo);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const stone = new THREE.Mesh(rockGeo, stoneMat);
      stone.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
      stone.scale.set(1.1, 0.72, 0.95);
      stone.castShadow = true;
      stone.receiveShadow = true;
      campGroup.add(stone);
    }

    const embers = new THREE.Mesh(emberGeo, emberMat);
    embers.position.y = 0.09;
    embers.scale.set(1.2, 0.36, 1.2);
    campGroup.add(embers);

    const baseYaw = cRand() * Math.PI * 2;
    for (const side of [-1, 1]) {
      const a = baseYaw + (side === 1 ? 0 : Math.PI * 0.85);
      const bench = new THREE.Mesh(logGeo, timberMat);
      bench.position.set(Math.cos(a) * 2.15, 0.2, Math.sin(a) * 2.15);
      bench.rotation.y = -a + Math.PI * 0.5;
      bench.castShadow = true;
      bench.receiveShadow = true;
      campGroup.add(bench);
      colliders.push({ x: lx + Math.cos(a) * 2.15, z: lz + Math.sin(a) * 2.15, r: 0.45 });
    }

    const stumpA = baseYaw - Math.PI * 0.55;
    const stump = new THREE.Mesh(stumpGeo, timberMat);
    stump.position.set(Math.cos(stumpA) * 1.9, 0.26, Math.sin(stumpA) * 1.9);
    stump.castShadow = true;
    stump.receiveShadow = true;
    campGroup.add(stump);

    group.add(campGroup);
    colliders.push({ x: lx, z: lz, r: 0.82 });
    return { perch: null };
  }

  function populateChunkLandmarks({ cx, cz, originX, originZ, chunkSize, group, disposableGeos, colliders }) {
    const landmarks = [];
    let clearSpot = null;

    if (cx === 0 && cz === 0) {
      return { landmarks, clearSpot };
    }

    const macroX = Math.floor(cx / 2);
    const macroZ = Math.floor(cz / 2);
    const h = macroHash(macroX, macroZ);
    const pickDx = h & 1;
    const pickDz = (h >>> 1) & 1;
    if (cx !== macroX * 2 + pickDx || cz !== macroZ * 2 + pickDz) {
      return { landmarks, clearSpot };
    }

    const lRand = mulberry32(h ^ 0x2c1b3c6d);
    const kinds = ['woodland-ruins', 'hollow-oak', 'fairy-ring', 'woodland-ruins', 'forager-hearth'];
    const kind = kinds[(h >>> 3) % kinds.length];

    let lx = originX;
    let lz = originZ;
    let foundSpot = false;
    for (let attempt = 0; attempt < 18; attempt++) {
      const tx = originX + (lRand() - 0.5) * (chunkSize - 10.0);
      const tz = originZ + (lRand() - 0.5) * (chunkSize - 10.0);
      if (getStreamBlend(tx, tz) > 0.05) continue;
      if (getPathBlend(tx, tz) > 0.22) continue;
      lx = tx;
      lz = tz;
      foundSpot = true;
      break;
    }

    if (!foundSpot) return { landmarks, clearSpot };

    let res = { perch: null };
    if (kind === 'woodland-ruins') {
      res = buildWoodlandRuins(group, disposableGeos, lx, lz, lRand, colliders);
      clearSpot = { x: lx, z: lz, r: 5.4 };
    } else if (kind === 'hollow-oak') {
      res = buildHollowOak(group, disposableGeos, lx, lz, lRand, colliders);
      clearSpot = { x: lx, z: lz, r: 4.8 };
    } else if (kind === 'fairy-ring') {
      res = buildFairyRing(group, disposableGeos, lx, lz, lRand, colliders);
      clearSpot = { x: lx, z: lz, r: 5.6 };
    } else if (kind === 'forager-hearth') {
      res = buildCampHearth(group, disposableGeos, lx, lz, lRand, colliders);
      clearSpot = { x: lx, z: lz, r: 4.5 };
    }

    landmarks.push({
      id: `${getWorldSeed()}:${kind}:${cx},${cz}`,
      kind,
      x: lx,
      z: lz,
      perch: res.perch,
    });

    return { landmarks, clearSpot };
  }

  function updateVisuals(elapsed, nightMix) {
    emberMat.emissiveIntensity = THREE.MathUtils.lerp(0.85, 2.2, nightMix) + Math.sin(elapsed * 6.5) * 0.28;
  }

  return {
    populateChunkLandmarks,
    updateVisuals,
  };
}
