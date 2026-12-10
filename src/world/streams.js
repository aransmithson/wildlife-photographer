import * as THREE from 'three';
import {
  getStreamCenterZ,
  getStreamSignedDist,
  getStreamWaterY,
  getPathBlend,
  getTerrainHeight,
} from './terrain.js';

// ---------------------------------------------------------------------------
// Shimmering Animated Woodland Stream Water, Mossy River Cobbles & Stepping Stones
// ---------------------------------------------------------------------------
export function createStreamSystem() {
  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.5) },
    uSunColor: { value: new THREE.Color(0xfff4d6) },
    uSkyColor: { value: new THREE.Color(0x9ecbe4) },
    uNightMix: { value: 0.0 },
    uFogColor: { value: new THREE.Color(0x88a484) },
    uFogDensity: { value: 0.018 },
    uRainIntensity: { value: 0.0 },
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vStreamUv;

      void main() {
        vStreamUv = uv;
        vec3 pos = position;
        // Subtle live water surface undulation
        float w = sin(pos.x * 1.45 - uTime * 2.8 + pos.z * 0.9) * 0.018
                + cos(pos.x * 2.6 - uTime * 3.7 - pos.z * 1.8) * 0.011;
        pos.y += w * sin(uv.y * 3.14159);
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform float uNightMix;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uRainIntensity;

      varying vec3 vWorldPos;
      varying vec2 vStreamUv;

      void main() {
        // Cross-stream distance from bank (0 at banks, 1 at center)
        float bankT = sin(clamp(vStreamUv.y, 0.0, 1.0) * 3.14159265);
        float edgeAlpha = smoothstep(0.0, 0.24, bankT);

        // Dual-layer scrolling downstream ripple normals
        vec2 p1 = vWorldPos.xz * vec2(0.85, 1.35) + vec2(-uTime * 1.35, sin(vWorldPos.x * 0.25) * 0.4);
        vec2 p2 = vWorldPos.xz * vec2(1.9, 2.4) + vec2(-uTime * 2.15, uTime * 0.35);

        float r1 = sin(p1.x * 3.1 + sin(p1.y * 2.4)) * cos(p1.y * 2.8);
        float r2 = sin(p2.x * 4.3 - p2.y * 3.2) * 0.5 + cos(p2.x * 2.7 + p2.y * 5.1) * 0.5;
        float rainRipple = sin(length(fract(vWorldPos.xz * 1.4) - 0.5) * 28.0 - uTime * 11.0) * uRainIntensity * 0.22;

        vec3 N = normalize(vec3((r1 * 0.14 + r2 * 0.09 + rainRipple), 1.0, (r1 * 0.11 - r2 * 0.10 + rainRipple)));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        float spec = pow(max(dot(N, H), 0.0), 96.0) * (1.75 - uNightMix * 0.15);
        float glint = pow(max(dot(N, H), 0.0), 22.0) * 0.34;

        // Mirror-dark obsidian-emerald creek tint for dramatic chiaroscuro reflections
        vec3 deepDay = vec3(0.03, 0.09, 0.09);
        vec3 shallowDay = vec3(0.07, 0.17, 0.15);
        vec3 deepNight = vec3(0.02, 0.05, 0.10);
        vec3 shallowNight = vec3(0.05, 0.11, 0.17);

        vec3 waterBase = mix(
          mix(shallowDay, deepDay, smoothstep(0.15, 0.85, bankT)),
          mix(shallowNight, deepNight, smoothstep(0.15, 0.85, bankT)),
          uNightMix
        );

        // Subtle frothy ripple streaks along fast mid-current & shallow stone edges
        float foamWave = smoothstep(0.58, 0.92, r1 * 0.5 + r2 * 0.5 + 0.25);
        float foam = foamWave * (0.14 + (1.0 - bankT) * 0.22) * (1.0 - uNightMix * 0.45);

        vec3 col = mix(waterBase, uSkyColor * 0.92, clamp(0.18 + fresnel * 0.68, 0.0, 0.88));
        col += uSunColor * (spec * 1.35 + glint);
        col += vec3(0.86, 0.93, 0.90) * foam;

        // Exponential-squared woodland fog matching scene.fog
        float camDist = length(vWorldPos - cameraPosition);
        float fogFactor = clamp(exp(-pow(camDist * uFogDensity, 2.0)), 0.0, 1.0);
        col = mix(uFogColor, col, fogFactor);

        float alpha = edgeAlpha * clamp(0.62 + fresnel * 0.32 + foam * 0.4 + spec * 0.35, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const cobbleMat = new THREE.MeshStandardMaterial({
    color: 0x333c39,
    roughness: 0.28,
    metalness: 0.08,
  });

  const stepStoneMat = new THREE.MeshStandardMaterial({
    color: 0x454d47,
    roughness: 0.42,
    metalness: 0.05,
  });

  const reedMat = new THREE.MeshStandardMaterial({
    color: 0x264422,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  /**
   * Checks if any procedural woodland stream intersects this chunk and builds:
   * - Curved animated water ribbon hugging the carved streambed
   * - Smooth wet river cobbles & reeds along both banks
   * - Stepping stones across natural creek fords (skipped where a Stone Footbridge spans!)
   * Returns { hasStream, bridgeCrossing } where bridgeCrossing is { x, z, waterY, angle } if the main trail crosses the stream here.
   */
  function populateChunkStream(chunkGroup, disposableGeos, originX, originZ, chunkSize, cRand) {
    const half = chunkSize * 0.5;
    const approxBand = Math.round((originZ + 20) / 128);

    // Find which stream band (if any) passes through this chunk
    let activeBand = null;
    for (let b = approxBand - 1; b <= approxBand + 1; b++) {
      let minDist = Infinity;
      for (let s = 0; s <= 4; s++) {
        const sx = originX - half + (s / 4) * chunkSize;
        const cz = getStreamCenterZ(sx, b);
        const dz = Math.abs(cz - originZ);
        if (dz < minDist) minDist = dz;
      }
      if (minDist < half + 4.5) {
        activeBand = b;
        break;
      }
    }

    if (activeBand === null) {
      return { hasStream: false, bridgeCrossing: null };
    }

    // 1. Build smooth curved stream water ribbon across chunk X span
    const segsX = 18;
    const segsW = 6;
    const halfWidth = 2.65;
    const verts = [];
    const uvs = [];
    const indices = [];

    let trailFord = null;
    let bestPathOnStream = 0.42;

    for (let ix = 0; ix <= segsX; ix++) {
      const fx = ix / segsX;
      const wx = originX - half + fx * chunkSize;
      const cz = getStreamCenterZ(wx, activeBand);
      const czNext = getStreamCenterZ(wx + 0.5, activeBand);
      const slopeZ = (czNext - cz) / 0.5;
      // Normal perpendicular to stream direction in XZ
      const tLen = Math.hypot(1, slopeZ) || 1;
      const nx = -slopeZ / tLen;
      const nz = 1 / tLen;
      const wy = getStreamWaterY(wx, cz);

      // Detect trail-over-stream crossing so natural mossy stepping stones guide players across
      if (wx >= originX - half + 3.5 && wx <= originX + half - 3.5 && Math.abs(cz - originZ) < half - 3.0) {
        const pb = getPathBlend(wx, cz);
        if (pb > bestPathOnStream) {
          bestPathOnStream = pb;
          trailFord = { x: wx, z: cz, waterY: wy };
        }
      }

      for (let iw = 0; iw <= segsW; iw++) {
        const fw = iw / segsW;
        const off = (fw - 0.5) * 2 * halfWidth;
        const px = wx + nx * off;
        const pz = cz + nz * off;
        verts.push(px, wy, pz);
        uvs.push(wx * 0.14, fw);
      }
    }

    const rowStride = segsW + 1;
    for (let ix = 0; ix < segsX; ix++) {
      for (let iw = 0; iw < segsW; iw++) {
        const a = ix * rowStride + iw;
        const b = a + 1;
        const c = a + rowStride + 1;
        const d = a + rowStride;
        indices.push(a, c, b, a, d, c);
      }
    }

    const waterGeo = new THREE.BufferGeometry();
    waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    waterGeo.setIndex(indices);
    waterGeo.computeVertexNormals();
    disposableGeos.push(waterGeo);

    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.renderOrder = 2;
    chunkGroup.add(waterMesh);

    // 2. Smooth wet river cobbles & shoreline boulders along both banks
    const cobbleGeo = new THREE.DodecahedronGeometry(0.32, 1);
    disposableGeos.push(cobbleGeo);
    const cobbleCount = 26;
    const cobbleMesh = new THREE.InstancedMesh(cobbleGeo, cobbleMat, cobbleCount);
    const dummy = new THREE.Object3D();
    let ci = 0;
    for (let i = 0; i < cobbleCount; i++) {
      const rx = originX + (cRand() - 0.5) * (chunkSize - 2.0);
      const cz = getStreamCenterZ(rx, activeBand);
      if (Math.abs(cz - originZ) > half) continue;
      const side = cRand() > 0.5 ? 1 : -1;
      const rz = cz + side * (1.35 + cRand() * 1.45);
      const ry = getTerrainHeight(rx, rz);
      const s = 0.55 + cRand() * 1.15;
      dummy.position.set(rx, ry + 0.04 * s, rz);
      dummy.rotation.set(cRand() * 0.4, cRand() * Math.PI * 2, cRand() * 0.4);
      dummy.scale.set(s * 1.25, s * 0.55, s * 1.05);
      dummy.updateMatrix();
      cobbleMesh.setMatrixAt(ci++, dummy.matrix);
    }
    cobbleMesh.count = ci;
    cobbleMesh.castShadow = true;
    cobbleMesh.receiveShadow = true;
    cobbleMesh.instanceMatrix.needsUpdate = true;
    chunkGroup.add(cobbleMesh);

    // 3. Bank-edge water reeds / sedge tufts
    const reedGeo = new THREE.ConeGeometry(0.032, 0.92, 4);
    reedGeo.translate(0, 0.46, 0);
    disposableGeos.push(reedGeo);
    const reedTotal = 42;
    const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedTotal);
    let ri = 0;
    for (let cluster = 0; cluster < 14; cluster++) {
      const rx = originX + (cRand() - 0.5) * (chunkSize - 2.5);
      const cz = getStreamCenterZ(rx, activeBand);
      if (Math.abs(cz - originZ) > half) continue;
      const side = cRand() > 0.5 ? 1 : -1;
      const baseZ = cz + side * (1.75 + cRand() * 0.9);
      for (let b = 0; b < 3 && ri < reedTotal; b++) {
        const bx = rx + (cRand() - 0.5) * 0.35;
        const bz = baseZ + (cRand() - 0.5) * 0.35;
        dummy.position.set(bx, getTerrainHeight(bx, bz) - 0.05, bz);
        dummy.rotation.set((cRand() - 0.5) * 0.25, cRand() * Math.PI * 2, (cRand() - 0.5) * 0.25);
        dummy.scale.set(0.8 + cRand() * 0.5, 0.72 + cRand() * 0.65, 0.8 + cRand() * 0.5);
        dummy.updateMatrix();
        reedMesh.setMatrixAt(ri++, dummy.matrix);
      }
    }
    reedMesh.count = ri;
    reedMesh.instanceMatrix.needsUpdate = true;
    chunkGroup.add(reedMesh);

    // 4. Natural flat-topped mossy stepping stones across trail crossings & quiet creek fords
    const fordSpot =
      trailFord ||
      (cRand() < 0.52
        ? (() => {
            const fx = originX + (cRand() - 0.5) * (chunkSize * 0.5);
            const fz = getStreamCenterZ(fx, activeBand);
            return Math.abs(fz - originZ) < half - 3.2 ? { x: fx, z: fz, waterY: getStreamWaterY(fx, fz) } : null;
          })()
        : null);

    if (fordSpot) {
      const stepGeo = new THREE.CylinderGeometry(0.48, 0.56, 0.44, 7);
      disposableGeos.push(stepGeo);
      for (let s = -2; s <= 2; s++) {
        const sx = fordSpot.x + (cRand() - 0.5) * 0.34;
        const sz = fordSpot.z + s * 0.82;
        const stone = new THREE.Mesh(stepGeo, stepStoneMat);
        stone.position.set(sx, fordSpot.waterY - 0.14, sz);
        stone.rotation.y = cRand() * Math.PI * 2;
        stone.scale.set(0.88 + cRand() * 0.35, 1.0, 0.8 + cRand() * 0.3);
        stone.castShadow = true;
        stone.receiveShadow = true;
        chunkGroup.add(stone);
      }
    }

    return { hasStream: true };
  }

  function updateUniforms(elapsed, sunDir, sunColor, skyColor, nightMix, fogColor, fogDensity, rainIntensity) {
    waterUniforms.uTime.value = elapsed;
    waterUniforms.uSunDir.value.copy(sunDir);
    waterUniforms.uSunColor.value.copy(sunColor);
    waterUniforms.uSkyColor.value.copy(skyColor);
    waterUniforms.uNightMix.value = nightMix;
    waterUniforms.uFogColor.value.copy(fogColor);
    waterUniforms.uFogDensity.value = fogDensity;
    waterUniforms.uRainIntensity.value = rainIntensity;
  }

  return {
    populateChunkStream,
    updateUniforms,
    getDistanceToNearestStream(x, z) {
      return getStreamSignedDist(x, z).dist;
    },
  };
}
