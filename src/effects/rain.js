import * as THREE from 'three';
import { mulberry32 } from '../world/terrain.js';

// ---------------------------------------------------------------------------
// Passing Woodland Rain & Post-Rain Mushroom Bloom System
// Organic weather cycle: clear -> gathering -> raining -> clearing -> bloom!
// Zero GPU draw cost while dry; glistening wet sheen + fresh mushroom bloom!
// ---------------------------------------------------------------------------
export function createRainWeatherSystem(scene, getTerrainHeight, callbacks = {}) {
  const { onShowerStart, onBloomStart } = callbacks;

  const group = new THREE.Group();
  scene.add(group);

  // 1. GPU-Wrapped Falling Rain Streaks (1,600 drops in a 34m x 16m x 34m player volume)
  const DROP_COUNT = 1600;
  const SPAN_XZ = 34.0;
  const SPAN_Y = 16.0;
  const rand = mulberry32(8429);

  const positions = new Float32Array(DROP_COUNT * 2 * 3);
  const seeds = new Float32Array(DROP_COUNT * 2 * 3); // (speed, streakLen, isTail)

  for (let i = 0; i < DROP_COUNT; i++) {
    const ox = (rand() - 0.5) * SPAN_XZ;
    const oy = rand() * SPAN_Y;
    const oz = (rand() - 0.5) * SPAN_XZ;
    const speed = 11.5 + rand() * 4.2;
    const streakLen = 0.42 + rand() * 0.34;

    const i0 = i * 6;
    positions[i0] = ox;
    positions[i0 + 1] = oy;
    positions[i0 + 2] = oz;
    positions[i0 + 3] = ox;
    positions[i0 + 4] = oy;
    positions[i0 + 5] = oz;

    seeds[i0] = speed;
    seeds[i0 + 1] = streakLen;
    seeds[i0 + 2] = 0.0; // bottom tip
    seeds[i0 + 3] = speed;
    seeds[i0 + 4] = streakLen;
    seeds[i0 + 5] = 1.0; // top tail
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  rainGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const rainUniforms = {
    uTime: { value: 0 },
    uPlayerPos: { value: new THREE.Vector3() },
    uRainIntensity: { value: 0 },
    uWindStrength: { value: 1.0 },
    uColor: { value: new THREE.Color(0xdce8ee) },
  };

  const rainMat = new THREE.ShaderMaterial({
    uniforms: rainUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uPlayerPos;
      uniform float uWindStrength;
      varying float vAlpha;

      void main() {
        float speed = aSeed.x;
        float streakLen = aSeed.y;
        float isTail = aSeed.z;

        float halfXZ = ${SPAN_XZ * 0.5};
        float spanY = ${SPAN_Y.toFixed(1)};

        // Fall downward + slant gently with live woodland wind
        float fallY = position.y - uTime * speed;
        float windDriftX = position.x + uTime * (0.85 * uWindStrength);
        float windDriftZ = position.z + uTime * (0.45 * uWindStrength);

        vec3 rel;
        rel.x = mod(windDriftX - uPlayerPos.x + halfXZ, ${SPAN_XZ.toFixed(1)}) - halfXZ;
        rel.z = mod(windDriftZ - uPlayerPos.z + halfXZ, ${SPAN_XZ.toFixed(1)}) - halfXZ;
        rel.y = mod(fallY - (uPlayerPos.y - 3.0), spanY) - 3.0;

        vec3 wp = vec3(uPlayerPos.x + rel.x, uPlayerPos.y + rel.y, uPlayerPos.z + rel.z);

        // Stretch streak along velocity vector (tail trails behind & up)
        wp.y += isTail * streakLen;
        wp.x -= isTail * streakLen * 0.085 * uWindStrength;
        wp.z -= isTail * streakLen * 0.045 * uWindStrength;

        // Soft fade near edges, very close to lens, and top/bottom of volume
        float horizDist = length(rel.xz);
        float edgeFade = smoothstep(0.9, 2.6, horizDist) * (1.0 - smoothstep(11.0, 16.5, horizDist));
        float vertFade = smoothstep(-2.8, -0.5, rel.y) * (1.0 - smoothstep(9.5, 12.8, rel.y));
        vAlpha = edgeFade * vertFade * mix(0.68, 0.16, isTail);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uRainIntensity;
      uniform vec3 uColor;
      varying float vAlpha;

      void main() {
        float a = vAlpha * uRainIntensity * 0.56;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  group.add(rainLines);

  // 2. Pooled Ground Splash Ripples on Mossy Forest Floor (42 soft expanding rings)
  const SPLASH_COUNT = 42;
  const splashGeo = new THREE.RingGeometry(0.045, 0.072, 14);
  splashGeo.rotateX(-Math.PI / 2);
  const splashes = [];
  for (let i = 0; i < SPLASH_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdcebf2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(splashGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    splashes.push({
      mesh,
      mat,
      age: 99,
      life: 0.42,
    });
  }

  // 3. Organic Weather State Machine
  const weather = {
    autoWeather: true,
    phase: 'clear', // 'clear' | 'gathering' | 'raining' | 'clearing' | 'bloom'
    timer: 58 + Math.random() * 34, // First gentle passing shower after ~1 to 1.5 min
    phaseDuration: 75,
    rainIntensity: 0, // 0..1 active falling rain
    cloudCover: 0, // 0..1 soft overcast cloudiness & mist
    wetness: 0, // 0..1 glistening wet forest floor & bark (lingers after rain!)
    bloomActive: false,
    bloomRemaining: 0,
  };

  let splashSpawnCursor = 0;
  let splashAccum = 0;

  function startShowerNow() {
    if (weather.phase === 'raining' || weather.phase === 'gathering') return;
    weather.phase = 'gathering';
    weather.phaseDuration = 9.0;
    weather.timer = weather.phaseDuration;
    weather.bloomActive = false;
    weather.bloomRemaining = 0;
    if (onShowerStart) onShowerStart();
  }

  function update(dt, elapsed, playerPos, windStrength, nightMix, isPlaying) {
    if (isPlaying) {
      weather.timer -= dt;

      if (weather.phase === 'clear') {
        weather.rainIntensity = Math.max(0, weather.rainIntensity - dt * 0.25);
        weather.cloudCover = Math.max(0, weather.cloudCover - dt * 0.14);
        weather.wetness = Math.max(0, weather.wetness - dt * 0.035);
        if (weather.autoWeather && weather.timer <= 0) {
          startShowerNow();
        }
      } else if (weather.phase === 'gathering') {
        const p = 1 - Math.max(0, weather.timer) / weather.phaseDuration;
        weather.cloudCover = THREE.MathUtils.smoothstep(p, 0, 1);
        weather.rainIntensity = THREE.MathUtils.smoothstep(p, 0.55, 1) * 0.42;
        weather.wetness = Math.min(1, weather.wetness + weather.rainIntensity * dt * 0.12);
        if (weather.timer <= 0) {
          weather.phase = 'raining';
          weather.phaseDuration = 34 + Math.random() * 14;
          weather.timer = weather.phaseDuration;
        }
      } else if (weather.phase === 'raining') {
        const p = 1 - Math.max(0, weather.timer) / weather.phaseDuration;
        const swell = 0.82 + 0.18 * Math.sin(p * Math.PI * 2.4 + 0.4);
        weather.cloudCover = Math.min(1, weather.cloudCover + dt * 0.3);
        weather.rainIntensity = THREE.MathUtils.lerp(weather.rainIntensity, swell, Math.min(1, dt * 1.4));
        weather.wetness = Math.min(1, weather.wetness + dt * 0.12);
        if (weather.timer <= 0) {
          weather.phase = 'clearing';
          weather.phaseDuration = 10.0;
          weather.timer = weather.phaseDuration;
        }
      } else if (weather.phase === 'clearing') {
        const p = 1 - Math.max(0, weather.timer) / weather.phaseDuration;
        weather.rainIntensity = (1 - THREE.MathUtils.smoothstep(p, 0, 0.82)) * 0.85;
        weather.cloudCover = 1 - THREE.MathUtils.smoothstep(p, 0.18, 1.0);
        if (weather.timer <= 0) {
          weather.rainIntensity = 0;
          weather.cloudCover = 0;
          weather.phase = 'bloom';
          weather.phaseDuration = 60.0;
          weather.timer = weather.phaseDuration;
          weather.bloomActive = true;
          weather.bloomRemaining = 60.0;
          if (onBloomStart) onBloomStart();
        }
      } else if (weather.phase === 'bloom') {
        weather.rainIntensity = 0;
        weather.cloudCover = Math.max(0, weather.cloudCover - dt * 0.2);
        // Forest floor dries slowly in the warm returning sun over ~35 seconds
        weather.wetness = Math.max(0, weather.wetness - dt * 0.028);
        weather.bloomRemaining = Math.max(0, weather.timer);
        if (weather.timer <= 0) {
          weather.bloomActive = false;
          weather.bloomRemaining = 0;
          weather.phase = 'clear';
          weather.phaseDuration = 105 + Math.random() * 55;
          weather.timer = weather.phaseDuration;
        }
      }
    }

    // Update GPU falling rain streaks
    const activeRain = weather.rainIntensity > 0.008;
    rainLines.visible = activeRain;
    if (activeRain) {
      rainUniforms.uTime.value = elapsed;
      rainUniforms.uPlayerPos.value.copy(playerPos);
      rainUniforms.uRainIntensity.value = weather.rainIntensity;
      rainUniforms.uWindStrength.value = windStrength;
      rainUniforms.uColor.value.set(nightMix > 0.5 ? 0xb4cde8 : 0xe4eff4);

      // Spawn soft ground splash ripples around the player
      splashAccum += dt * weather.rainIntensity * 44;
      while (splashAccum >= 1) {
        splashAccum -= 1;
        const sp = splashes[splashSpawnCursor];
        splashSpawnCursor = (splashSpawnCursor + 1) % SPLASH_COUNT;
        const ang = Math.random() * Math.PI * 2;
        const dist = 1.6 + Math.random() * 11.5;
        const sx = playerPos.x + Math.cos(ang) * dist;
        const sz = playerPos.z + Math.sin(ang) * dist;
        const sy = getTerrainHeight(sx, sz) + 0.035;
        sp.mesh.position.set(sx, sy, sz);
        sp.mesh.scale.setScalar(0.35);
        sp.mesh.visible = true;
        sp.age = 0;
        sp.life = 0.34 + Math.random() * 0.22;
      }
    }

    // Animate active splash rings
    for (const sp of splashes) {
      if (!sp.mesh.visible) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.mesh.visible = false;
        sp.mat.opacity = 0;
      } else {
        const t = sp.age / sp.life;
        sp.mesh.scale.setScalar(0.35 + t * 2.1);
        sp.mat.opacity = (1 - t) * (1 - t) * 0.42 * Math.max(0.25, weather.rainIntensity);
      }
    }
  }

  return {
    state: weather,
    triggerShower: startShowerNow,
    setAutoWeather(enabled) {
      weather.autoWeather = Boolean(enabled);
    },
    resetClear() {
      weather.phase = 'clear';
      weather.timer = 65 + Math.random() * 35;
      weather.rainIntensity = 0;
      weather.cloudCover = 0;
      weather.wetness = 0;
      weather.bloomActive = false;
      weather.bloomRemaining = 0;
      rainLines.visible = false;
      for (const sp of splashes) {
        sp.mesh.visible = false;
        sp.mat.opacity = 0;
      }
    },
    update,
  };
}
