import * as THREE from 'three';
import {
  buildParametricGeometry,
  smoothRange,
  easeOutCubic,
  easeOutBack,
} from './geometryUtils.js';

/**
 * Builds the exact 3-layer Vintage Newspaper Kraft Wrapping ("Original Graphing Collection" / "GravurePrint")
 * and the multi-loop Pink & Champagne-Gold Pinstripe Satin Pull-Bow Ribbon from the first-date photograph.
 */
export function createBouquetWrapping(textures) {
  const root = new THREE.Group();
  root.userData.species = 'wrapping';

  const paperMat = new THREE.MeshPhysicalMaterial({
    map: textures.newspaper.map,
    bumpMap: textures.newspaper.bumpMap,
    bumpScale: 0.008,
    roughness: 0.82,
    metalness: 0.0,
    sheen: 0.14,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color('#efe2c8'),
    side: THREE.DoubleSide,
  });

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    map: textures.ribbon.map,
    metalnessMap: textures.ribbon.metalnessMap,
    metalness: 0.72,
    roughness: 0.28,
    sheen: 0.85,
    sheenRoughness: 0.32,
    sheenColor: new THREE.Color('#ffd9ec'),
    clearcoat: 0.22,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  });

  const animatedSheets = [];
  const waistCenter = new THREE.Vector3(0.0, -0.78, 0.26);

  // ============================================================================
  // LAYER A: TALL BACK NEWSPAPER FAN & DIAGONAL WINGS (Behind the flowers & crown)
  // ============================================================================
  const backPanels = [
    // Tall center-left vertical newspaper sheet ("Knowledge Center")
    {
      pos: new THREE.Vector3(-0.34, -0.62, 0.02),
      rot: new THREE.Euler(-0.08, 0.10, 0.09),
      widthTop: 1.25,
      widthBot: 0.36,
      height: 3.12,
      cup: 0.22,
      wave: 0.045,
      delay: 0.0,
    },
    // Tall center-right vertical newspaper sheet ("Graphing Coll")
    {
      pos: new THREE.Vector3(0.32, -0.62, 0.0),
      rot: new THREE.Euler(-0.09, -0.08, -0.07),
      widthTop: 1.28,
      widthBot: 0.36,
      height: 3.16,
      cup: 0.22,
      wave: 0.04,
      delay: 0.05,
    },
    // Sweeping Right Diagonal Wing ("Original Graphing Collection" angled sheet!)
    {
      pos: new THREE.Vector3(0.28, -0.66, 0.12),
      rot: new THREE.Euler(-0.04, -0.26, -0.44),
      widthTop: 1.22,
      widthBot: 0.32,
      height: 2.78,
      cup: 0.28,
      wave: 0.05,
      delay: 0.10,
    },
    // Left Angled Wing behind left lily
    {
      pos: new THREE.Vector3(-0.26, -0.66, 0.12),
      rot: new THREE.Euler(-0.03, 0.28, 0.42),
      widthTop: 1.15,
      widthBot: 0.32,
      height: 2.62,
      cup: 0.26,
      wave: 0.05,
      delay: 0.12,
    },
  ];

  backPanels.forEach((cfg) => {
    const geo = buildCurvedSheetGeometry(cfg.widthBot, cfg.widthTop, cfg.height, cfg.cup, cfg.wave);
    const mesh = new THREE.Mesh(geo, paperMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(cfg.pos);
    mesh.rotation.copy(cfg.rot);
    root.add(mesh);

    animatedSheets.push({
      mesh,
      targetRot: cfg.rot.clone(),
      targetScale: new THREE.Vector3(1, 1, 1),
      delay: cfg.delay,
      kind: 'sheet',
    });
  });

  // ============================================================================
  // LAYER B: MID-COLLAR ROLLED CORNET CONES & FOLDED U-CUFFS CRADLING FRONT FLOWERS
  // ============================================================================
  // 1. Rolled cornet cones angling out on left & right (visible under left lily & lower-right rose!)
  const sideCones = [
    // Left upper rolled newspaper cone ("Capital")
    {
      pos: new THREE.Vector3(-0.26, -0.68, 0.28),
      rot: new THREE.Euler(0.24, 0.15, 0.88),
      rBot: 0.055,
      rTop: 0.21,
      len: 1.38,
      delay: 0.14,
    },
    // Left lower stacked rolled newspaper cone ("aph...")
    {
      pos: new THREE.Vector3(-0.28, -0.74, 0.34),
      rot: new THREE.Euler(0.32, 0.18, 1.04),
      rBot: 0.055,
      rTop: 0.20,
      len: 1.26,
      delay: 0.17,
    },
    // Right prominent rolled newspaper cone ("igin...") angling out under lower-right cream rose
    {
      pos: new THREE.Vector3(0.24, -0.70, 0.28),
      rot: new THREE.Euler(0.26, -0.14, -0.92),
      rBot: 0.06,
      rTop: 0.22,
      len: 1.48,
      delay: 0.16,
    },
    // Inner structural wrap cone enclosing stems seamlessly inside the bouquet (tucked cleanly behind front flowers)
    {
      pos: new THREE.Vector3(0.0, -0.80, 0.22),
      rot: new THREE.Euler(0.12, 0.0, 0.0),
      rBot: 0.16,
      rTop: 0.54,
      len: 0.80,
      delay: 0.06,
    },
  ];

  sideCones.forEach((cfg) => {
    const geo = buildRolledPaperConeGeometry(cfg.rBot, cfg.rTop, cfg.len, 1.28);
    const mesh = new THREE.Mesh(geo, paperMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(cfg.pos);
    mesh.rotation.copy(cfg.rot);
    root.add(mesh);

    animatedSheets.push({
      mesh,
      targetRot: cfg.rot.clone(),
      targetScale: new THREE.Vector3(1, 1, 1),
      delay: cfg.delay,
      kind: 'cone',
    });
  });

  // 2. Front sculptural folded U-loop cuffs cradling right underneath the two White Gerberas & above the Pink Bow!
  const frontCuffs = [
    // Left folded cuff loop
    {
      pos: new THREE.Vector3(-0.36, -0.78, 0.38),
      rot: new THREE.Euler(0.68, -0.24, 0.44),
      width: 0.54,
      height: 0.54,
      foldRadius: 0.19,
      delay: 0.20,
    },
    // Center prominent folded cuff loop right above the pink bow & cleanly underneath center-right Gerbera!
    {
      pos: new THREE.Vector3(-0.02, -0.78, 0.42),
      rot: new THREE.Euler(0.68, 0.06, 0.03),
      width: 0.56,
      height: 0.52,
      foldRadius: 0.18,
      delay: 0.23,
    },
    // Right swept folded cuff loop flaring out below right rose
    {
      pos: new THREE.Vector3(0.34, -0.78, 0.38),
      rot: new THREE.Euler(0.66, 0.26, -0.54),
      width: 0.58,
      height: 0.66,
      foldRadius: 0.19,
      delay: 0.25,
    },
  ];

  frontCuffs.forEach((cfg) => {
    const geo = buildFoldedCuffLoopGeometry(cfg.width, cfg.height, cfg.foldRadius);
    const mesh = new THREE.Mesh(geo, paperMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(cfg.pos);
    mesh.rotation.copy(cfg.rot);
    root.add(mesh);

    animatedSheets.push({
      mesh,
      targetRot: cfg.rot.clone(),
      targetScale: new THREE.Vector3(1, 1, 1),
      delay: cfg.delay,
      kind: 'cuff',
    });
  });

  // ============================================================================
  // LAYER C: LOWER HANGING FLUTED SKIRT OF 7 ROLLED NEWSPAPER CONES (Below waist)
  // ============================================================================
  const lowerRolls = [
    // Front-center-right prominent vertical cylinder ("GravurePrint")
    { pos: new THREE.Vector3(0.08, -0.78, 0.38), rot: new THREE.Euler(0.06, 0.2, 0.04), rTop: 0.09, rBot: 0.17, len: 1.56, delay: 0.08 },
    // Front-center-left prominent vertical cylinder ("al Graphing")
    { pos: new THREE.Vector3(-0.14, -0.78, 0.36), rot: new THREE.Euler(0.05, -0.35, -0.09), rTop: 0.09, rBot: 0.175, len: 1.52, delay: 0.10 },
    // Mid-left angled roll
    { pos: new THREE.Vector3(-0.22, -0.78, 0.28), rot: new THREE.Euler(0.02, -0.7, -0.26), rTop: 0.085, rBot: 0.165, len: 1.44, delay: 0.12 },
    // Outer-left flared roll
    { pos: new THREE.Vector3(-0.24, -0.78, 0.20), rot: new THREE.Euler(-0.04, -1.1, -0.40), rTop: 0.08, rBot: 0.155, len: 1.34, delay: 0.14 },
    // Mid-right angled roll
    { pos: new THREE.Vector3(0.20, -0.78, 0.30), rot: new THREE.Euler(0.03, 0.65, 0.25), rTop: 0.085, rBot: 0.165, len: 1.48, delay: 0.12 },
    // Outer-right flared roll
    { pos: new THREE.Vector3(0.24, -0.78, 0.20), rot: new THREE.Euler(-0.04, 1.15, 0.38), rTop: 0.08, rBot: 0.15, len: 1.36, delay: 0.15 },
    // Back skirt support cone
    { pos: new THREE.Vector3(0.0, -0.78, 0.14), rot: new THREE.Euler(-0.14, 3.1, 0.0), rTop: 0.15, rBot: 0.34, len: 1.42, delay: 0.06 },
  ];

  lowerRolls.forEach((cfg) => {
    const geo = buildHangingRolledTubeGeometry(cfg.rTop, cfg.rBot, cfg.len, 1.22);
    const mesh = new THREE.Mesh(geo, paperMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(cfg.pos);
    mesh.rotation.copy(cfg.rot);
    root.add(mesh);

    animatedSheets.push({
      mesh,
      targetRot: cfg.rot.clone(),
      targetScale: new THREE.Vector3(1, 1, 1),
      delay: cfg.delay,
      kind: 'skirt',
    });
  });

  // ============================================================================
  // PINK & GOLD PINSTRIPE SATIN PULL-BOW RIBBON AT THE WAIST
  // ============================================================================
  const bowGroup = createPinkGoldPullBow(ribbonMat);
  bowGroup.position.set(-0.04, -0.79, 0.55);
  root.add(bowGroup);

  // Waist cinch band wrapping around the newspaper waist
  const waistBandGeo = buildParametricGeometry(
    (u, v, target) => {
      const ang = u * Math.PI * 2;
      const rx = 0.28;
      const rz = 0.23;
      const y = (v - 0.5) * 0.095;
      target.set(Math.cos(ang) * rx, y, Math.sin(ang) * rz);
    },
    32,
    4
  );
  const waistBand = new THREE.Mesh(waistBandGeo, ribbonMat);
  waistBand.position.copy(waistCenter);
  waistBand.castShadow = true;
  root.add(waistBand);

  // Wrapping assembly animation updater (0..1)
  root.userData.updateWrap = (progress, time = 0) => {
    animatedSheets.forEach((item, idx) => {
      const p = easeOutCubic(smoothRange(progress, item.delay, Math.min(1, item.delay + 0.62)));
      const gentleSway = Math.sin(time * 1.05 + idx * 0.7) * 0.008 * p;

      if (item.kind === 'sheet') {
        item.mesh.scale.set(0.3 + 0.7 * p, Math.max(0.05, p), 0.4 + 0.6 * p);
        item.mesh.rotation.z = item.targetRot.z * (0.45 + 0.55 * p) + gentleSway;
      } else if (item.kind === 'skirt') {
        item.mesh.scale.set(0.4 + 0.6 * p, Math.max(0.05, p), 0.4 + 0.6 * p);
        item.mesh.rotation.z = item.targetRot.z * p;
      } else {
        const pop = easeOutBack(p, 0.75);
        item.mesh.scale.setScalar(Math.max(0.02, pop));
      }
    });

    const bowP = easeOutBack(smoothRange(progress, 0.36, 0.98), 1.1) * 1.18;
    bowGroup.scale.setScalar(Math.max(0.001, bowP));
    bowGroup.rotation.z = Math.sin(time * 1.3) * 0.015 * Math.min(1, bowP);
    waistBand.scale.set(Math.max(0.01, bowP), Math.max(0.01, bowP), Math.max(0.01, bowP));
  };

  return root;
}

function buildCurvedSheetGeometry(widthBot, widthTop, height, cupDepth, waveAmp) {
  return buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const w = THREE.MathUtils.lerp(widthBot, widthTop, Math.pow(v, 0.78));
      const x = s * w * 0.5;
      const y = v * height;
      // Forward concave paper cradle + soft organic paper pleat wave
      const cup = (s * s - 0.35) * cupDepth * Math.pow(v, 0.65);
      const pleat = Math.sin(s * Math.PI * 2.5) * waveAmp * Math.pow(v, 1.1);
      const backLean = -Math.pow(v, 1.45) * 0.28;
      const z = cup + pleat + backLean;
      target.set(x, y, z);
    },
    22,
    26
  );
}

function buildRolledPaperConeGeometry(rBot, rTop, length, turns = 1.25) {
  // Authentic overlapping spiral cornet cone (not a closed cylinder—has a visible overlapping paper seam!)
  return buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2 * turns;
      // Diagonal top cut like a folded square newspaper sheet rolled into a cornet!
      const diagonalCut = 0.78 + 0.22 * Math.cos(u * Math.PI * 2 - 0.6);
      const y = v * length * diagonalCut;
      const spiralLayerOffset = u * 0.014;
      const r = THREE.MathUtils.lerp(rBot, rTop, v * diagonalCut) + spiralLayerOffset;
      target.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
    },
    30,
    18
  );
}

function buildHangingRolledTubeGeometry(rTop, rBot, length, turns = 1.22) {
  // Grows downward (-Y) from waist with an overlapping rolled newspaper edge
  return buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2 * turns;
      const slant = 0.92 + 0.08 * Math.sin(u * Math.PI * 2);
      const y = -v * length * slant;
      const r = THREE.MathUtils.lerp(rTop, rBot, v) + u * 0.012;
      target.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
    },
    28,
    16
  );
}

function buildFoldedCuffLoopGeometry(width, height, foldRadius) {
  // Sculptural U-folded paper collar cuff visible directly beneath the front Gerberas!
  return buildParametricGeometry(
    (u, v, target) => {
      const archAngle = (u - 0.5) * Math.PI * 1.45; // Open U-channel loop
      const flare = 0.32 + 0.68 * Math.pow(v, 0.72);
      const rx = width * 0.5 * flare;
      const rz = foldRadius * flare;
      const lipTurn = Math.sin(v * Math.PI) * 0.04;
      const x = Math.sin(archAngle) * rx;
      const y = v * height * (0.85 + 0.15 * Math.cos(archAngle));
      const z = Math.cos(archAngle) * rz + lipTurn;
      target.set(x, y, z);
    },
    24,
    18
  );
}

function createPinkGoldPullBow(ribbonMat) {
  const bow = new THREE.Group();

  // Single 3D pinched satin ribbon puff-loop geometry
  const loopGeo = buildParametricGeometry(
    (u, v, target) => {
      // u across ribbon width [0,1], v around loop [0,1] from knot -> apex -> back to knot
      const s = u - 0.5;
      const loopTheta = v * Math.PI;
      // Pinched narrow at knot (v=0 and v=1), full ribbon width at outer puff apex (v=0.5)
      const pinch = 0.22 + 0.78 * Math.sin(loopTheta);
      const ribbonW = 0.105 * pinch;

      // Teardrop 3D puff loop curve
      const reach = Math.sin(loopTheta) * 0.265;
      const loft = Math.sin(loopTheta * 2) * 0.055 * (v < 0.5 ? 1 : -1) + Math.sin(loopTheta) * 0.045;
      const dome = (0.25 - s * s) * 0.03 * Math.sin(loopTheta);

      target.set(s * ribbonW, loft + dome, reach);
    },
    10,
    24
  );

  // 15 lush florist pull-bow loops radiating in a full rosette hemisphere
  const loopConfigs = [
    // Inner crown puff loops
    { az: -0.9, pitch: -0.35, roll: 0.2, scale: 0.88 },
    { az: -0.3, pitch: -0.45, roll: -0.1, scale: 0.92 },
    { az: 0.3, pitch: -0.42, roll: 0.15, scale: 0.90 },
    { az: 0.9, pitch: -0.32, roll: -0.2, scale: 0.88 },
    // Mid rosette ring
    { az: -1.42, pitch: -0.05, roll: 0.25, scale: 1.05 },
    { az: -0.95, pitch: 0.08, roll: -0.18, scale: 1.08 },
    { az: -0.45, pitch: 0.04, roll: 0.12, scale: 1.04 },
    { az: 0.05, pitch: -0.04, roll: -0.08, scale: 1.02 },
    { az: 0.52, pitch: 0.06, roll: 0.16, scale: 1.06 },
    { az: 1.02, pitch: 0.05, roll: -0.22, scale: 1.08 },
    { az: 1.44, pitch: -0.04, roll: -0.25, scale: 1.04 },
    // Lower puff loops
    { az: -1.15, pitch: 0.42, roll: 0.3, scale: 0.98 },
    { az: -0.52, pitch: 0.48, roll: 0.1, scale: 1.02 },
    { az: 0.22, pitch: 0.45, roll: -0.12, scale: 1.00 },
    { az: 0.85, pitch: 0.40, roll: -0.28, scale: 0.98 },
  ];

  loopConfigs.forEach((cfg) => {
    const holder = new THREE.Group();
    holder.rotation.set(cfg.pitch, cfg.az, cfg.roll);
    const m = new THREE.Mesh(loopGeo, ribbonMat);
    m.scale.setScalar(cfg.scale);
    m.castShadow = true;
    m.receiveShadow = true;
    holder.add(m);
    bow.add(holder);
  });

  // Central pinched satin knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), ribbonMat);
  knot.scale.set(1.15, 0.9, 0.85);
  knot.position.z = 0.03;
  bow.add(knot);

  // Angled flowing satin ribbon tails (visible hanging down-right and out-right/left in the photo!)
  const tailSpecs = [
    { len: 0.44, width: 0.10, rotZ: 0.36, rotX: 0.16, wave: 0.035 },
    { len: 0.38, width: 0.095, rotZ: 0.78, rotX: 0.22, wave: 0.03 },
    { len: 0.34, width: 0.09, rotZ: -0.45, rotX: 0.18, wave: -0.028 },
  ];

  tailSpecs.forEach((ts) => {
    const tailGeo = buildParametricGeometry(
      (u, v, target) => {
        const s = u - 0.5;
        // V-shaped swallowtail notch at the very tip (v near 1)
        const notchDepth = 1 - Math.abs(s) * 2; // 1 at center, 0 at edges
        const effectiveLen = ts.len - (v > 0.85 ? ((v - 0.85) / 0.15) * 0.045 * notchDepth : 0);
        const y = -v * effectiveLen;
        const x = s * ts.width * (0.55 + 0.45 * Math.min(1, v * 3.5));
        const z = Math.sin(v * Math.PI * 1.6) * ts.wave + 0.035;
        target.set(x, y, z);
      },
      10,
      18
    );
    const tailMesh = new THREE.Mesh(tailGeo, ribbonMat);
    tailMesh.rotation.z = ts.rotZ;
    tailMesh.rotation.x = ts.rotX;
    tailMesh.castShadow = true;
    bow.add(tailMesh);
  });

  // Helical curly pink ribbon ringlets on the left side of the bow (full 3D ribbon twist!)
  for (let c = 0; c < 2; c++) {
    const curlGeo = buildParametricGeometry(
      (u, v, target) => {
        const s = (u - 0.5) * 0.052;
        const turns = 2.2;
        const ang = v * Math.PI * 2 * turns;
        const r = 0.048 * (1 - v * 0.25);
        const cx = -0.15 - v * 0.22;
        const cy = -0.02 - v * 0.11 + Math.sin(ang) * r + Math.cos(ang) * s * 0.5;
        const cz = 0.06 + Math.cos(ang) * r - Math.sin(ang) * s * 0.5;
        target.set(cx + s * 0.7, cy, cz);
      },
      8,
      36
    );
    const curl = new THREE.Mesh(curlGeo, ribbonMat);
    curl.rotation.z = (c - 0.5) * 0.28;
    curl.position.y = c * -0.03;
    curl.castShadow = true;
    bow.add(curl);
  }

  return bow;
}
