import * as THREE from 'three';

// ---------------------------------------------------------------------------
// DSLR / Mirrorless Camera Optics System
// Real Exposure Triangle (Aperture, Shutter Speed, ISO), Optical Zoom (Focal Length),
// Thin-Lens Depth of Field, Autofocus / Manual Focus, Handheld Telephoto Sway & Brace
// ---------------------------------------------------------------------------
export const F_STOPS = [1.4, 1.8, 2.0, 2.8, 4.0, 5.6, 8.0, 11, 16, 22];
export const SHUTTER_DENOMS = [4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2]; // 1/N seconds
export const ISO_VALUES = [100, 200, 400, 800, 1600, 3200, 6400, 12800];
export const FOCAL_PRESETS = [28, 35, 50, 85, 135, 200, 300, 400];

export class CameraSystem {
  constructor() {
    this.isAiming = false;
    this.mode = 'A'; // 'A' = Aperture Priority (auto-balances shutter/ISO), 'M' = Full Manual

    this.focalLength = 85; // mm (28mm .. 400mm)
    this.targetFocalLength = 85;
    this.apertureIndex = 3; // f/2.8
    this.shutterIndex = 3; // 1/500s
    this.isoIndex = 2; // ISO 400

    this.focusDistance = 12.0; // meters (0.8 .. 80)
    this.targetFocusDistance = 12.0;
    this.focusMode = 'AF-S'; // 'AF-S' | 'MF'
    this.dofStrength = 1.0; // 0.0 .. 1.6 visual DOF intensity slider

    // Helpful wildlife photography toggles
    this.gridEnabled = true;
    this.focusPeaking = true;
    this.silentShutter = false;
    this.flashEnabled = false;

    // Handheld sway & breath-bracing
    this.isBracing = false;
    this.breathStamina = 1.0; // 0..1
    this.swayPhase = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.currentShakeLevel = 0; // angular motion per frame

    // Live metering state
    this.sceneEV = 12.0;
    this.exposureDeltaEV = 0.0;
    this.afState = 'idle'; // 'idle' | 'locking' | 'locked' | 'missed'
    this.afLockTimer = 0;
    this.afTargetName = null;

    // Shutter visual flash / cooldown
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

  get fovForFocalLength() {
    // 35mm full-frame vertical FOV (24mm sensor height), scaled slightly for comfortable 16:9 game framing
    const sensorH = 26.5;
    const rad = 2 * Math.atan(sensorH / (2 * this.focalLength));
    return THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(rad), 4.2, 54);
  }

  stepAperture(delta) {
    this.apertureIndex = THREE.MathUtils.clamp(this.apertureIndex + delta, 0, F_STOPS.length - 1);
  }

  stepShutter(delta) {
    // delta > 0 = faster shutter (lower index)
    this.shutterIndex = THREE.MathUtils.clamp(this.shutterIndex - delta, 0, SHUTTER_DENOMS.length - 1);
    if (this.mode === 'A') this.mode = 'M';
  }

  stepISO(delta) {
    this.isoIndex = THREE.MathUtils.clamp(this.isoIndex + delta, 0, ISO_VALUES.length - 1);
    if (this.mode === 'A') this.mode = 'M';
  }

  adjustZoom(deltaSteps) {
    // Logarithmic zoom feel so 28->50 feels as smooth as 200->400
    const factor = Math.pow(1.14, deltaSteps);
    this.targetFocalLength = THREE.MathUtils.clamp(this.targetFocalLength * factor, 28, 400);
  }

  adjustFocus(deltaMeters) {
    // Scale adjustment step smoothly with current focus distance (fine near macro, faster far away)
    const scaled = deltaMeters * Math.max(0.25, this.targetFocusDistance * 0.14);
    this.targetFocusDistance = THREE.MathUtils.clamp(this.targetFocusDistance + scaled, 0.8, 75.0);
    this.focusMode = 'MF';
    this.afState = 'idle';
  }

  setFocusDistanceDirect(meters, fromAF = false, targetName = null) {
    this.targetFocusDistance = THREE.MathUtils.clamp(meters, 0.8, 75.0);
    if (fromAF) {
      this.afState = 'locked';
      this.afLockTimer = 1.6;
      this.afTargetName = targetName;
    }
  }

  toggleMode() {
    this.mode = this.mode === 'A' ? 'M' : 'A';
    return this.mode;
  }

  toggleFocusMode() {
    this.focusMode = this.focusMode === 'AF-S' ? 'MF' : 'AF-S';
    return this.focusMode;
  }

  /**
   * Computes realistic ambient scene Exposure Value (EV100) from lighting & weather
   */
  computeSceneEV({ nightMix, sunElevation, cloudCover, isFlashActive = false }) {
    // Daylight midday ~13.8 EV, Golden/Dawn ~10.6 EV, Moonlit night ~4.8 EV
    const elevT = THREE.MathUtils.clamp((sunElevation - 10) / 48, 0, 1);
    const dayEV = THREE.MathUtils.lerp(10.2, 13.8, elevT) - cloudCover * 1.3;
    const nightEV = 4.9 - cloudCover * 0.6;
    let ev = THREE.MathUtils.lerp(dayEV, nightEV, THREE.MathUtils.clamp(nightMix, 0, 1));
    if (isFlashActive) {
      ev += 3.2 * THREE.MathUtils.clamp(nightMix + 0.25, 0, 1);
    }
    return ev;
  }

  /**
   * Thin-lens Depth-of-Field range around current focusDistance
   */
  getDofMetrics() {
    const f = this.focalLength / 1000; // meters
    const N = this.fStop;
    const coc = 0.00003; // 30um 35mm circle of confusion
    const H = (f * f) / (N * coc) + f; // hyperfocal distance in meters
    const s = this.focusDistance;

    const near = (H * s) / (H + (s - f));
    const far = s < H ? (H * s) / Math.max(0.05, H - (s - f)) : Infinity;
    const totalSpan = Number.isFinite(far) ? Math.max(0.12, far - near) : Infinity;

    // Shader aperture blur radius factor (stronger at wide aperture + long telephoto)
    const bokehFactor = ((this.focalLength / 55) / this.fStop) * 1.45 * this.dofStrength;

    return { near, far, totalSpan, hyperfocal: H, bokehFactor };
  }

  /**
   * Computes how much sensor grain high ISO introduces (0 at ISO 100..400, ramps smoothly up to ISO 12800)
   */
  getIsoGrain() {
    if (this.iso <= 400) return 0.008;
    const stopsAbove400 = Math.log2(this.iso / 400); // 1..5
    return THREE.MathUtils.clamp(0.015 + stopsAbove400 * 0.024, 0, 0.16);
  }

  /**
   * Minimum safe handheld shutter denominator based on the 1 / focal-length reciprocity rule
   * Crouching or prone bracing lowers required shutter speed!
   */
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

    // Smooth optical zoom & focus ring motor
    this.focalLength = THREE.MathUtils.lerp(this.focalLength, this.targetFocalLength, Math.min(1, dt * 11));
    this.focusDistance = THREE.MathUtils.lerp(this.focusDistance, this.targetFocusDistance, Math.min(1, dt * 12));

    // Breath-hold bracing stamina
    if (this.isAiming && this.isBracing && this.breathStamina > 0) {
      this.breathStamina = Math.max(0, this.breathStamina - dt * 0.24);
      if (this.breathStamina <= 0.01) this.isBracing = false;
    } else {
      this.breathStamina = Math.min(1, this.breathStamina + dt * 0.18);
    }

    // Compute scene EV
    this.sceneEV = this.computeSceneEV({
      nightMix,
      sunElevation,
      cloudCover,
      isFlashActive: this.flashEnabled && this.strobeIntensity > 0.1,
    });

    // In Aperture Priority ('A'), automatically choose shutter & ISO to keep exposure near 0 EV
    if (this.mode === 'A') {
      const N = this.fStop;
      const safeShutter = this.getSafeHandheldShutterDenom(posture);
      // Target: log2(N^2 * shutter) - log2(ISO/100) ≈ sceneEV
      // Try ISO 100..6400 to keep shutter >= safeShutter where possible
      let bestShutterIdx = this.shutterIndex;
      let bestIsoIdx = 0;
      let bestErr = Infinity;

      for (let ii = 0; ii < ISO_VALUES.length; ii++) {
        const iso = ISO_VALUES[ii];
        const idealShutter = (Math.pow(2, this.sceneEV) * (iso / 100)) / (N * N);
        // Find closest shutter speed
        for (let si = 0; si < SHUTTER_DENOMS.length; si++) {
          const sd = SHUTTER_DENOMS[si];
          const camEV = Math.log2(N * N * sd) - Math.log2(iso / 100);
          const evErr = Math.abs(this.sceneEV - camEV);
          const shakePenalty = sd < safeShutter ? (safeShutter - sd) / safeShutter * 1.4 : 0;
          const isoPenalty = ii * 0.16;
          const cost = evErr * 2.2 + shakePenalty + isoPenalty;
          if (cost < bestErr) {
            bestErr = cost;
            bestShutterIdx = si;
            bestIsoIdx = ii;
          }
        }
      }
      this.shutterIndex = bestShutterIdx;
      this.isoIndex = bestIsoIdx;
    }

    const camEV = Math.log2(this.fStop * this.fStop * this.shutterDenom) - Math.log2(this.iso / 100);
    // Positive exposureDeltaEV = image is BRIGHTER (overexposed), Negative = DARKER (underexposed)
    this.exposureDeltaEV = THREE.MathUtils.clamp(this.sceneEV - camEV, -4.0, 4.0);

    // Handheld telephoto breathing & micro-sway
    this.swayPhase += dt * (this.isBracing ? 0.55 : 1.45);
    const zoomScale = Math.pow(this.focalLength / 50, 0.92);
    const postureMult = posture === 'prone' ? 0.25 : posture === 'crouch' ? 0.55 : 1.0;
    const braceMult = this.isBracing ? 0.2 : 1.0;
    const moveMult = 1.0 + Math.min(2.2, playerSpeed * 0.75);
    const amp = (this.isAiming ? 0.0012 : 0) * zoomScale * postureMult * braceMult * moveMult;

    this.swayX = (Math.sin(this.swayPhase * 1.15) * 0.7 + Math.cos(this.swayPhase * 2.4) * 0.3) * amp;
    this.swayY = (Math.cos(this.swayPhase * 0.92) * 0.75 + Math.sin(this.swayPhase * 1.95) * 0.25) * amp;

    // Effective handheld shake blur factor (0 = tack sharp, 1 = noticeable motion blur)
    const safeDenom = this.getSafeHandheldShutterDenom(posture);
    const shutterRatio = safeDenom / this.shutterDenom;
    const motionFactor = playerSpeed * 0.35;
    this.currentShakeLevel = THREE.MathUtils.clamp((shutterRatio - 0.85) * 0.65 + motionFactor, 0, 1.2);
  }
}
