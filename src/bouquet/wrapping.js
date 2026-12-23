import * as THREE from 'three';
import {
  buildParametricGeometry,
  mergeTransformedGeometries,
  smoothRange,
  easeOutCubic,
  easeOutBack,
} from './geometryUtils.js';

/**
 * Mobile-optimized Vintage Newspaper Kraft Wrapping & Pink-Gold Satin Pull-Bow:
 * Merges each layer into single batched meshes -> Only 4 draw calls total instead of 40!
 */
export function createBouquetWrapping(textures) {
  const root = new THREE.Group();

  const paperMat = new THREE.MeshLambertMaterial({
    map: textures.newspaper,
    side: THREE.DoubleSide,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    map: textures.ribbon,
    roughness: 0.42,
    metalness: 0.0,
    emissive: new THREE.Color('#2b0f1d'),
    side: THREE.DoubleSide,
  });

  const dummy = new THREE.Object3D();

  // 1. TALL BACK NEWSPAPER FAN (Merged into 1 single Mesh!)
  const backPanels = [
    { pos: [-0.34, -0.62, 0.02], rot: [-0.08, 0.10, 0.09], wTop: 1.25, wBot: 0.36, h: 3.12, cup: 0.22, wave: 0.045 },
    { pos: [0.32, -0.62, 0.0], rot: [-0.09, -0.08, -0.07], wTop: 1.28, wBot: 0.36, h: 3.16, cup: 0.22, wave: 0.04 },
    { pos: [0.28, -0.66, 0.12], rot: [-0.04, -0.26, -0.44], wTop: 1.22, wBot: 0.32, h: 2.78, cup: 0.28, wave: 0.05 },
    { pos: [-0.26, -0.66, 0.12], rot: [-0.03, 0.28, 0.42], wTop: 1.15, wBot: 0.32, h: 2.62, cup: 0.26, wave: 0.05 },
  ];

  const backParts = backPanels.map((cfg) => {
    dummy.position.set(...cfg.pos);
    dummy.rotation.set(...cfg.rot);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    return {
      geometry: buildCurvedSheetGeometry(cfg.wBot, cfg.wTop, cfg.h, cfg.cup, cfg.wave),
      matrix: dummy.matrix.clone(),
    };
  });
  const backMesh = new THREE.Mesh(mergeTransformedGeometries(backParts, true, false), paperMat);
  root.add(backMesh);

  // 2. MID-COLLAR CORNET CONES & FRONT FOLDED U-CUFFS (Merged into 1 single Mesh!)
  const collarParts = [];
  const sideCones = [
    { pos: [-0.26, -0.68, 0.28], rot: [0.24, 0.15, 0.88], rBot: 0.055, rTop: 0.21, len: 1.38 },
    { pos: [-0.28, -0.74, 0.34], rot: [0.32, 0.18, 1.04], rBot: 0.055, rTop: 0.20, len: 1.26 },
    { pos: [0.24, -0.70, 0.28], rot: [0.26, -0.14, -0.92], rBot: 0.06, rTop: 0.22, len: 1.48 },
    { pos: [0.0, -0.80, 0.22], rot: [0.12, 0.0, 0.0], rBot: 0.16, rTop: 0.54, len: 0.80 },
  ];
  sideCones.forEach((cfg) => {
    dummy.position.set(...cfg.pos);
    dummy.rotation.set(...cfg.rot);
    dummy.updateMatrix();
    collarParts.push({
      geometry: buildRolledPaperConeGeometry(cfg.rBot, cfg.rTop, cfg.len, 1.25),
      matrix: dummy.matrix.clone(),
    });
  });

  const frontCuffs = [
    { pos: [-0.36, -0.78, 0.38], rot: [0.68, -0.24, 0.44], w: 0.54, h: 0.54, r: 0.19 },
    { pos: [-0.02, -0.78, 0.42], rot: [0.68, 0.06, 0.03], w: 0.56, h: 0.52, r: 0.18 },
    { pos: [0.34, -0.78, 0.38], rot: [0.66, 0.26, -0.54], w: 0.58, h: 0.66, r: 0.19 },
  ];
  frontCuffs.forEach((cfg) => {
    dummy.position.set(...cfg.pos);
    dummy.rotation.set(...cfg.rot);
    dummy.updateMatrix();
    collarParts.push({
      geometry: buildFoldedCuffLoopGeometry(cfg.w, cfg.h, cfg.r),
      matrix: dummy.matrix.clone(),
    });
  });

  const collarPivot = new THREE.Group();
  collarPivot.position.set(0, -0.76, 0.32);
  const collarOffsetMat = new THREE.Matrix4().makeTranslation(0, 0.76, -0.32);
  collarParts.forEach((p) => p.matrix.premultiply(collarOffsetMat));
  const collarMesh = new THREE.Mesh(mergeTransformedGeometries(collarParts, true, false), paperMat);
  collarPivot.add(collarMesh);
  root.add(collarPivot);

  // 3. LOWER FLUTED SKIRT OF 7 ROLLED NEWSPAPER TUBES (Merged into 1 single Mesh!)
  const lowerRolls = [
    { pos: [0.08, -0.78, 0.38], rot: [0.06, 0.2, 0.04], rTop: 0.09, rBot: 0.17, len: 1.56 },
    { pos: [-0.14, -0.78, 0.36], rot: [0.05, -0.35, -0.09], rTop: 0.09, rBot: 0.175, len: 1.52 },
    { pos: [-0.22, -0.78, 0.28], rot: [0.02, -0.7, -0.26], rTop: 0.085, rBot: 0.165, len: 1.44 },
    { pos: [-0.24, -0.78, 0.20], rot: [-0.04, -1.1, -0.40], rTop: 0.08, rBot: 0.155, len: 1.34 },
    { pos: [0.20, -0.78, 0.30], rot: [0.03, 0.65, 0.25], rTop: 0.085, rBot: 0.165, len: 1.48 },
    { pos: [0.24, -0.78, 0.20], rot: [-0.04, 1.15, 0.38], rTop: 0.08, rBot: 0.15, len: 1.36 },
    { pos: [0.0, -0.78, 0.14], rot: [-0.14, 3.1, 0.0], rTop: 0.15, rBot: 0.34, len: 1.42 },
  ];

  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, -0.78, 0.26);
  const skirtOffset = new THREE.Matrix4().makeTranslation(0, 0.78, -0.26);
  const skirtParts = lowerRolls.map((cfg) => {
    dummy.position.set(...cfg.pos);
    dummy.rotation.set(...cfg.rot);
    dummy.updateMatrix();
    const m = dummy.matrix.clone().premultiply(skirtOffset);
    return {
      geometry: buildHangingRolledTubeGeometry(cfg.rTop, cfg.rBot, cfg.len, 1.22),
      matrix: m,
    };
  });
  const skirtMesh = new THREE.Mesh(mergeTransformedGeometries(skirtParts, true, false), paperMat);
  skirtPivot.add(skirtMesh);
  root.add(skirtPivot);

  // 4. PINK & GOLD PINSTRIPE SATIN PULL-BOW + WAIST BAND (Merged into 1 single Mesh!)
  const bowPivot = createMergedPinkGoldPullBow(ribbonMat);
  bowPivot.position.set(-0.04, -0.79, 0.55);
  root.add(bowPivot);

  let lastProgress = -1;
  root.userData.updateWrap = (progress) => {
    if (Math.abs(progress - lastProgress) < 0.0005) return;
    lastProgress = progress;

    const backP = easeOutCubic(smoothRange(progress, 0.0, 0.65));
    backMesh.scale.set(0.35 + 0.65 * backP, Math.max(0.05, backP), 0.4 + 0.6 * backP);

    const skirtP = easeOutCubic(smoothRange(progress, 0.08, 0.72));
    skirtPivot.scale.set(0.45 + 0.55 * skirtP, Math.max(0.05, skirtP), 0.45 + 0.55 * skirtP);

    const collarP = easeOutBack(smoothRange(progress, 0.16, 0.82), 0.7);
    collarPivot.scale.setScalar(Math.max(0.02, collarP));

    const bowP = easeOutBack(smoothRange(progress, 0.36, 0.98), 1.05) * 1.18;
    bowPivot.scale.setScalar(Math.max(0.001, bowP));
  };

  root.userData.updateWrap(0);
  return root;
}

function buildCurvedSheetGeometry(widthBot, widthTop, height, cupDepth, waveAmp) {
  return buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const w = THREE.MathUtils.lerp(widthBot, widthTop, Math.pow(v, 0.78));
      const x = s * w * 0.5;
      const y = v * height;
      const cup = (s * s - 0.35) * cupDepth * Math.pow(v, 0.65);
      const pleat = Math.sin(s * Math.PI * 2.5) * waveAmp * Math.pow(v, 1.1);
      const backLean = -Math.pow(v, 1.45) * 0.28;
      target.set(x, y, cup + pleat + backLean);
    },
    12,
    14
  );
}

function buildRolledPaperConeGeometry(rBot, rTop, length, turns = 1.25) {
  return buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2 * turns;
      const diagonalCut = 0.78 + 0.22 * Math.cos(u * Math.PI * 2 - 0.6);
      const y = v * length * diagonalCut;
      const r = THREE.MathUtils.lerp(rBot, rTop, v * diagonalCut) + u * 0.014;
      target.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
    },
    16,
    10
  );
}

function buildHangingRolledTubeGeometry(rTop, rBot, length, turns = 1.22) {
  return buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2 * turns;
      const slant = 0.92 + 0.08 * Math.sin(u * Math.PI * 2);
      const y = -v * length * slant;
      const r = THREE.MathUtils.lerp(rTop, rBot, v) + u * 0.012;
      target.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
    },
    16,
    9
  );
}

function buildFoldedCuffLoopGeometry(width, height, foldRadius) {
  return buildParametricGeometry(
    (u, v, target) => {
      const archAngle = (u - 0.5) * Math.PI * 1.45;
      const flare = 0.32 + 0.68 * Math.pow(v, 0.72);
      const rx = width * 0.5 * flare;
      const rz = foldRadius * flare;
      const lipTurn = Math.sin(v * Math.PI) * 0.04;
      target.set(
        Math.sin(archAngle) * rx,
        v * height * (0.85 + 0.15 * Math.cos(archAngle)),
        Math.cos(archAngle) * rz + lipTurn
      );
    },
    14,
    10
  );
}

function createMergedPinkGoldPullBow(ribbonMat) {
  const parts = [];
  const dummy = new THREE.Object3D();

  const loopGeo = buildParametricGeometry(
    (u, v, target) => {
      const s = u - 0.5;
      const loopTheta = v * Math.PI;
      const pinch = 0.22 + 0.78 * Math.sin(loopTheta);
      const ribbonW = 0.105 * pinch;
      const reach = Math.sin(loopTheta) * 0.265;
      const loft = Math.sin(loopTheta * 2) * 0.055 * (v < 0.5 ? 1 : -1) + Math.sin(loopTheta) * 0.045;
      const dome = (0.25 - s * s) * 0.03 * Math.sin(loopTheta);
      target.set(s * ribbonW, loft + dome, reach);
    },
    6,
    14
  );

  const loopConfigs = [
    { az: -0.9, pitch: -0.35, roll: 0.2, scale: 0.88 },
    { az: -0.3, pitch: -0.45, roll: -0.1, scale: 0.92 },
    { az: 0.3, pitch: -0.42, roll: 0.15, scale: 0.90 },
    { az: 0.9, pitch: -0.32, roll: -0.2, scale: 0.88 },
    { az: -1.42, pitch: -0.05, roll: 0.25, scale: 1.05 },
    { az: -0.95, pitch: 0.08, roll: -0.18, scale: 1.08 },
    { az: -0.45, pitch: 0.04, roll: 0.12, scale: 1.04 },
    { az: 0.05, pitch: -0.04, roll: -0.08, scale: 1.02 },
    { az: 0.52, pitch: 0.06, roll: 0.16, scale: 1.06 },
    { az: 1.02, pitch: 0.05, roll: -0.22, scale: 1.08 },
    { az: 1.44, pitch: -0.04, roll: -0.25, scale: 1.04 },
    { az: -1.15, pitch: 0.42, roll: 0.3, scale: 0.98 },
    { az: -0.52, pitch: 0.48, roll: 0.1, scale: 1.02 },
    { az: 0.22, pitch: 0.45, roll: -0.12, scale: 1.00 },
    { az: 0.85, pitch: 0.40, roll: -0.28, scale: 0.98 },
  ];

  loopConfigs.forEach((cfg) => {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(cfg.pitch, cfg.az, cfg.roll);
    dummy.scale.setScalar(cfg.scale);
    dummy.updateMatrix();
    parts.push({ geometry: loopGeo, matrix: dummy.matrix.clone() });
  });

  const knotGeo = new THREE.SphereGeometry(0.055, 8, 7);
  dummy.position.set(0, 0, 0.03);
  dummy.rotation.set(0, 0, 0);
  dummy.scale.set(1.15, 0.9, 0.85);
  dummy.updateMatrix();
  parts.push({ geometry: knotGeo, matrix: dummy.matrix.clone() });

  // Waist band offset relative to bow position (-0.04, -0.79, 0.55) -> waist center (0, -0.78, 0.26)
  const waistBandGeo = buildParametricGeometry(
    (u, v, target) => {
      const ang = u * Math.PI * 2;
      target.set(Math.cos(ang) * 0.24, (v - 0.5) * 0.085, Math.sin(ang) * 0.20);
    },
    20,
    2
  );
  parts.push({
    geometry: waistBandGeo,
    matrix: new THREE.Matrix4().makeTranslation(0.034, 0.01, -0.245),
  });

  const tailSpecs = [
    { len: 0.44, width: 0.10, rotZ: 0.36, rotX: 0.16, wave: 0.035 },
    { len: 0.38, width: 0.095, rotZ: 0.78, rotX: 0.22, wave: 0.03 },
    { len: 0.34, width: 0.09, rotZ: -0.45, rotX: 0.18, wave: -0.028 },
  ];

  tailSpecs.forEach((ts) => {
    const tailGeo = buildParametricGeometry(
      (u, v, target) => {
        const s = u - 0.5;
        const notchDepth = 1 - Math.abs(s) * 2;
        const effectiveLen = ts.len - (v > 0.85 ? ((v - 0.85) / 0.15) * 0.045 * notchDepth : 0);
        target.set(
          s * ts.width * (0.55 + 0.45 * Math.min(1, v * 3.5)),
          -v * effectiveLen,
          Math.sin(v * Math.PI * 1.6) * ts.wave + 0.035
        );
      },
      6,
      10
    );
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(ts.rotX, 0, ts.rotZ);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    parts.push({ geometry: tailGeo, matrix: dummy.matrix.clone() });
  });

  for (let c = 0; c < 2; c++) {
    const curlGeo = buildParametricGeometry(
      (u, v, target) => {
        const s = (u - 0.5) * 0.052;
        const ang = v * Math.PI * 2 * 2.2;
        const r = 0.048 * (1 - v * 0.25);
        const cx = -0.15 - v * 0.22;
        const cy = -0.02 - v * 0.11 + Math.sin(ang) * r + Math.cos(ang) * s * 0.5;
        const cz = 0.06 + Math.cos(ang) * r - Math.sin(ang) * s * 0.5;
        target.set(cx + s * 0.7, cy, cz);
      },
      5,
      20
    );
    dummy.position.set(0, c * -0.03, 0);
    dummy.rotation.set(0, 0, (c - 0.5) * 0.28);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    parts.push({ geometry: curlGeo, matrix: dummy.matrix.clone() });
  }

  return new THREE.Mesh(mergeTransformedGeometries(parts, true, false), ribbonMat);
}
