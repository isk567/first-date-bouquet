import * as THREE from 'three';
import {
  buildParametricGeometry,
  buildTaperedStemGeometry,
  mergeTransformedGeometries,
  mulberry32,
  smoothRange,
  easeOutCubic,
  easeOutBack,
} from './geometryUtils.js';

/**
 * Lightweight mobile-first materials (zero MeshPhysicalMaterial / transmission / clearcoat overhead)
 */
export function createBotanicalMaterials(textures) {
  return {
    lilyTepal: new THREE.MeshStandardMaterial({
      map: textures.lily,
      roughness: 0.46,
      metalness: 0.0,
      emissive: new THREE.Color('#1c1f18'),
      side: THREE.DoubleSide,
    }),
    rosePetal: new THREE.MeshStandardMaterial({
      map: textures.rose,
      roughness: 0.50,
      metalness: 0.0,
      emissive: new THREE.Color('#2b2316'),
      side: THREE.DoubleSide,
    }),
    gerberaPetal: new THREE.MeshStandardMaterial({
      map: textures.gerbera,
      roughness: 0.46,
      metalness: 0.0,
      emissive: new THREE.Color('#1d1e1b'),
      side: THREE.DoubleSide,
    }),
    emeraldLeaf: new THREE.MeshStandardMaterial({
      map: textures.leaf,
      roughness: 0.42,
      metalness: 0.0,
      emissive: new THREE.Color('#09170b'),
      side: THREE.DoubleSide,
    }),
    stemGreen: new THREE.MeshLambertMaterial({
      color: new THREE.Color('#2d5928'),
    }),
    lilyBudGreen: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.0,
    }),
    vertexColorMat: new THREE.MeshLambertMaterial({
      vertexColors: true,
    }),
    pomponWhite: new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
  };
}

// Shared low-poly parametric petal geometries cached once across all flowers
let _sharedGeos = null;
function getSharedGeos() {
  if (_sharedGeos) return _sharedGeos;

  // Lily tepal (10x16 instead of 18x28)
  const lilyTepalGeo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const widthEnv = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.76)), 0.88);
      const x = s * 0.165 * widthEnv;
      const flare = Math.pow(v, 1.55) * 0.53 * 0.44;
      const reflex = Math.max(0, v - 0.58);
      const reflexBend = Math.pow(reflex / 0.42, 2.1) * 0.53 * 0.24;
      const y = v * 0.53 * 0.92 - reflexBend * 0.42;
      const cup = (1 - s * s) * 0.038 * Math.sin(Math.PI * Math.min(1, v * 1.15));
      const z = flare + reflexBend - cup;
      target.set(x, y, z);
    },
    10,
    16
  );

  // Gerbera strap ray petal (4x10 instead of 8x18)
  const gerberaRayGeo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const baseTaper = Math.min(1, Math.pow(v / 0.18, 0.65));
      const tipRound = v > 0.86 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.86) / 0.14, 2))) : 1.0;
      const x = s * 0.023 * baseTaper * tipRound;
      const y = v * 0.235;
      const arch = Math.sin(Math.PI * Math.pow(v, 0.85)) * 0.013;
      target.set(x, y, -arch);
    },
    4,
    10
  );

  // Rose cupped & reflexed petal (9x11 instead of 16x18)
  const rosePetalGeo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const widthEnv = Math.sin(Math.PI * Math.pow(v, 0.62));
      const x = s * 0.165 * widthEnv;
      const bowl = (1 - s * s) * Math.sin(Math.PI * v) * 0.056;
      const edgeWrap = -s * s * 0.032 * Math.sin(Math.PI * Math.pow(v, 0.7));
      const upperZone = Math.max(0, (v - 0.62) / 0.38);
      const curlProfile = Math.pow(upperZone, 2.0) * 0.062 * (0.55 + 0.45 * Math.cos(s * Math.PI * 1.5));
      target.set(x, v * 0.22 - curlProfile * 0.28, -bowl + edgeWrap + curlProfile);
    },
    9,
    11
  );

  // Pompon button head (24 florets, 3x4 grid -> super crisp & lightweight)
  const pomponHeadGeo = buildCompactPomponHeadGeometry();

  // Lightweight crossed-petal baby's breath blossom (only 24 tris per blossom!)
  const fillerPuffGeo = buildLightweightFillerPuffGeometry();

  _sharedGeos = {
    lilyTepalGeo,
    gerberaRayGeo,
    rosePetalGeo,
    pomponHeadGeo,
    fillerPuffGeo,
  };
  return _sharedGeos;
}

const _mAz = new THREE.Matrix4();
const _mTrans = new THREE.Matrix4();
const _mRotX = new THREE.Matrix4();
const _mScale = new THREE.Matrix4();
const _mFinal = new THREE.Matrix4();

/**
 * 1. WHITE ORIENTAL LILY — Only 2 draw calls total! (1 InstancedMesh for 6 tepals + 1 merged stamen/pistil mesh)
 */
export function createOrientalLily(materials, options = {}) {
  const { scale = 1.0, seed = 101 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  const { lilyTepalGeo } = getSharedGeos();

  const tepalMesh = new THREE.InstancedMesh(lilyTepalGeo, materials.lilyTepal, 6);
  const tepalConfigs = [];

  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 1;
    tepalConfigs.push({
      azimuth: (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.04,
      radialZ: isInner ? 0.014 : 0.022,
      widthScale: isInner ? 1.12 : 0.92,
      closedPitch: -0.06,
      openPitch: (isInner ? 0.72 : 0.82) + (rand() - 0.5) * 0.05,
      isInner,
    });
  }
  root.add(tepalMesh);

  // Merge all 6 stamens + anthers + central pistil + receptacle into 1 single vertex-colored mesh!
  const centerParts = [];
  const filColor = new THREE.Color('#d7e8a2');
  const anthColor = new THREE.Color('#9e8834');
  const stigColor = new THREE.Color('#a6c963');
  const stemColor = new THREE.Color('#2d5928');

  const filGeo = buildTaperedStemGeometry(
    [
      new THREE.Vector3(0, 0.02, 0.01),
      new THREE.Vector3(0, 0.17, 0.026),
      new THREE.Vector3(0, 0.31, 0.065),
      new THREE.Vector3(0, 0.39, 0.115),
    ],
    0.008,
    0.0045,
    8,
    5
  );
  const antherGeo = new THREE.CapsuleGeometry(0.011, 0.05, 2, 5);
  antherGeo.rotateZ(Math.PI * 0.44);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, ang, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    centerParts.push({ geometry: filGeo, matrix: dummy.matrix.clone(), color: filColor });

    const aMat = new THREE.Matrix4().makeTranslation(0, 0.395, 0.118);
    centerParts.push({ geometry: antherGeo, matrix: dummy.matrix.clone().multiply(aMat), color: anthColor });
  }

  const styleGeo = buildTaperedStemGeometry(
    [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.006, 0.22, 0.02),
      new THREE.Vector3(0.012, 0.44, 0.075),
    ],
    0.013,
    0.0085,
    8,
    5
  );
  centerParts.push({ geometry: styleGeo, matrix: new THREE.Matrix4(), color: filColor });

  const stigGeo = new THREE.SphereGeometry(0.022, 6, 5);
  centerParts.push({
    geometry: stigGeo,
    matrix: new THREE.Matrix4().makeTranslation(0.012, 0.445, 0.076),
    color: stigColor,
  });

  const recepGeo = new THREE.CylinderGeometry(0.034, 0.022, 0.08, 7);
  centerParts.push({
    geometry: recepGeo,
    matrix: new THREE.Matrix4().makeTranslation(0, -0.035, 0),
    color: stemColor,
  });

  const centerMerged = new THREE.Mesh(
    mergeTransformedGeometries(centerParts, false, true),
    materials.vertexColorMat
  );
  root.add(centerMerged);

  let lastProgress = -1;
  root.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    const emerge = easeOutCubic(smoothRange(progress, 0.0, 0.35));
    root.scale.setScalar(scale * (0.25 + 0.75 * emerge));

    for (let i = 0; i < 6; i++) {
      const tc = tepalConfigs[i];
      const localP = tc.isInner
        ? smoothRange(progress, 0.22, 1.0)
        : smoothRange(progress, 0.1, 0.92);
      const eased = easeOutBack(localP, 0.72);
      const pitch = THREE.MathUtils.lerp(tc.closedPitch, tc.openPitch, eased);
      const wGrow = tc.widthScale * THREE.MathUtils.lerp(0.62, 1.0, easeOutCubic(localP));
      const lGrow = THREE.MathUtils.lerp(0.78, 1.0, easeOutCubic(localP));

      _mAz.makeRotationY(tc.azimuth);
      _mTrans.makeTranslation(0, 0.02, tc.radialZ);
      _mRotX.makeRotationX(pitch);
      _mScale.makeScale(wGrow, lGrow, 1.0);

      _mFinal.copy(_mAz).multiply(_mTrans).multiply(_mRotX).multiply(_mScale);
      tepalMesh.setMatrixAt(i, _mFinal);
    }
    tepalMesh.instanceMatrix.needsUpdate = true;

    const stamenOpen = easeOutCubic(smoothRange(progress, 0.35, 1.0));
    centerMerged.scale.setScalar(0.3 + 0.7 * stamenOpen);
  };

  root.userData.updateBloom(0);
  return root;
}

/**
 * 2. PLUMP GREEN UNOPENED LILY BUD — 1 draw call
 */
export function createGreenLilyBud(materials, options = {}) {
  const { length = 0.52, radius = 0.088 } = options;
  const root = new THREE.Group();

  const geo = buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2;
      const profile =
        Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.82) *
        (1.0 - 0.14 * Math.pow(v, 2.5));
      const ribs = 1.0 + 0.095 * Math.cos(3 * theta) - 0.035 * Math.abs(Math.sin(3 * theta));
      const r = Math.max(0.014 * (1 - v), radius * profile * ribs);
      target.set(Math.cos(theta) * r + v * v * 0.018, v * length, Math.sin(theta) * r);
    },
    16,
    16
  );

  const pos = geo.attributes.position;
  const uvs = geo.attributes.uv;
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color('#396827');
  const cMid = new THREE.Color('#6fa63e');
  const cRib = new THREE.Color('#95c85b');
  const cTip = new THREE.Color('#b6d97c');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const u = uvs.getX(i);
    const v = uvs.getY(i);
    const ribHighlight = Math.max(0, Math.cos(3 * u * Math.PI * 2));
    if (v < 0.25) tmp.lerpColors(cBase, cMid, v / 0.25);
    else if (v < 0.82) tmp.copy(cMid).lerp(cRib, ribHighlight * 0.55);
    else tmp.copy(cMid).lerp(cTip, (v - 0.82) / 0.18);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  root.add(new THREE.Mesh(geo, materials.lilyBudGreen));

  let lastProgress = -1;
  root.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;
    const grow = easeOutBack(smoothRange(progress, 0.0, 0.85), 0.8);
    root.scale.set(0.35 + 0.65 * grow, 0.2 + 0.8 * grow, 0.35 + 0.65 * grow);
  };
  root.userData.updateBloom(0);
  return root;
}

/**
 * 3. WHITE GERBERA DAISY — Only 2 draw calls! (1 merged center disc + 1 InstancedMesh for all 48 ray petals)
 */
export function createGerberaDaisy(materials, options = {}) {
  const { scale = 1.0, seed = 202 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  const { gerberaRayGeo } = getSharedGeos();

  // Merge disc cushion + 75 golden-spiral florets + calyx into 1 single vertex-colored mesh
  const discParts = [];
  const cushionGeo = new THREE.SphereGeometry(0.088, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
  cushionGeo.scale(1, 0.42, 1);
  discParts.push({ geometry: cushionGeo, matrix: new THREE.Matrix4(), color: new THREE.Color('#b7c77d') });

  const floretGeo = new THREE.SphereGeometry(0.010, 4, 4);
  const colCore = new THREE.Color('#a4b866');
  const colMid = new THREE.Color('#d6dc9e');
  const colOuter = new THREE.Color('#f0ebd4');
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < 75; i++) {
    const t = i / 75;
    const r = Math.sqrt(t) * 0.084;
    const ang = i * goldenAngle;
    const y = Math.cos(Math.sqrt(t) * 1.25) * 0.036;
    const m = new THREE.Matrix4().makeTranslation(Math.cos(ang) * r, y, Math.sin(ang) * r);
    const c = new THREE.Color();
    if (t < 0.45) c.lerpColors(colCore, colMid, t / 0.45);
    else c.lerpColors(colMid, colOuter, (t - 0.45) / 0.55);
    discParts.push({ geometry: floretGeo, matrix: m, color: c });
  }

  const calyxGeo = new THREE.ConeGeometry(0.08, 0.065, 9);
  calyxGeo.rotateX(Math.PI);
  discParts.push({
    geometry: calyxGeo,
    matrix: new THREE.Matrix4().makeTranslation(0, -0.032, 0),
    color: new THREE.Color('#2d5928'),
  });

  root.add(new THREE.Mesh(mergeTransformedGeometries(discParts, false, true), materials.vertexColorMat));

  // Single InstancedMesh for all 48 ray petals across 3 tiers
  const tiers = [
    { count: 20, radius: 0.078, lenScale: 1.04, wScale: 1.05, openPitch: 1.46, delay: 0.08 },
    { count: 16, radius: 0.070, lenScale: 0.92, wScale: 0.96, openPitch: 1.34, delay: 0.18 },
    { count: 12, radius: 0.058, lenScale: 0.58, wScale: 0.72, openPitch: 1.16, delay: 0.30 },
  ];

  const rayConfigs = [];
  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      rayConfigs.push({
        az: (i / tier.count) * Math.PI * 2 + tIdx * 0.16 + (rand() - 0.5) * 0.05,
        yOff: 0.012 + tIdx * 0.004,
        radius: tier.radius,
        wScale: tier.wScale,
        lenScale: tier.lenScale,
        closedPitch: 0.15,
        openPitch: tier.openPitch + (rand() - 0.5) * 0.06,
        delay: tier.delay + rand() * 0.06,
      });
    }
  });

  const rayMesh = new THREE.InstancedMesh(gerberaRayGeo, materials.gerberaPetal, rayConfigs.length);
  root.add(rayMesh);

  let lastProgress = -1;
  root.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    const baseScale = easeOutCubic(smoothRange(progress, 0.0, 0.3));
    root.scale.setScalar(scale * (0.25 + 0.75 * baseScale));

    for (let i = 0; i < rayConfigs.length; i++) {
      const rc = rayConfigs[i];
      const p = smoothRange(progress, rc.delay, Math.min(1.0, rc.delay + 0.62));
      const eased = easeOutBack(p, 0.62);
      const pitch = THREE.MathUtils.lerp(rc.closedPitch, rc.openPitch, eased);
      const lGrow = rc.lenScale * THREE.MathUtils.lerp(0.55, 1.0, easeOutCubic(p));

      _mAz.makeRotationY(rc.az);
      _mTrans.makeTranslation(0, rc.yOff, rc.radius);
      _mRotX.makeRotationX(pitch);
      _mScale.makeScale(rc.wScale, lGrow, 1.0);

      _mFinal.copy(_mAz).multiply(_mTrans).multiply(_mRotX).multiply(_mScale);
      rayMesh.setMatrixAt(i, _mFinal);
    }
    rayMesh.instanceMatrix.needsUpdate = true;
  };

  root.userData.updateBloom(0);
  return root;
}

/**
 * 4. CREAMY-IVORY ROSE — Only 2 draw calls! (1 InstancedMesh for 22 spiraled petals + 1 calyx hip)
 */
export function createCreamRose(materials, options = {}) {
  const { scale = 1.0, seed = 303 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  const { rosePetalGeo } = getSharedGeos();

  const petalCount = 22;
  const goldenAngle = 2.3999632;
  const petalConfigs = [];

  for (let i = 0; i < petalCount; i++) {
    const t = i / (petalCount - 1);
    petalConfigs.push({
      t,
      az: i * goldenAngle + (rand() - 0.5) * 0.06,
      yOff: (1 - t) * 0.022,
      radial: 0.012 + Math.pow(t, 1.15) * 0.070,
      wScale: THREE.MathUtils.lerp(0.52, 1.12, t),
      hScale: THREE.MathUtils.lerp(0.74, 1.10, t),
      closedPitch: -0.18 + t * 0.16,
      openPitch: THREE.MathUtils.lerp(-0.08, 0.88, Math.pow(t, 1.25)) + (rand() - 0.5) * 0.04,
    });
  }

  const petalMesh = new THREE.InstancedMesh(rosePetalGeo, materials.rosePetal, petalCount);
  root.add(petalMesh);

  const hip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), materials.stemGreen);
  hip.position.y = -0.032;
  root.add(hip);

  let lastProgress = -1;
  root.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    const emerge = easeOutCubic(smoothRange(progress, 0.0, 0.35));
    root.scale.setScalar(scale * (0.28 + 0.72 * emerge));

    for (let i = 0; i < petalCount; i++) {
      const pc = petalConfigs[i];
      const start = (1 - pc.t) * 0.32;
      const localP = smoothRange(progress, start, Math.min(1.0, start + 0.68));
      const pitch = THREE.MathUtils.lerp(pc.closedPitch, pc.openPitch, easeOutBack(localP, 0.58));

      _mAz.makeRotationY(pc.az);
      _mTrans.makeTranslation(0, pc.yOff, pc.radial);
      _mRotX.makeRotationX(pitch);
      _mScale.makeScale(pc.wScale, pc.hScale, 1.0);

      _mFinal.copy(_mAz).multiply(_mTrans).multiply(_mRotX).multiply(_mScale);
      petalMesh.setMatrixAt(i, _mFinal);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  };

  root.userData.updateBloom(0);
  return root;
}

/**
 * 5. TALL WHITE BUTTON POMPON CHRYSANTHEMUM SPRAY — Only 2 draw calls for ALL 18 crown blooms & stems!
 */
export function createPomponChrysanthemumSpray(materials, headConfigs) {
  const group = new THREE.Group();
  const { pomponHeadGeo } = getSharedGeos();

  const stemParts = [];
  const headData = [];
  const dummy = new THREE.Object3D();

  headConfigs.forEach((cfg, idx) => {
    const basePt = new THREE.Vector3(cfg.pos.x * 0.38, 0.55, cfg.pos.z * 0.4 + 0.12);
    const midPt = new THREE.Vector3(
      THREE.MathUtils.lerp(basePt.x, cfg.pos.x, 0.56) + (idx % 2 === 0 ? 0.03 : -0.03),
      THREE.MathUtils.lerp(basePt.y, cfg.pos.y, 0.58),
      THREE.MathUtils.lerp(basePt.z, cfg.pos.z, 0.55)
    );
    const tipPt = cfg.pos.clone();

    const stemGeo = buildTaperedStemGeometry([basePt, midPt, tipPt], 0.016, 0.010, 8, 5);
    stemParts.push({ geometry: stemGeo, matrix: new THREE.Matrix4() });

    dummy.position.copy(tipPt);
    dummy.lookAt(tipPt.clone().add(cfg.dir));
    dummy.rotateX(Math.PI * 0.5);

    headData.push({
      basePt,
      tipPt,
      quat: dummy.quaternion.clone(),
      scale: cfg.scale || 1.0,
      delay: (idx / headConfigs.length) * 0.32,
    });
  });

  // 1 single merged mesh for all 18 crown stems
  const mergedStems = new THREE.Mesh(
    mergeTransformedGeometries(stemParts, false, false),
    materials.stemGreen
  );
  group.add(mergedStems);

  // 1 single InstancedMesh for all 18 white button flower heads
  const headsInstanced = new THREE.InstancedMesh(pomponHeadGeo, materials.pomponWhite, headData.length);
  group.add(headsInstanced);

  const posTmp = new THREE.Vector3();
  const scaleTmp = new THREE.Vector3();
  let lastProgress = -1;

  group.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    const stemGrow = easeOutCubic(smoothRange(progress, 0.0, 0.65));
    mergedStems.scale.set(1, Math.max(0.01, stemGrow), 1);
    mergedStems.position.y = 0.55 * (1 - stemGrow);

    for (let i = 0; i < headData.length; i++) {
      const h = headData[i];
      const bloomP = easeOutBack(
        smoothRange(progress, 0.25 + h.delay, Math.min(1, 0.78 + h.delay * 0.6)),
        1.0
      );
      posTmp.lerpVectors(h.basePt, h.tipPt, stemGrow);
      scaleTmp.setScalar(Math.max(0.0001, h.scale * bloomP));
      _mFinal.compose(posTmp, h.quat, scaleTmp);
      headsInstanced.setMatrixAt(i, _mFinal);
    }
    headsInstanced.instanceMatrix.needsUpdate = true;
  };

  group.userData.updateBloom(0);
  return group;
}

function buildCompactPomponHeadGeometry() {
  const singleFloret = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const w = Math.sin(Math.PI * Math.pow(v, 0.65)) * 0.024;
      const cup = (1 - s * s) * 0.007 * Math.sin(Math.PI * v);
      target.set(s * w, v * 0.070, -cup + Math.pow(v, 1.7) * 0.018);
    },
    3,
    4
  );

  const parts = [];
  const floretTotal = 26;
  const golden = 2.3999632;
  const dummy = new THREE.Object3D();
  const cInner = new THREE.Color('#dfe4b0');
  const cMid = new THREE.Color('#faf9f2');
  const cOuter = new THREE.Color('#ffffff');

  for (let i = 0; i < floretTotal; i++) {
    const t = i / (floretTotal - 1);
    const r = Math.sqrt(t) * 0.048;
    const az = i * golden;
    const pitch = 0.18 + Math.pow(t, 0.85) * 1.28;

    dummy.position.set(Math.sin(az) * r, (1 - t) * 0.028, Math.cos(az) * r);
    dummy.rotation.set(0, az, 0);
    dummy.rotateX(pitch);
    dummy.scale.setScalar(0.65 + 0.45 * t);
    dummy.updateMatrix();

    const c = new THREE.Color();
    if (t < 0.25) c.lerpColors(cInner, cMid, t / 0.25);
    else c.lerpColors(cMid, cOuter, (t - 0.25) / 0.75);

    parts.push({ geometry: singleFloret, matrix: dummy.matrix.clone(), color: c });
  }

  return mergeTransformedGeometries(parts, false, true);
}

/**
 * 6. TWO-TONE ORCHID-PINK & SNOW-WHITE BABY'S BREATH — Only 2 draw calls & ultra-low triangle count!
 */
export function createTwoToneFillerCloud(materials, clusterAnchors) {
  const group = new THREE.Group();
  const rand = mulberry32(9091);
  const { fillerPuffGeo } = getSharedGeos();

  const puffMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const florets = [];
  const twigPositions = [];

  clusterAnchors.forEach((anchor) => {
    // 65% floret count vs v1 with slightly fuller puffs -> same lush cloud at half the instances
    const subCount = Math.max(6, Math.round((anchor.count || 10) * 0.68));
    const hub = anchor.pos.clone();
    const innerBase = new THREE.Vector3(hub.x * 0.55, hub.y - 0.26, hub.z * 0.55);
    twigPositions.push(innerBase.x, innerBase.y, innerBase.z, hub.x, hub.y, hub.z);

    for (let i = 0; i < subCount; i++) {
      const spread = anchor.spread || 0.13;
      const pt = new THREE.Vector3(
        hub.x + (rand() - 0.5) * spread * 2,
        hub.y + (rand() - 0.42) * spread * 1.8,
        hub.z + (rand() - 0.4) * spread * 1.8
      );
      twigPositions.push(hub.x, hub.y, hub.z, pt.x, pt.y, pt.z);

      let isPink = anchor.tone === 'pink';
      if (anchor.tone === 'mixed') isPink = rand() < 0.56;

      const color = new THREE.Color();
      if (isPink) {
        const v = rand();
        if (v < 0.35) color.set('#c446ab');
        else if (v < 0.72) color.set('#dc6ec7');
        else color.set('#eca2de');
      } else {
        color.set('#ffffff');
      }

      const dummy = new THREE.Object3D();
      dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);

      florets.push({
        pos: pt,
        hub,
        quat: dummy.quaternion.clone(),
        scale: (isPink ? 1.02 : 0.94) * (0.78 + rand() * 0.5),
        color,
        delay: rand() * 0.36,
      });
    }
  });

  const twigGeo = new THREE.BufferGeometry();
  twigGeo.setAttribute('position', new THREE.Float32BufferAttribute(twigPositions, 3));
  const twigMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#3b6934'),
    transparent: true,
    opacity: 0.72,
  });
  group.add(new THREE.LineSegments(twigGeo, twigMat));

  const instMesh = new THREE.InstancedMesh(fillerPuffGeo, puffMat, florets.length);
  florets.forEach((f, idx) => instMesh.setColorAt(idx, f.color));
  instMesh.instanceColor.needsUpdate = true;
  group.add(instMesh);

  const posTmp = new THREE.Vector3();
  const scaleTmp = new THREE.Vector3();
  let lastProgress = -1;

  group.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    twigMat.opacity = 0.72 * smoothRange(progress, 0.05, 0.5);

    for (let i = 0; i < florets.length; i++) {
      const f = florets[i];
      const p = easeOutBack(smoothRange(progress, f.delay, Math.min(1, f.delay + 0.58)), 1.1);
      posTmp.lerpVectors(f.hub, f.pos, Math.min(1, p));
      scaleTmp.setScalar(Math.max(0.0001, f.scale * p));
      _mFinal.compose(posTmp, f.quat, scaleTmp);
      instMesh.setMatrixAt(i, _mFinal);
    }
    instMesh.instanceMatrix.needsUpdate = true;
  };

  group.userData.updateBloom(0);
  return group;
}

function buildLightweightFillerPuffGeometry() {
  // Single low-poly icosahedral blossom (only 20 triangles!) instead of 3 overlapping high-seg spheres
  const geo = new THREE.IcosahedronGeometry(0.032, 0);
  return geo;
}

/**
 * 7. DEEP EMERALD LANCEOLATE SPEAR LEAF
 */
export function createLanceolateLeaf(materials, options = {}) {
  const { length = 0.88, halfWidth = 0.105, arch = 0.16 } = options;
  const pivot = new THREE.Group();

  const geo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const widthEnv = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.92);
      const x = s * halfWidth * widthEnv;
      const y = v * length;
      const bend = Math.pow(v, 1.85) * arch;
      const keel = Math.abs(s) * 0.018 * (1 - v * 0.6);
      target.set(x, y, bend - keel);
    },
    6,
    12
  );

  const mesh = new THREE.Mesh(geo, materials.emeraldLeaf);
  pivot.add(mesh);

  let lastProgress = -1;
  pivot.userData.updateBloom = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;
    const p = easeOutCubic(smoothRange(progress, 0.0, 1.0));
    pivot.scale.set(0.35 + 0.65 * p, Math.max(0.02, p), 0.35 + 0.65 * p);
    mesh.rotation.x = THREE.MathUtils.lerp(-0.22, 0.0, p);
  };
  pivot.userData.updateBloom(0);

  return pivot;
}
