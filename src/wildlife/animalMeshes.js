import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Sculpted Procedural 3D Woodland Animal Rigs (All 13 Species)
// Each rig exposes: { root, bodyPivot, headPivot?, neckPivot?, tailPivot?,
//   legs?, lowerLegs?, wings?, ears?, eyeTarget }
// ---------------------------------------------------------------------------
// Custom Chiaroscuro Rim-Lighting Shader Injection:
// Adds a soft warm/silvery grazing Fresnel rim highlight so every animal's silhouette
// gleams dramatically against deep emerald woodland shadows & moonlight!
function applyChiaroscuroRim(mat, rimHex = 0xe8d5a8, rimStrength = 0.42) {
  const rimCol = new THREE.Color(rimHex);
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
  deerBelly: makeMat(0xe5d7be, 0.84, 0.02, 0xfff0cc, 0.42),
  deerSpot: makeMat(0xe2cfa8, 0.82, 0.02, 0xfff0cc, 0.4),
  deerEarInner: makeMat(0xcfa897, 0.85, 0.02, 0xffd6b8, 0.4),
  deerHoof: makeMat(0x211914, 0.45, 0.08, 0xa8b8b0, 0.25),
  // Subtle tapetum lucidum eye-shine so eyes stay expressive in chiaroscuro shadow & twilight!
  eye: new THREE.MeshStandardMaterial({
    color: 0x120e0b,
    emissive: 0x453520,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.22,
  }),
  owlEye: new THREE.MeshStandardMaterial({
    color: 0x1a1106,
    emissive: 0xffa629,
    emissiveIntensity: 0.85,
    roughness: 0.08,
  }),
  owlEyeRing: makeMat(0xf0ad38, 0.38, 0.05, 0xffe194, 0.55),
  nose: new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.18, metalness: 0.08 }),
  deerTail: makeMat(0xf7f2e8, 0.82, 0.02, 0xffffff, 0.5),
  antler: makeMat(0xd9caa9, 0.62, 0.04, 0xfff2cf, 0.55),
  antlerTip: makeMat(0xf2e9d2, 0.52, 0.05, 0xffffff, 0.6),

  foxCoat: makeMat(0xd65b20, 0.78, 0.03, 0xffba66, 0.54),
  foxWhite: makeMat(0xf4eee4, 0.82, 0.02, 0xffffff, 0.5),
  foxBlack: makeMat(0x1b1817, 0.72, 0.05, 0x9fb5b0, 0.35),

  rabbitCoat: makeMat(0x8e7c68, 0.86, 0.02, 0xf2dfc0, 0.48),
  rabbitInnerEar: makeMat(0xd4a498, 0.84, 0.02, 0xffd2c2, 0.44),
  rabbitTail: makeMat(0xf9f6ef, 0.88, 0.02, 0xffffff, 0.55),

  birdBack: makeMat(0x524438, 0.8, 0.03, 0xe8d5b0, 0.42),
  birdRobin: makeMat(0xeb5a24, 0.72, 0.04, 0xffb370, 0.58),
  birdBelly: makeMat(0xf0e9da, 0.82, 0.02, 0xffffff, 0.45),
  birdBeak: makeMat(0x231e19, 0.58, 0.08, 0xc8c0b0, 0.3),

  squirrelRed: makeMat(0xc4501c, 0.82, 0.03, 0xffb76b, 0.52),
  squirrelRedDark: makeMat(0x85320e, 0.84, 0.03, 0xe89c5a, 0.42),
  squirrelBelly: makeMat(0xf2e8d6, 0.86, 0.02, 0xfff5e0, 0.48),
  squirrelPaw: makeMat(0x453327, 0.8, 0.03, 0xd9c2a3, 0.3),

  // Jewel-toned riparian & nocturnal chiaroscuro wildlife materials
  kingfisherBlue: makeMat(0x12b2dd, 0.42, 0.18, 0x7ef3ff, 0.68),
  kingfisherTeal: makeMat(0x0c7f9e, 0.48, 0.14, 0x62e2ff, 0.56),
  kingfisherOrange: makeMat(0xeb7022, 0.68, 0.04, 0xffbd75, 0.55),
  kingfisherWhite: makeMat(0xf7f2ea, 0.8, 0.02, 0xffffff, 0.52),

  heronSlate: makeMat(0x8799a6, 0.78, 0.04, 0xd8f0ff, 0.52),
  heronDark: makeMat(0x252d33, 0.78, 0.05, 0x9ec4d6, 0.4),
  heronWhite: makeMat(0xf0f2f5, 0.82, 0.02, 0xffffff, 0.55),
  heronBeak: makeMat(0xe8b538, 0.48, 0.06, 0xffe796, 0.52),
  heronLeg: makeMat(0x555446, 0.72, 0.04, 0xb8baa2, 0.3),

  otterFur: makeMat(0x523b2b, 0.34, 0.12, 0xb5d8d6, 0.52), // sleek wet glistening coat
  otterBelly: makeMat(0x9e8a74, 0.48, 0.06, 0xe8d9c4, 0.44),

  owlBrown: makeMat(0x7c5c42, 0.84, 0.02, 0xcbe0ff, 0.52),
  owlMottle: makeMat(0x453223, 0.88, 0.02, 0xa8c6eb, 0.44),
  owlCream: makeMat(0xe8ddc8, 0.86, 0.02, 0xe8f2ff, 0.56),
  owlBeak: makeMat(0xd4b45f, 0.52, 0.06, 0xfff0b5, 0.48),

  badgerGrey: makeMat(0x73787d, 0.84, 0.03, 0xd0e4f5, 0.52),
  badgerBlack: makeMat(0x16181a, 0.8, 0.05, 0x9db8cc, 0.36),
  badgerWhite: makeMat(0xf5f4f0, 0.84, 0.02, 0xffffff, 0.62),

  hedgehogSpine: makeMat(0x5c4c3d, 0.88, 0.02, 0xc9dbef, 0.46),
  hedgehogTip: makeMat(0xc8b89d, 0.84, 0.02, 0xfff2dc, 0.54),
  hedgehogFace: makeMat(0x8e7966, 0.84, 0.02, 0xebd7c0, 0.44),

  salamanderBlack: makeMat(0x121316, 0.16, 0.14, 0x8cc9c4, 0.56), // glossy rain-slick skin
  salamanderGold: new THREE.MeshStandardMaterial({
    color: 0xffc41a,
    emissive: 0x9c6200,
    emissiveIntensity: 0.58,
    roughness: 0.18,
    metalness: 0.08,
  }),
};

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

// 1 & 2. Woodland Stag / Doe
function createDeerMesh(hasAntlers) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.96;
  root.add(bodyPivot);

  const torsoProfile = [
    new THREE.Vector2(0.001, -0.58),
    new THREE.Vector2(0.14, -0.53),
    new THREE.Vector2(0.225, -0.38),
    new THREE.Vector2(0.235, -0.18),
    new THREE.Vector2(0.215, 0.04),
    new THREE.Vector2(0.245, 0.28),
    new THREE.Vector2(0.225, 0.44),
    new THREE.Vector2(0.15, 0.54),
    new THREE.Vector2(0.001, 0.58),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 14);
  torsoGeo.rotateX(Math.PI / 2);
  torsoGeo.scale(0.86, 1.04, 1.0);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const withers = Math.exp(-Math.pow((z - 0.26) / 0.22, 2)) * 0.055;
    const bellyTuck = y < 0 ? Math.exp(-Math.pow((z + 0.14) / 0.24, 2)) * 0.05 : 0;
    const chestDrop = y < 0 ? -Math.exp(-Math.pow((z - 0.3) / 0.22, 2)) * 0.045 : 0;
    tPos.setXYZ(i, x, y + (y > 0 ? withers : bellyTuck + chestDrop), z);
  }
  torsoGeo.computeVertexNormals();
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
    0.145,
    0.082,
    12,
    10
  );
  const neck = new THREE.Mesh(neckGeo, MATS.deerCoat);
  neck.castShadow = true;
  neckPivot.add(neck);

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

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), MATS.nose);
  nose.scale.set(1.05, 0.82, 0.78);
  nose.position.set(0, -0.048, 0.258);
  headGroup.add(nose);

  const ears = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), MATS.eye);
    eye.position.set(side * 0.083, 0.016, 0.074);
    headGroup.add(eye);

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
      const mainBeamGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.044, 0.09, 0.005),
          new THREE.Vector3(side * 0.13, 0.22, -0.05),
          new THREE.Vector3(side * 0.25, 0.36, -0.02),
          new THREE.Vector3(side * 0.29, 0.49, 0.08),
          new THREE.Vector3(side * 0.23, 0.6, 0.18),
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
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.033, 0.075, 7), MATS.deerHoof);
    hoof.position.set(0, -0.465, spec.isRear ? 0.075 : 0.02);
    lowerPivot.add(cannon, hoof);
    legPivot.add(lowerPivot);
    bodyPivot.add(legPivot);
    legs.push(legPivot);
    lowerLegs.push(lowerPivot);
  }

  return { root, bodyPivot, neckPivot, headPivot: headGroup, tailPivot, legs, lowerLegs, ears };
}

// 3. Red Fox
function createFoxMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.44;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 10), MATS.foxCoat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), MATS.foxWhite);
  chest.position.set(0, -0.03, 0.24);
  bodyPivot.add(chest);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.06, 0.28);
  bodyPivot.add(neckPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), MATS.foxCoat);
  head.position.set(0, 0.1, 0.08);
  head.scale.set(0.95, 0.88, 1.15);
  head.castShadow = true;
  neckPivot.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.2, 7), MATS.foxCoat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.075, 0.24);
  neckPivot.add(snout);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), MATS.foxBlack);
  noseTip.position.set(0, 0.075, 0.34);
  neckPivot.add(noseTip);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 7, 7), MATS.eye);
    eye.position.set(side * 0.082, 0.125, 0.16);
    neckPivot.add(eye);

    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.13, 6), MATS.foxBlack);
    ear.position.set(side * 0.075, 0.22, 0.06);
    ear.rotation.z = -side * 0.2;
    neckPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.02, -0.32);
  const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.34, 6, 8), MATS.foxCoat);
  tailBase.rotation.x = Math.PI * 0.44;
  tailBase.position.set(0, -0.03, -0.2);
  tailBase.castShadow = true;
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 8), MATS.foxWhite);
  tailTip.rotation.x = -Math.PI * 0.56;
  tailTip.position.set(0, -0.06, -0.44);
  tailPivot.add(tailBase, tailTip);
  bodyPivot.add(tailPivot);

  const legs = [];
  const legOffsets = [
    [-0.085, -0.04, 0.21],
    [0.085, -0.04, 0.21],
    [-0.085, -0.04, -0.21],
    [0.085, -0.04, -0.21],
  ];
  for (const [lx, ly, lz] of legOffsets) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.22, 6), MATS.foxCoat);
    upper.position.y = -0.11;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.18, 6), MATS.foxBlack);
    sock.position.y = -0.29;
    legPivot.add(upper, sock);
    bodyPivot.add(legPivot);
    legs.push(legPivot);
  }

  return { root, bodyPivot, neckPivot, tailPivot, legs };
}

// 4. Cottontail Rabbit
function createRabbitMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.16;
  root.add(bodyPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), MATS.rabbitCoat);
  body.scale.set(0.88, 0.88, 1.24);
  body.castShadow = true;
  bodyPivot.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 8), MATS.rabbitCoat);
  head.position.set(0, 0.09, 0.16);
  head.castShadow = true;
  bodyPivot.add(head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 7, 7), MATS.eye);
    eye.position.set(side * 0.072, 0.12, 0.21);
    bodyPivot.add(eye);
  }

  const ears = [];
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.048, 0.23, 0.13);
    earGroup.rotation.z = -side * 0.18;
    earGroup.rotation.x = -0.22;
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 4, 6), MATS.rabbitCoat);
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.11, 4, 6), MATS.rabbitInnerEar);
    inner.position.set(0, 0, 0.012);
    earGroup.add(ear, inner);
    bodyPivot.add(earGroup);
    ears.push(earGroup);
  }

  const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 7), MATS.rabbitTail);
  cottonTail.position.set(0, 0.02, -0.19);
  bodyPivot.add(cottonTail);

  return { root, bodyPivot, ears };
}

// 5. Red Squirrel
function createSquirrelMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.14;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.17, 6, 10), MATS.squirrelRed);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 5, 8), MATS.squirrelBelly);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, -0.032, 0.015);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.055, 0.135);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), MATS.squirrelRed);
  head.scale.set(0.94, 0.92, 1.12);
  head.castShadow = true;
  headPivot.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 8), MATS.squirrelRed);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.012, 0.075);
  headPivot.add(snout);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 7, 7), MATS.eye);
    eye.position.set(side * 0.048, 0.016, 0.035);
    headPivot.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.058, 7), MATS.squirrelRedDark);
    ear.position.set(side * 0.038, 0.068, -0.012);
    ear.rotation.z = -side * 0.2;
    headPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.025, -0.14);
  bodyPivot.add(tailPivot);

  const tailCoreGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.09),
      new THREE.Vector3(0, 0.21, -0.12),
      new THREE.Vector3(0, 0.3, -0.05),
      new THREE.Vector3(0, 0.33, 0.03),
    ],
    0.038,
    0.064,
    14,
    8
  );
  const tailCore = new THREE.Mesh(tailCoreGeo, MATS.squirrelRed);
  tailCore.castShadow = true;
  tailPivot.add(tailCore);

  const legs = [];
  const legPos = [
    [-0.048, -0.025, 0.085],
    [0.048, -0.025, 0.085],
    [-0.054, -0.025, -0.085],
    [0.054, -0.025, -0.085],
  ];
  for (let i = 0; i < 4; i++) {
    const [lx, ly, lz] = legPos[i];
    const lp = new THREE.Group();
    lp.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.065, 4, 6), i >= 2 ? MATS.squirrelRed : MATS.squirrelRedDark);
    limb.position.y = -0.045;
    lp.add(limb);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// 6. Woodland Robin
function createRobinMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.11;
  root.add(bodyPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 8), MATS.birdBack);
  body.scale.set(0.86, 0.92, 1.28);
  body.castShadow = true;
  bodyPivot.add(body);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 7), MATS.birdRobin);
  breast.position.set(0, -0.01, 0.036);
  bodyPivot.add(breast);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), MATS.birdBack);
  head.position.set(0, 0.068, 0.088);
  bodyPivot.add(head);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), MATS.eye);
    eye.position.set(side * 0.045, 0.082, 0.118);
    bodyPivot.add(eye);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.055, 5), MATS.birdBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.062, 0.155);
  bodyPivot.add(beak);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.13), MATS.birdBack);
  tail.position.set(0, 0.02, -0.13);
  tail.rotation.x = 0.25;
  bodyPivot.add(tail);

  const wings = [];
  for (const side of [-1, 1]) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.058, 0.02, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.09), MATS.birdBack);
    wing.position.x = side * 0.075;
    wingPivot.add(wing);
    bodyPivot.add(wingPivot);
    wings.push(wingPivot);
  }

  return { root, bodyPivot, wings };
}

// 7. River Kingfisher (iridescent turquoise back, fiery copper breast, dagger bill)
function createKingfisherMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.14;
  root.add(bodyPivot);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 9), MATS.kingfisherBlue);
  body.scale.set(0.84, 0.96, 1.32);
  body.castShadow = true;
  bodyPivot.add(body);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.078, 9, 8), MATS.kingfisherOrange);
  breast.position.set(0, -0.018, 0.028);
  breast.scale.set(0.82, 0.9, 1.05);
  bodyPivot.add(breast);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.078, 0.085);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), MATS.kingfisherTeal);
  head.scale.set(0.9, 0.92, 1.15);
  headPivot.add(head);

  const throatPatch = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 6), MATS.kingfisherWhite);
  throatPatch.position.set(0, -0.038, 0.015);
  headPivot.add(throatPatch);

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), MATS.kingfisherOrange);
    cheek.position.set(side * 0.044, -0.012, 0.012);
    headPivot.add(cheek);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), MATS.eye);
    eye.position.set(side * 0.048, 0.015, 0.035);
    headPivot.add(eye);
  }

  // Long signature kingfisher fishing dagger bill
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.13, 6), MATS.birdBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.005, 0.115);
  headPivot.add(beak);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.085), MATS.kingfisherTeal);
  tail.position.set(0, -0.015, -0.125);
  tail.rotation.x = -0.25;
  bodyPivot.add(tail);

  const wings = [];
  for (const side of [-1, 1]) {
    const wp = new THREE.Group();
    wp.position.set(side * 0.062, 0.018, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.1), MATS.kingfisherBlue);
    wing.position.x = side * 0.085;
    wp.add(wing);
    bodyPivot.add(wp);
    wings.push(wp);
  }

  return { root, bodyPivot, headPivot, wings };
}

// 8. Grey Heron (tall wader with long stilt legs, S-curved neck, yellow spear bill & black crest)
function createHeronMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.72;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), MATS.heronSlate);
  torso.scale.set(0.75, 0.9, 1.65);
  torso.rotation.x = -0.22;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), MATS.heronWhite);
  chest.scale.set(0.72, 0.95, 1.1);
  chest.position.set(0, 0.04, 0.18);
  bodyPivot.add(chest);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.12, 0.24);
  bodyPivot.add(neckPivot);

  const neckGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.16, 0.09),
      new THREE.Vector3(0, 0.34, 0.02),
      new THREE.Vector3(0, 0.5, 0.07),
    ],
    0.058,
    0.036,
    12,
    8
  );
  const neck = new THREE.Mesh(neckGeo, MATS.heronWhite);
  neck.castShadow = true;
  neckPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.52, 0.09);
  neckPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), MATS.heronWhite);
  head.scale.set(0.78, 0.82, 1.35);
  headGroup.add(head);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 6), MATS.heronDark);
  crest.rotation.x = -Math.PI * 0.62;
  crest.position.set(0, 0.02, -0.11);
  headGroup.add(crest);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 6), MATS.heronBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.005, 0.18);
  headGroup.add(beak);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), MATS.eye);
    eye.position.set(side * 0.044, 0.012, 0.035);
    headGroup.add(eye);
  }

  const wings = [];
  for (const side of [-1, 1]) {
    const wp = new THREE.Group();
    wp.position.set(side * 0.14, 0.05, 0.0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.028, 0.34), MATS.heronSlate);
    wing.position.x = side * 0.32;
    wing.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.28), MATS.heronDark);
    tip.position.x = side * 0.68;
    wp.add(wing, tip);
    wp.rotation.z = side * -1.18;
    bodyPivot.add(wp);
    wings.push(wp);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const lp = new THREE.Group();
    lp.position.set(side * 0.075, -0.08, -0.02);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.68, 6), MATS.heronLeg);
    leg.position.y = -0.34;
    lp.add(leg);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, neckPivot, headPivot: headGroup, wings, legs };
}

// 9. River Otter (long glossy hydro-dynamic body, whiskers, flat tapering tail)
function createOtterMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.18;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.56, 7, 12), MATS.otterFur);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.05, 1.0, 0.86);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.44, 5, 10), MATS.otterBelly);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, -0.036, 0.04);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.04, 0.36);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), MATS.otterFur);
  head.scale.set(1.02, 0.78, 1.18);
  head.castShadow = true;
  headPivot.add(head);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), MATS.otterBelly);
  muzzle.scale.set(1.12, 0.72, 0.85);
  muzzle.position.set(0, -0.018, 0.088);
  headPivot.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), MATS.nose);
  nose.position.set(0, -0.005, 0.13);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), MATS.eye);
    eye.position.set(side * 0.058, 0.02, 0.068);
    headPivot.add(eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), MATS.otterFur);
    ear.position.set(side * 0.072, 0.045, -0.02);
    headPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.01, -0.34);
  const tailGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.02, -0.22),
      new THREE.Vector3(0, -0.03, -0.48),
    ],
    0.062,
    0.018,
    10,
    8
  );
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
    lp.position.set(lx, -0.04, lz);
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 6), MATS.otterFur);
    paw.position.y = -0.06;
    lp.add(paw);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// 10. Tawny Owl (fluffy rounded silhouette, facial disc, amber-ringed nocturnal eyes, broad silent wings)
function createOwlMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.26;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), MATS.owlBrown);
  torso.scale.set(0.95, 1.32, 0.92);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), MATS.owlCream);
  belly.scale.set(0.86, 1.2, 0.72);
  belly.position.set(0, -0.02, 0.062);
  bodyPivot.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, 0.01);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), MATS.owlBrown);
  head.scale.set(1.08, 0.96, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  const disc = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), MATS.owlCream);
  disc.scale.set(1.08, 0.88, 0.45);
  disc.position.set(0, -0.005, 0.088);
  headPivot.add(disc);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 5), MATS.owlBeak);
  beak.rotation.x = Math.PI * 0.62;
  beak.position.set(0, -0.025, 0.135);
  headPivot.add(beak);

  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.006, 6, 12), MATS.owlEyeRing);
    ring.position.set(side * 0.044, 0.016, 0.125);
    headPivot.add(ring);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), MATS.owlEye);
    eye.position.set(side * 0.044, 0.016, 0.118);
    headPivot.add(eye);
  }

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.18), MATS.owlMottle);
  tail.position.set(0, -0.18, -0.08);
  tail.rotation.x = 0.72;
  bodyPivot.add(tail);

  const wings = [];
  for (const side of [-1, 1]) {
    const wp = new THREE.Group();
    wp.position.set(side * 0.13, 0.06, -0.01);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.24), MATS.owlMottle);
    wing.position.x = side * 0.22;
    wing.castShadow = true;
    wp.add(wing);
    wp.rotation.z = side * -1.35;
    bodyPivot.add(wp);
    wings.push(wp);
  }

  return { root, bodyPivot, headPivot, wings };
}

// 11. European Badger (stout silver-grey coat, black belly/legs, iconic white & black striped head!)
function createBadgerMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.24;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 7, 12), MATS.badgerGrey);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.12, 1.0, 0.9);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const under = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.4, 5, 10), MATS.badgerBlack);
  under.rotation.x = Math.PI / 2;
  under.position.set(0, -0.06, 0);
  bodyPivot.add(under);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.02, 0.34);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), MATS.badgerWhite);
  head.scale.set(0.95, 0.85, 1.35);
  head.castShadow = true;
  headPivot.add(head);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 8), MATS.badgerWhite);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.015, 0.16);
  headPivot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), MATS.nose);
  nose.position.set(0, -0.012, 0.25);
  headPivot.add(nose);

  // Iconic twin black eye-stripes running along the white badger face!
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.16, 4, 6), MATS.badgerBlack);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(side * 0.056, 0.015, 0.075);
    headPivot.add(stripe);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), MATS.eye);
    eye.position.set(side * 0.074, 0.02, 0.11);
    headPivot.add(eye);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), MATS.badgerBlack);
    ear.position.set(side * 0.078, 0.078, -0.02);
    headPivot.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.02, -0.35);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), MATS.badgerWhite);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.z = -0.06;
  tailPivot.add(tail);
  bodyPivot.add(tailPivot);

  const legs = [];
  for (const [lx, lz] of [
    [-0.12, 0.2],
    [0.12, 0.2],
    [-0.12, -0.2],
    [0.12, -0.2],
  ]) {
    const lp = new THREE.Group();
    lp.position.set(lx, -0.08, lz);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.18, 6), MATS.badgerBlack);
    limb.position.y = -0.08;
    lp.add(limb);
    bodyPivot.add(lp);
    legs.push(lp);
  }

  return { root, bodyPivot, headPivot, tailPivot, legs };
}

// 12. Woodland Hedgehog (spiny domed coat that curls into a defensive ball when startled!)
function createHedgehogMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.11;
  root.add(bodyPivot);

  const spineDome = new THREE.Mesh(new THREE.DodecahedronGeometry(0.145, 1), MATS.hedgehogSpine);
  spineDome.scale.set(0.95, 0.82, 1.18);
  spineDome.castShadow = true;
  bodyPivot.add(spineDome);

  // Subtle pale spine flecks across back
  const fleckGeo = new THREE.ConeGeometry(0.015, 0.045, 4);
  for (let i = 0; i < 18; i++) {
    const phi = 0.35 + ((i * 37) % 10) * 0.1;
    const theta = i * 2.39996;
    const f = new THREE.Mesh(fleckGeo, MATS.hedgehogTip);
    const rx = Math.sin(phi) * Math.cos(theta) * 0.135;
    const ry = Math.cos(phi) * 0.115;
    const rz = Math.sin(phi) * Math.sin(theta) * 0.165;
    f.position.set(rx, ry, rz);
    f.lookAt(rx * 2, ry * 2 + 0.05, rz * 2 - 0.15);
    bodyPivot.add(f);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, -0.02, 0.14);
  bodyPivot.add(headPivot);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.13, 8), MATS.hedgehogFace);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0, 0.045);
  headPivot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), MATS.nose);
  nose.position.set(0, 0.002, 0.112);
  headPivot.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), MATS.eye);
    eye.position.set(side * 0.042, 0.02, 0.035);
    headPivot.add(eye);
  }

  return { root, bodyPivot, headPivot };
}

// 13. Fire Salamander (glossy jet-black body with bright golden spots — rare wet-weather jewel)
function createSalamanderMesh() {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.045;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.18, 5, 8), MATS.salamanderBlack);
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(1.15, 1.0, 0.78);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 7), MATS.salamanderBlack);
  head.scale.set(1.1, 0.72, 1.35);
  head.position.set(0, 0.004, 0.125);
  bodyPivot.add(head);

  // Vivid marigold warning spots along head, back & tail
  const spotGeo = new THREE.SphereGeometry(0.014, 6, 5);
  const spotPositions = [
    [-0.018, 0.022, 0.11],
    [0.018, 0.022, 0.11],
    [-0.016, 0.025, 0.045],
    [0.016, 0.025, 0.025],
    [-0.015, 0.025, -0.03],
    [0.016, 0.025, -0.055],
    [0, 0.022, -0.11],
  ];
  for (const [sx, sy, sz] of spotPositions) {
    const sp = new THREE.Mesh(spotGeo, MATS.salamanderGold);
    sp.scale.set(0.95, 0.45, 1.25);
    sp.position.set(sx, sy, sz);
    bodyPivot.add(sp);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.1);
  const tailGeo = makeTaperedTube(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.02, -0.005, -0.09),
      new THREE.Vector3(-0.01, -0.01, -0.18),
    ],
    0.022,
    0.006,
    8,
    6
  );
  tailPivot.add(new THREE.Mesh(tailGeo, MATS.salamanderBlack));
  bodyPivot.add(tailPivot);

  const legs = [];
  for (const [lx, lz] of [
    [-0.042, 0.065],
    [0.042, 0.065],
    [-0.042, -0.065],
    [0.042, -0.065],
  ]) {
    const lp = new THREE.Group();
    lp.position.set(lx, -0.01, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.036, 4, 5), MATS.salamanderBlack);
    limb.rotation.z = lx > 0 ? -0.9 : 0.9;
    lp.add(limb);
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
