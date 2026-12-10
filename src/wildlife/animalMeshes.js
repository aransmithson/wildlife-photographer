import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Sculpted Procedural 3D Woodland Animal Rigs (All 13 Species)
// Chiaroscuro Fresnel rim-lighting, LatheGeometry anatomical torsos,
// cambered feathered wings, fan tails, articulated limbs & glossy catchlight eyes!
// ---------------------------------------------------------------------------

// Custom Chiaroscuro Rim-Lighting Shader Injection (shared program cache key!)
function applyChiaroscuroRim(mat, rimHex = 0xe8d5a8, rimStrength = 0.42) {
  const rimCol = new THREE.Color(rimHex);
  mat.customProgramCacheKey = () => 'wildframe-chiaroscuro-rim-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uRimColor;\nuniform float uRimStrength;`
      )
      .replace(
        '#include <dithering_fragment>',
        `float cRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.75);
        gl_FragColor.rgb += uRimColor * cRim * uRimStrength;
        #include <dithering_fragment>`
      );
  };
  return mat;
}

function makeMat(color, roughness = 0.8, metalness = 0.03, rimHex = 0xebd7aa, rimStrength = 0.38) {
  return applyChiaroscuroRim(new THREE.MeshStandardMaterial({ color, roughness, metalness }), rimHex, rimStrength);
}

const MATS = {
  deerCoat: makeMat(0x9a6438, 0.8, 0.03, 0xffd794, 0.46),
  deerCoatDark: makeMat(0x5e3b20, 0.82, 0.03, 0xe8b974, 0.38),
  deerMane: makeMat(0x4b321e, 0.88, 0.02, 0xe0b476, 0.45),
  deerBelly: makeMat(0xe5d7be, 0.84, 0.02, 0xfff0cc, 0.42),
  deerSpot: makeMat(0xe2cfa8, 0.82, 0.02, 0xfff0cc, 0.4),
  deerEarInner: makeMat(0xcfa897, 0.85, 0.02, 0xffd6b8, 0.4),
  deerHoof: makeMat(0x211914, 0.45, 0.08, 0xa8b8b0, 0.25),

  eye: new THREE.MeshStandardMaterial({
    color: 0x100c09,
    emissive: 0x3b2d1c,
    emissiveIntensity: 0.42,
    roughness: 0.06,
    metalness: 0.25,
  }),
  catchlight: new THREE.MeshBasicMaterial({ color: 0xfffaf0 }),
  owlEye: new THREE.MeshStandardMaterial({
    color: 0x150e05,
    emissive: 0xffa629,
    emissiveIntensity: 0.85,
    roughness: 0.06,
  }),
  owlEyeRing: makeMat(0xf0ad38, 0.38, 0.05, 0xffe194, 0.55),
  amberIris: makeMat(0xd48e2a, 0.35, 0.08, 0xffe49e, 0.5),
  yellowIris: makeMat(0xe8c744, 0.32, 0.06, 0xfff4b0, 0.5),
  nose: new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.16, metalness: 0.1 }),
  whisker: makeMat(0xe8e2d4, 0.7, 0.02, 0xffffff, 0.4),

  deerTail: makeMat(0xf7f2e8, 0.82, 0.02, 0xffffff, 0.5),
  antler: makeMat(0xd9caa9, 0.62, 0.04, 0xfff2cf, 0.55),
  antlerTip: makeMat(0xf2e9d2, 0.52, 0.05, 0xffffff, 0.6),

  foxCoat: makeMat(0xd65b20, 0.78, 0.03, 0xffba66, 0.54),
  foxDark: makeMat(0x9a3d14, 0.82, 0.03, 0xe89954, 0.42),
  foxWhite: makeMat(0xf4eee4, 0.82, 0.02, 0xffffff, 0.52),
  foxBlack: makeMat(0x1b1817, 0.72, 0.05, 0x9fb5b0, 0.35),

  rabbitCoat: makeMat(0x8e7c68, 0.86, 0.02, 0xf2dfc0, 0.48),
  rabbitDark: makeMat(0x6b5b4a, 0.88, 0.02, 0xd8c3a5, 0.38),
  rabbitInnerEar: makeMat(0xd4a498, 0.84, 0.02, 0xffd2c2, 0.44),
  rabbitTail: makeMat(0xf9f6ef, 0.88, 0.02, 0xffffff, 0.55),

  birdBack: makeMat(0x524438, 0.8, 0.03, 0xe8d5b0, 0.42),
  birdWingDark: makeMat(0x3a3027, 0.82, 0.03, 0xd8c6a2, 0.36),
  birdRobin: makeMat(0xeb5a24, 0.72, 0.04, 0xffb370, 0.58),
  birdBelly: makeMat(0xf0e9da, 0.82, 0.02, 0xffffff, 0.45),
  birdBeak: makeMat(0x231e19, 0.56, 0.08, 0xc8c0b0, 0.3),
  birdLeg: makeMat(0x4c3f34, 0.74, 0.04, 0xb8a690, 0.28),

  squirrelRed: makeMat(0xc4501c, 0.82, 0.03, 0xffb76b, 0.52),
  squirrelRedDark: makeMat(0x85320e, 0.84, 0.03, 0xe89c5a, 0.42),
  squirrelBelly: makeMat(0xf2e8d6, 0.86, 0.02, 0xfff5e0, 0.48),
  squirrelPaw: makeMat(0x453327, 0.8, 0.03, 0xd9c2a3, 0.3),

  kingfisherBlue: makeMat(0x12b2dd, 0.4, 0.18, 0x7ef3ff, 0.68),
  kingfisherCobalt: makeMat(0x0a5e8c, 0.46, 0.16, 0x5cdbff, 0.58),
  kingfisherTeal: makeMat(0x0c7f9e, 0.46, 0.14, 0x62e2ff, 0.56),
  kingfisherOrange: makeMat(0xeb7022, 0.68, 0.04, 0xffbd75, 0.55),
  kingfisherWhite: makeMat(0xf7f2ea, 0.8, 0.02, 0xffffff, 0.52),
  kingfisherFoot: makeMat(0xc84c32, 0.62, 0.04, 0xff9a80, 0.4),

  heronSlate: makeMat(0x8799a6, 0.78, 0.04, 0xd8f0ff, 0.52),
  heronDark: makeMat(0x252d33, 0.78, 0.05, 0x9ec4d6, 0.42),
  heronWhite: makeMat(0xf0f2f5, 0.82, 0.02, 0xffffff, 0.55),
  heronBeak: makeMat(0xe8b538, 0.46, 0.06, 0xffe796, 0.52),
  heronLeg: makeMat(0x555446, 0.72, 0.04, 0xb8baa2, 0.3),

  otterFur: makeMat(0x523b2b, 0.32, 0.12, 0xb5d8d6, 0.54),
  otterBelly: makeMat(0x9e8a74, 0.48, 0.06, 0xe8d9c4, 0.44),

  owlBrown: makeMat(0x7c5c42, 0.84, 0.02, 0xcbe0ff, 0.52),
  owlMottle: makeMat(0x453223, 0.88, 0.02, 0xa8c6eb, 0.44),
  owlCream: makeMat(0xe8ddc8, 0.86, 0.02, 0xe8f2ff, 0.56),
  owlBeak: makeMat(0xd4b45f, 0.5, 0.06, 0xfff0b5, 0.48),
  owlTalon: makeMat(0x26211c, 0.44, 0.1, 0xbdb3a4, 0.32),

  badgerGrey: makeMat(0x73787d, 0.84, 0.03, 0xd0e4f5, 0.52),
  badgerBlack: makeMat(0x16181a, 0.8, 0.05, 0x9db8cc, 0.36),
  badgerWhite: makeMat(0xf5f4f0, 0.84, 0.02, 0xffffff, 0.62),
  badgerClaw: makeMat(0xd4cab2, 0.52, 0.06, 0xfff5dc, 0.45),

  hedgehogSpine: makeMat(0x564638, 0.88, 0.02, 0xc9dbef, 0.46),
  hedgehogTip: makeMat(0xcbbba0, 0.82, 0.02, 0xfff2dc, 0.54),
  hedgehogFace: makeMat(0x8e7966, 0.84, 0.02, 0xebd7c0, 0.44),

  salamanderBlack: makeMat(0x121316, 0.15, 0.15, 0x8cc9c4, 0.58),
  salamanderGold: new THREE.MeshStandardMaterial({
    color: 0xffc41a,
    emissive: 0x9c6200,
    emissiveIntensity: 0.58,
    roughness: 0.18,
    metalness: 0.08,
  }),
};

// ---------------------------------------------------------------------------
// Shared Procedural Sculpting Helpers (Fast 60fps Geometry Builders)
// ---------------------------------------------------------------------------
function makeTaperedTube(points, rStart, rEnd, tubularSegments = 12, radialSegments = 6) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, rStart, radialSegments, false);
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  const ringVerts = radialSegments + 1;
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, center);
    const scale = THREE.MathUtils.lerp(1.0, rEnd / Math.max(0.0001, rStart), t);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a glossy expressive eye with a crisp bright catchlight glint (and optional iris ring)
 */
function addExpressiveEye(parent, x, y, z, radius, mat = MATS.eye, irisMat = null) {
  const side = x >= 0 ? 1 : -1;
  if (irisMat) {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 8, 7), irisMat);
    iris.scale.set(0.65, 1.0, 1.0);
    iris.position.set(x - side * radius * 0.18, y, z - radius * 0.06);
    parent.add(iris);
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(radius, 9, 8), mat);
  orb.position.set(x, y, z);
  parent.add(orb);

  // Micro specular catchlight brings telephoto close-ups to life!
  const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.27, 6, 5), MATS.catchlight);
  glint.position.set(x + side * radius * 0.56, y + radius * 0.42, z + radius * 0.58);
  parent.add(glint);
}

/**
 * Reusable LatheGeometry sculpted torso aligned along +Z
 */
function createSculptedTorso(profilePts, radialSegs = 12, sx = 1.0, sy = 1.0, deformFn = null) {
  const vecs = profilePts.map(([r, z]) => new THREE.Vector2(r, z));
  const geo = new THREE.LatheGeometry(vecs, radialSegs);
  geo.rotateX(Math.PI / 2);
  geo.scale(sx, sy, 1.0);
  if (deformFn) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [nx, ny, nz] = deformFn(pos.getX(i), pos.getY(i), pos.getZ(i));
      pos.setXYZ(i, nx, ny, nz);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted cambered bird wing (swept leading edge, tapered feathered trailing tip, dorsal camber)
 * Replaces flat BoxGeometry planks across Robin, Kingfisher, Heron & Tawny Owl!
 */
function createSculptedWing(span, chord, thickness, primaryMat, tipMat, side) {
  const wp = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, chord * 0.48);
  shape.bezierCurveTo(span * 0.34, chord * 0.56, span * 0.72, chord * 0.34, span, chord * 0.04);
  shape.quadraticCurveTo(span * 0.96, -chord * 0.24, span * 0.76, -chord * 0.36);
  shape.bezierCurveTo(span * 0.52, -chord * 0.46, span * 0.22, -chord * 0.42, 0, -chord * 0.26);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.32,
    bevelSize: thickness * 0.35,
    bevelSegments: 1,
    curveSegments: 8,
  });
  // Lay wing flat in XZ with +Y leading edge mapped forward to +Z and +X outward along span!
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i) + thickness * 0.5;
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(x / Math.max(0.01, span), 0, 1);
    // Gentle avian airfoil arch & downward tip droop
    const camber = Math.sin(t * Math.PI) * thickness * 1.45 - t * t * thickness * 0.9;
    pos.setXYZ(i, side < 0 ? -x : x, y + camber, z);
  }
  // Flip triangle winding when mirrored onto left side (side < 0) so normals face outward!
  if (side < 0) {
    const idx = geo.index;
    if (idx) {
      for (let i = 0; i < idx.count; i += 3) {
        const b = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, b);
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        const bx = pos.getX(i + 1);
        const by = pos.getY(i + 1);
        const bz = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, bx, by, bz);
      }
    }
  }
  geo.computeVertexNormals();

  const mainMesh = new THREE.Mesh(geo, primaryMat);
  mainMesh.castShadow = true;
  wp.add(mainMesh);

  // Subtle dark primary feather tip overlay along outer third
  if (tipMat && tipMat !== primaryMat) {
    const tipGeo = new THREE.ConeGeometry(chord * 0.22, span * 0.46, 5);
    tipGeo.rotateZ(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    tipGeo.scale(1.0, 0.22, 0.85);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(side * span * 0.76, -thickness * 0.15, -chord * 0.06);
    wp.add(tip);
  }

  return wp;
}

/**
 * Tapered fanned bird tail (3 subtly overlapping curved rectrices replacing slab boxes!)
 */
function createFanTail(width, length, mat) {
  const g = new THREE.Group();
  // Narrow at root (+Z after rotateX), flaring wider toward feathered tip (-Z)!
  const bladeGeo = new THREE.CylinderGeometry(width * 0.14, width * 0.28, length, 5, 1);
  bladeGeo.rotateX(Math.PI / 2);
  bladeGeo.scale(1.0, 0.18, 1.0);
  for (const ang of [-0.22, 0, 0.22]) {
    const b = new THREE.Mesh(bladeGeo, mat);
    b.position.set(Math.sin(ang) * length * 0.45, 0, -Math.cos(ang) * length * 0.45);
    b.rotation.y = -ang;
    g.add(b);
  }
  return g;
}

/**
 * Slender bird tarsus leg with 3 splayed forward toes + 1 hallux
 */
function createBirdLeg(length, legMat, footMat = legMat, toeLen = 0.036) {
  const lp = new THREE.Group();
  const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0045, length, 5), legMat);
  tarsus.position.y = -length * 0.5;
  lp.add(tarsus);

  const toeGeo = new THREE.CylinderGeometry(0.0028, 0.0018, toeLen, 4);
  toeGeo.rotateX(Math.PI / 2);
  for (const ang of [-0.48, 0, 0.48]) {
    const toe = new THREE.Mesh(toeGeo, footMat);
    toe.position.set(Math.sin(ang) * toeLen * 0.45, -length, Math.cos(ang) * toeLen * 0.45);
    toe.rotation.y = ang;
    lp.add(toe);
  }
  const backToe = new THREE.Mesh(toeGeo, footMat);
  backToe.scale.set(1, 1, 0.65);
  backToe.position.set(0, -length, -toeLen * 0.3);
  lp.add(backToe);
  return lp;
}

// ===========================================================================
// 1 & 2. Woodland Stag / Doe (Sculpted anatomy + Stag mane, burrs & catchlights)
// ===========================================================================
function createDeerMesh(hasAntlers) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.96;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.58],
      [0.14, -0.53],
      [0.225, -0.38],
      [0.235, -0.18],
      [0.215, 0.04],
      [0.245, 0.28],
      [0.225, 0.44],
      [0.15, 0.54],
      [0.001, 0.58],
    ],
    14,
    0.86,
    1.04,
    (x, y, z) => {
      const withers = Math.exp(-Math.pow((z - 0.26) / 0.22, 2)) * 0.055;
      const bellyTuck = y < 0 ? Math.exp(-Math.pow((z + 0.14) / 0.24, 2)) * 0.05 : 0;
      const chestDrop = y < 0 ? -Math.exp(-Math.pow((z - 0.3) / 0.22, 2)) * 0.045 : 0;
      return [x, y + (y > 0 ? withers : bellyTuck + chestDrop), z];
    }
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.deerCoat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  const spine = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.72, 5, 8), MATS.deerCoatDark);
  spine.rotation.x = Math.PI / 2;
  spine.scale.set(1.1, 1.0, 0.48);
  spine.position.set(0, 0.215, -0.02);
  bodyPivot.add(spine);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.62, 5, 10), MATS.deerBelly);
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(0.82, 0.76, 1.0);
  belly.position.set(0, -0.145, 0.04);
  bodyPivot.add(belly);

  const rumpPatch = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), MATS.deerTail);
  rumpPatch.scale.set(0.88, 0.96, 0.52);
  rumpPatch.position.set(0, 0.01, -0.505);
  bodyPivot.add(rumpPatch);

  const spotGeo = new THREE.SphereGeometry(0.022, 6, 5);
  spotGeo.scale(0.35, 0.9, 1.25);
  const spotCoords = [
    [0.185, 0.12, 0.14],
    [0.19, 0.09, -0.02],
    [0.185, 0.13, -0.18],
    [0.175, 0.05, -0.12],
    [0.18, 0.05, 0.05],
    [0.165, 0.14, -0.32],
  ];
  for (const side of [-1, 1]) {
    for (const [sx, sy, sz] of spotCoords) {
      const spot = new THREE.Mesh(spotGeo, MATS.deerSpot);
      spot.position.set(side * sx, sy, sz);
      bodyPivot.add(spot);
    }
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, -0.54);
  const tailWhite = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 8), MATS.deerTail);
  tailWhite.scale.set(0.95, 1.0, 0.55);
  tailWhite.rotation.x = -Math.PI * 0.82;
  tailWhite.position.set(0, -0.09, -0.045);
  const tailTop = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.21, 7), MATS.deerCoatDark);
  tailTop.scale.set(0.9, 1.0, 0.42);
  tailTop.rotation.x = -Math.PI * 0.82;
  tailTop.position.set(0, -0.085, -0.06);
  tailPivot.add(tailWhite, tailTop);
  bodyPivot.add(tailPivot);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.1, 0.44);
  bodyPivot.add(neckPivot);

  const neckGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, -0.04, -0.05),
      new THREE.Vector3(0, 0.12, 0.07),
      new THREE.Vector3(0, 0.34, 0.14),
      new THREE.Vector3(0, 0.51, 0.19),
    ],
    hasAntlers ? 0.16 : 0.14,
    0.082,
    12,
    10
  );
  const neck = new THREE.Mesh(neckGeo, MATS.deerCoat);
  neck.castShadow = true;
  neckPivot.add(neck);

  // Shaggy noble neck ruff / mane on the Red Deer Stag!
  if (hasAntlers) {
    const maneGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, -0.07, 0.03),
        new THREE.Vector3(0, 0.11, 0.14),
        new THREE.Vector3(0, 0.31, 0.2),
      ],
      0.135,
      0.068,
      10,
      8
    );
    const mane = new THREE.Mesh(maneGeo, MATS.deerMane);
    mane.castShadow = true;
    neckPivot.add(mane);
  } else {
    const throatGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, -0.06, 0.04),
        new THREE.Vector3(0, 0.12, 0.14),
        new THREE.Vector3(0, 0.35, 0.19),
        new THREE.Vector3(0, 0.46, 0.23),
      ],
      0.095,
      0.042,
      10,
      8
    );
    neckPivot.add(new THREE.Mesh(throatGeo, MATS.deerBelly));
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.53, 0.22);
  neckPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), MATS.deerCoat);
  cranium.scale.set(0.84, 0.86, 1.12);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const muzzleGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0.01, 0.05),
      new THREE.Vector3(0, -0.025, 0.15),
      new THREE.Vector3(0, -0.048, 0.245),
    ],
    0.076,
    0.04,
    8,
    10
  );
  const muzzle = new THREE.Mesh(muzzleGeo, MATS.deerCoat);
  muzzle.castShadow = true;
  headGroup.add(muzzle);

  // Pale cream chin / muzzle lip ring
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), MATS.deerBelly);
  chin.scale.set(0.92, 0.6, 1.35);
  chin.position.set(0, -0.066, 0.2);
  headGroup.add(chin);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), MATS.nose);
  nose.scale.set(1.05, 0.82, 0.78);
  nose.position.set(0, -0.048, 0.258);
  headGroup.add(nose);

  const ears = [];
  for (const side of [-1, 1]) {
    addExpressiveEye(headGroup, side * 0.083, 0.018, 0.076, 0.02, MATS.eye);

    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.068, 0.065, -0.03);
    earPivot.rotation.set(-0.22, side * 0.28, -side * 0.58);
    const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), MATS.deerCoat);
    outerEar.scale.set(0.55, 1.75, 0.36);
    outerEar.position.set(0, 0.075, 0);
    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), MATS.deerEarInner);
    innerEar.scale.set(0.42, 1.48, 0.24);
    innerEar.position.set(0, 0.072, 0.014);
    earPivot.add(outerEar, innerEar);
    headGroup.add(earPivot);
    ears.push(earPivot);

    if (hasAntlers) {
      // Pearled antler coronet burr
      const burr = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 6, 10), MATS.antler);
      burr.position.set(side * 0.044, 0.088, 0.006);
      burr.rotation.x = Math.PI * 0.5;
      headGroup.add(burr);

      const mainBeamGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.044, 0.09, 0.005),
          new THREE.Vector3(side * 0.13, 0.22, -0.05),
          new THREE.Vector3(side * 0.25, 0.36, -0.02),
          new THREE.Vector3(side * 0.29, 0.49, 0.08),
          new THREE.Vector3(side * 0.23, 0.61, 0.18),
        ],
        0.018,
        0.005,
        14,
        6
      );
      const mainBeam = new THREE.Mesh(mainBeamGeo, MATS.antler);
      mainBeam.castShadow = true;
      headGroup.add(mainBeam);

      const browTine = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.085, 0.16, -0.025),
            new THREE.Vector3(side * 0.11, 0.22, 0.08),
            new THREE.Vector3(side * 0.09, 0.28, 0.16),
          ],
          0.011,
          0.004,
          8,
          5
        ),
        MATS.antlerTip
      );
      const trezTine = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.2, 0.31, -0.03),
            new THREE.Vector3(side * 0.23, 0.44, 0.03),
            new THREE.Vector3(side * 0.19, 0.53, 0.07),
          ],
          0.011,
          0.004,
          8,
          5
        ),
        MATS.antlerTip
      );
      const royalTine = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.27, 0.45, 0.05),
            new THREE.Vector3(side * 0.34, 0.57, 0.07),
            new THREE.Vector3(side * 0.33, 0.66, 0.1),
          ],
          0.01,
          0.0035,
          8,
          5
        ),
        MATS.antlerTip
      );
      headGroup.add(browTine, trezTine, royalTine);
    }
  }

  const legs = [];
  const lowerLegs = [];
  const legSpecs = [
    { x: -0.145, y: -0.04, z: 0.34, isRear: false },
    { x: 0.145, y: -0.04, z: 0.34, isRear: false },
    { x: -0.15, y: -0.02, z: -0.36, isRear: true },
    { x: 0.15, y: -0.02, z: -0.36, isRear: true },
  ];

  for (const spec of legSpecs) {
    const legPivot = new THREE.Group();
    legPivot.position.set(spec.x, spec.y, spec.z);
    if (spec.isRear) {
      const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), MATS.deerCoat);
      thigh.scale.set(0.7, 1.35, 1.15);
      thigh.position.set(0, -0.08, -0.01);
      const gaskin = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.034, 0.36, 8), MATS.deerCoat);
      gaskin.position.set(0, -0.26, -0.055);
      gaskin.rotation.x = 0.28;
      legPivot.add(thigh, gaskin);
    } else {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.088, 9, 8), MATS.deerCoat);
      shoulder.scale.set(0.68, 1.25, 0.95);
      shoulder.position.set(0, -0.05, 0.01);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.38, 8), MATS.deerCoat);
      forearm.position.set(0, -0.23, 0.0);
      legPivot.add(shoulder, forearm);
    }
    const lowerPivot = new THREE.Group();
    lowerPivot.position.set(0, -0.42, spec.isRear ? -0.105 : 0.0);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.42, 8), MATS.deerCoat);
    cannon.position.set(0, -0.21, spec.isRear ? 0.032 : 0.0);
    cannon.rotation.x = spec.isRear ? -0.15 : 0.0;
    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), MATS.deerCoatDark);
    fetlock.position.set(0, -0.41, spec.isRear ? 0.064 : 0.01);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.034, 0.075, 7), MATS.deerHoof);
    hoof.scale.set(0.86, 1.0, 1.25);
    hoof.position.set(0, -0.465, spec.isRear ? 0.078 : 0.022);
    lowerPivot.add(cannon, fetlock, hoof);
    legPivot.add(lowerPivot);
    bodyPivot.add(legPivot);
    legs.push(legPivot);
    lowerLegs.push(lowerPivot);
  }

  return { root, bodyPivot, neckPivot, headPivot: headGroup, tailPivot, legs, lowerLegs, ears };
}

// ===========================================================================
// 3. Red Fox (Sculpted lithe torso, white cheek ruffs, S-curved plush brush & angulated legs)
// ===========================================================================
function createFoxMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.44;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.34],
      [0.105, -0.28],
      [0.138, -0.14],
      [0.118, 0.04],
      [0.142, 0.19],
      [0.118, 0.3],
      [0.001, 0.35],
    ],
    12,
    0.85,
    1.0,
    (x, y, z) => {
      const tuck = y < 0 ? Math.exp(-Math.pow((z + 0.08) / 0.16, 2)) * 0.038 : 0;
      return [x, y + tuck, z];
    }
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.foxCoat);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Fluffy white chest bib & underbelly
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), MATS.foxWhite);
  chest.scale.set(0.84, 1.0, 1.15);
  chest.position.set(0, -0.032, 0.235);
  bodyPivot.add(chest);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.055, 0.27);
  bodyPivot.add(neckPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.098, 0.16, 8), MATS.foxCoat);
  neck.rotation.x = 0.42;
  neck.position.set(0, 0.04, 0.04);
  neckPivot.add(neck);

  // Angular sculpted vulpine cranium + white cheek ruffs
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 9), MATS.foxCoat);
  head.position.set(0, 0.105, 0.085);
  head.scale.set(1.06, 0.84, 1.18);
  head.castShadow = true;
  neckPivot.add(head);

  for (const side of [-1, 1]) {
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 7), MATS.foxWhite);
    ruff.scale.set(1.08, 0.72, 1.15);
    ruff.position.set(side * 0.072, 0.074, 0.105);
    neckPivot.add(ruff);
  }

  // Slender tapered vulpine muzzle
  const snoutGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0.095, 0.14),
      new THREE.Vector3(0, 0.08, 0.24),
      new THREE.Vector3(0, 0.072, 0.33),
    ],
    0.055,
    0.022,
    8,
    8
  );
  neckPivot.add(new THREE.Mesh(snoutGeo, MATS.foxCoat));

  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 6), MATS.foxWhite);
  jaw.scale.set(0.9, 0.55, 1.65);
  jaw.position.set(0, 0.058, 0.245);
  neckPivot.add(jaw);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 7, 7), MATS.nose);
  noseTip.position.set(0, 0.076, 0.34);
  neckPivot.add(noseTip);

  for (const side of [-1, 1]) {
    addExpressiveEye(neckPivot, side * 0.072, 0.125, 0.165, 0.016, MATS.eye, MATS.amberIris);

    // Triangular black-backed ears with cream inner tufts
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.145, 5), MATS.foxBlack);
    earOuter.scale.set(0.95, 1.0, 0.55);
    earOuter.position.set(side * 0.072, 0.225, 0.055);
    earOuter.rotation.set(0.1, side * 0.2, -side * 0.18);
    neckPivot.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.105, 5), MATS.foxWhite);
    earInner.scale.set(0.85, 1.0, 0.35);
    earInner.position.set(side * 0.072, 0.215, 0.072);
    earInner.rotation.set(0.1, side * 0.2, -side * 0.18);
    neckPivot.add(earInner);
  }

  // Flowing S-curved plush brush tail with fluffy white tip!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.015, -0.32);
  const brushGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.05, -0.18),
      new THREE.Vector3(0, -0.09, -0.36),
      new THREE.Vector3(0, -0.04, -0.52),
    ],
    0.054,
    0.072,
    12,
    8
  );
  const brush = new THREE.Mesh(brushGeo, MATS.foxCoat);
  brush.castShadow = true;
  const tipGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, -0.04, -0.49),
      new THREE.Vector3(0, -0.01, -0.61),
      new THREE.Vector3(0, 0.015, -0.7),
    ],
    0.068,
    0.014,
    8,
    8
  );
  const tip = new THREE.Mesh(tipGeo, MATS.foxWhite);
  tip.castShadow = true;
  tailPivot.add(brush, tip);
  bodyPivot.add(tailPivot);

  const legs = [];
  const legSpecs = [
    [-0.082, -0.03, 0.2, false],
    [0.082, -0.03, 0.2, false],
    [-0.086, -0.02, -0.21, true],
    [0.086, -0.02, -0.21, true],
  ];
  for (const [lx, ly, lz, isRear] of legSpecs) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.21, 7), MATS.foxCoat);
    upper.position.set(0, -0.1, isRear ? -0.02 : 0);
    upper.rotation.x = isRear ? 0.24 : 0;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.019, 0.2, 7), MATS.foxBlack);
    sock.position.set(0, -0.29, isRear ? -0.035 : 0.005);
    sock.rotation.x = isRear ? -0.14 : 0;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), MATS.foxBlack);
    paw.scale.set(0.9, 0.55, 1.38);
    paw.position.set(0, -0.39, isRear ? -0.012 : 0.02);
    legPivot.add(upper, sock, paw);
    bodyPivot.add(legPivot);
    legs.push(legPivot);
  }

  return { root, bodyPivot, neckPivot, tailPivot, legs };
}

// ===========================================================================
// 4. Cottontail Rabbit (Sculpted haunches, long hind feet, forepaws, leaf ears & muzzle!)
// ===========================================================================
function createRabbitMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.16;
  root.add(bodyPivot);

  // Arched lagomorph torso (compact shoulders, rounded muscular rump)
  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.21],
      [0.115, -0.16],
      [0.152, -0.05],
      [0.132, 0.07],
      [0.105, 0.15],
      [0.001, 0.2],
    ],
    12,
    0.88,
    0.96,
    (x, y, z) => {
      const arch = y > 0 ? Math.exp(-Math.pow((z + 0.04) / 0.14, 2)) * 0.038 : 0;
      return [x, y + arch, z];
    }
  );
  const body = new THREE.Mesh(torsoGeo, MATS.rabbitCoat);
  body.castShadow = true;
  bodyPivot.add(body);

  // Folded muscular hind haunches, long flat hind feet & tucked forepaws!
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 8), MATS.rabbitDark);
    haunch.scale.set(0.62, 1.02, 1.18);
    haunch.position.set(side * 0.092, -0.035, -0.075);
    haunch.castShadow = true;
    bodyPivot.add(haunch);

    const hindFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.125, 4, 6), MATS.rabbitCoat);
    hindFoot.rotation.x = Math.PI / 2;
    hindFoot.scale.set(1.0, 1.0, 0.65);
    hindFoot.position.set(side * 0.088, -0.135, -0.01);
    bodyPivot.add(hindFoot);

    const forePaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.075, 4, 6), MATS.rabbitCoat);
    forePaw.position.set(side * 0.058, -0.095, 0.115);
    forePaw.rotation.x = 0.2;
    bodyPivot.add(forePaw);
  }

  // Expressive head with sculpted cheeks, twitchy pink-brown nose & whiskers
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.105, 0.165);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 9), MATS.rabbitCoat);
  head.scale.set(0.92, 0.9, 1.12);
  head.castShadow = true;
  headPivot.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 7), MATS.rabbitCoat);
  muzzle.scale.set(1.02, 0.78, 1.1);
  muzzle.position.set(0, -0.022, 0.076);
  headPivot.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), MATS.rabbitInnerEar);
  nose.position.set(0, -0.014, 0.124);
  headPivot.add(nose);

  const ears = [];
  for (const side of [-1, 1]) {
    addExpressiveEye(headPivot, side * 0.068, 0.024, 0.044, 0.018, MATS.eye);

    // Fine pale whiskers
    for (const wy of [-0.014, -0.028]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.001, 0.075, 3), MATS.whisker);
      wh.rotation.z = Math.PI / 2 - side * 0.15;
      wh.position.set(side * 0.068, wy, 0.092);
      headPivot.add(wh);
    }

    // Tapered concave leaf-shaped rabbit ears
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.042, 0.072, -0.015);
    earGroup.rotation.z = -side * 0.2;
    earGroup.rotation.x = -0.24;

    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), MATS.rabbitCoat);
    outer.scale.set(0.68, 2.75, 0.34);
    outer.position.y = 0.085;
    outer.castShadow = true;

    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 7), MATS.rabbitInnerEar);
    inner.scale.set(0.55, 2.35, 0.22);
    inner.position.set(0, 0.082, 0.01);

    earGroup.add(outer, inner);
    headPivot.add(earGroup);
    ears.push(earGroup);
  }

  // Multi-puff fluffy cottontail
  const tail1 = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 7), MATS.rabbitTail);
  tail1.position.set(0, 0.018, -0.205);
  const tail2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 6), MATS.rabbitTail);
  tail2.position.set(0, 0.048, -0.22);
  bodyPivot.add(tail1, tail2);

  return { root, bodyPivot, headPivot, ears };
}

// ===========================================================================
// 5. Red Squirrel (Arched torso, signature pointed ear tufts, grasping paws & plume tail)
// ===========================================================================
function createSquirrelMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.14;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.15],
      [0.062, -0.11],
      [0.078, -0.03],
      [0.068, 0.06],
      [0.054, 0.12],
      [0.001, 0.155],
    ],
    10,
    0.9,
    1.04,
    (x, y, z) => [x, y + (y > 0 ? Math.exp(-Math.pow(z / 0.11, 2)) * 0.024 : 0), z]
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.squirrelRed);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 5, 8), MATS.squirrelBelly);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, -0.034, 0.01);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.055, 0.135);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), MATS.squirrelRed);
  head.scale.set(0.92, 0.92, 1.14);
  head.castShadow = true;
  headPivot.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.072, 8), MATS.squirrelRed);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.012, 0.072);
  headPivot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), MATS.nose);
  nose.position.set(0, -0.01, 0.108);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    addExpressiveEye(headPivot, side * 0.048, 0.018, 0.035, 0.015, MATS.eye);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.054, 6), MATS.squirrelRedDark);
    ear.position.set(side * 0.038, 0.066, -0.012);
    ear.rotation.z = -side * 0.18;
    headPivot.add(ear);

    // Signature Eurasian Red Squirrel ear-tip hair tuft!
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.034, 5), MATS.squirrelRed);
    tuft.position.set(side * 0.044, 0.102, -0.015);
    tuft.rotation.z = -side * 0.28;
    headPivot.add(tuft);
  }

  // Lush S-curved plume tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.025, -0.14);
  bodyPivot.add(tailPivot);

  const tailCoreGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.095),
      new THREE.Vector3(0, 0.22, -0.125),
      new THREE.Vector3(0, 0.31, -0.055),
      new THREE.Vector3(0, 0.35, 0.03),
    ],
    0.036,
    0.068,
    14,
    8
  );
  const tailCore = new THREE.Mesh(tailCoreGeo, MATS.squirrelRed);
  tailCore.castShadow = true;
  tailPivot.add(tailCore);

  for (const [py, pz, pr] of [
    [0.14, -0.11, 0.058],
    [0.24, -0.115, 0.07],
    [0.32, -0.045, 0.072],
  ]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 7), MATS.squirrelRed);
    puff.scale.set(0.84, 1.05, 1.15);
    puff.position.set(0, py, pz);
    tailPivot.add(puff);
  }

  const legs = [];
  const legPos = [
    [-0.046, -0.025, 0.085],
    [0.046, -0.025, 0.085],
    [-0.054, -0.025, -0.085],
    [0.054, -0.025, -0.085],
  ];
  for (let i = 0; i < 4; i++) {
    const [lx, ly, lz] = legPos[i];
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.065, 4, 6),
      i >= 2 ? MATS.squirrelRed : MATS.squirrelRedDark
    );
    limb.position.y = -0.045;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), MATS.squirrelPaw);
    paw.scale.set(0.88, 0.55, 1.35);
    paw.position.set(0, -0.085, 0.014);
    lp.add(limb, paw);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// ===========================================================================
// 6. Woodland Robin (Teardrop torso, sculpted wings, fan tail, slender legs/toes & catchlights!)
// ===========================================================================
function createRobinMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.145;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.115],
      [0.046, -0.08],
      [0.078, -0.015],
      [0.084, 0.045],
      [0.062, 0.095],
      [0.001, 0.115],
    ],
    12,
    0.9,
    1.02
  );
  const body = new THREE.Mesh(torsoGeo, MATS.birdBack);
  body.rotation.x = -0.22;
  body.castShadow = true;
  bodyPivot.add(body);

  // Plump fiery orange-red robin breast + pale cream lower belly
  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), MATS.birdRobin);
  breast.scale.set(0.86, 0.96, 0.95);
  breast.position.set(0, 0.002, 0.042);
  bodyPivot.add(breast);

  const lowerBelly = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 7), MATS.birdBelly);
  lowerBelly.position.set(0, -0.046, -0.005);
  bodyPivot.add(lowerBelly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.076, 0.075);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), MATS.birdBack);
  head.scale.set(0.92, 0.94, 1.08);
  headPivot.add(head);

  const faceOrange = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 7), MATS.birdRobin);
  faceOrange.position.set(0, -0.012, 0.025);
  headPivot.add(faceOrange);

  for (const side of [-1, 1]) {
    addExpressiveEye(headPivot, side * 0.042, 0.014, 0.028, 0.013, MATS.eye);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.056, 5), MATS.birdBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.004, 0.078);
  headPivot.add(beak);

  // Tapered fan tail!
  const tail = createFanTail(0.072, 0.135, MATS.birdWingDark);
  tail.position.set(0, -0.015, -0.095);
  tail.rotation.x = 0.28;
  bodyPivot.add(tail);

  // Sculpted feathered wings!
  const wings = [];
  for (const side of [-1, 1]) {
    const wp = createSculptedWing(0.185, 0.105, 0.012, MATS.birdBack, MATS.birdWingDark, side);
    wp.position.set(side * 0.062, 0.018, 0.01);
    bodyPivot.add(wp);
    wings.push(wp);
  }

  // Slender songbird legs + splayed toes (no more floating birds!)
  for (const side of [-1, 1]) {
    const leg = createBirdLeg(0.088, MATS.birdLeg, MATS.birdLeg, 0.038);
    leg.position.set(side * 0.028, -0.056, -0.008);
    bodyPivot.add(leg);
  }

  return { root, bodyPivot, headPivot, wings };
}

// ===========================================================================
// 7. River Kingfisher (Streamlined body, sculpted cobalt wings, coral feet & dagger bill!)
// ===========================================================================
function createKingfisherMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.14;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.125],
      [0.045, -0.088],
      [0.082, -0.015],
      [0.086, 0.048],
      [0.065, 0.095],
      [0.001, 0.118],
    ],
    12,
    0.88,
    0.98
  );
  const body = new THREE.Mesh(torsoGeo, MATS.kingfisherBlue);
  body.rotation.x = -0.26;
  body.castShadow = true;
  bodyPivot.add(body);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), MATS.kingfisherOrange);
  breast.position.set(0, -0.012, 0.032);
  breast.scale.set(0.84, 0.94, 1.02);
  bodyPivot.add(breast);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.082, 0.072);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), MATS.kingfisherTeal);
  head.scale.set(0.88, 0.9, 1.24);
  headPivot.add(head);

  const throatPatch = new THREE.Mesh(new THREE.SphereGeometry(0.034, 7, 6), MATS.kingfisherWhite);
  throatPatch.position.set(0, -0.036, 0.016);
  headPivot.add(throatPatch);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), MATS.kingfisherOrange);
    cheek.position.set(side * 0.044, -0.012, 0.014);
    headPivot.add(cheek);

    const neckFlash = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), MATS.kingfisherWhite);
    neckFlash.position.set(side * 0.046, -0.02, -0.028);
    headPivot.add(neckFlash);

    addExpressiveEye(headPivot, side * 0.046, 0.016, 0.036, 0.013, MATS.eye);
  }

  // Sharp 4-sided fishing dagger bill
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.145, 4), MATS.birdBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.006, 0.125);
  headPivot.add(beak);

  // Short neat kingfisher fan tail
  const tail = createFanTail(0.06, 0.088, MATS.kingfisherCobalt);
  tail.position.set(0, -0.022, -0.105);
  tail.rotation.x = -0.22;
  bodyPivot.add(tail);

  // Sculpted jewel-blue wings
  const wings = [];
  for (const side of [-1, 1]) {
    const wp = createSculptedWing(0.21, 0.11, 0.013, MATS.kingfisherBlue, MATS.kingfisherCobalt, side);
    wp.position.set(side * 0.064, 0.016, 0.008);
    bodyPivot.add(wp);
    wings.push(wp);
  }

  // Signature coral-red kingfisher feet!
  for (const side of [-1, 1]) {
    const leg = createBirdLeg(0.062, MATS.kingfisherFoot, MATS.kingfisherFoot, 0.036);
    leg.position.set(side * 0.026, -0.068, -0.008);
    bodyPivot.add(leg);
  }

  return { root, bodyPivot, headPivot, wings };
}

// ===========================================================================
// 8. Grey Heron (Broad cambered two-tone wings, twin trailing crest plumes & articulated stilt legs)
// ===========================================================================
function createHeronMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.74;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.34],
      [0.095, -0.25],
      [0.165, -0.08],
      [0.18, 0.09],
      [0.14, 0.24],
      [0.001, 0.31],
    ],
    12,
    0.82,
    1.0
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.heronSlate);
  torso.rotation.x = -0.24;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), MATS.heronWhite);
  chest.scale.set(0.74, 0.96, 1.08);
  chest.position.set(0, 0.04, 0.19);
  bodyPivot.add(chest);

  const tail = createFanTail(0.14, 0.2, MATS.heronDark);
  tail.position.set(0, -0.08, -0.28);
  tail.rotation.x = -0.38;
  bodyPivot.add(tail);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.12, 0.24);
  bodyPivot.add(neckPivot);

  const neckGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.17, 0.095),
      new THREE.Vector3(0, 0.35, 0.02),
      new THREE.Vector3(0, 0.52, 0.075),
    ],
    0.056,
    0.034,
    12,
    8
  );
  const neck = new THREE.Mesh(neckGeo, MATS.heronWhite);
  neck.castShadow = true;
  neckPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.54, 0.095);
  neckPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), MATS.heronWhite);
  head.scale.set(0.76, 0.82, 1.38);
  headGroup.add(head);

  // Twin graceful curving black head plumes!
  for (const side of [-1, 1]) {
    const plumeGeo = makeTaperedTube(
      [
        new THREE.Vector3(side * 0.025, 0.035, 0.01),
        new THREE.Vector3(side * 0.032, 0.052, -0.1),
        new THREE.Vector3(side * 0.028, 0.025, -0.24),
        new THREE.Vector3(side * 0.022, -0.025, -0.34),
      ],
      0.011,
      0.002,
      8,
      4
    );
    headGroup.add(new THREE.Mesh(plumeGeo, MATS.heronDark));

    addExpressiveEye(headGroup, side * 0.042, 0.014, 0.038, 0.013, MATS.eye, MATS.yellowIris);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.26, 4), MATS.heronBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.004, 0.19);
  headGroup.add(beak);

  // Broad cambered sculpted slate & charcoal heron wings!
  const wings = [];
  for (const side of [-1, 1]) {
    const wp = createSculptedWing(0.82, 0.36, 0.026, MATS.heronSlate, MATS.heronDark, side);
    wp.position.set(side * 0.135, 0.04, 0.02);
    wp.rotation.z = side * -1.18;
    bodyPivot.add(wp);
    wings.push(wp);
  }

  // 2-segment articulated stilt legs with splayed wading toes!
  const legs = [];
  for (const side of [-1, 1]) {
    const lp = new THREE.Group();
    lp.position.set(side * 0.075, -0.08, -0.02);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.014, 0.34, 6), MATS.heronSlate);
    upper.position.set(0, -0.17, -0.02);
    upper.rotation.x = 0.12;
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 5), MATS.heronLeg);
    joint.position.set(0, -0.34, -0.042);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.011, 0.38, 6), MATS.heronLeg);
    lower.position.set(0, -0.53, -0.02);
    lower.rotation.x = -0.1;

    const toeGeo = new THREE.CylinderGeometry(0.005, 0.003, 0.12, 4);
    toeGeo.rotateX(Math.PI / 2);
    for (const ang of [-0.46, 0, 0.46]) {
      const toe = new THREE.Mesh(toeGeo, MATS.heronLeg);
      toe.position.set(Math.sin(ang) * 0.055, -0.71, 0.035 + Math.cos(ang) * 0.045);
      toe.rotation.y = ang;
      lp.add(toe);
    }
    lp.add(upper, joint, lower);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, neckPivot, headPivot: headGroup, wings, legs };
}

// ===========================================================================
// 9. River Otter (Hydrodynamic Lathe torso, wide rudder tail, whiskers & webbed paws)
// ===========================================================================
function createOtterMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.17;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.38],
      [0.088, -0.31],
      [0.125, -0.14],
      [0.118, 0.08],
      [0.105, 0.25],
      [0.078, 0.35],
      [0.001, 0.39],
    ],
    12,
    1.04,
    0.82
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.otterFur);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.44, 5, 10), MATS.otterBelly);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, -0.034, 0.04);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.032, 0.36);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), MATS.otterFur);
  head.scale.set(1.06, 0.72, 1.22);
  head.castShadow = true;
  headPivot.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), MATS.otterBelly);
  muzzle.scale.set(1.18, 0.68, 0.85);
  muzzle.position.set(0, -0.016, 0.088);
  headPivot.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 7), MATS.nose);
  nose.scale.set(1.18, 0.82, 0.78);
  nose.position.set(0, -0.006, 0.132);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    addExpressiveEye(headPivot, side * 0.058, 0.022, 0.068, 0.015, MATS.eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), MATS.otterFur);
    ear.position.set(side * 0.072, 0.04, -0.022);
    headPivot.add(ear);

    // 3 pale otter whiskers per side!
    for (const [wy, wz] of [
      [-0.01, 0.098],
      [-0.02, 0.104],
      [-0.03, 0.095],
    ]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.001, 0.09, 3), MATS.whisker);
      wh.rotation.z = Math.PI / 2 - side * 0.18;
      wh.position.set(side * 0.085, wy, wz);
      headPivot.add(wh);
    }
  }

  // Wide flattened muscular otter rudder tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.01, -0.35);
  const tailGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.018, -0.22),
      new THREE.Vector3(0, -0.026, -0.52),
    ],
    0.068,
    0.018,
    10,
    8
  );
  tailGeo.scale(1.22, 0.65, 1.0);
  const tail = new THREE.Mesh(tailGeo, MATS.otterFur);
  tail.castShadow = true;
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const legs = [];
  for (const [lx, lz] of [
    [-0.09, 0.22],
    [0.09, 0.22],
    [-0.095, -0.22],
    [0.095, -0.22],
  ]) {
    const lp = new THREE.Group();
    lp.position.set(lx, -0.035, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.075, 4, 6), MATS.otterFur);
    limb.position.y = -0.05;
    // Webbed splayed swimming paw!
    const webPaw = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.018, 6), MATS.otterFur);
    webPaw.scale.set(1.05, 1.0, 1.35);
    webPaw.position.set(0, -0.098, 0.018);
    lp.add(limb, webPaw);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// ===========================================================================
// 10. Tawny Owl (Twin concave heart facial discs, glowing catchlight eyes, hooked beak, sculpted wings & talons!)
// ===========================================================================
function createOwlMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.27;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.22],
      [0.105, -0.17],
      [0.158, -0.04],
      [0.165, 0.09],
      [0.125, 0.19],
      [0.001, 0.225],
    ],
    12,
    0.96,
    0.92
  );
  // Stand owl torso upright along +Y
  torsoGeo.rotateX(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, MATS.owlBrown);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.132, 10, 8), MATS.owlCream);
  belly.scale.set(0.86, 1.22, 0.72);
  belly.position.set(0, -0.02, 0.062);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.225, 0.015);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), MATS.owlBrown);
  head.scale.set(1.12, 0.96, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  // Signature twin heart-shaped facial discs + subtle brow ridge
  for (const side of [-1, 1]) {
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), MATS.owlCream);
    disc.scale.set(1.02, 1.08, 0.36);
    disc.position.set(side * 0.044, -0.002, 0.102);
    headPivot.add(disc);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 5, 12), MATS.owlMottle);
    rim.position.set(side * 0.044, -0.002, 0.114);
    headPivot.add(rim);

    // Glowing nocturnal amber owl eyes with dark pupil & bright moonlight catchlight!
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0065, 6, 12), MATS.owlEyeRing);
    ring.position.set(side * 0.045, 0.014, 0.128);
    headPivot.add(ring);

    addExpressiveEye(headPivot, side * 0.045, 0.014, 0.122, 0.024, MATS.owlEye);
  }

  // Downward-hooked raptorial owl beak
  const beakGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0.0, 0.115),
      new THREE.Vector3(0, -0.022, 0.155),
      new THREE.Vector3(0, -0.05, 0.158),
    ],
    0.019,
    0.004,
    7,
    5
  );
  headPivot.add(new THREE.Mesh(beakGeo, MATS.owlBeak));

  // Broad feathered silent tail
  const tail = createFanTail(0.15, 0.21, MATS.owlMottle);
  tail.position.set(0, -0.18, -0.075);
  tail.rotation.x = 0.72;
  bodyPivot.add(tail);

  // Broad rounded sculpted silent wings
  const wings = [];
  for (const side of [-1, 1]) {
    const wp = createSculptedWing(0.52, 0.26, 0.024, MATS.owlBrown, MATS.owlMottle, side);
    wp.position.set(side * 0.135, 0.06, -0.01);
    wp.rotation.z = side * -1.32;
    bodyPivot.add(wp);
    wings.push(wp);
  }

  // Feathered legs + curved dark gripping talons!
  for (const side of [-1, 1]) {
    const legWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.09, 7), MATS.owlCream);
    legWrap.position.set(side * 0.058, -0.21, 0.02);
    bodyPivot.add(legWrap);
    for (const tx of [-0.018, 0, 0.018]) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.036, 4), MATS.owlTalon);
      talon.rotation.x = Math.PI * 0.78;
      talon.position.set(side * 0.058 + tx, -0.26, 0.042);
      bodyPivot.add(talon);
    }
  }

  return { root, bodyPivot, headPivot, wings };
}

// ===========================================================================
// 11. European Badger (Pear-shaped digging wedge torso, flush striped head & pale claws)
// ===========================================================================
function createBadgerMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.24;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.37],
      [0.16, -0.3],
      [0.21, -0.14],
      [0.19, 0.06],
      [0.155, 0.23],
      [0.115, 0.33],
      [0.001, 0.37],
    ],
    12,
    1.1,
    0.86
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.badgerGrey);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const under = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.4, 5, 10), MATS.badgerBlack);
  under.rotation.x = Math.PI / 2;
  under.position.set(0, -0.062, 0);
  bodyPivot.add(under);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.01, 0.35);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 9), MATS.badgerWhite);
  head.scale.set(0.96, 0.82, 1.38);
  head.castShadow = true;
  headPivot.add(head);

  const snoutGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, -0.005, 0.08),
      new THREE.Vector3(0, -0.015, 0.17),
      new THREE.Vector3(0, -0.018, 0.25),
    ],
    0.068,
    0.032,
    8,
    8
  );
  headPivot.add(new THREE.Mesh(snoutGeo, MATS.badgerWhite));

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 7), MATS.nose);
  nose.position.set(0, -0.016, 0.258);
  headPivot.add(nose);

  // Flush contoured twin black facial eye-stripes + white-rimmed ears!
  for (const side of [-1, 1]) {
    const stripeGeo = makeTaperedTube(
      [
        new THREE.Vector3(side * 0.056, 0.045, -0.06),
        new THREE.Vector3(side * 0.068, 0.026, 0.05),
        new THREE.Vector3(side * 0.046, -0.004, 0.17),
      ],
      0.026,
      0.018,
      8,
      6
    );
    headPivot.add(new THREE.Mesh(stripeGeo, MATS.badgerBlack));

    addExpressiveEye(headPivot, side * 0.072, 0.022, 0.105, 0.015, MATS.eye);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.03, 7, 6), MATS.badgerBlack);
    ear.scale.set(0.85, 1.0, 0.55);
    ear.position.set(side * 0.078, 0.076, -0.025);
    const earRim = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), MATS.badgerWhite);
    earRim.position.set(side * 0.08, 0.095, -0.025);
    headPivot.add(ear, earRim);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.02, -0.36);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 7), MATS.badgerWhite);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.z = -0.06;
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const legs = [];
  for (const [lx, lz, isFront] of [
    [-0.125, 0.21, true],
    [0.125, 0.21, true],
    [-0.125, -0.21, false],
    [0.125, -0.21, false],
  ]) {
    const lp = new THREE.Group();
    lp.position.set(lx, -0.08, lz);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.18, 7), MATS.badgerBlack);
    limb.position.y = -0.08;
    lp.add(limb);
    if (isFront) {
      // Pale curved digging claws!
      for (const cx of [-0.016, 0, 0.016]) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.042, 4), MATS.badgerClaw);
        claw.rotation.x = Math.PI * 0.42;
        claw.position.set(cx, -0.165, 0.042);
        lp.add(claw);
      }
    }
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// ===========================================================================
// 12. Woodland Hedgehog (Smooth mantle + 56 swept-back quills merged in 1 draw call!)
// ===========================================================================
function createHedgehogMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.11;
  root.add(bodyPivot);

  const spineDome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), MATS.hedgehogSpine);
  spineDome.scale.set(0.95, 0.8, 1.2);
  spineDome.castShadow = true;
  bodyPivot.add(spineDome);

  // Soft furry underside skirt & tiny feet
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 7), MATS.hedgehogFace);
  belly.scale.set(0.92, 0.42, 1.12);
  belly.position.y = -0.055;
  bodyPivot.add(belly);

  // Merge 56 swept-back tapered quills into a single BufferGeometry (1 draw call, rich silhouette!)
  const quillCount = 56;
  const baseCone = new THREE.ConeGeometry(0.011, 0.052, 4);
  baseCone.translate(0, 0.026, 0);
  const bPos = baseCone.attributes.position;
  const bNorm = baseCone.attributes.normal;
  const bIdx = baseCone.index;
  const vPer = bPos.count;
  const iPer = bIdx.count;

  const qPositions = new Float32Array(quillCount * vPer * 3);
  const qNormals = new Float32Array(quillCount * vPer * 3);
  const qIndices = new Uint32Array(quillCount * iPer);
  const dummy = new THREE.Object3D();
  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  for (let q = 0; q < quillCount; q++) {
    const t = (q + 0.5) / quillCount;
    const phi = Math.acos(1 - t * 0.86); // upper hemisphere
    const theta = q * 2.3999632;
    const rx = Math.sin(phi) * Math.cos(theta) * 0.132;
    const ry = Math.cos(phi) * 0.108;
    const rz = Math.sin(phi) * Math.sin(theta) * 0.165;

    dummy.position.set(rx, ry, rz);
    // Sweep quills naturally backward & outward!
    dummy.lookAt(rx * 2.1, ry * 2.2 + 0.03, rz * 1.6 - 0.16);
    dummy.rotateX(Math.PI * 0.5);
    dummy.updateMatrix();
    normalMat.getNormalMatrix(dummy.matrix);

    const vOff = q * vPer;
    for (let j = 0; j < vPer; j++) {
      tmpV.fromBufferAttribute(bPos, j).applyMatrix4(dummy.matrix);
      qPositions[(vOff + j) * 3] = tmpV.x;
      qPositions[(vOff + j) * 3 + 1] = tmpV.y;
      qPositions[(vOff + j) * 3 + 2] = tmpV.z;

      tmpN.fromBufferAttribute(bNorm, j).applyMatrix3(normalMat).normalize();
      qNormals[(vOff + j) * 3] = tmpN.x;
      qNormals[(vOff + j) * 3 + 1] = tmpN.y;
      qNormals[(vOff + j) * 3 + 2] = tmpN.z;
    }
    const iOff = q * iPer;
    for (let j = 0; j < iPer; j++) {
      qIndices[iOff + j] = bIdx.getX(j) + vOff;
    }
  }
  baseCone.dispose();

  const mergedQuillsGeo = new THREE.BufferGeometry();
  mergedQuillsGeo.setAttribute('position', new THREE.BufferAttribute(qPositions, 3));
  mergedQuillsGeo.setAttribute('normal', new THREE.BufferAttribute(qNormals, 3));
  mergedQuillsGeo.setIndex(new THREE.BufferAttribute(qIndices, 1));
  const quillsMesh = new THREE.Mesh(mergedQuillsGeo, MATS.hedgehogTip);
  bodyPivot.add(quillsMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, -0.02, 0.145);
  bodyPivot.add(headPivot);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.135, 8), MATS.hedgehogFace);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0, 0.046);
  headPivot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 7, 7), MATS.nose);
  nose.position.set(0, 0.002, 0.116);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    addExpressiveEye(headPivot, side * 0.044, 0.022, 0.036, 0.014, MATS.eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), MATS.hedgehogFace);
    ear.scale.set(0.65, 1.0, 0.45);
    ear.position.set(side * 0.064, 0.042, -0.015);
    headPivot.add(ear);
  }

  return { root, bodyPivot, headPivot };
}

// ===========================================================================
// 13. Fire Salamander (Glossy bulging catchlight eyes, parotoid glands, golden blotches & 4-toed limbs!)
// ===========================================================================
function createSalamanderMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.045;
  root.add(bodyPivot);

  const torsoGeo = createSculptedTorso(
    [
      [0.001, -0.11],
      [0.028, -0.08],
      [0.037, -0.01],
      [0.035, 0.06],
      [0.026, 0.1],
      [0.001, 0.115],
    ],
    10,
    1.15,
    0.72
  );
  const torso = new THREE.Mesh(torsoGeo, MATS.salamanderBlack);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), MATS.salamanderBlack);
  head.scale.set(1.16, 0.68, 1.38);
  head.position.set(0, 0.004, 0.125);
  bodyPivot.add(head);

  // Bulging glossy black amphibian eyes with bright catchlights + parotoid glands!
  for (const side of [-1, 1]) {
    addExpressiveEye(bodyPivot, side * 0.026, 0.021, 0.145, 0.011, MATS.eye);
    const gland = new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 6), MATS.salamanderGold);
    gland.scale.set(0.85, 0.55, 1.45);
    gland.position.set(side * 0.024, 0.019, 0.105);
    bodyPivot.add(gland);
  }

  // Vivid organic marigold warning blotches along spine & flanks
  const spotGeo = new THREE.SphereGeometry(0.014, 6, 5);
  const spotPositions = [
    [-0.018, 0.022, 0.055],
    [0.018, 0.022, 0.032],
    [-0.017, 0.023, -0.012],
    [0.017, 0.022, -0.045],
    [0.0, 0.02, -0.095],
  ];
  for (const [sx, sy, sz] of spotPositions) {
    const sp = new THREE.Mesh(spotGeo, MATS.salamanderGold);
    sp.scale.set(0.95, 0.42, 1.35);
    sp.position.set(sx, sy, sz);
    bodyPivot.add(sp);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.1);
  const tailGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, -0.004, -0.09),
      new THREE.Vector3(-0.012, -0.008, -0.19),
    ],
    0.023,
    0.005,
    10,
    6
  );
  tailPivot.add(new THREE.Mesh(tailGeo, MATS.salamanderBlack));
  const tailSpot = new THREE.Mesh(spotGeo, MATS.salamanderGold);
  tailSpot.scale.set(0.7, 0.4, 1.4);
  tailSpot.position.set(0.012, 0.012, -0.065);
  tailPivot.add(tailSpot);
  bodyPivot.add(tailPivot);

  // Sprawling amphibian limbs with tiny splayed toes
  const legs = [];
  for (const [lx, lz] of [
    [-0.04, 0.068],
    [0.04, 0.068],
    [-0.04, -0.062],
    [0.04, -0.062],
  ]) {
    const side = lx > 0 ? 1 : -1;
    const lp = new THREE.Group();
    lp.position.set(lx, -0.008, lz);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.034, 4, 5), MATS.salamanderBlack);
    upper.rotation.z = side * -1.05;
    upper.position.set(side * 0.014, -0.006, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 5, 4), MATS.salamanderBlack);
    foot.scale.set(1.2, 0.42, 1.35);
    foot.position.set(side * 0.028, -0.024, 0.01);
    lp.add(upper, foot);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, tailPivot, legs };
}

export function createAnimalRig(speciesId) {
  switch (speciesId) {
    case 'stag':
      return createDeerMesh(true);
    case 'doe':
      return createDeerMesh(false);
    case 'fox':
      return createFoxMesh();
    case 'rabbit':
      return createRabbitMesh();
    case 'squirrel':
      return createSquirrelMesh();
    case 'robin':
      return createRobinMesh();
    case 'kingfisher':
      return createKingfisherMesh();
    case 'heron':
      return createHeronMesh();
    case 'otter':
      return createOtterMesh();
    case 'owl':
      return createOwlMesh();
    case 'badger':
      return createBadgerMesh();
    case 'hedgehog':
      return createHedgehogMesh();
    case 'salamander':
      return createSalamanderMesh();
    default:
      return createDeerMesh(false);
  }
}
