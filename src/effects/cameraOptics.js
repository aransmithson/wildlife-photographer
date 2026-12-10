import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Real-Time Optical Post-Processing Pipeline (WebGL RenderTarget + DepthTexture)
// Implements:
//  - True Depth-of-Field Bokeh (16-tap Vogel disc driven by Aperture, Focal Length & Focus Dist)
//  - Exposure Compensation (EV stops with filmic highlight rolloff)
//  - High-ISO Sensor Grain
//  - Slow-Shutter Handheld Motion Blur
//  - Live Focus Peaking Highlight (automatically disabled during photo capture)
//  - Optical Lens Vignette & Night Strobe Flash Falloff
// ---------------------------------------------------------------------------
export class CameraOpticsRenderer {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = width;
    this.height = height;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rtW = Math.max(2, Math.floor(width * dpr));
    const rtH = Math.max(2, Math.floor(height * dpr));

    this.depthTexture = new THREE.DepthTexture(rtW, rtH);
    this.depthTexture.type = THREE.UnsignedIntType;

    this.renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true,
      depthTexture: this.depthTexture,
    });

    this.orthoScene = new THREE.Scene();
    this.orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.uniforms = {
      tDiffuse: { value: this.renderTarget.texture },
      tDepth: { value: this.depthTexture },
      uResolution: { value: new THREE.Vector2(rtW, rtH) },
      uNear: { value: 0.1 },
      uFar: { value: 240.0 },
      uFocusDist: { value: 12.0 },
      uBokehRadius: { value: 0.0 },
      uExposureEV: { value: 0.0 },
      uIsoGrain: { value: 0.01 },
      uMotionBlur: { value: 0.0 },
      uVignette: { value: 0.25 },
      uFocusPeaking: { value: 0.0 },
      uFlash: { value: 0.0 },
      uTime: { value: 0.0 },
      uActive: { value: 0.0 },
    };

    const quadMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        #include <packing>

        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uNear;
        uniform float uFar;
        uniform float uFocusDist;
        uniform float uBokehRadius;
        uniform float uExposureEV;
        uniform float uIsoGrain;
        uniform float uMotionBlur;
        uniform float uVignette;
        uniform float uFocusPeaking;
        uniform float uFlash;
        uniform float uTime;
        uniform float uActive;

        varying vec2 vUv;

        float getLinearDepth(vec2 uv) {
          float fragCoordZ = texture2D(tDepth, uv).x;
          float viewZ = perspectiveDepthToViewZ(fragCoordZ, uNear, uFar);
          return -viewZ;
        }

        float computeCoC(float depth) {
          // Physical thin-lens style Circle of Confusion proportional to |1/focus - 1/depth|
          float safeD = max(depth, 0.2);
          float safeF = max(uFocusDist, 0.5);
          float raw = abs(safeD - safeF) / max(safeD * 0.65 + safeF * 0.35, 1.0);
          // Sky dome at far distance gets smooth background bokeh
          if (depth > uFar * 0.72) {
            raw = clamp(1.0 - safeF / 55.0, 0.25, 1.0);
          }
          return clamp(raw * uBokehRadius, 0.0, 1.0);
        }

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        vec3 applyFilmicExposure(vec3 col, float ev) {
          float gain = pow(2.0, clamp(ev, -3.6, 3.6) * 0.65);
          vec3 exposed = col * gain;
          // Gentle highlight bloom when strongly overexposed
          if (ev > 0.6) {
            float over = smoothstep(0.6, 3.2, ev);
            exposed += vec3(0.18) * over;
          }
          return max(exposed, vec3(0.0));
        }

        void main() {
          vec3 baseCol = texture2D(tDiffuse, vUv).rgb;

          if (uActive < 0.01) {
            gl_FragColor = vec4(baseCol, 1.0);
            return;
          }

          vec2 texel = 1.0 / uResolution;
          float centerDepth = getLinearDepth(vUv);
          float centerCoC = computeCoC(centerDepth);

          // 1. 16-Tap Vogel Disc Bokeh Depth of Field
          vec3 accum = baseCol;
          float totalW = 1.0;
          float maxBlurPx = 11.5 * centerCoC * uActive;

          if (maxBlurPx > 0.35) {
            const float GOLDEN_ANGLE = 2.39996323;
            for (int i = 1; i <= 16; i++) {
              float fi = float(i);
              float r = sqrt(fi / 16.0) * maxBlurPx;
              float theta = fi * GOLDEN_ANGLE;
              vec2 offset = vec2(cos(theta), sin(theta)) * r * texel;
              vec2 sampleUv = clamp(vUv + offset, vec2(0.001), vec2(0.999));

              float sDepth = getLinearDepth(sampleUv);
              float sCoC = computeCoC(sDepth);
              // Prevent sharp foreground edges from bleeding into blurred background unnaturally
              float w = (sDepth < centerDepth - 0.4) ? smoothstep(0.02, 0.25, sCoC) : 1.0;
              w = max(w, 0.15);

              vec3 sCol = texture2D(tDiffuse, sampleUv).rgb;
              // Slight highlight bokeh pop on bright dappled sunlight spots
              float lum = dot(sCol, vec3(0.299, 0.587, 0.114));
              float bokehWeight = w * (1.0 + smoothstep(0.72, 1.0, lum) * 0.55);

              accum += sCol * bokehWeight;
              totalW += bokehWeight;
            }
          }
          vec3 col = accum / totalW;

          // 2. Slow-Shutter Handheld Motion Blur
          if (uMotionBlur > 0.04) {
            vec2 dir = vec2(cos(uTime * 3.1), sin(uTime * 2.7)) * texel * uMotionBlur * 14.0;
            vec3 mb = col * 0.4;
            mb += texture2D(tDiffuse, clamp(vUv + dir * 0.5, 0.001, 0.999)).rgb * 0.2;
            mb += texture2D(tDiffuse, clamp(vUv - dir * 0.5, 0.001, 0.999)).rgb * 0.2;
            mb += texture2D(tDiffuse, clamp(vUv + dir, 0.001, 0.999)).rgb * 0.1;
            mb += texture2D(tDiffuse, clamp(vUv - dir, 0.001, 0.999)).rgb * 0.1;
            col = mix(col, mb, clamp(uMotionBlur * 0.85, 0.0, 0.85));
          }

          // 3. Night Flash illumination falloff (stronger on close subjects)
          if (uFlash > 0.01) {
            float distAtten = clamp(1.0 - centerDepth / 18.0, 0.0, 1.0);
            col += col * uFlash * distAtten * 1.45 + vec3(0.05) * uFlash * distAtten;
          }

          // 4. Exposure Triangle Gain (Aperture + Shutter + ISO vs Ambient Light)
          col = mix(col, applyFilmicExposure(col, uExposureEV), uActive);

          // 5. High-ISO Sensor Grain
          if (uIsoGrain > 0.005) {
            float n = hash12(vUv * uResolution + fract(uTime * 37.3) * 100.0) - 0.5;
            float n2 = hash12(vUv * uResolution * 0.8 + fract(uTime * 19.7) * 100.0) - 0.5;
            vec3 grain = vec3(n, n * 0.9 + n2 * 0.1, n2 * 0.85 + n * 0.15) * uIsoGrain * 1.85;
            col = max(col + grain * uActive, vec3(0.0));
          }

          // 6. Optical Lens Vignette
          vec2 p = vUv - 0.5;
          float vig = smoothstep(0.84, 0.26, length(p * vec2(1.12, 1.0)));
          col *= mix(1.0, mix(1.0 - uVignette, 1.0, vig), uActive);

          // 7. Live Focus Peaking Overlay (highlights crisp edges right inside the sharp focus plane!)
          if (uFocusPeaking > 0.5 && centerCoC < 0.095 && centerDepth < uFar * 0.6) {
            vec3 cL = texture2D(tDiffuse, vUv - vec2(texel.x * 1.5, 0.0)).rgb;
            vec3 cR = texture2D(tDiffuse, vUv + vec2(texel.x * 1.5, 0.0)).rgb;
            vec3 cU = texture2D(tDiffuse, vUv + vec2(0.0, texel.y * 1.5)).rgb;
            vec3 cD = texture2D(tDiffuse, vUv - vec2(0.0, texel.y * 1.5)).rgb;
            float edge = length(cR - cL) + length(cU - cD);
            float peakMask = smoothstep(0.24, 0.52, edge) * (1.0 - centerCoC / 0.095);
            col = mix(col, vec3(0.98, 0.84, 0.32), peakMask * 0.72);
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
    this.orthoScene.add(quad);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rtW = Math.max(2, Math.floor(width * dpr));
    const rtH = Math.max(2, Math.floor(height * dpr));
    this.renderTarget.setSize(rtW, rtH);
    this.uniforms.uResolution.value.set(rtW, rtH);
  }

  render(scene, camera, opts = {}) {
    const {
      active = false,
      focusDist = 12,
      bokehRadius = 0,
      exposureEV = 0,
      isoGrain = 0,
      motionBlur = 0,
      vignette = 0.2,
      focusPeaking = false,
      flash = 0,
      time = 0,
    } = opts;

    if (!active) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
      return;
    }

    this.uniforms.uNear.value = camera.near;
    this.uniforms.uFar.value = camera.far;
    this.uniforms.uFocusDist.value = focusDist;
    this.uniforms.uBokehRadius.value = bokehRadius;
    this.uniforms.uExposureEV.value = exposureEV;
    this.uniforms.uIsoGrain.value = isoGrain;
    this.uniforms.uMotionBlur.value = motionBlur;
    this.uniforms.uVignette.value = vignette;
    this.uniforms.uFocusPeaking.value = focusPeaking ? 1.0 : 0.0;
    this.uniforms.uFlash.value = flash;
    this.uniforms.uTime.value = time;
    this.uniforms.uActive.value = 1.0;

    // Pass 1: Scene -> Offscreen Color + Depth
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    // Pass 2: Optical Post-Processing -> Screen
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.orthoScene, this.orthoCamera);
  }

  /**
   * Captures a clean 4:3 / 3:2 framed photograph DataURL (with Focus Peaking turned OFF,
   * while keeping authentic Bokeh DOF, Exposure, ISO Grain, Motion Blur & Strobe Flash!)
   */
  capturePhotoDataUrl(scene, camera, opts, maxWidth = 960) {
    // Re-render cleanly without focus peaking overlay
    this.render(scene, camera, { ...opts, active: true, focusPeaking: false });

    const srcCanvas = this.renderer.domElement;
    const targetAspect = 3 / 2;
    const srcW = srcCanvas.width;
    const srcH = srcCanvas.height;
    const srcAspect = srcW / srcH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > targetAspect) {
      sw = Math.round(srcH * targetAspect);
      sx = Math.round((srcW - sw) * 0.5);
    } else {
      sh = Math.round(srcW / targetAspect);
      sy = Math.round((srcH - sh) * 0.5);
    }

    const outW = Math.min(maxWidth, sw);
    const outH = Math.round(outW / targetAspect);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

    return outCanvas.toDataURL('image/jpeg', 0.86);
  }
}
