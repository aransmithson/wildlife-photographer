import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Automated Wildlife Photography Critic & Scoring Engine
// Evaluates captured photographs across Framing, Focus/DOF, Exposure/ISO,
// Motion Sharpness, and Artistic Composition/Context (0 - 100 pts, 1 - 5 Stars)
// ---------------------------------------------------------------------------
const _raycaster = new THREE.Raycaster();
const _vCenter = new THREE.Vector3();
const _vHead = new THREE.Vector3();
const _vProj = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _animalFwd = new THREE.Vector3();

function projectToPhotoUV(worldPos, camera, cropRatioX) {
  _vProj.copy(worldPos).project(camera);
  // NDC x is [-1, 1]; apply 3:2 crop ratio if viewport is wider than 3:2
  const ndcX = _vProj.x / cropRatioX;
  const ndcY = _vProj.y;
  return {
    u: (ndcX + 1) * 0.5,
    v: (1 - ndcY) * 0.5,
    z: _vProj.z,
    inFront: _vProj.z > -1 && _vProj.z < 1,
  };
}

export function evaluatePhotograph({
  camera,
  cameraSystem,
  animals,
  occlusionMeshes,
  timeWindow,
  rainIntensity,
  viewportAspect,
}) {
  const targetAspect = 3 / 2;
  const cropRatioX = viewportAspect > targetAspect ? targetAspect / viewportAspect : 1.0;

  const camPos = camera.position;
  const visibleSubjects = [];

  for (const a of animals) {
    if (!a.active) continue;

    const r = a.species.sizeRadius * a.scale;
    const h = a.species.headHeight * a.scale;
    _vCenter.set(a.x, a.y + h * 0.55, a.z);
    _vHead.set(a.x, a.y + h * 0.88, a.z);

    const dist = camPos.distanceTo(_vCenter);
    if (dist > 82 || dist < 0.5) continue;

    const pCenter = projectToPhotoUV(_vCenter, camera, cropRatioX);
    if (!pCenter.inFront) continue;
    if (pCenter.u < 0.03 || pCenter.u > 0.97 || pCenter.v < 0.03 || pCenter.v > 0.97) continue;

    // Occlusion check (cast rays to body center & head against trunks/boulders/terrain)
    let clearHits = 0;
    for (const pt of [_vCenter, _vHead]) {
      _toCam.copy(pt).sub(camPos);
      const d = _toCam.length();
      _raycaster.set(camPos, _toCam.normalize());
      _raycaster.far = Math.max(0.2, d - r * 0.9);
      const hits = _raycaster.intersectObjects(occlusionMeshes, false);
      if (hits.length === 0) clearHits++;
    }
    if (clearHits === 0) continue; // completely hidden behind a tree/hill

    // Estimate angular vertical height of animal inside the 3:2 frame
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const frameHeightAtDist = 2 * dist * Math.tan(fovRad * 0.5);
    const fillRatio = THREE.MathUtils.clamp((Math.max(h, r * 1.45) / frameHeightAtDist), 0.01, 1.5);

    // Eye contact / facing camera check
    _animalFwd.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    _toCam.set(camPos.x - a.x, 0, camPos.z - a.z).normalize();
    const facingDot = _animalFwd.dot(_toCam); // 1 = looking straight at camera, 0 = profile, -1 = rear

    // Score priority to select primary subject
    const centerBias = 1 - Math.hypot(pCenter.u - 0.5, pCenter.v - 0.5);
    const priority = fillRatio * 1.8 + centerBias * 0.6 + (clearHits === 2 ? 0.4 : 0);

    visibleSubjects.push({
      animal: a,
      dist,
      u: pCenter.u,
      v: pCenter.v,
      fillRatio,
      facingDot,
      visibility: clearHits / 2,
      priority,
    });
  }

  visibleSubjects.sort((a, b) => b.priority - a.priority);
  const primary = visibleSubjects[0] || null;

  // Scenic landscape shot if no animal is framed
  if (!primary) {
    const evErr = Math.abs(cameraSystem.exposureDeltaEV);
    const expScore = Math.round(THREE.MathUtils.clamp(20 - evErr * 7.5, 2, 20));
    const sharpScore = Math.round(THREE.MathUtils.clamp(15 - cameraSystem.currentShakeLevel * 12, 3, 15));
    const lightBonus = timeWindow === 'dusk' || timeWindow === 'dawn' ? 14 : timeWindow === 'night' ? 12 : 9;
    const total = Math.min(48, expScore + sharpScore + lightBonus);

    return {
      speciesId: null,
      speciesName: 'Woodland Landscape',
      latinName: 'No wildlife detected in frame',
      behavior: 'scenic',
      totalScore: total,
      stars: total >= 38 ? 2 : 1,
      grade: 'Scenic Study',
      breakdown: {
        framing: 0,
        focus: 10,
        exposure: expScore,
        sharpness: sharpScore,
        artistry: lightBonus,
      },
      critiques: [
        'No wildlife clearly visible in this frame—stalk closer or zoom in on an animal.',
        evErr < 0.6
          ? 'Nice ambient exposure on the woodland scenery.'
          : cameraSystem.exposureDeltaEV > 0
            ? 'Highlights are bright—stop down aperture or raise shutter speed.'
            : 'Scene is underexposed—widen aperture, slow shutter, or raise ISO.',
      ],
      exif: buildExif(cameraSystem, timeWindow),
    };
  }

  const sp = primary.animal.species;
  const critiques = [];

  // -------------------------------------------------------------------------
  // 1. FRAMING & SUBJECT PRESENCE (0 - 25 pts)
  // -------------------------------------------------------------------------
  let framingScore = 0;
  if (primary.fillRatio >= 0.16 && primary.fillRatio <= 0.64) {
    framingScore = 24;
    critiques.push(`Ideal subject framing on the ${sp.name}.`);
  } else if (primary.fillRatio < 0.16) {
    framingScore = Math.round(THREE.MathUtils.lerp(6, 22, primary.fillRatio / 0.16));
    critiques.push(`Subject is a bit distant—zoom in (scroll) or stalk closer.`);
  } else {
    framingScore = Math.round(THREE.MathUtils.lerp(22, 11, Math.min(1, (primary.fillRatio - 0.64) / 0.6)));
    critiques.push(`Very tight crop—zoom out slightly for breathing room.`);
  }
  if (primary.visibility < 1) {
    framingScore = Math.max(4, framingScore - 5);
    critiques.push('Partially obscured by foliage or a tree trunk.');
  }
  // Margin check
  const edgeMargin = Math.min(primary.u, 1 - primary.u, primary.v, 1 - primary.v);
  if (edgeMargin < 0.1) framingScore = Math.max(4, framingScore - 4);
  framingScore = THREE.MathUtils.clamp(framingScore, 0, 25);

  // -------------------------------------------------------------------------
  // 2. FOCUS SHARPNESS & DEPTH OF FIELD (0 - 20 pts)
  // -------------------------------------------------------------------------
  const dof = cameraSystem.getDofMetrics();
  const focusErr = Math.abs(primary.dist - cameraSystem.focusDistance);
  const inDofBand = primary.dist >= dof.near * 0.92 && primary.dist <= dof.far * 1.08;
  const relErr = focusErr / Math.max(1.2, primary.dist * 0.25);

  let focusScore = 0;
  if (inDofBand || relErr < 0.22) {
    focusScore = 18;
    // Bokeh isolation bonus when aperture is wide (f/1.4..f/4) and subject is tack-sharp!
    if (cameraSystem.fStop <= 4.0 && primary.dist < 38) {
      focusScore = 20;
      critiques.push(`Razor-sharp focus with creamy f/${cameraSystem.fStop} bokeh separation!`);
    } else {
      critiques.push('Crisp focus locked cleanly on the subject.');
    }
  } else {
    focusScore = Math.round(THREE.MathUtils.clamp(17 - relErr * 14, 2, 16));
    const hint = cameraSystem.focusDistance < primary.dist ? 'front-focused' : 'back-focused';
    critiques.push(`Slightly ${hint} (${cameraSystem.focusDistance.toFixed(1)}m vs ${primary.dist.toFixed(1)}m)—use R for Autofocus or Q/E focus ring.`);
  }

  // -------------------------------------------------------------------------
  // 3. EXPOSURE & ISO CLARITY (0 - 20 pts)
  // -------------------------------------------------------------------------
  const evErr = Math.abs(cameraSystem.exposureDeltaEV);
  let exposureScore = Math.round(THREE.MathUtils.clamp(20 - Math.max(0, evErr - 0.35) * 6.5, 2, 20));
  // Mild grain penalty only at very high ISO (3200+)
  const grainPenalty = cameraSystem.iso >= 6400 ? 3 : cameraSystem.iso >= 3200 ? 1 : 0;
  exposureScore = Math.max(1, exposureScore - grainPenalty);

  if (evErr > 1.0) {
    critiques.push(
      cameraSystem.exposureDeltaEV > 0
        ? `Overexposed (+${cameraSystem.exposureDeltaEV.toFixed(1)} EV)—stop down aperture or raise shutter speed.`
        : `Underexposed (${cameraSystem.exposureDeltaEV.toFixed(1)} EV)—open aperture, slow shutter, or raise ISO.`
    );
  } else if (grainPenalty >= 3) {
    critiques.push(`Well exposed, though ISO ${cameraSystem.iso} added noticeable grain.`);
  }

  // -------------------------------------------------------------------------
  // 4. SHARPNESS & MOTION FREEZE (0 - 15 pts)
  // -------------------------------------------------------------------------
  const animalSpeed = primary.animal.currentSpeed || 0;
  const neededMotionShutter = animalSpeed > 4.5 ? 1000 : animalSpeed > 1.4 ? 250 : 60;
  const motionBlurErr =
    cameraSystem.shutterDenom < neededMotionShutter
      ? (neededMotionShutter - cameraSystem.shutterDenom) / neededMotionShutter
      : 0;
  const totalBlur = cameraSystem.currentShakeLevel * 0.75 + motionBlurErr * 0.9;
  const sharpnessScore = Math.round(THREE.MathUtils.clamp(15 - totalBlur * 13, 2, 15));

  if (animalSpeed > 4.5 && motionBlurErr < 0.1) {
    critiques.push(`Action frozen cleanly at ${cameraSystem.shutterLabel}!`);
  } else if (totalBlur > 0.35) {
    critiques.push('Slight motion blur—hold Shift to brace or choose a faster shutter speed.');
  }

  // -------------------------------------------------------------------------
  // 5. COMPOSITION, POSE & CONTEXT ARTISTRY (0 - 20 pts)
  // -------------------------------------------------------------------------
  let artistryScore = 6;

  // Rule of Thirds proximity (distance to nearest 1/3 intersection)
  const thirds = [
    [1 / 3, 1 / 3],
    [2 / 3, 1 / 3],
    [1 / 3, 2 / 3],
    [2 / 3, 2 / 3],
  ];
  let bestThirdDist = Infinity;
  for (const [tx, ty] of thirds) {
    const d = Math.hypot(primary.u - tx, primary.v - ty);
    if (d < bestThirdDist) bestThirdDist = d;
  }
  if (bestThirdDist < 0.14) {
    artistryScore += 4;
    critiques.push('Strong Rule-of-Thirds composition!');
  } else if (Math.hypot(primary.u - 0.5, primary.v - 0.5) < 0.12) {
    artistryScore += 2;
  }

  // Eye contact / dynamic profile
  if (primary.facingDot > 0.55) {
    artistryScore += 4;
    critiques.push('Captivating eye contact with the lens!');
  } else if (primary.facingDot > -0.15) {
    artistryScore += 2;
  } else {
    critiques.push('Shot from behind—try repositioning for a side profile or eye contact.');
  }

  // Natural behavior & atmospheric lighting bonus
  const beh = primary.animal.behavior;
  if (['drinking', 'swimming', 'wading', 'perched', 'inFlight', 'grazing'].includes(beh)) {
    artistryScore += 3;
  } else if (beh === 'curled') {
    artistryScore += 1;
    critiques.push('The hedgehog curled up—wait patiently for it to uncurl for a 5★ portrait.');
  }

  if (timeWindow === 'dusk' || timeWindow === 'dawn') {
    artistryScore += 3;
  } else if (timeWindow === 'night' && sp.activeTimes.includes('night')) {
    artistryScore += 3;
  } else if (rainIntensity > 0.25 && sp.rainBonus) {
    artistryScore += 4;
    critiques.push('Rare wet-weather encounter captured in the rain!');
  }

  if (visibleSubjects.length >= 2) {
    artistryScore += 3;
    critiques.push(`Bonus: ${visibleSubjects.length} woodland creatures framed together!`);
  }

  artistryScore = THREE.MathUtils.clamp(artistryScore, 0, 20);

  const totalScore = THREE.MathUtils.clamp(
    framingScore + focusScore + exposureScore + sharpnessScore + artistryScore,
    0,
    100
  );

  let stars = 1;
  let grade = 'Field Snapshot';
  if (totalScore >= 88) {
    stars = 5;
    grade = 'Masterpiece Print';
  } else if (totalScore >= 74) {
    stars = 4;
    grade = 'Gallery Print';
  } else if (totalScore >= 58) {
    stars = 3;
    grade = 'Crisp Field Study';
  } else if (totalScore >= 40) {
    stars = 2;
    grade = 'Rough Sighting';
  }

  return {
    speciesId: sp.id,
    speciesName: sp.name,
    latinName: sp.latin,
    rarity: sp.rarity,
    behavior: beh,
    distanceMeters: Number(primary.dist.toFixed(1)),
    totalScore,
    stars,
    grade,
    breakdown: {
      framing: framingScore,
      focus: focusScore,
      exposure: exposureScore,
      sharpness: sharpnessScore,
      artistry: artistryScore,
    },
    critiques: critiques.slice(0, 4),
    exif: buildExif(cameraSystem, timeWindow),
  };
}

function buildExif(cam, timeWindow) {
  return {
    focalLength: `${Math.round(cam.focalLength)}mm`,
    aperture: `f/${cam.fStop}`,
    shutter: cam.shutterLabel,
    iso: `ISO ${cam.iso}`,
    focusDist: `${cam.focusDistance.toFixed(1)}m`,
    mode: cam.mode === 'A' ? 'Aperture Priority' : 'Manual',
    timeWindow,
  };
}
