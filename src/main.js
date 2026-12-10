import './style.css';
import * as THREE from 'three';
import { ForestAudio } from './audio.js';
import { mountUI, SVG_ICONS } from './ui.js';
import {
  mulberry32,
  getTerrainHeight,
  getHabitatAt,
  HABITAT_LABELS,
} from './world/terrain.js';
import { createForestWorld } from './world/forest.js';
import { createRainWeatherSystem } from './effects/rain.js';
import { createChiaroscuroAtmosphere } from './effects/atmosphereFX.js';
import { CameraOpticsRenderer } from './effects/cameraOptics.js';
import { CameraSystem } from './camera/cameraSystem.js';
import { evaluatePhotograph } from './camera/photoEvaluator.js';
import {
  SPECIES_CATALOG,
  TIME_WINDOWS,
  getTimeWindowFromPhase,
  formatWoodlandClock,
} from './wildlife/speciesCatalog.js';
import { WildlifeManager } from './wildlife/wildlifeManager.js';
import {
  loadAllPhotos,
  savePhotoRecord,
  deletePhotoRecord,
} from './storage/scrapbookStore.js';

mountUI();
const forestAudio = new ForestAudio();

// ---------------------------------------------------------------------------
// Scene, Camera, Renderer, Optical Post-Processing & PointerLock
// ---------------------------------------------------------------------------
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x88a484, 0.0175);

const STAND_EYE_HEIGHT = 1.72;
const CROUCH_EYE_HEIGHT = 0.96;
const PRONE_EYE_HEIGHT = 0.42;
const BASE_EXPLORE_FOV = 62;

const camera = new THREE.PerspectiveCamera(BASE_EXPLORE_FOV, window.innerWidth / window.innerHeight, 0.1, 240);
camera.position.set(0, getTerrainHeight(0, 4) + STAND_EYE_HEIGHT, 4);
camera.rotation.order = 'YXZ';
scene.add(camera);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const opticsRenderer = new CameraOpticsRenderer(renderer, window.innerWidth, window.innerHeight);
const cameraSystem = new CameraSystem();

// Custom Clamped Pointer-Lock Look Controller:
// - Stores explicit yaw/pitch so returning from Review/Scrapbook NEVER snaps the camera
// - Ignores Windows/Chrome OS cursor-warp movement spikes right after pointer lock acquisition
// - Scales sensitivity smoothly with optical telephoto zoom!
let lookYaw = 0;
let lookPitch = 0;
let isPointerLocked = false;
let lockSettleUntil = 0;
let silentUnlockUntil = 0;
let contextLost = false;

renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
  showToast('WebGL context paused — recovering...');
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  opticsRenderer.resize(window.innerWidth, window.innerHeight);
  showToast('Graphics restored!');
});

document.addEventListener('mousemove', (e) => {
  if (!isPointerLocked || gameState !== 'playing') return;
  // Ignore synthetic cursor-warp mousemove burst right after pointer lock engages
  if (performance.now() < lockSettleUntil) return;

  const dx = e.movementX || 0;
  const dy = e.movementY || 0;
  // Reject huge single-frame OS warp spikes (>180px)
  if (Math.abs(dx) > 180 || Math.abs(dy) > 180) return;

  const zoomSens = cameraSystem.isAiming
    ? THREE.MathUtils.clamp(camera.fov / BASE_EXPLORE_FOV, 0.14, 1.0)
    : 1.0;
  const sens = 0.0021 * zoomSens;

  lookYaw -= THREE.MathUtils.clamp(dx, -75, 75) * sens;
  lookPitch = THREE.MathUtils.clamp(
    lookPitch - THREE.MathUtils.clamp(dy, -75, 75) * sens,
    -1.42,
    1.42
  );
  camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
});

// ---------------------------------------------------------------------------
// Sky Dome, Sun/Moon Lighting, Fireflies & Passing Rain
// ---------------------------------------------------------------------------
const skyUniforms = {
  uSunDir: { value: new THREE.Vector3(0.5, 0.6, -0.5).normalize() },
  uTopColor: { value: new THREE.Color(0x3f78a8) },
  uHorizonColor: { value: new THREE.Color(0xcde2c3) },
  uSunColor: { value: new THREE.Color(0xfff1c4) },
  uNightMix: { value: 0.0 },
  uTime: { value: 0.0 },
};

const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(180, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform float uNightMix;
      uniform float uTime;
      varying vec3 vLocalDir;
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 dir = normalize(vLocalDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.56));
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, mix(10.0, 9.0, uNightMix)) * mix(0.44, 0.58, uNightMix);
        if (uNightMix > 0.01) {
          col += vec3(0.84, 0.92, 1.0) * pow(sunDot, 55.0) * 0.65 * uNightMix;
          col += vec3(0.96, 0.98, 1.0) * smoothstep(0.9968, 0.9984, sunDot) * 1.75 * uNightMix;
          vec3 starGrid = floor(dir * 165.0);
          float r = hash3(starGrid);
          if (r > 0.991 && h > 0.08) {
            float tw = 0.55 + 0.45 * sin(uTime * (2.0 + fract(r * 97.0) * 3.5) + r * 62.8);
            col += vec3(0.9, 0.94, 1.0) * tw * smoothstep(0.08, 0.32, h) * 0.95 * uNightMix;
          }
        } else {
          col += uSunColor * pow(sunDot, 200.0) * 1.4;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
);
scene.add(skyDome);

const sunLight = new THREE.DirectionalLight(0xfff0cc, 3.7);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 4;
sunLight.shadow.camera.far = 96;
sunLight.shadow.camera.left = -28;
sunLight.shadow.camera.right = 28;
sunLight.shadow.camera.top = 28;
sunLight.shadow.camera.bottom = -28;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.032;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(0xaad2ec, 0x3b4e2b, 0.85);
scene.add(hemiLight);

const bounceLight = new THREE.PointLight(0xd9f09e, 1.05, 22, 1.6);
scene.add(bounceLight);

// Subtle moonlight headlamp / fill at night (kept gentle so nocturnal owls look dramatic)
const nightFillLight = new THREE.PointLight(0xbcd8ff, 0.0, 14, 1.6);
scene.add(nightFillLight);

const windUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
};

const world = createForestWorld(scene, windUniforms);
const chiaroscuroFX = createChiaroscuroAtmosphere(scene);
const rainWeather = createRainWeatherSystem(scene, getTerrainHeight, {
  onBloomStart: () => {
    showToast('🌦 Rain cleared—check mossy stream banks for Fire Salamanders!');
  },
});

// Glowing woodland fireflies at Dusk & Moonlit Night
const FIREFLY_COUNT = 220;
const ffPos = new Float32Array(FIREFLY_COUNT * 3);
const ffPhase = new Float32Array(FIREFLY_COUNT);
const ffRand = mulberry32(84729);
for (let i = 0; i < FIREFLY_COUNT; i++) {
  ffPos[i * 3] = (ffRand() - 0.5) * 38;
  ffPos[i * 3 + 1] = 0.3 + ffRand() * 4.5;
  ffPos[i * 3 + 2] = (ffRand() - 0.5) * 38;
  ffPhase[i] = ffRand() * Math.PI * 2;
}
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhase, 1));
const ffUniforms = {
  uTime: { value: 0 },
  uVisibility: { value: 0 },
  uPlayerPos: { value: new THREE.Vector3() },
};
const fireflies = new THREE.Points(
  ffGeo,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: ffUniforms,
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      uniform vec3 uPlayerPos;
      varying float vBlink;
      void main() {
        vec3 w = vec3(sin(uTime * 0.5 + aPhase) * 1.4, sin(uTime * 0.7 + aPhase * 1.4) * 0.4, cos(uTime * 0.45 + aPhase) * 1.4);
        vec2 rel = mod(position.xz + w.xz - uPlayerPos.xz + 19.0, 38.0) - 19.0;
        vec3 wp = vec3(uPlayerPos.x + rel.x, uPlayerPos.y - 1.2 + position.y + w.y, uPlayerPos.z + rel.y);
        vBlink = 0.1 + 0.9 * pow(max(0.0, sin(uTime * 1.4 + aPhase * 3.2)), 3.0);
        vec4 mv = viewMatrix * vec4(wp, 1.0);
        gl_PointSize = 18.0 * (10.0 / max(-mv.z, 0.8));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uVisibility;
      varying float vBlink;
      void main() {
        if (uVisibility <= 0.01) discard;
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float g = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(0.84, 1.0, 0.45, g * vBlink * uVisibility);
      }
    `,
  })
);
fireflies.frustumCulled = false;
scene.add(fireflies);

// ---------------------------------------------------------------------------
// Atmosphere & Day/Night Cycle (420s full 24h cycle + 1..4 Time Presets)
// ---------------------------------------------------------------------------
const DAY_CYCLE_DURATION = 420;
const envState = {
  dayPhase: 0.07, // Start at golden morning Dawn so stags, foxes, kingfishers & songbirds are lively!
  elevation: 24,
  azimuth: 42,
  nightMix: 0,
  windBase: 1.0,
  dayCycleEnabled: true,
};

const sunDirVec = new THREE.Vector3();
const _cWarmSun = new THREE.Color(0xffaa4c);
const _cMidSun = new THREE.Color(0xffecc0);
const _cMoon = new THREE.Color(0x9ec8ff);
const _cDaySun = new THREE.Color();
const _cDayTop = new THREE.Color();
const _cDayHoriz = new THREE.Color();
const _cDayFog = new THREE.Color();
const _cNightTop = new THREE.Color(0x061021);
const _cNightHoriz = new THREE.Color(0x13283f);
const _cNightFog = new THREE.Color(0x0d1d2e);
const _cCloudSky = new THREE.Color(0x1f2d30);
const _cCloudHoriz = new THREE.Color(0x364746);
const _cCloudFog = new THREE.Color(0x273836);
const _cTmp = new THREE.Color();

function updateAtmosphere() {
  const nMix = THREE.MathUtils.clamp(envState.nightMix, 0, 1);
  const elevRad = THREE.MathUtils.degToRad(envState.elevation);
  const azimRad = THREE.MathUtils.degToRad(envState.azimuth);
  sunDirVec
    .set(Math.cos(elevRad) * Math.sin(azimRad), Math.sin(elevRad), Math.cos(elevRad) * Math.cos(azimRad))
    .normalize();

  skyUniforms.uSunDir.value.copy(sunDirVec);
  skyUniforms.uNightMix.value = nMix;

  // Dramatic Chiaroscuro Palette: velvety emerald-teal shadows & piercing amber/moonlight shafts
  const warmT = 1 - THREE.MathUtils.clamp((envState.elevation - 14) / 38, 0, 1);
  _cDaySun.copy(_cMidSun).lerp(_cWarmSun, warmT);
  _cDayTop.set(0x16323d).lerp(_cTmp.set(0x21293c), warmT * 0.8);
  _cDayHoriz.set(0x4f7566).lerp(_cTmp.set(0x996b47), warmT * 0.85);
  _cDayFog.set(0x1e382e).lerp(_cTmp.set(0x3b3024), warmT * 0.72);

  const cloud = rainWeather.state.cloudCover;

  // Piercing directional light vs deep low ambient fill for high-contrast chiaroscuro!
  sunLight.color.copy(_cDaySun).lerp(_cMoon, nMix);
  sunLight.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(4.6, 4.1, warmT), 2.85, nMix) * (1 - cloud * 0.42);

  skyUniforms.uSunColor.value.copy(_cDaySun).lerp(_cMoon, nMix);
  skyUniforms.uTopColor.value.copy(_cDayTop).lerp(_cNightTop, nMix).lerp(_cCloudSky, cloud * 0.58);
  skyUniforms.uHorizonColor.value.copy(_cDayHoriz).lerp(_cNightHoriz, nMix).lerp(_cCloudHoriz, cloud * 0.62);

  scene.fog.color.copy(_cDayFog).lerp(_cNightFog, nMix).lerp(_cCloudFog, cloud * 0.55);
  scene.fog.density = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.0185, 0.0235, warmT), 0.0195, nMix) + cloud * 0.006;

  hemiLight.color.set(0x4c7c7e).lerp(_cTmp.set(0x3b6399), nMix);
  hemiLight.groundColor.set(0x0c1a12).lerp(_cTmp.set(0x0b171d), nMix);
  hemiLight.intensity = THREE.MathUtils.lerp(0.52, 0.68, nMix);

  bounceLight.color.set(0x7ca66c).lerp(_cTmp.set(0x4b7899), nMix);
  bounceLight.intensity = THREE.MathUtils.lerp(0.65, 0.52, nMix) * (1 - cloud * 0.25);
  nightFillLight.intensity = 0.58 * THREE.MathUtils.smoothstep(nMix, 0.35, 0.95);
  ffUniforms.uVisibility.value = THREE.MathUtils.smoothstep(nMix, 0.15, 0.85) + (warmT > 0.65 ? 0.38 : 0.12);
}

function applyDayPhaseToSun() {
  const p = ((envState.dayPhase % 1) + 1) % 1;
  // Day arc: 0.0 -> 0.58, Night arc: 0.58 -> 1.0
  const sunArc = Math.sin(p * Math.PI * 2);
  envState.nightMix = THREE.MathUtils.smoothstep(-sunArc, -0.1, 0.32);
  if (envState.nightMix < 0.5) {
    envState.elevation = THREE.MathUtils.lerp(14, 62, Math.max(0, sunArc));
    envState.azimuth = THREE.MathUtils.lerp(-85, 105, THREE.MathUtils.clamp(p / 0.55, 0, 1));
  } else {
    const moonArc = Math.max(0, -sunArc);
    envState.elevation = THREE.MathUtils.lerp(18, 52, moonArc);
    envState.azimuth = THREE.MathUtils.lerp(-60, 75, THREE.MathUtils.clamp((p - 0.55) / 0.45, 0, 1));
  }
  updateAtmosphere();
}

function setTimePreset(mood) {
  if (mood === 'dawn') envState.dayPhase = 0.06;
  else if (mood === 'midday') envState.dayPhase = 0.26;
  else if (mood === 'dusk') envState.dayPhase = 0.51;
  else if (mood === 'night') envState.dayPhase = 0.76;

  applyDayPhaseToSun();
  const tw = getTimeWindowFromPhase(envState.dayPhase);
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  wildlife.syncScheduleImmediate(camera.position, fwd, tw, rainWeather.state.wetness);

  document.querySelectorAll('.preset-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mood === mood);
  });
  showToast(`${TIME_WINDOWS[tw].icon} Shifted to ${TIME_WINDOWS[tw].label} — active wildlife updated!`);
}

// ---------------------------------------------------------------------------
// Build Initial Forest & Wildlife Manager
// ---------------------------------------------------------------------------
world.updateForestChunks(camera.position.x, camera.position.z, true);
const wildlife = new WildlifeManager(scene, world, (speciesId, dist) => {
  forestAudio.playWildlifeStartle(speciesId, dist);
});
applyDayPhaseToSun();
wildlife.syncScheduleImmediate(
  camera.position,
  new THREE.Vector3(0, 0, -1),
  getTimeWindowFromPhase(envState.dayPhase),
  0
);

// ---------------------------------------------------------------------------
// Game State, Scrapbook Data & UI References
// ---------------------------------------------------------------------------
let gameState = 'title'; // 'title' | 'playing' | 'review' | 'scrapbook' | 'settings' | 'pause'
let hasEnteredWoodland = false;
let hasRaisedCameraOnce = false;
let settingsReturnState = 'title';
let scrapbookReturnState = 'playing';
let savedPhotos = [];
let pendingShot = null;
let activeAlbumFilter = 'all';
let albumSpreadIndex = 0;
let activeLightboxId = null;

const elTitle = document.getElementById('title-screen');
const elHud = document.getElementById('game-hud');
const elViewfinder = document.getElementById('viewfinder-overlay');
const elReviewModal = document.getElementById('review-modal');
const elScrapbookModal = document.getElementById('scrapbook-modal');
const elLightboxModal = document.getElementById('lightbox-modal');
const elSettingsScreen = document.getElementById('settings-screen');
const elPauseModal = document.getElementById('pause-modal');
const elToast = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.add('hidden'), 3200);
}

function getDiscoveredSpeciesMap() {
  const bestBySpecies = new Map();
  for (const p of savedPhotos) {
    if (!p.speciesId) continue;
    const prev = bestBySpecies.get(p.speciesId);
    if (!prev || p.totalScore > prev.totalScore) {
      bestBySpecies.set(p.speciesId, p);
    }
  }
  return bestBySpecies;
}

function updateSpeciesCounterHUD() {
  const bestMap = getDiscoveredSpeciesMap();
  document.getElementById('hud-species-count').textContent = `${bestMap.size} / ${SPECIES_CATALOG.length}`;
  const titlePill = document.getElementById('title-species-pill');
  if (titlePill) titlePill.textContent = `${bestMap.size} / ${SPECIES_CATALOG.length}`;
  document.getElementById('album-count').textContent = String(savedPhotos.length);
  document.getElementById('guide-count').textContent = `${bestMap.size}/${SPECIES_CATALOG.length}`;
}

function updatePauseSummary() {
  const bestMap = getDiscoveredSpeciesMap();
  const tw = TIME_WINDOWS[getTimeWindowFromPhase(envState.dayPhase)];
  const el = document.getElementById('pause-summary');
  if (el) {
    el.textContent = `${tw.label} · ${bestMap.size} / ${SPECIES_CATALOG.length} Species · ${savedPhotos.length} Prints`;
  }
}

function cycleTimeOfDay() {
  const order = ['dawn', 'midday', 'dusk', 'night'];
  const cur = getTimeWindowFromPhase(envState.dayPhase);
  const next = order[(order.indexOf(cur) + 1) % order.length];
  setTimePreset(next);
}

loadAllPhotos().then((list) => {
  savedPhotos = list;
  updateSpeciesCounterHUD();
});

function setGameState(next) {
  const prev = gameState;
  gameState = next;
  elTitle.classList.toggle('hidden', next !== 'title');
  elHud.classList.toggle('hidden', next !== 'playing');
  elReviewModal.classList.toggle('hidden', next !== 'review');
  elScrapbookModal.classList.toggle('hidden', next !== 'scrapbook');
  elSettingsScreen.classList.toggle('hidden', next !== 'settings');
  elPauseModal.classList.toggle('hidden', next !== 'pause');

  if (next === 'pause') {
    updatePauseSummary();
  }
  if (next !== 'playing') {
    keys.clear();
    cameraSystem.isAiming = false;
    cameraSystem.isBracing = false;
    elViewfinder.classList.add('hidden');
    document.getElementById('explore-reticle').classList.remove('hidden');
    document.getElementById('explore-hints').classList.remove('hidden');
    if (document.pointerLockElement) {
      silentUnlockUntil = performance.now() + 400;
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
  } else if (!hasEnteredWoodland || prev === 'title') {
    hasEnteredWoodland = true;
    // Entering woodland from title screen: face forward cleanly along the trail
    lookYaw = 0;
    lookPitch = -0.04;
    camera.position.set(0, getTerrainHeight(0, 4) + STAND_EYE_HEIGHT, 4);
    camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
  } else {
    // Resuming from Review / Scrapbook / Pause / Settings: strictly preserve exact player look direction!
    camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
  }
}

function enterPlaying() {
  forestAudio.ensureRunning();
  setGameState('playing');
  lockSettleUntil = performance.now() + 160;
  try {
    const req = renderer.domElement.requestPointerLock?.();
    if (req && typeof req.catch === 'function') req.catch(() => {});
  } catch {
    // User can click canvas to lock
  }
}

// ---------------------------------------------------------------------------
// Player Movement & Stalking Controls (Stand / Crouch / Prone Crawl)
// ---------------------------------------------------------------------------
const keys = new Set();
let posture = 'stand'; // 'stand' | 'crouch' | 'prone'
let currentEyeHeight = STAND_EYE_HEIGHT;
let verticalVel = 0;
let isGrounded = true;
let bobPhase = 0;

function setAiming(aim) {
  if (gameState !== 'playing') return;
  if (cameraSystem.isAiming === aim) return;
  cameraSystem.isAiming = aim;
  if (aim) {
    // Always default the mouse-wheel ring cleanly back to Zoom on camera raise!
    cameraSystem.setActiveDial('zoom');
    hasRaisedCameraOnce = true;
    document.getElementById('explore-hints').classList.add('is-faded');
  }
  elViewfinder.classList.toggle('hidden', !aim);
  document.getElementById('explore-reticle').classList.toggle('hidden', aim);
  document.getElementById('explore-hints').classList.toggle('hidden', aim);
  forestAudio.playDialTick();

  if (aim && cameraSystem.focusMode === 'AF-S') {
    triggerAutofocus();
  }
}

function triggerAutofocus() {
  const res = wildlife.computeAutofocusTarget(camera);
  cameraSystem.setFocusDistanceDirect(res.distance, true, res.targetName);
  forestAudio.playAutofocusLock(Boolean(res.lockedAnimal));
}

function captureAndGradePhoto() {
  if (gameState !== 'playing' || !cameraSystem.isAiming || cameraSystem.shutterCooldown > 0) return;

  cameraSystem.shutterCooldown = 0.45;
  cameraSystem.shutterFlash = 1.0;
  if (cameraSystem.flashEnabled) cameraSystem.strobeIntensity = 1.0;

  forestAudio.playShutterClick(cameraSystem.silentShutter);

  // Brief shutter flash veil
  const flashEl = document.getElementById('shutter-flash');
  flashEl.style.opacity = cameraSystem.flashEnabled ? '0.92' : '0.45';
  setTimeout(() => {
    flashEl.style.opacity = '0';
  }, 95);

  const timeWindow = getTimeWindowFromPhase(envState.dayPhase);
  const dof = cameraSystem.getDofMetrics();
  const opticsOpts = {
    active: true,
    focusDist: cameraSystem.focusDistance,
    bokehRadius: dof.bokehFactor,
    exposureEV: cameraSystem.exposureDeltaEV,
    isoGrain: cameraSystem.getIsoGrain(),
    motionBlur: cameraSystem.currentShakeLevel,
    vignette: THREE.MathUtils.lerp(0.36, 0.14, (cameraSystem.fStop - 1.4) / 20),
    focusPeaking: false,
    flash: cameraSystem.flashEnabled ? 0.9 : 0,
    nightMix: envState.nightMix,
    time: performance.now() * 0.001,
  };

  // Evaluate photograph BEFORE notifying wildlife startle (instant analytical LOS — zero freeze!)
  const evaluation = evaluatePhotograph({
    camera,
    cameraSystem,
    animals: wildlife.animals,
    world,
    timeWindow,
    rainIntensity: rainWeather.state.rainIntensity,
    viewportAspect: window.innerWidth / window.innerHeight,
  });

  const dataUrl = opticsRenderer.capturePhotoDataUrl(scene, camera, opticsOpts, 800);

  // Mechanical shutter click or night flash can startle nearby wildlife!
  wildlife.notifyShutterEvent(camera.position, {
    silent: cameraSystem.silentShutter,
    flash: cameraSystem.flashEnabled,
  });

  const bestMap = getDiscoveredSpeciesMap();
  const isNewSpecies = Boolean(evaluation.speciesId && !bestMap.has(evaluation.speciesId));

  pendingShot = {
    id: `photo_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    createdAt: Date.now(),
    dataUrl,
    isNewSpecies,
    ...evaluation,
  };

  forestAudio.playRatingChime(evaluation.stars, isNewSpecies);
  openReviewModal(pendingShot);
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

// Deterministic organic Polaroid tilt & mount — NEVER dead straight!
function getPolaroidStyleVars(id) {
  const h = hashString(String(id || '0'));
  const sign = (h & 1) === 0 ? 1 : -1;
  // Strictly between 1.5° and 5.2° in either direction so no photo ever sits at 0°
  const mag = 1.5 + (((h >>> 1) % 100) / 100) * 3.7;
  const tilt = (sign * mag).toFixed(2);
  const ox = ((((h >>> 8) % 13) - 6)).toFixed(0);
  const oy = ((((h >>> 13) % 13) - 5)).toFixed(0);
  const mounts = ['tape-top', 'tape-corners', 'brass-corners'];
  const mount = mounts[(h >>> 18) % mounts.length];
  return {
    style: `--tilt:${tilt}deg;--ox:${ox}px;--oy:${oy}px;`,
    mount,
  };
}

function openReviewModal(shot) {
  setGameState('review');
  const pol = document.getElementById('review-polaroid');
  const pStyle = getPolaroidStyleVars(shot.id);
  pol.dataset.mount = pStyle.mount;
  pol.setAttribute('style', `--tilt:${(hashString(shot.id) & 1) ? '-2.1deg' : '1.9deg'};`);
  pol.classList.remove('is-developing');
  void pol.offsetWidth;
  pol.classList.add('is-developing');

  document.getElementById('review-photo-img').src = shot.dataUrl;
  document.getElementById('review-species-name').textContent = shot.speciesName;
  document.getElementById('review-latin-name').textContent = shot.latinName;
  document.getElementById('review-stars').textContent = '★'.repeat(shot.stars) + '☆'.repeat(5 - shot.stars);
  document.getElementById('review-exif-strip').textContent = `${shot.exif.focalLength} · ${shot.exif.aperture} · ${shot.exif.shutter} · ${shot.exif.iso}`;
  document.getElementById('review-grade').textContent = shot.grade;
  document.getElementById('review-total-score').textContent = String(shot.totalScore);
  const stampEl = document.getElementById('review-stamp-score');
  stampEl.textContent = String(shot.totalScore);
  stampEl.classList.toggle('high-grade', shot.totalScore >= 75);
  document.getElementById('review-new-badge').classList.toggle('hidden', !shot.isNewSpecies);

  const b = shot.breakdown;
  const setBar = (id, val, max) => {
    const pct = Math.round((val / max) * 100);
    const bar = document.getElementById(`bar-${id}`);
    bar.style.width = `${pct}%`;
    bar.style.background =
      pct >= 80
        ? 'linear-gradient(90deg, #34d399, #f5d88e)'
        : pct >= 50
          ? 'linear-gradient(90deg, #b88a34, #f5d88e)'
          : 'linear-gradient(90deg, #a84832, #d47a57)';
    document.getElementById(`val-${id}`).textContent = `${val}/${max}`;
  };
  setBar('framing', b.framing, 25);
  setBar('focus', b.focus, 20);
  setBar('exposure', b.exposure, 20);
  setBar('sharpness', b.sharpness, 15);
  setBar('artistry', b.artistry, 20);

  const ul = document.getElementById('review-critiques');
  ul.innerHTML = shot.critiques.map((c) => `<li>${c}</li>`).join('');
}

function keepPendingShot() {
  if (!pendingShot) return;
  const shot = pendingShot;
  pendingShot = null;
  savedPhotos.unshift(shot);
  updateSpeciesCounterHUD();
  forestAudio.playScrapbookFlip();
  showToast(
    shot.isNewSpecies
      ? `★ Logged ${shot.speciesName} (${shot.totalScore}/100) into your Scrapbook!`
      : `Saved ${shot.speciesName} (${shot.stars}★ · ${shot.totalScore}/100) to Scrapbook`
  );
  // Enter playing SYNCHRONOUSLY inside user gesture so Pointer Lock succeeds cleanly & preserves view!
  enterPlaying();
  // Persist to IndexedDB asynchronously in the background
  savePhotoRecord(shot).catch(() => {});
}

function discardPendingShot() {
  pendingShot = null;
  enterPlaying();
}

// ---------------------------------------------------------------------------
// Open Linen Field Scrapbook (Two-Page Crooked Polaroid Spread) & Field Guide
// ---------------------------------------------------------------------------
function renderPolaroidCardHtml(p) {
  const { style, mount } = getPolaroidStyleVars(p.id);
  return `
    <article class="polaroid-print clickable" data-id="${p.id}" data-mount="${mount}" style="${style}">
      <span class="polaroid-fastener f-a" aria-hidden="true"></span>
      <span class="polaroid-fastener f-b" aria-hidden="true"></span>
      <div class="polaroid-photo-well">
        <img src="${p.dataUrl}" alt="${p.speciesName}" loading="lazy" />
        <div class="polaroid-gloss" aria-hidden="true"></div>
      </div>
      <div class="polaroid-chin">
        <div class="polaroid-chin-left">
          <span class="hand-title">${p.speciesName}</span>
          <span class="hand-exif">${p.exif.focalLength} · ${p.exif.aperture} · ${p.exif.shutter}</span>
        </div>
        <div class="polaroid-chin-right">
          <span class="ink-stars">${'★'.repeat(p.stars)}</span>
          <span class="ink-stamp ${p.totalScore >= 75 ? 'high-grade' : ''}">${p.totalScore}</span>
        </div>
      </div>
    </article>
  `;
}

function renderScrapbookAlbum() {
  const leftEl = document.getElementById('album-page-left');
  const rightEl = document.getElementById('album-page-right');
  const filtered = savedPhotos.filter((p) => {
    if (activeAlbumFilter === 'best') return p.stars >= 4;
    if (activeAlbumFilter === 'wildlife') return Boolean(p.speciesId);
    return true;
  });

  const perSpread = 6;
  const totalSpreads = Math.max(1, Math.ceil(filtered.length / perSpread));
  albumSpreadIndex = THREE.MathUtils.clamp(albumSpreadIndex, 0, totalSpreads - 1);

  document.getElementById('album-stats').textContent = `${filtered.length} of ${savedPhotos.length} prints mounted`;
  const pLeftNum = albumSpreadIndex * 2 + 1;
  document.getElementById('album-page-label').textContent = `Pages ${pLeftNum} – ${pLeftNum + 1} of ${totalSpreads * 2}`;
  document.getElementById('album-prev-btn').disabled = albumSpreadIndex <= 0;
  document.getElementById('album-next-btn').disabled = albumSpreadIndex >= totalSpreads - 1;

  if (filtered.length === 0) {
    leftEl.innerHTML = `<div class="album-empty-note">No prints mounted here yet.<br/>Stalk quietly into the mist, aim with Right-Click or F, and stick your first Polaroid in the book.</div>`;
    rightEl.innerHTML = `<div class="album-empty-note">Waiting for field sightings...</div>`;
    return;
  }

  const slice = filtered.slice(albumSpreadIndex * perSpread, (albumSpreadIndex + 1) * perSpread);
  const leftItems = slice.slice(0, 3);
  const rightItems = slice.slice(3, 6);

  leftEl.innerHTML = leftItems.map(renderPolaroidCardHtml).join('');
  rightEl.innerHTML =
    rightItems.length > 0
      ? rightItems.map(renderPolaroidCardHtml).join('')
      : `<div class="album-empty-note">Room for more woodland prints...</div>`;

  document.querySelectorAll('#scrapbook-album-view .polaroid-print').forEach((card) => {
    card.addEventListener('click', () => openLightbox(card.dataset.id));
  });
}

function renderSpeciesGuide() {
  const grid = document.getElementById('species-guide-grid');
  const bestMap = getDiscoveredSpeciesMap();
  const currentTW = getTimeWindowFromPhase(envState.dayPhase);

  grid.innerHTML = SPECIES_CATALOG.map((sp) => {
    const best = bestMap.get(sp.id);
    const activeNow = sp.activeTimes.includes(currentTW) || (sp.rainBonus && rainWeather.state.wetness > 0.22);
    const pStyle = getPolaroidStyleVars(sp.id);
    return `
      <div class="guide-entry ${best ? 'discovered' : ''}">
        ${
          best
            ? `<div class="polaroid-print guide-mini-polaroid clickable" data-photo-id="${best.id}" data-mount="${pStyle.mount}" style="${pStyle.style}">
                 <span class="polaroid-fastener f-a" aria-hidden="true"></span>
                 <span class="polaroid-fastener f-b" aria-hidden="true"></span>
                 <div class="polaroid-photo-well">
                   <img src="${best.dataUrl}" alt="${sp.name}" loading="lazy" />
                   <div class="polaroid-gloss" aria-hidden="true"></div>
                 </div>
                 <div class="polaroid-chin">
                   <span class="ink-stars">${'★'.repeat(best.stars)}</span>
                   <span class="ink-stamp ${best.totalScore >= 75 ? 'high-grade' : ''}">${best.totalScore}</span>
                 </div>
               </div>`
            : `<div class="guide-slot-empty" style="${pStyle.style}">
                 <span>Awaiting</span>
                 <span>Field Print</span>
               </div>`
        }
        <div>
          <div class="guide-entry-head">
            <h4>${sp.name}</h4>
            <span class="paper-rarity">${sp.rarity}</span>
          </div>
          <div class="guide-latin">${sp.latin}</div>
          <div class="guide-clues">
            <span class="guide-clue">${SVG_ICONS.pine} ${sp.habitatText}</span>
            <span class="guide-clue ${activeNow ? 'is-active' : ''}">${SVG_ICONS.clock} ${sp.activeText}${activeNow ? ' · Active Now' : ''}</span>
          </div>
          <p class="guide-tip-ink">${sp.tip}</p>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.guide-mini-polaroid').forEach((el) => {
    el.addEventListener('click', () => openLightbox(el.dataset.photoId));
  });
}

function openScrapbook(defaultTab = 'album', returnTo = null) {
  scrapbookReturnState = returnTo || (gameState === 'title' || gameState === 'pause' ? gameState : 'playing');
  forestAudio.playScrapbookFlip();
  setGameState('scrapbook');
  updateSpeciesCounterHUD();
  renderScrapbookAlbum();
  renderSpeciesGuide();
  switchScrapbookTab(defaultTab);
}

function closeScrapbook() {
  if (scrapbookReturnState === 'playing') enterPlaying();
  else setGameState(scrapbookReturnState);
}

function switchScrapbookTab(tab) {
  const isAlbum = tab === 'album';
  document.getElementById('tab-album-btn').classList.toggle('active', isAlbum);
  document.getElementById('tab-guide-btn').classList.toggle('active', !isAlbum);
  document.getElementById('scrapbook-album-view').classList.toggle('hidden', !isAlbum);
  document.getElementById('scrapbook-guide-view').classList.toggle('hidden', isAlbum);
}

function openLightbox(photoId) {
  const p = savedPhotos.find((x) => x.id === photoId);
  if (!p) return;
  activeLightboxId = photoId;
  document.getElementById('lightbox-img').src = p.dataUrl;
  document.getElementById('lightbox-title').textContent = `${p.speciesName} — ${p.totalScore}/100 (${'★'.repeat(p.stars)})`;
  document.getElementById('lightbox-sub').textContent = `${p.exif.focalLength} · ${p.exif.aperture} · ${p.exif.shutter} · ${p.exif.iso} · Focus ${p.exif.focusDist} · ${p.grade}`;
  document.getElementById('lightbox-notes').innerHTML = (p.critiques || []).map((c) => `<li>${c}</li>`).join('');
  const dl = document.getElementById('lightbox-download');
  dl.href = p.dataUrl;
  dl.download = `wildframe-${(p.speciesId || 'scenic')}-${p.totalScore}.jpg`;
  elLightboxModal.classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Input & Event Listeners
// ---------------------------------------------------------------------------
document.getElementById('start-game-btn').addEventListener('click', enterPlaying);
document.getElementById('title-scrapbook-btn').addEventListener('click', () => openScrapbook('album', 'title'));
document.getElementById('title-settings-btn').addEventListener('click', () => {
  settingsReturnState = 'title';
  setGameState('settings');
});

document.getElementById('hud-scrapbook-btn').addEventListener('click', () => openScrapbook('album', 'playing'));
document.getElementById('hud-time-btn').addEventListener('click', cycleTimeOfDay);
document.getElementById('hud-settings-btn').addEventListener('click', () => {
  settingsReturnState = 'playing';
  setGameState('settings');
});
document.getElementById('sound-toggle-btn').addEventListener('click', () => {
  const on = forestAudio.toggleMute();
  document.getElementById('sound-toggle-btn').innerHTML = on ? SVG_ICONS.soundOn : SVG_ICONS.soundOff;
  document.getElementById('settings-sound-toggle').textContent = on ? 'On' : 'Muted';
});

document.getElementById('review-keep-btn').addEventListener('click', keepPendingShot);
document.getElementById('review-discard-btn').addEventListener('click', discardPendingShot);

document.getElementById('close-scrapbook-btn').addEventListener('click', closeScrapbook);
document.getElementById('tab-album-btn').addEventListener('click', () => switchScrapbookTab('album'));
document.getElementById('tab-guide-btn').addEventListener('click', () => switchScrapbookTab('guide'));
document.getElementById('album-prev-btn').addEventListener('click', () => {
  if (albumSpreadIndex > 0) {
    albumSpreadIndex--;
    forestAudio.playScrapbookFlip();
    renderScrapbookAlbum();
  }
});
document.getElementById('album-next-btn').addEventListener('click', () => {
  albumSpreadIndex++;
  forestAudio.playScrapbookFlip();
  renderScrapbookAlbum();
});

document.querySelectorAll('.paper-filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAlbumFilter = btn.dataset.filter;
    albumSpreadIndex = 0;
    document.querySelectorAll('.paper-filter').forEach((c) => c.classList.toggle('active', c === btn));
    renderScrapbookAlbum();
  });
});

document.getElementById('lightbox-close').addEventListener('click', () => {
  elLightboxModal.classList.add('hidden');
  activeLightboxId = null;
});
document.getElementById('lightbox-delete').addEventListener('click', async () => {
  if (!activeLightboxId) return;
  const id = activeLightboxId;
  savedPhotos = savedPhotos.filter((p) => p.id !== id);
  await deletePhotoRecord(id);
  elLightboxModal.classList.add('hidden');
  activeLightboxId = null;
  updateSpeciesCounterHUD();
  renderScrapbookAlbum();
  renderSpeciesGuide();
  showToast('Photo removed from scrapbook.');
});

// Settings Controls
document.getElementById('close-settings-btn').addEventListener('click', () => {
  if (settingsReturnState === 'playing') enterPlaying();
  else setGameState(settingsReturnState);
});
document.getElementById('done-settings-btn').addEventListener('click', () => {
  if (settingsReturnState === 'playing') enterPlaying();
  else setGameState(settingsReturnState);
});
document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => setTimePreset(btn.dataset.mood));
});
document.getElementById('settings-daycycle-toggle').addEventListener('click', (e) => {
  envState.dayCycleEnabled = !envState.dayCycleEnabled;
  e.target.textContent = envState.dayCycleEnabled ? 'Active' : 'Paused';
});
document.getElementById('settings-rain-btn').addEventListener('click', () => {
  rainWeather.triggerShower();
  showToast('🌧 Rain shower rolling in—Fire Salamanders love wet stream banks!');
});
document.getElementById('dof-strength').addEventListener('input', (e) => {
  cameraSystem.dofStrength = parseFloat(e.target.value);
  document.getElementById('dof-strength-val').textContent = `${Math.round(cameraSystem.dofStrength * 100)}%`;
});
document.getElementById('wind-strength').addEventListener('input', (e) => {
  envState.windBase = parseFloat(e.target.value);
  document.getElementById('wind-strength-val').textContent = `${envState.windBase.toFixed(1)}×`;
});
document.getElementById('forest-density').addEventListener('change', (e) => {
  const d = parseFloat(e.target.value);
  document.getElementById('forest-density-val').textContent = `${d.toFixed(2)}×`;
  world.setDensity(d);
  world.rebuildAllChunks(camera.position.x, camera.position.z);
});
document.getElementById('sound-volume').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  forestAudio.setVolume(v);
  document.getElementById('sound-volume-val').textContent = `${Math.round(v * 100)}%`;
});
document.getElementById('settings-peaking-toggle').addEventListener('click', (e) => {
  cameraSystem.focusPeaking = !cameraSystem.focusPeaking;
  e.target.textContent = cameraSystem.focusPeaking ? 'On' : 'Off';
});
document.getElementById('settings-grid-toggle').addEventListener('click', (e) => {
  cameraSystem.gridEnabled = !cameraSystem.gridEnabled;
  e.target.textContent = cameraSystem.gridEnabled ? 'On' : 'Off';
});
document.getElementById('settings-sound-toggle').addEventListener('click', () => {
  const on = forestAudio.toggleMute();
  document.getElementById('sound-toggle-btn').innerHTML = on ? SVG_ICONS.soundOn : SVG_ICONS.soundOff;
  document.getElementById('settings-sound-toggle').textContent = on ? 'On' : 'Muted';
});

// Pause Buttons
document.getElementById('resume-btn').addEventListener('click', enterPlaying);
document.getElementById('pause-scrapbook-btn').addEventListener('click', () => openScrapbook('album', 'pause'));
document.getElementById('pause-settings-btn').addEventListener('click', () => {
  settingsReturnState = 'pause';
  setGameState('settings');
});
document.getElementById('pause-title-btn').addEventListener('click', () => setGameState('title'));

// Pointer Lock & Mouse Controls
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

renderer.domElement.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing') return;
  forestAudio.ensureRunning();
  if (!document.pointerLockElement) {
    try {
      renderer.domElement.requestPointerLock();
    } catch {
      // ignore
    }
    return;
  }
  if (e.button === 2) {
    setAiming(!cameraSystem.isAiming);
  } else if (e.button === 0 && cameraSystem.isAiming) {
    captureAndGradePhoto();
  } else if (e.button === 1 && cameraSystem.isAiming) {
    e.preventDefault();
    triggerAutofocus();
  }
});

window.addEventListener(
  'wheel',
  (e) => {
    if (gameState !== 'playing' || !cameraSystem.isAiming) return;
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    cameraSystem.adjustActiveDial(dir);
    forestAudio.playDialTick();
  },
  { passive: false }
);

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  isPointerLocked = locked;
  if (locked) {
    // Guard against Chrome/Windows first-frame cursor-warp jump
    lockSettleUntil = performance.now() + 140;
    camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
  } else if (gameState === 'playing' && performance.now() > silentUnlockUntil) {
    setGameState('pause');
  }
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  const code = e.code;

  if (gameState === 'review') {
    if (code === 'Enter' || code === 'Space') {
      e.preventDefault();
      keepPendingShot();
    } else if (code === 'Delete' || code === 'Backspace' || code === 'Escape') {
      e.preventDefault();
      discardPendingShot();
    }
    return;
  }

  if (gameState === 'scrapbook') {
    if (code === 'KeyB' || code === 'Escape') {
      if (!elLightboxModal.classList.contains('hidden')) {
        elLightboxModal.classList.add('hidden');
      } else {
        closeScrapbook();
      }
    } else if (code === 'ArrowLeft' && !document.getElementById('album-prev-btn').disabled) {
      albumSpreadIndex--;
      forestAudio.playScrapbookFlip();
      renderScrapbookAlbum();
    } else if (code === 'ArrowRight' && !document.getElementById('album-next-btn').disabled) {
      albumSpreadIndex++;
      forestAudio.playScrapbookFlip();
      renderScrapbookAlbum();
    }
    return;
  }

  if (gameState === 'settings' && code === 'Escape') {
    if (settingsReturnState === 'playing') enterPlaying();
    else setGameState(settingsReturnState);
    return;
  }

  if (gameState === 'pause' && code === 'Escape') {
    enterPlaying();
    return;
  }

  if (gameState !== 'playing') return;
  keys.add(code);

  // Posture & Utility Controls
  if (code === 'KeyC') {
    posture = posture === 'crouch' ? 'stand' : 'crouch';
  } else if (code === 'KeyZ') {
    posture = posture === 'prone' ? 'stand' : 'prone';
  } else if (code === 'KeyF') {
    setAiming(!cameraSystem.isAiming);
  } else if (code === 'KeyB') {
    openScrapbook('album', 'playing');
  } else if (code === 'KeyT') {
    cycleTimeOfDay();
  } else if (code === 'KeyM') {
    const on = forestAudio.toggleMute();
    document.getElementById('sound-toggle-btn').innerHTML = on ? SVG_ICONS.soundOn : SVG_ICONS.soundOff;
    document.getElementById('settings-sound-toggle').textContent = on ? 'On' : 'Muted';
  }

  // Simplified 1-Wheel + Left-Hand Ring Viewfinder Controls
  if (cameraSystem.isAiming) {
    if (code === 'Digit1') {
      cameraSystem.setActiveDial('zoom');
      forestAudio.playDialTick();
    } else if (code === 'Digit2') {
      cameraSystem.setActiveDial('aperture');
      forestAudio.playDialTick();
    } else if (code === 'Digit3') {
      cameraSystem.setActiveDial('shutter');
      forestAudio.playDialTick();
    } else if (code === 'Digit4') {
      cameraSystem.setActiveDial('focus');
      forestAudio.playDialTick();
    } else if (code === 'Digit5' && cameraSystem.mode === 'M') {
      cameraSystem.setActiveDial('iso');
      forestAudio.playDialTick();
    } else if (code === 'Tab') {
      e.preventDefault();
      cameraSystem.cycleActiveDial(1);
      forestAudio.playDialTick();
    } else if (code === 'KeyQ') {
      cameraSystem.adjustActiveDial(-1);
      forestAudio.playDialTick();
    } else if (code === 'KeyE') {
      cameraSystem.adjustActiveDial(1);
      forestAudio.playDialTick();
    } else if (code === 'ArrowUp') {
      e.preventDefault();
      cameraSystem.stepAperture(-1);
      forestAudio.playDialTick();
    } else if (code === 'ArrowDown') {
      e.preventDefault();
      cameraSystem.stepAperture(1);
      forestAudio.playDialTick();
    } else if (code === 'ArrowRight') {
      e.preventDefault();
      cameraSystem.stepShutter(1);
      forestAudio.playDialTick();
    } else if (code === 'ArrowLeft') {
      e.preventDefault();
      cameraSystem.stepShutter(-1);
      forestAudio.playDialTick();
    } else if (code === 'KeyR') {
      triggerAutofocus();
    } else if (code === 'KeyV') {
      const m = cameraSystem.toggleMode();
      forestAudio.playDialTick();
      showToast(m === 'AUTO' ? 'Camera Mode: Smart Auto-ISO' : 'Camera Mode: Pro Manual (ISO, Silent X, Flash L)');
    } else if (code === 'KeyX') {
      cameraSystem.silentShutter = !cameraSystem.silentShutter;
      forestAudio.playDialTick();
      showToast(cameraSystem.silentShutter ? 'Silent Electronic Shutter ON' : 'Mechanical Shutter ON');
    } else if (code === 'KeyL') {
      cameraSystem.flashEnabled = !cameraSystem.flashEnabled;
      forestAudio.playDialTick();
      showToast(cameraSystem.flashEnabled ? 'Night Flash ON (startles nearby wildlife)' : 'Flash OFF');
    } else if (code === 'KeyP') {
      cameraSystem.focusPeaking = !cameraSystem.focusPeaking;
      document.getElementById('settings-peaking-toggle').textContent = cameraSystem.focusPeaking ? 'On' : 'Off';
      forestAudio.playDialTick();
    } else if (code === 'KeyG') {
      cameraSystem.gridEnabled = !cameraSystem.gridEnabled;
      document.getElementById('settings-grid-toggle').textContent = cameraSystem.gridEnabled ? 'On' : 'Off';
      forestAudio.playDialTick();
    } else if (code === 'Space') {
      e.preventDefault();
      captureAndGradePhoto();
    }
  } else {
    // Outside viewfinder: 1-4 also still work as quick time-of-day shortcuts!
    if (code === 'Digit1') setTimePreset('dawn');
    else if (code === 'Digit2') setTimePreset('midday');
    else if (code === 'Digit3') setTimePreset('dusk');
    else if (code === 'Digit4') setTimePreset('night');
    else if (code === 'Space' && isGrounded && posture === 'stand') {
      verticalVel = 5.2;
      isGrounded = false;
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  opticsRenderer.resize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Live HUD & Viewfinder UI Sync
// ---------------------------------------------------------------------------
function updateHUDandViewfinder(stealthInfo, timeWindow, playerSpeed = 0) {
  const tw = TIME_WINDOWS[timeWindow];
  document.getElementById('hud-time-icon').innerHTML = SVG_ICONS[timeWindow] || SVG_ICONS.dawn;
  document.getElementById('hud-time-text').textContent = `${tw.label} · ${formatWoodlandClock(envState.dayPhase)}`;

  const nl = world.getNearestLandmark(camera.position.x, camera.position.z);
  const hab = getHabitatAt(camera.position.x, camera.position.z, nl);
  document.getElementById('hud-habitat-text').textContent = HABITAT_LABELS[hab] || 'Woodland';

  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd);
  const playerYaw = Math.atan2(fwd.x, fwd.z);
  const relWindDeg = THREE.MathUtils.radToDeg(stealthInfo.windAngle - playerYaw);
  document.getElementById('hud-wind-arrow').style.transform = `rotate(${Math.round(relWindDeg)}deg)`;

  const pBadge = document.getElementById('hud-posture-badge');
  pBadge.textContent = posture === 'prone' ? 'Prone Crawl' : posture === 'crouch' ? 'Crouching' : 'Standing';
  pBadge.className = `posture-chip ${posture}`;

  const coverActive = posture !== 'stand' && stealthInfo.fernCover > 0.25;
  document.getElementById('hud-cover-badge').classList.toggle('hidden', !coverActive);

  // Quietly dim stealth panel when standing still and no animals are alerted
  const isCalm = posture === 'stand' && playerSpeed < 0.2 && stealthInfo.maxAlertness < 0.25;
  document.getElementById('hud-stealth-panel').classList.toggle('is-calm', isCalm);

  const nFill = document.getElementById('hud-noise-fill');
  nFill.style.width = `${Math.round(stealthInfo.noiseLevel * 100)}%`;
  nFill.style.background =
    stealthInfo.noiseLevel > 0.65 ? '#ef4444' : stealthInfo.noiseLevel > 0.35 ? '#f59e0b' : '#34d399';

  const alertEl = document.getElementById('hud-alert-banner');
  if (stealthInfo.maxAlertness > 0.38 && stealthInfo.alertSpeciesName) {
    alertEl.classList.remove('hidden');
    document.getElementById('hud-alert-text').textContent =
      stealthInfo.maxAlertness > 0.78
        ? `${stealthInfo.alertSpeciesName} is about to bolt!`
        : `${stealthInfo.alertSpeciesName} heard something...`;
  } else {
    alertEl.classList.add('hidden');
  }

  if (!cameraSystem.isAiming) return;

  document.getElementById('vf-thirds-grid').classList.toggle('hidden', !cameraSystem.gridEnabled);
  document.getElementById('vf-mode-pill').textContent = cameraSystem.mode === 'AUTO' ? 'AUTO-ISO' : 'PRO MANUAL';
  document.getElementById('vf-focusmode-pill').textContent = cameraSystem.focusMode;
  document.getElementById('vf-shuttertype-pill').classList.toggle('hidden', !cameraSystem.silentShutter);
  document.getElementById('vf-flash-pill').classList.toggle('hidden', !cameraSystem.flashEnabled);

  document.getElementById('vf-dial-iso').classList.toggle('hidden', cameraSystem.mode !== 'M');
  document.getElementById('vf-pro-hints').classList.toggle('hidden', cameraSystem.mode !== 'M');
  document.querySelectorAll('.vf-dial').forEach((d) => {
    d.classList.toggle('active', d.dataset.dial === cameraSystem.activeDial);
  });

  document.getElementById('vf-val-zoom').textContent = `${Math.round(cameraSystem.focalLength)}mm`;
  document.getElementById('vf-val-aperture').textContent = `f/${cameraSystem.fStop}`;
  document.getElementById('vf-val-shutter').textContent = cameraSystem.shutterLabel;
  document.getElementById('vf-val-iso').textContent = String(cameraSystem.iso);
  document.getElementById('vf-val-focus').textContent = `${cameraSystem.focusDistance.toFixed(1)}m`;

  // Segmented Leica LED Exposure Meter (-2.5 .. +2.5 EV)
  const evNorm = THREE.MathUtils.clamp((cameraSystem.exposureDeltaEV + 2.5) / 5.0, 0, 1);
  const needle = document.getElementById('vf-meter-needle');
  needle.style.left = `${(evNorm * 100).toFixed(1)}%`;
  const absEv = Math.abs(cameraSystem.exposureDeltaEV);
  needle.style.background = absEv <= 0.55 ? '#34d399' : absEv <= 1.3 ? '#f5d88e' : '#ef4444';
  const evSign = cameraSystem.exposureDeltaEV >= 0 ? '+' : '';
  document.getElementById('vf-ev-val').textContent = `${evSign}${cameraSystem.exposureDeltaEV.toFixed(1)} EV · ISO ${cameraSystem.iso}`;

  // Show steady brace bar only while actively bracing or recovering stamina
  const showBrace = cameraSystem.isBracing || cameraSystem.breathStamina < 0.98;
  document.getElementById('vf-brace-wrap').classList.toggle('hidden', !showBrace);
  document.getElementById('vf-brace-fill').style.width = `${Math.round(cameraSystem.breathStamina * 100)}%`;
  document.getElementById('vf-shake-warn').classList.toggle('hidden', cameraSystem.currentShakeLevel < 0.45);

  const afBox = document.getElementById('vf-af-box');
  afBox.classList.toggle('locked', cameraSystem.afState === 'locked');
  document.getElementById('vf-af-label').textContent =
    cameraSystem.afState === 'locked' && cameraSystem.afTargetName
      ? `LOCKED · ${cameraSystem.afTargetName} (${cameraSystem.focusDistance.toFixed(1)}m)`
      : '';

  const dof = cameraSystem.getDofMetrics();
  const toRailPct = (m) => {
    const clamped = THREE.MathUtils.clamp(m, 0.8, 75);
    return (Math.log(clamped / 0.8) / Math.log(75 / 0.8)) * 100;
  };
  const focusPct = toRailPct(cameraSystem.focusDistance);
  const nearPct = toRailPct(dof.near);
  const farPct = Number.isFinite(dof.far) ? toRailPct(dof.far) : 100;
  document.getElementById('vf-dof-needle').style.bottom = `${focusPct.toFixed(1)}%`;
  const zoneEl = document.getElementById('vf-dof-zone');
  zoneEl.style.bottom = `${nearPct.toFixed(1)}%`;
  zoneEl.style.height = `${Math.max(4, farPct - nearPct).toFixed(1)}%`;
  document.getElementById('vf-dof-readout').textContent = `${cameraSystem.focusDistance.toFixed(1)}m`;
}

// ---------------------------------------------------------------------------
// Main Animation Loop
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
const moveFwd = new THREE.Vector3();
const moveRight = new THREE.Vector3();
const upAxis = new THREE.Vector3(0, 1, 0);
let uiTickAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  if (contextLost) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // 1. Day/Night Cycle & Passing Rain
  if (envState.dayCycleEnabled && gameState === 'playing') {
    envState.dayPhase = (envState.dayPhase + dt / DAY_CYCLE_DURATION) % 1;
    applyDayPhaseToSun();
  }
  const timeWindow = getTimeWindowFromPhase(envState.dayPhase);
  rainWeather.update(dt, elapsed, camera.position, windUniforms.uWindStrength.value, envState.nightMix, gameState === 'playing');
  windUniforms.uTime.value = elapsed;
  windUniforms.uWindStrength.value = envState.windBase + rainWeather.state.rainIntensity * 0.55;
  skyUniforms.uTime.value = elapsed;

  // 2. Brace Hold (Shift while aiming)
  if (gameState === 'playing' && cameraSystem.isAiming) {
    cameraSystem.isBracing = keys.has('ShiftLeft') || keys.has('ShiftRight');
  } else {
    cameraSystem.isBracing = false;
  }

  // 3. Player Stalking Movement
  let playerSpeed = 0;
  let isSprinting = false;

  if (gameState === 'playing') {
    camera.getWorldDirection(moveFwd);
    moveFwd.y = 0;
    if (moveFwd.lengthSq() > 1e-5) moveFwd.normalize();
    moveRight.crossVectors(moveFwd, upAxis).normalize();

    let inFwd = 0;
    let inRight = 0;
    if (keys.has('KeyW')) inFwd += 1;
    if (keys.has('KeyS')) inFwd -= 1;
    if (keys.has('KeyD')) inRight += 1;
    if (keys.has('KeyA')) inRight -= 1;

    isSprinting =
      !cameraSystem.isAiming &&
      posture === 'stand' &&
      (keys.has('ShiftLeft') || keys.has('ShiftRight')) &&
      (inFwd !== 0 || inRight !== 0);

    const baseSpeed =
      posture === 'prone'
        ? 1.15
        : posture === 'crouch'
          ? 2.15
          : isSprinting
            ? 6.1
            : cameraSystem.isAiming
              ? 1.7
              : 3.7;

    if (inFwd !== 0 || inRight !== 0) {
      const len = Math.hypot(inFwd, inRight);
      const vx = (moveFwd.x * (inFwd / len) + moveRight.x * (inRight / len)) * baseSpeed;
      const vz = (moveFwd.z * (inFwd / len) + moveRight.z * (inRight / len)) * baseSpeed;
      camera.position.x += vx * dt;
      camera.position.z += vz * dt;
      playerSpeed = baseSpeed;
      world.resolvePlayerCollisions(camera.position);
      bobPhase += dt * (isSprinting ? 12 : posture === 'prone' ? 5 : 8.5);
    }

    const targetEye =
      posture === 'prone' ? PRONE_EYE_HEIGHT : posture === 'crouch' ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
    currentEyeHeight = THREE.MathUtils.lerp(currentEyeHeight, targetEye, Math.min(1, dt * 8));

    const groundY = getTerrainHeight(camera.position.x, camera.position.z);
    if (!isGrounded) {
      verticalVel -= 14.5 * dt;
      camera.position.y += verticalVel * dt;
      if (camera.position.y <= groundY + currentEyeHeight) {
        camera.position.y = groundY + currentEyeHeight;
        verticalVel = 0;
        isGrounded = true;
      }
    } else {
      const bob = playerSpeed > 0.1 && !cameraSystem.isAiming ? Math.sin(bobPhase) * 0.045 : 0;
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, groundY + currentEyeHeight + bob, Math.min(1, dt * 14));
    }

    world.updateForestChunks(camera.position.x, camera.position.z, false);
  } else if (gameState === 'title') {
    // Intimate cinema camera drift through misty woodland shafts (shifted slightly right of editorial text)
    camera.position.x = Math.sin(elapsed * 0.07) * 3.2;
    camera.position.z = 5.2 + Math.cos(elapsed * 0.06) * 2.2;
    camera.position.y = getTerrainHeight(camera.position.x, camera.position.z) + 1.55;
    camera.lookAt(Math.sin(elapsed * 0.05) * 6 + 3.0, camera.position.y - 0.2, -16);
    const stampEl = document.getElementById('title-film-stamp');
    if (stampEl) {
      const nextStamp = `35MM · f/2.8 · ${TIME_WINDOWS[timeWindow].label.toUpperCase()} LIGHT`;
      if (stampEl.textContent !== nextStamp) stampEl.textContent = nextStamp;
    }
  }

  // 4. Camera Optics Update & Smooth FOV Zoom + Telephoto Sway
  cameraSystem.update(dt, elapsed, {
    nightMix: envState.nightMix,
    sunElevation: envState.elevation,
    cloudCover: rainWeather.state.cloudCover,
    posture,
    playerSpeed,
    isSprinting,
  });

  const targetFov = cameraSystem.isAiming ? cameraSystem.fovForFocalLength : BASE_EXPLORE_FOV;
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 12));
    camera.updateProjectionMatrix();
  }

  if (gameState === 'playing') {
    if (cameraSystem.isAiming) {
      // Subtle organic handheld breathing sway applied cleanly to lookYaw / lookPitch
      lookPitch = THREE.MathUtils.clamp(lookPitch + cameraSystem.swayY * dt * 1.8, -1.42, 1.42);
      lookYaw += cameraSystem.swayX * dt * 1.8;
    }
    camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');
  }

  // 5. Update Wildlife Stealth, Habitats & Schedules
  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const stealthInfo = wildlife.update(dt, elapsed, camera.position, camFwd, {
    posture,
    playerSpeed,
    isSprinting,
    timeWindow,
    rainWetness: rainWeather.state.wetness,
    isPlaying: gameState === 'playing',
  });

  // 6. Anchor Sky, Shadows, Stream & Audio
  skyDome.position.copy(camera.position);
  sunLight.position.copy(camera.position).addScaledVector(sunDirVec, 42);
  sunLight.target.position.copy(camera.position);
  bounceLight.position.set(camera.position.x, camera.position.y + 1.4, camera.position.z);
  nightFillLight.position.copy(camera.position);
  ffUniforms.uTime.value = elapsed;
  ffUniforms.uPlayerPos.value.copy(camera.position);

  const warmT = 1 - THREE.MathUtils.clamp((envState.elevation - 14) / 38, 0, 1);
  chiaroscuroFX.update(elapsed, camera.position, sunDirVec, {
    nightMix: envState.nightMix,
    warmT,
    cloudCover: rainWeather.state.cloudCover,
    wetness: rainWeather.state.wetness,
  });

  world.streamSystem.updateUniforms(
    elapsed,
    sunDirVec,
    sunLight.color,
    skyUniforms.uHorizonColor.value,
    envState.nightMix,
    scene.fog.color,
    scene.fog.density,
    rainWeather.state.rainIntensity
  );
  world.landmarkSystem.updateVisuals(elapsed, envState.nightMix);

  const streamDist = world.streamSystem.getDistanceToNearestStream(camera.position.x, camera.position.z);
  const streamProx = THREE.MathUtils.clamp(1 - (streamDist - 2) / 22, 0, 1);
  forestAudio.setEnvironment({
    windStrength: windUniforms.uWindStrength.value,
    sunElevation: envState.elevation,
    isNight: envState.nightMix > 0.5,
    rainIntensity: rainWeather.state.rainIntensity,
    streamProximity: streamProx,
  });
  forestAudio.update(dt);

  // 7. Refresh HUD / Viewfinder at ~15 Hz
  uiTickAccum += dt;
  if (uiTickAccum >= 0.065) {
    uiTickAccum = 0;
    if (gameState === 'playing') {
      updateHUDandViewfinder(stealthInfo, timeWindow, playerSpeed);
    }
  }

  // 8. Render Scene (Gentle cinema shallow DOF on Title Screen; full Optics in Viewfinder!)
  const dof = cameraSystem.getDofMetrics();
  const isTitleCinema = gameState === 'title';
  const isAimingNow = cameraSystem.isAiming && gameState === 'playing';
  opticsRenderer.render(scene, camera, {
    active: isAimingNow || isTitleCinema,
    focusDist: isTitleCinema ? 15.0 : cameraSystem.focusDistance,
    bokehRadius: isTitleCinema ? 0.34 : dof.bokehFactor,
    exposureEV: isTitleCinema ? 0.0 : cameraSystem.exposureDeltaEV,
    isoGrain: isTitleCinema ? 0.01 : cameraSystem.getIsoGrain(),
    motionBlur: isTitleCinema ? 0.0 : cameraSystem.currentShakeLevel,
    vignette: isTitleCinema ? 0.28 : THREE.MathUtils.lerp(0.38, 0.16, (cameraSystem.fStop - 1.4) / 20),
    focusPeaking: isAimingNow && cameraSystem.focusPeaking,
    flash: isAimingNow ? cameraSystem.strobeIntensity : 0,
    nightMix: envState.nightMix,
    time: elapsed,
  });
}

animate();
