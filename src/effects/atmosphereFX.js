import * as THREE from 'three';
import { mulberry32, getTerrainHeight } from '../world/terrain.js';

// ---------------------------------------------------------------------------
// Moody Chiaroscuro / Ethereal Woodland Atmosphere FX:
//  1. Volumetric Angled God-Rays (canopy-filtered shafts tracking sun/moon)
//  2. Drifting Low-Lying Valley & Forest Floor Mist Ribbons
//  3. Luminous Sunbeam Pollen Motes & Bioluminescent Nocturnal Wisps
// ---------------------------------------------------------------------------
export function createChiaroscuroAtmosphere(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // =========================================================================
  // 1. VOLUMETRIC GOD-RAYS (26 translucent additive canopy light shafts)
  // =========================================================================
  const rayUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffd896) },
    uIntensity: { value: 0.92 },
  };

  const rayMat = new THREE.ShaderMaterial({
    uniforms: rayUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        vDist = length(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vDist;

      void main() {
        // Soft cylinder edge Fresnel fade so shafts never show hard geometry silhouettes
        float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
        float edgeSoft = pow(ndv, 1.85);

        // Vertical fade: intense near canopy break, softly dissolves onto forest floor
        float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.22, vUv.y);

        // Organic dappled canopy shimmer drifting through the shaft
        float dapple = 0.62 + 0.38 * sin(vUv.x * 18.84 + uTime * 0.48) * cos(vUv.y * 7.0 - uTime * 0.35);

        // Fade near camera and far distance
        float distFade = smoothstep(2.8, 9.5, vDist) * (1.0 - smoothstep(32.0, 56.0, vDist));

        float alpha = edgeSoft * vFade * dapple * distFade * uIntensity * 0.24;
        if (alpha < 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const RAY_COUNT = 26;
  const RAY_SPAN = 64;
  const rayRand = mulberry32(41907);
  const rayGeo = new THREE.CylinderGeometry(0.65, 3.3, 24, 12, 1, true);
  const rays = [];

  for (let i = 0; i < RAY_COUNT; i++) {
    const mesh = new THREE.Mesh(rayGeo, rayMat);
    const ox = (rayRand() - 0.5) * RAY_SPAN;
    const oz = (rayRand() - 0.5) * RAY_SPAN;
    const scaleW = 0.72 + rayRand() * 0.92;
    mesh.scale.set(scaleW, 1.0, scaleW);
    mesh.frustumCulled = false;
    group.add(mesh);
    rays.push({ mesh, ox, oz, phase: rayRand() * Math.PI * 2 });
  }

  // =========================================================================
  // 2. DRIFTING LOW-LYING GROUND MIST (34 layered soft ethereal fog cards)
  // =========================================================================
  const mistUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x88b4a0) },
    uOpacity: { value: 0.28 },
  };

  const mistMat = new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDist = length(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vDist;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 c = vUv - 0.5;
        float radial = smoothstep(0.5, 0.08, length(c));
        float wisp = noise(vUv * 4.2 + vec2(uTime * 0.055, -uTime * 0.032)) * 0.65
                   + noise(vUv * 8.5 - vec2(uTime * 0.04, uTime * 0.06)) * 0.35;
        float distFade = smoothstep(3.0, 10.5, vDist) * (1.0 - smoothstep(28.0, 52.0, vDist));
        float alpha = radial * smoothstep(0.28, 0.85, wisp) * distFade * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const MIST_COUNT = 34;
  const MIST_SPAN = 64;
  const mistRand = mulberry32(99173);
  const mistGeo = new THREE.PlaneGeometry(13, 13);
  mistGeo.rotateX(-Math.PI / 2);
  const mistCards = [];

  for (let i = 0; i < MIST_COUNT; i++) {
    const mesh = new THREE.Mesh(mistGeo, mistMat);
    const ox = (mistRand() - 0.5) * MIST_SPAN;
    const oz = (mistRand() - 0.5) * MIST_SPAN;
    const yOff = 0.25 + mistRand() * 1.65;
    const s = 0.8 + mistRand() * 1.15;
    mesh.scale.set(s, 1, s);
    mesh.rotation.y = mistRand() * Math.PI * 2;
    mesh.frustumCulled = false;
    group.add(mesh);
    mistCards.push({ mesh, ox, oz, yOff, speed: 0.35 + mistRand() * 0.45 });
  }

  // =========================================================================
  // 3. LUMINOUS SUNBEAM DUST MOTES (Golden air pollen drifting through shafts)
  // =========================================================================
  const MOTE_COUNT = 260;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const motePhase = new Float32Array(MOTE_COUNT);
  const moteSize = new Float32Array(MOTE_COUNT);
  const moteRand = mulberry32(31415);

  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3] = (moteRand() - 0.5) * 36;
    motePos[i * 3 + 1] = 0.4 + moteRand() * 8.5;
    motePos[i * 3 + 2] = (moteRand() - 0.5) * 36;
    motePhase[i] = moteRand() * Math.PI * 2;
    moteSize[i] = 8 + moteRand() * 14;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(motePhase, 1));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(moteSize, 1));

  const moteUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffe6a6) },
    uOpacity: { value: 0.72 },
    uPlayerPos: { value: new THREE.Vector3() },
  };

  const motes = new THREE.Points(
    moteGeo,
    new THREE.ShaderMaterial({
      uniforms: moteUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform vec3 uPlayerPos;
        varying float vTwinkle;
        varying float vFade;
        void main() {
          vec3 drift = vec3(
            sin(uTime * 0.28 + aPhase) * 0.85,
            sin(uTime * 0.22 + aPhase * 1.6) * 0.5,
            cos(uTime * 0.25 + aPhase * 1.3) * 0.85
          );
          vec2 rel = mod(position.xz + drift.xz - uPlayerPos.xz + 18.0, 36.0) - 18.0;
          vec3 wp = vec3(uPlayerPos.x + rel.x, uPlayerPos.y - 1.5 + position.y + drift.y, uPlayerPos.z + rel.y);
          vTwinkle = 0.38 + 0.62 * sin(uTime * 1.45 + aPhase * 3.1);
          vFade = smoothstep(17.5, 9.5, length(rel));
          vec4 mv = viewMatrix * vec4(wp, 1.0);
          gl_PointSize = aSize * (10.0 / max(-mv.z, 1.0));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vTwinkle;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.3);
          gl_FragColor = vec4(uColor, glow * vTwinkle * vFade * uOpacity);
        }
      `,
    })
  );
  motes.frustumCulled = false;
  group.add(motes);

  const upAxis = new THREE.Vector3(0, 1, 0);
  const shaftQuat = new THREE.Quaternion();
  const cDayRay = new THREE.Color(0xffdfa0);
  const cGoldRay = new THREE.Color(0xffb45c);
  const cMoonRay = new THREE.Color(0x98c6ff);
  const cDayMist = new THREE.Color(0x5f8f7a);
  const cGoldMist = new THREE.Color(0x9e7d5a);
  const cNightMist = new THREE.Color(0x3a6486);
  const cTmp = new THREE.Color();

  function wrapCoord(val, center, span) {
    const half = span * 0.5;
    let rel = ((val - center + half) % span + span) % span - half;
    return center + rel;
  }

  function update(elapsed, playerPos, sunDirVec, { nightMix, warmT, cloudCover, wetness }) {
    rayUniforms.uTime.value = elapsed;
    mistUniforms.uTime.value = elapsed;
    moteUniforms.uTime.value = elapsed;
    moteUniforms.uPlayerPos.value.copy(playerPos);

    // Align volumetric light shafts straight along the active sun / moon vector!
    shaftQuat.setFromUnitVectors(upAxis, sunDirVec);

    const rayCol = cTmp.copy(cDayRay).lerp(cGoldRay, warmT).lerp(cMoonRay, nightMix);
    rayUniforms.uColor.value.copy(rayCol);
    // Strong dramatic god-rays at Dawn, Dusk, Midday breaks & luminous Moonlit Night (dimmed slightly by heavy rain clouds)
    const twilightDip = 1.0 - Math.sin(nightMix * Math.PI) * 0.25;
    rayUniforms.uIntensity.value = THREE.MathUtils.lerp(1.08, 0.96, nightMix) * twilightDip * (1 - cloudCover * 0.55);

    for (const r of rays) {
      const wx = wrapCoord(r.ox, playerPos.x, RAY_SPAN);
      const wz = wrapCoord(r.oz, playerPos.z, RAY_SPAN);
      const gy = getTerrainHeight(wx, wz);
      r.mesh.position.set(wx + sunDirVec.x * 8.5, gy + 9.2, wz + sunDirVec.z * 8.5);
      r.mesh.quaternion.copy(shaftQuat);
    }

    // Ethereal valley mist intensifies at Dawn, Dusk, Moonlit Night & post-rain wetness
    mistUniforms.uColor.value.copy(cDayMist).lerp(cGoldMist, warmT * 0.7).lerp(cNightMist, nightMix);
    mistUniforms.uOpacity.value =
      (0.2 + warmT * 0.14 + nightMix * 0.12 + wetness * 0.18 + cloudCover * 0.08);

    for (const m of mistCards) {
      const wx = wrapCoord(m.ox + elapsed * m.speed * 0.45, playerPos.x, MIST_SPAN);
      const wz = wrapCoord(m.oz + elapsed * m.speed * 0.25, playerPos.z, MIST_SPAN);
      const gy = getTerrainHeight(wx, wz);
      m.mesh.position.set(wx, gy + m.yOff, wz);
    }

    // Dust motes glow gold by day, shift to cool moon-silver at night
    moteUniforms.uColor.value.copy(rayCol);
    moteUniforms.uOpacity.value = (0.72 - cloudCover * 0.35) * THREE.MathUtils.lerp(1.0, 0.55, nightMix);
  }

  return { update };
}
