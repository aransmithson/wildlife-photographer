import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Simplified DSLR / Mirrorless Camera Optics System
// - 4 Core Tactile Rings controlled by ONE Universal Mouse Wheel (or Q / E):
//     1: ZOOM (28mm - 400mm)
//     2: APERTURE / DOF (f/1.4 - f/22)
//     3: SHUTTER SPEED (1/2s - 1/4000s)
//     4: MANUAL FOCUS (0.8m - 75m, or tap R / Middle-Click for AF)
// - Smart AUTO-ISO default: freely tune Aperture & Shutter without accidental pitch-black frames!
// - Optional Pro Manual (V): unlocks [5] ISO + Silent Shutter (X) + Night Flash (L)
// ---------------------------------------------------------------------------
export const F_STOPS = [1.4, 1.8, 2.0, 2.8, 4.0, 5.6, 8.0, 11, 16, 22];
export const SHUTTER_DENOMS = [4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2]; // 1/N seconds
export const ISO_VALUES = [100, 200, 400, 800, 1600, 3200, 6400, 12800];

export const DIAL_KEYS_AUTO = ['zoom', 'aperture', 'shutter', 'focus'];
export const DIAL_KEYS_PRO = ['zoom', 'aperture', 'shutter', 'focus', 'iso'];

export class CameraSystem {
  constructor() {
    this.isAiming = false;
    this.mode = 'AUTO'; // 'AUTO' = Smart Auto-ISO (freely adjust Aperture & Shutter!), 'M' = Pro Manual
    this.activeDial = 'zoom'; // 'zoom' | 'aperture' | 'shutter' | 'focus' | 'iso'

    this.focalLength = 85;
    this.targetFocalLength = 85;
    this.apertureIndex = 3; // f/2.8
    this.shutterIndex = 3; // 1/500s
    this.isoIndex = 2; // ISO 400

    this.focusDistance = 12.0;
    this.targetFocusDistance = 12.0;
    this.focusMode = 'AF-S'; // 'AF-S' | 'MF'
    this.dofStrength = 1.0;

    // Helpful photography assists
    this.gridEnabled = true;
    this.focusPeaking = true;
    this.silentShutter = false;
    this.flashEnabled = false;

    // Handheld sway & breath-bracing
    this.isBracing = false;
    this.breathStamina = 1.0;
    this.swayPhase = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.currentShakeLevel = 0;

    // Live metering state
    this.sceneEV = 12.0;
    this.exposureDeltaEV = 0.0;
    this.afState = 'idle'; // 'idle' | 'locked'
    this.afLockTimer = 0;
    this.afTargetName = null;

    this.shutterCooldown = 0;
    this.shutterFlash = 0;
    this.strobeIntensity = 0;
  }

  get fStop() {
    return F_STOPS[this.apertureIndex];
  }

  get shutterDenom() {
    return SHUTTER_DENOMS[this.shutterIndex];
  }

  get shutterLabel() {
    return `1/${this.shutterDenom}s`;
  }

  get iso() {
    return ISO_VALUES[this.isoIndex];
  }

  get availableDials() {
    return this.mode === 'M' ? DIAL_KEYS_PRO : DIAL_KEYS_AUTO;
  }

  get fovForFocalLength() {
    const sensorH = 26.5;
    const rad = 2 * Math.atan(sensorH / (2 * this.focalLength));
    return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(rad), 4.2, 54);
  }

  setActiveDial(dialName) {
    if (!this.availableDials.includes(dialName)) return;
    this.activeDial = dialName;
  }

  cycleActiveDial(dir = 1) {
    const list = this.availableDials;
    const idx = list.indexOf(this.activeDial);
    const nextIdx = (idx + dir + list.length) % list.length;
    this.activeDial = list[nextIdx];
    return this.activeDial;
  }

  /**
   * Adjusts whichever lens ring is currently selected (Mouse Wheel or Q/E!)
   */
  adjustActiveDial(step) {
    switch (this.activeDial) {
      case 'zoom':
        this.adjustZoom(step);
        break;
      case 'aperture':
        // Scroll up = wider aperture (smaller f-number, creamier bokeh); scroll down = deeper DOF
        this.stepAperture(-step);
        break;
      case 'shutter':
        // Scroll up = faster shutter; scroll down = slower shutter
        this.stepShutter(step);
        break;
      case 'focus':
        this.adjustFocus(step * 0.85);
        break;
      case 'iso':
        this.stepISO(step);
        break;
    }
  }

  stepAperture(delta) {
    this.apertureIndex = THREE.MathUtils.clamp(this.apertureIndex + delta, 0, F_STOPS.length - 1);
  }

  stepShutter(delta) {
    // delta > 0 = faster shutter (lower index). Stays in Smart AUTO-ISO unless user toggled Pro Manual!
    this.shutterIndex = THREE.MathUtils.clamp(this.shutterIndex - delta, 0, SHUTTER_DENOMS.length - 1);
  }

  stepISO(delta) {
    this.isoIndex = THREE.MathUtils.clamp(this.isoIndex + delta, 0, ISO_VALUES.length - 1);
    if (this.mode !== 'M') this.mode = 'M';
  }

  adjustZoom(deltaSteps) {
    const factor = Math.pow(1.15, deltaSteps);
    this.targetFocalLength = THREE.MathUtils.clamp(this.targetFocalLength * factor, 28, 400);
  }

  adjustFocus(deltaSteps) {
    const scaled = deltaSteps * Math.max(0.32, this.targetFocusDistance * 0.14);
    this.targetFocusDistance = THREE.MathUtils.clamp(this.targetFocusDistance + scaled, 0.8, 75.0);
    this.focusMode = 'MF';
    this.afState = 'idle';
  }

  setFocusDistanceDirect(meters, fromAF = false, targetName = null) {
    this.targetFocusDistance = THREE.MathUtils.clamp(meters, 0.8, 75.0);
    if (fromAF) {
      this.focusMode = 'AF-S';
      this.afState = 'locked';
      this.afLockTimer = 1.8;
      this.afTargetName = targetName;
    }
  }

  toggleMode() {
    this.mode = this.mode === 'AUTO' ? 'M' : 'AUTO';
    if (this.mode === 'AUTO' && this.activeDial === 'iso') {
      this.activeDial = 'zoom';
    }
    return this.mode;
  }

  computeSceneEV({ nightMix, sunElevation, cloudCover, isFlashActive = false }) {
    const elevT = THREE.MathUtils.clamp((sunElevation - 10) / 48, 0, 1);
    const dayEV = THREE.MathUtils.lerp(10.2, 13.8, elevT) - cloudCover * 1.3;
    const nightEV = 4.9 - cloudCover * 0.6;
    let ev = THREE.MathUtils.lerp(dayEV, nightEV, THREE.MathUtils.clamp(nightMix, 0, 1));
    if (isFlashActive) {
      ev += 3.2 * THREE.MathUtils.clamp(nightMix + 0.25, 0, 1);
    }
    return ev;
  }

  getDofMetrics() {
    const f = this.focalLength / 1000;
    const N = this.fStop;
    const coc = 0.00003;
    const H = (f * f) / (N * coc) + f;
    const s = this.focusDistance;

    const near = (H * s) / (H + (s - f));
    const far = s < H ? (H * s) / Math.max(0.05, H - (s - f)) : Infinity;
    const totalSpan = Number.isFinite(far) ? Math.max(0.12, far - near) : Infinity;
    const bokehFactor = ((this.focalLength / 55) / this.fStop) * 1.45 * this.dofStrength;

    return { near, far, totalSpan, hyperfocal: H, bokehFactor };
  }

  getIsoGrain() {
    if (this.iso <= 400) return 0.008;
    const stopsAbove400 = Math.log2(this.iso / 400);
    return THREE.MathUtils.clamp(0.014 + stopsAbove400 * 0.023, 0, 0.15);
  }

  getSafeHandheldShutterDenom(posture = 'stand') {
    const postureMult = posture === 'prone' ? 0.38 : posture === 'crouch' ? 0.62 : 1.0;
    const braceMult = this.isBracing && this.breathStamina > 0.08 ? 0.45 : 1.0;
    return Math.max(15, this.focalLength * postureMult * braceMult);
  }

  update(dt, elapsed, { nightMix, sunElevation, cloudCover, posture, playerSpeed }) {
    if (this.shutterCooldown > 0) this.shutterCooldown = Math.max(0, this.shutterCooldown - dt);
    if (this.shutterFlash > 0) this.shutterFlash = Math.max(0, this.shutterFlash - dt * 5.2);
    if (this.strobeIntensity > 0) this.strobeIntensity = Math.max(0, this.strobeIntensity - dt * 7.5);
    if (this.afLockTimer > 0) {
      this.afLockTimer -= dt;
      if (this.afLockTimer <= 0 && this.afState === 'locked') {
        this.afState = 'idle';
      }
    }

    this.focalLength = THREE.MathUtils.lerp(this.focalLength, this.targetFocalLength, Math.min(1, dt * 11));
    this.focusDistance = THREE.MathUtils.lerp(this.focusDistance, this.targetFocusDistance, Math.min(1, dt * 12));

    if (this.isAiming && this.isBracing && this.breathStamina > 0) {
      this.breathStamina = Math.max(0, this.breathStamina - dt * 0.24);
      if (this.breathStamina <= 0.01) this.isBracing = false;
    } else {
      this.breathStamina = Math.min(1, this.breathStamina + dt * 0.18);
    }

    this.sceneEV = this.computeSceneEV({
      nightMix,
      sunElevation,
      cloudCover,
      isFlashActive: this.flashEnabled && this.strobeIntensity > 0.1,
    });

    // Smart AUTO-ISO mode: User keeps total hands-on control of Aperture AND Shutter,
    // while ISO smoothly floats (100..12800) to maintain natural exposure near 0 EV!
    if (this.mode === 'AUTO') {
      const N = this.fStop;
      const sd = this.shutterDenom;
      let bestIsoIdx = 0;
      let bestErr = Infinity;
      for (let ii = 0; ii < ISO_VALUES.length; ii++) {
        const iso = ISO_VALUES[ii];
        const camEV = Math.log2(N * N * sd) - Math.log2(iso / 100);
        const err = Math.abs(this.sceneEV - camEV);
        if (err < bestErr) {
          bestErr = err;
          bestIsoIdx = ii;
        }
      }
      this.isoIndex = bestIsoIdx;
    }

    const camEV = Math.log2(this.fStop * this.fStop * this.shutterDenom) - Math.log2(this.iso / 100);
    this.exposureDeltaEV = THREE.MathUtils.clamp(this.sceneEV - camEV, -4.0, 4.0);

    // Handheld telephoto breathing & micro-sway
    this.swayPhase += dt * (this.isBracing ? 0.55 : 1.45);
    const zoomScale = Math.pow(this.focalLength / 50, 0.92);
    const postureMult = posture === 'prone' ? 0.25 : posture === 'crouch' ? 0.55 : 1.0;
    const braceMult = this.isBracing ? 0.2 : 1.0;
    const moveMult = 1.0 + Math.min(2.2, playerSpeed * 0.75);
    const amp = (this.isAiming ? 0.0011 : 0) * zoomScale * postureMult * braceMult * moveMult;

    this.swayX = (Math.sin(this.swayPhase * 1.15) * 0.7 + Math.cos(this.swayPhase * 2.4) * 0.3) * amp;
    this.swayY = (Math.cos(this.swayPhase * 0.92) * 0.75 + Math.sin(this.swayPhase * 1.95) * 0.25) * amp;

    const safeDenom = this.getSafeHandheldShutterDenom(posture);
    const shutterRatio = safeDenom / this.shutterDenom;
    const motionFactor = playerSpeed * 0.35;
    this.currentShakeLevel = THREE.MathUtils.clamp((shutterRatio - 0.85) * 0.65 + motionFactor, 0, 1.2);
  }
}
