import * as THREE from 'three';
import {
  buildParametricGeometry,
  buildTaperedStemGeometry,
  mulberry32,
  smoothRange,
  easeOutCubic,
  easeOutBack,
} from './geometryUtils.js';

/**
 * Shared geometry & material cache so dozens of petals/florets render smoothly at 60 FPS
 */
export function createBotanicalMaterials(textures) {
  const lilyTepal = new THREE.MeshPhysicalMaterial({
    map: textures.lily.map,
    bumpMap: textures.lily.bumpMap,
    bumpScale: 0.006,
    roughness: 0.36,
    metalness: 0.0,
    sheen: 0.75,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffffff'),
    transmission: 0.08,
    thickness: 0.35,
    clearcoat: 0.12,
    clearcoatRoughness: 0.4,
    side: THREE.DoubleSide,
  });

  const rosePetal = new THREE.MeshPhysicalMaterial({
    map: textures.rose.map,
    roughness: 0.42,
    metalness: 0.0,
    sheen: 0.85,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#fff9ea'),
    transmission: 0.06,
    thickness: 0.25,
    side: THREE.DoubleSide,
  });

  const gerberaPetal = new THREE.MeshPhysicalMaterial({
    map: textures.gerbera.map,
    roughness: 0.38,
    metalness: 0.0,
    sheen: 0.7,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
  });

  const emeraldLeaf = new THREE.MeshPhysicalMaterial({
    map: textures.leaf.map,
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.38,
    clearcoatRoughness: 0.28,
    sheen: 0.25,
    sheenColor: new THREE.Color('#66a85c'),
    side: THREE.DoubleSide,
  });

  const stemGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2d5928'),
    roughness: 0.55,
    metalness: 0.0,
  });

  const lilyBudGreen = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.24,
    clearcoatRoughness: 0.35,
    sheen: 0.35,
    sheenColor: new THREE.Color('#b6df7e'),
  });

  const filamentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d7e8a2'),
    roughness: 0.35,
  });

  const antherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9e8834'),
    roughness: 0.72,
  });

  const stigmaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a6c963'),
    roughness: 0.35,
  });

  const dewdropMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.94,
    ior: 1.333,
    thickness: 0.08,
    clearcoat: 1.0,
  });

  const pomponWhite = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.48,
    sheen: 0.65,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
  });

  return {
    lilyTepal,
    rosePetal,
    gerberaPetal,
    emeraldLeaf,
    stemGreen,
    lilyBudGreen,
    filamentMat,
    antherMat,
    stigmaMat,
    dewdropMat,
    pomponWhite,
  };
}

/**
 * 1. WHITE ORIENTAL / ASIATIC LILY (Hero 6-tepaled trumpet bloom with articulated opening)
 */
export function createOrientalLily(materials, options = {}) {
  const { scale = 1.0, seed = 101 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  root.userData.species = 'lily';

  // Build outer & inner sculpted tepal geometries
  const outerTepalGeo = buildLilyTepalGeometry(0.145, 0.54, 0.036);
  const innerTepalGeo = buildLilyTepalGeometry(0.182, 0.52, 0.044);
  const dewGeo = new THREE.SphereGeometry(0.011, 10, 10);

  const tepalPivots = [];

  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 1;
    const azimuth = (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.05;

    const azimuthHolder = new THREE.Group();
    azimuthHolder.rotation.y = azimuth;

    const hinge = new THREE.Group();
    hinge.position.set(0, 0.02, isInner ? 0.014 : 0.022);

    const mesh = new THREE.Mesh(isInner ? innerTepalGeo : outerTepalGeo, materials.lilyTepal);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hinge.add(mesh);

    // Glistening crystal dewdrops on tepals (visible on the center lily in the photo!)
    for (let d = 0; d < 2; d++) {
      const drop = new THREE.Mesh(dewGeo, materials.dewdropMat);
      const dv = 0.34 + rand() * 0.32;
      const du = (rand() - 0.5) * 0.08;
      drop.position.set(du, dv * 0.42, dv * 0.19 + 0.012);
      drop.scale.set(1, 0.68, 1);
      hinge.add(drop);
    }

    azimuthHolder.add(hinge);
    root.add(azimuthHolder);

    // Closed bud angle vs open trumpet flare angle
    const closedPitch = -0.06;
    const openPitch = isInner ? 0.72 + (rand() - 0.5) * 0.06 : 0.82 + (rand() - 0.5) * 0.06;

    tepalPivots.push({
      hinge,
      isInner,
      closedPitch,
      openPitch,
      swayOffset: rand() * Math.PI * 2,
    });
  }

  // 6 long curved pale-green stamens + versatile anthers
  const stamenPivots = [];
  const antherGeo = new THREE.CapsuleGeometry(0.012, 0.052, 4, 8);
  antherGeo.rotateZ(Math.PI * 0.44);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    const sGroup = new THREE.Group();
    sGroup.rotation.y = ang;

    const filamentCurve = [
      new THREE.Vector3(0, 0.02, 0.01),
      new THREE.Vector3(0, 0.17, 0.026),
      new THREE.Vector3(0, 0.31, 0.065),
      new THREE.Vector3(0, 0.39, 0.115),
    ];
    const filGeo = buildTaperedStemGeometry(filamentCurve, 0.0085, 0.0045, 14, 6);
    const filMesh = new THREE.Mesh(filGeo, materials.filamentMat);
    sGroup.add(filMesh);

    const anther = new THREE.Mesh(antherGeo, materials.antherMat);
    anther.position.set(0, 0.395, 0.118);
    anther.rotation.y = (rand() - 0.5) * 0.6;
    sGroup.add(anther);

    root.add(sGroup);
    stamenPivots.push(sGroup);
  }

  // Central thicker style & 3-lobed stigma
  const pistilGroup = new THREE.Group();
  const styleGeo = buildTaperedStemGeometry(
    [
      new THREE.Vector3(0, 0.0, 0),
      new THREE.Vector3(0.005, 0.19, 0.015),
      new THREE.Vector3(0.01, 0.36, 0.045),
      new THREE.Vector3(0.012, 0.44, 0.075),
    ],
    0.014,
    0.009,
    14,
    7
  );
  pistilGroup.add(new THREE.Mesh(styleGeo, materials.filamentMat));

  for (let l = 0; l < 3; l++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), materials.stigmaMat);
    const la = (l / 3) * Math.PI * 2;
    lobe.position.set(0.012 + Math.cos(la) * 0.011, 0.445, 0.076 + Math.sin(la) * 0.011);
    pistilGroup.add(lobe);
  }
  root.add(pistilGroup);

  // Short green receptacle base
  const recep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.024, 0.09, 10),
    materials.stemGreen
  );
  recep.position.y = -0.035;
  root.add(recep);

  root.scale.setScalar(scale);

  // Articulated bloom updater: 0 = tight bud, 1 = full reflexed lily bloom
  root.userData.updateBloom = (progress, time = 0) => {
    const emerge = easeOutCubic(smoothRange(progress, 0.0, 0.35));
    root.scale.setScalar(scale * (0.25 + 0.75 * emerge));

    tepalPivots.forEach((tp) => {
      const localP = tp.isInner
        ? smoothRange(progress, 0.22, 1.0)
        : smoothRange(progress, 0.1, 0.92);
      const eased = easeOutBack(localP, 0.75);
      const breeze = Math.sin(time * 1.3 + tp.swayOffset) * 0.016 * localP;
      tp.hinge.rotation.x = THREE.MathUtils.lerp(tp.closedPitch, tp.openPitch, eased) + breeze;
      // Lateral width expansion as petal unfurls
      const wGrow = THREE.MathUtils.lerp(0.62, 1.0, easeOutCubic(localP));
      tp.hinge.scale.set(wGrow, THREE.MathUtils.lerp(0.78, 1.0, easeOutCubic(localP)), 1.0);
    });

    const stamenOpen = easeOutCubic(smoothRange(progress, 0.35, 1.0));
    stamenPivots.forEach((sp, idx) => {
      sp.scale.setScalar(0.3 + 0.7 * stamenOpen);
      sp.children[0].rotation.x = THREE.MathUtils.lerp(-0.22, 0.16, stamenOpen) + Math.sin(time * 1.6 + idx) * 0.012;
    });
    pistilGroup.scale.setScalar(0.35 + 0.65 * stamenOpen);
  };

  return root;
}

function buildLilyTepalGeometry(halfWidth, length, cupDepth) {
  // Local tepal space: base at (0,0,0), grows along +Y, outer reflex bends toward +Z
  return buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1; // [-1, 1] across width
      const absS = Math.abs(s);

      // Lanceolate-ovate lily outline tapering cleanly at base and pointed apex
      const widthEnv = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.76)), 0.88);
      // Subtle organic ruffled margin wave on mid-to-upper petal
      const ruffle = Math.sin(v * 20.0) * 0.012 * Math.pow(absS, 1.6) * Math.sin(Math.PI * v);

      const x = s * halfWidth * widthEnv;

      // Trumpet rise + outward flare + graceful tip reflex backward (+Z)
      const flare = Math.pow(v, 1.55) * length * 0.44;
      const reflex = Math.max(0, v - 0.58);
      const reflexBend = Math.pow(reflex / 0.42, 2.1) * length * 0.24;

      const y = v * length * 0.92 - reflexBend * 0.42;

      // Cross-section cup + central midrib keel groove
      const cup = (1 - s * s) * cupDepth * Math.sin(Math.PI * Math.min(1, v * 1.15));
      const keel = -Math.exp(-s * s * 28) * 0.011 * (1 - v * 0.5);

      const z = flare + reflexBend - cup + keel + ruffle;
      target.set(x, y, z);
    },
    18,
    28
  );
}

/**
 * 2. PLUMP GREEN UNOPENED LILY BUD (Signature vertical green buds in upper-center of photo)
 */
export function createGreenLilyBud(materials, options = {}) {
  const { length = 0.52, radius = 0.088 } = options;
  const root = new THREE.Group();
  root.userData.species = 'lily-bud';

  const geo = buildParametricGeometry(
    (u, v, target) => {
      const theta = u * Math.PI * 2;
      // Plump botanical lily bud silhouette: narrow pedicel neck -> swollen belly -> tapered rounded tip
      const profile =
        Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.82) *
        (1.0 - 0.14 * Math.pow(v, 2.5));

      // 3 major outer sepal lobes + 3 minor seam grooves
      const ribs = 1.0 + 0.095 * Math.cos(3 * theta) - 0.035 * Math.abs(Math.sin(3 * theta));
      const r = Math.max(0.014 * (1 - v), radius * profile * ribs);

      // Gentle natural curve
      const bendX = Math.pow(v, 2) * 0.018;
      target.set(Math.cos(theta) * r + bendX, v * length, Math.sin(theta) * r);
    },
    28,
    28
  );

  // Vertex colors: deep stem green at base -> fresh lime-chartreuse along ribs -> soft pale green tip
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
    const theta = u * Math.PI * 2;
    const ribHighlight = Math.max(0, Math.cos(3 * theta));

    if (v < 0.25) {
      tmp.lerpColors(cBase, cMid, v / 0.25);
    } else if (v < 0.82) {
      tmp.copy(cMid).lerp(cRib, ribHighlight * 0.55);
    } else {
      tmp.copy(cMid).lerp(cTip, (v - 0.82) / 0.18);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(geo, materials.lilyBudGreen);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  root.userData.updateBloom = (progress, time = 0) => {
    const grow = easeOutBack(smoothRange(progress, 0.0, 0.85), 0.8);
    root.scale.set(0.35 + 0.65 * grow, 0.2 + 0.8 * grow, 0.35 + 0.65 * grow);
    mesh.rotation.z = Math.sin(time * 1.2) * 0.015 * grow;
  };

  return root;
}

/**
 * 3. WHITE GERBERA DAISY (2 prominent lower-front blooms with pale chartreuse-ivory discs & 64 ray petals)
 */
export function createGerberaDaisy(materials, options = {}) {
  const { scale = 1.0, seed = 202 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  root.userData.species = 'gerbera';

  // Central Fibonacci phyllotaxis capitulum disc
  const discGroup = new THREE.Group();
  const cushion = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: '#b7c77d', roughness: 0.78 })
  );
  cushion.scale.set(1, 0.42, 1);
  discGroup.add(cushion);

  // 165 golden-spiral disc florets (chartreuse green core -> warm cream-ivory trans-floret ring)
  const floretCount = 165;
  const floretGeo = new THREE.SphereGeometry(0.0085, 6, 6);
  const floretMat = new THREE.MeshStandardMaterial({ roughness: 0.65 });
  const florets = new THREE.InstancedMesh(floretGeo, floretMat, floretCount);
  const dummy = new THREE.Object3D();
  const colCore = new THREE.Color('#a4b866');
  const colMid = new THREE.Color('#d6dc9e');
  const colOuter = new THREE.Color('#f0ebd4');
  const cTmp = new THREE.Color();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < floretCount; i++) {
    const t = i / floretCount;
    const r = Math.sqrt(t) * 0.086;
    const ang = i * goldenAngle;
    const y = Math.cos(Math.sqrt(t) * 1.25) * 0.036;
    dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    dummy.scale.set(1, 1.35, 1);
    dummy.updateMatrix();
    florets.setMatrixAt(i, dummy.matrix);

    if (t < 0.45) {
      cTmp.lerpColors(colCore, colMid, t / 0.45);
    } else {
      cTmp.lerpColors(colMid, colOuter, (t - 0.45) / 0.55);
    }
    florets.setColorAt(i, cTmp);
  }
  florets.instanceMatrix.needsUpdate = true;
  florets.instanceColor.needsUpdate = true;
  discGroup.add(florets);
  root.add(discGroup);

  // 3 concentric tiers of crisp white strap-shaped ray petals
  const outerRayGeo = buildGerberaRayGeometry(0.025, 0.245, 0.014);
  const midRayGeo = buildGerberaRayGeometry(0.022, 0.215, 0.012);
  const innerRayGeo = buildGerberaRayGeometry(0.016, 0.135, 0.01);

  const tiers = [
    { count: 24, radius: 0.078, geo: outerRayGeo, openPitch: 1.46, delay: 0.08 },
    { count: 22, radius: 0.070, geo: midRayGeo, openPitch: 1.34, delay: 0.18 },
    { count: 18, radius: 0.058, geo: innerRayGeo, openPitch: 1.16, delay: 0.30 },
  ];

  const rayPivots = [];

  tiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const az = (i / tier.count) * Math.PI * 2 + tIdx * 0.14 + (rand() - 0.5) * 0.06;
      const holder = new THREE.Group();
      holder.rotation.y = az;

      const hinge = new THREE.Group();
      hinge.position.set(0, 0.012 + tIdx * 0.004, tier.radius);

      const mesh = new THREE.Mesh(tier.geo, materials.gerberaPetal);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Slight natural organic twist
      mesh.rotation.z = (rand() - 0.5) * 0.1;
      hinge.add(mesh);

      holder.add(hinge);
      root.add(holder);

      rayPivots.push({
        hinge,
        closedPitch: 0.15,
        openPitch: tier.openPitch + (rand() - 0.5) * 0.08,
        delay: tier.delay + rand() * 0.08,
        phase: rand() * Math.PI * 2,
      });
    }
  });

  // Green involucre calyx cup underneath
  const calyx = new THREE.Mesh(
    new THREE.ConeGeometry(0.082, 0.07, 14),
    materials.stemGreen
  );
  calyx.rotation.x = Math.PI;
  calyx.position.y = -0.032;
  root.add(calyx);

  root.scale.setScalar(scale);

  root.userData.updateBloom = (progress, time = 0) => {
    const baseScale = easeOutCubic(smoothRange(progress, 0.0, 0.3));
    root.scale.setScalar(scale * (0.25 + 0.75 * baseScale));

    rayPivots.forEach((rp) => {
      const p = smoothRange(progress, rp.delay, Math.min(1.0, rp.delay + 0.62));
      const eased = easeOutBack(p, 0.65);
      const flutter = Math.sin(time * 1.5 + rp.phase) * 0.012 * p;
      rp.hinge.rotation.x = THREE.MathUtils.lerp(rp.closedPitch, rp.openPitch, eased) + flutter;
      rp.hinge.scale.y = THREE.MathUtils.lerp(0.55, 1.0, easeOutCubic(p));
    });
  };

  return root;
}

function buildGerberaRayGeometry(halfWidth, length, archHeight) {
  return buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      // Narrow strap base -> full strap width -> gently rounded notched tip
      const baseTaper = Math.min(1, Math.pow(v / 0.18, 0.65));
      const tipRound = v > 0.86 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.86) / 0.14, 2))) : 1.0;
      const tipNotch = v > 0.92 ? 1 - 0.03 * Math.cos(s * Math.PI * 2) : 1.0;

      const x = s * halfWidth * baseTaper * tipRound;
      const y = v * length * tipNotch;
      // Gentle upward arch + subtle U-channel groove
      const arch = Math.sin(Math.PI * Math.pow(v, 0.85)) * archHeight;
      const groove = (s * s - 0.3) * 0.0035;
      const z = -arch + groove;

      target.set(x, y, z);
    },
    8,
    18
  );
}

/**
 * 4. CREAMY-IVORY ROSE (26 Fibonacci-spiraled doubly-curved cupped & reflexed petals)
 */
export function createCreamRose(materials, options = {}) {
  const { scale = 1.0, seed = 303 } = options;
  const rand = mulberry32(seed);
  const root = new THREE.Group();
  root.userData.species = 'rose';

  const petalCount = 26;
  const goldenAngle = 2.3999632; // ~137.508 deg

  // Pre-build 4 morphological tiers from inner scroll cone -> mid bowl -> outer reflexed guard petals
  const innerScrollGeo = buildRosePetalGeometry(0.085, 0.165, 0.055, 0.01);
  const midInnerGeo = buildRosePetalGeometry(0.125, 0.195, 0.062, 0.032);
  const midOuterGeo = buildRosePetalGeometry(0.162, 0.225, 0.058, 0.062);
  const guardPetalGeo = buildRosePetalGeometry(0.185, 0.245, 0.050, 0.088);

  const petalPivots = [];

  for (let i = 0; i < petalCount; i++) {
    const t = i / (petalCount - 1); // 0 = tight inner heart, 1 = outer guard petal
    let geo = guardPetalGeo;
    if (t < 0.22) geo = innerScrollGeo;
    else if (t < 0.5) geo = midInnerGeo;
    else if (t < 0.78) geo = midOuterGeo;

    const az = i * goldenAngle + (rand() - 0.5) * 0.08;
    const holder = new THREE.Group();
    holder.rotation.y = az;

    const radialOffset = 0.012 + Math.pow(t, 1.15) * 0.072;
    const yOffset = (1 - t) * 0.022;

    const hinge = new THREE.Group();
    hinge.position.set(0, yOffset, radialOffset);

    const mesh = new THREE.Mesh(geo, materials.rosePetal);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hinge.add(mesh);

    holder.add(hinge);
    root.add(hinge.parent);

    // Inner petals stay tightly cupped upright; outer petals unfurl gracefully outward
    const closedPitch = -0.18 + t * 0.16;
    const openPitch = THREE.MathUtils.lerp(-0.08, 0.88, Math.pow(t, 1.25)) + (rand() - 0.5) * 0.05;

    petalPivots.push({
      hinge,
      t,
      closedPitch,
      openPitch,
      phase: rand() * Math.PI * 2,
    });
  }

  // 5 pointed green rose sepals beneath the bloom
  const sepalGeo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const w = Math.pow(1 - v, 1.15) * 0.036;
      target.set(s * w, v * 0.16, Math.pow(v, 1.6) * 0.065);
    },
    6,
    10
  );
  for (let s = 0; s < 5; s++) {
    const sh = new THREE.Group();
    sh.rotation.y = (s / 5) * Math.PI * 2;
    const sm = new THREE.Mesh(sepalGeo, materials.stemGreen);
    sm.position.set(0, -0.015, 0.055);
    sm.rotation.x = 1.65;
    sh.add(sm);
    root.add(sh);
  }

  const hip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), materials.stemGreen);
  hip.position.y = -0.038;
  hip.scale.set(1, 1.2, 1);
  root.add(hip);

  root.scale.setScalar(scale);

  root.userData.updateBloom = (progress, time = 0) => {
    const emerge = easeOutCubic(smoothRange(progress, 0.0, 0.35));
    root.scale.setScalar(scale * (0.28 + 0.72 * emerge));

    petalPivots.forEach((pp) => {
      // Outer petals peel open first, followed by inner layers!
      const start = (1 - pp.t) * 0.32;
      const localP = smoothRange(progress, start, Math.min(1.0, start + 0.68));
      const eased = easeOutBack(localP, 0.6);
      const breathe = Math.sin(time * 1.3 + pp.phase) * 0.01 * pp.t * localP;
      pp.hinge.rotation.x = THREE.MathUtils.lerp(pp.closedPitch, pp.openPitch, eased) + breathe;
    });
  };

  return root;
}

function buildRosePetalGeometry(halfWidth, height, cupDepth, lipCurl) {
  return buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1; // [-1, 1]
      // Broad rounded heart-obovate rose petal silhouette
      const widthEnv = Math.sin(Math.PI * Math.pow(v, 0.62));
      const topRound = v > 0.85 ? 1 - 0.12 * Math.pow((v - 0.85) / 0.15, 2) : 1.0;
      const x = s * halfWidth * widthEnv * topRound;

      // Doubly-curved bowl cup + signature classic rose rolled-back upper margin (reflexed lip!)
      const bowl = (1 - s * s) * Math.sin(Math.PI * v) * cupDepth;
      const edgeWrap = -s * s * 0.035 * Math.sin(Math.PI * Math.pow(v, 0.7));

      const upperZone = Math.max(0, (v - 0.62) / 0.38);
      // Classic pointed/rolled rose petal lip curl on outer upper rim
      const curlProfile = Math.pow(upperZone, 2.0) * lipCurl * (0.55 + 0.45 * Math.cos(s * Math.PI * 1.5));

      const y = v * height - curlProfile * 0.28;
      const z = -bowl + edgeWrap + curlProfile;

      target.set(x, y, z);
    },
    16,
    18
  );
}

/**
 * 5. TALL WHITE BUTTON POMPON CHRYSANTHEMUM SPRAY (Crown cluster of ~19 fluffy small white button blooms)
 */
export function createPomponChrysanthemumSpray(materials, headConfigs) {
  const group = new THREE.Group();
  group.userData.species = 'pompon';

  // Shared single fluffy white button pompon head geometry (38 layered spoon-shaped florets)
  const pomponHeadGeo = buildSinglePomponHeadGeometry();

  const heads = [];

  headConfigs.forEach((cfg, idx) => {
    const itemGroup = new THREE.Group();

    // Slender branching green stem from bouquet upper core up to the button head
    const basePt = new THREE.Vector3(
      cfg.pos.x * 0.38,
      0.55,
      cfg.pos.z * 0.4 + 0.12
    );
    const midPt = new THREE.Vector3(
      THREE.MathUtils.lerp(basePt.x, cfg.pos.x, 0.56) + (idx % 2 === 0 ? 0.03 : -0.03),
      THREE.MathUtils.lerp(basePt.y, cfg.pos.y, 0.58),
      THREE.MathUtils.lerp(basePt.z, cfg.pos.z, 0.55)
    );
    const tipPt = cfg.pos.clone();

    const stemGeo = buildTaperedStemGeometry([basePt, midPt, tipPt], 0.017, 0.010, 16, 6);
    const stemMesh = new THREE.Mesh(stemGeo, materials.stemGreen);
    stemMesh.castShadow = true;
    itemGroup.add(stemMesh);

    // Small chrysanthemum stem leaf partway up
    if (idx % 2 === 0) {
      const tinyLeaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.026, 0.11, 5),
        materials.emeraldLeaf
      );
      tinyLeaf.position.copy(midPt);
      tinyLeaf.scale.set(1, 1, 0.25);
      tinyLeaf.rotation.set(0.55, idx * 1.1, (idx % 3 - 1) * 0.35);
      itemGroup.add(tinyLeaf);
    }

    const headPivot = new THREE.Group();
    headPivot.position.copy(tipPt);
    headPivot.lookAt(tipPt.clone().add(cfg.dir));
    headPivot.rotateX(Math.PI * 0.5);

    const headMesh = new THREE.Mesh(pomponHeadGeo, materials.pomponWhite);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    const headScale = cfg.scale || 1.0;
    headMesh.scale.setScalar(headScale);
    headPivot.add(headMesh);

    // Green calyx cup under button head
    const cup = new THREE.Mesh(new THREE.ConeGeometry(0.038 * headScale, 0.035, 8), materials.stemGreen);
    cup.rotation.x = Math.PI;
    cup.position.y = -0.014;
    headPivot.add(cup);

    itemGroup.add(headPivot);
    group.add(itemGroup);

    heads.push({
      stemMesh,
      headPivot,
      basePt,
      tipPt,
      headScale,
      delay: (idx / headConfigs.length) * 0.35,
      phase: idx * 0.85,
    });
  });

  group.userData.updateBloom = (progress, time = 0) => {
    heads.forEach((h) => {
      const stemGrow = easeOutCubic(smoothRange(progress, h.delay * 0.5, 0.55 + h.delay * 0.5));
      h.stemMesh.scale.set(1, Math.max(0.01, stemGrow), 1);

      const bloomP = easeOutBack(smoothRange(progress, 0.28 + h.delay, Math.min(1, 0.78 + h.delay * 0.6)), 1.05);
      const swayX = Math.sin(time * 1.45 + h.phase) * 0.018 * stemGrow;
      const swayZ = Math.cos(time * 1.2 + h.phase) * 0.014 * stemGrow;

      h.headPivot.position.set(
        THREE.MathUtils.lerp(h.basePt.x, h.tipPt.x, stemGrow) + swayX,
        THREE.MathUtils.lerp(h.basePt.y, h.tipPt.y, stemGrow),
        THREE.MathUtils.lerp(h.basePt.z, h.tipPt.z, stemGrow) + swayZ
      );
      h.headPivot.scale.setScalar(Math.max(0.001, bloomP));
    });
  };

  return group;
}

function buildSinglePomponHeadGeometry() {
  // Merge 42 tiny cupped florets into a single crisp BufferGeometry with vertex colors
  // (warm cream-chartreuse tiny inner center -> pure snow-white fluffy outer florets)
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const singleFloret = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      const w = Math.sin(Math.PI * Math.pow(v, 0.65)) * 0.022;
      const cup = (1 - s * s) * 0.007 * Math.sin(Math.PI * v);
      target.set(s * w, v * 0.068, -cup + Math.pow(v, 1.7) * 0.018);
    },
    5,
    7
  );

  const basePos = singleFloret.attributes.position;
  const baseNorm = singleFloret.attributes.normal;
  const baseIdx = singleFloret.index.array;

  const floretTotal = 42;
  const golden = 2.3999632;
  const m4 = new THREE.Matrix4();
  const n3 = new THREE.Matrix3();
  const dummy = new THREE.Object3D();
  const vTmp = new THREE.Vector3();
  const cInner = new THREE.Color('#dfe4b0');
  const cMid = new THREE.Color('#faf9f2');
  const cOuter = new THREE.Color('#ffffff');
  const cTmp = new THREE.Color();

  let vertOffset = 0;

  for (let i = 0; i < floretTotal; i++) {
    const t = i / (floretTotal - 1);
    const r = Math.sqrt(t) * 0.048;
    const az = i * golden;
    const pitch = 0.18 + Math.pow(t, 0.85) * 1.28;

    dummy.position.set(Math.sin(az) * r, (1 - t) * 0.028, Math.cos(az) * r);
    dummy.rotation.set(0, 0, 0);
    dummy.rotation.y = az;
    dummy.rotateX(pitch);
    dummy.scale.setScalar(0.62 + 0.48 * t);
    dummy.updateMatrix();
    m4.copy(dummy.matrix);
    n3.getNormalMatrix(m4);

    if (t < 0.25) cTmp.lerpColors(cInner, cMid, t / 0.25);
    else cTmp.lerpColors(cMid, cOuter, (t - 0.25) / 0.75);

    for (let k = 0; k < basePos.count; k++) {
      vTmp.fromBufferAttribute(basePos, k).applyMatrix4(m4);
      positions.push(vTmp.x, vTmp.y, vTmp.z);

      vTmp.fromBufferAttribute(baseNorm, k).applyMatrix3(n3).normalize();
      normals.push(vTmp.x, vTmp.y, vTmp.z);

      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }

    for (let k = 0; k < baseIdx.length; k++) {
      indices.push(baseIdx[k] + vertOffset);
    }
    vertOffset += basePos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setIndex(indices);
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return merged;
}

/**
 * 6. TWO-TONE ORCHID-PINK & SNOW-WHITE BABY'S BREATH / GYPSOPHILA FILLER CLOUD
 * Replicates the exact violet-pink/magenta & crisp white baby's breath pockets throughout the bouquet!
 */
export function createTwoToneFillerCloud(materials, clusterAnchors) {
  const group = new THREE.Group();
  group.userData.species = 'babys-breath';
  const rand = mulberry32(9091);

  // Build a delicate 3D multi-petal double gypsophila micro-rosette puff geometry
  const puffGeo = buildMicroRosetteGeometry();
  const puffMat = new THREE.MeshPhysicalMaterial({
    roughness: 0.46,
    sheen: 0.7,
    sheenColor: new THREE.Color('#ffffff'),
    side: THREE.DoubleSide,
  });

  // Expand anchors into ~360 individual florets + delicate hair-fine green pedicel twigs
  const florets = [];
  const twigPositions = [];

  clusterAnchors.forEach((anchor) => {
    const subCount = anchor.count || 7;
    const hub = anchor.pos.clone();
    // Connect hub down toward inner bouquet stem core
    const innerBase = new THREE.Vector3(hub.x * 0.55, hub.y - 0.28, hub.z * 0.55);
    twigPositions.push(innerBase.x, innerBase.y, innerBase.z, hub.x, hub.y, hub.z);

    for (let i = 0; i < subCount; i++) {
      const spread = anchor.spread || 0.13;
      const offset = new THREE.Vector3(
        (rand() - 0.5) * spread * 2,
        (rand() - 0.42) * spread * 1.8,
        (rand() - 0.4) * spread * 1.8
      );
      const pt = hub.clone().add(offset);
      twigPositions.push(hub.x, hub.y, hub.z, pt.x, pt.y, pt.z);

      // Determine tint: 'pink' (orchid/magenta/lilac) vs 'white' (snow white) vs 'mixed'
      let isPink = anchor.tone === 'pink';
      if (anchor.tone === 'mixed') {
        isPink = rand() < 0.56;
      }

      const color = new THREE.Color();
      if (isPink) {
        // Authentic dyed gypsophila / globe-floret palette from the photo: rich orchid-magenta to soft lilac-pink
        const v = rand();
        if (v < 0.35) color.set('#c446ab');
        else if (v < 0.72) color.set('#dc6ec7');
        else color.set('#eca2de');
      } else {
        color.set(rand() > 0.3 ? '#ffffff' : '#faf7fb');
      }

      florets.push({
        pos: pt,
        hub,
        rot: new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI),
        scale: (isPink ? 0.92 : 0.84) * (0.75 + rand() * 0.55),
        color,
        delay: rand() * 0.38,
        phase: rand() * Math.PI * 2,
      });
    }
  });

  // Fine green branching pedicels
  const twigGeo = new THREE.BufferGeometry();
  twigGeo.setAttribute('position', new THREE.Float32BufferAttribute(twigPositions, 3));
  const twigMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#3b6934'),
    transparent: true,
    opacity: 0.75,
  });
  const twigs = new THREE.LineSegments(twigGeo, twigMat);
  group.add(twigs);

  const instMesh = new THREE.InstancedMesh(puffGeo, puffMat, florets.length);
  instMesh.castShadow = true;
  instMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  florets.forEach((f, idx) => {
    instMesh.setColorAt(idx, f.color);
    dummy.position.copy(f.pos);
    dummy.rotation.copy(f.rot);
    dummy.scale.setScalar(f.scale);
    dummy.updateMatrix();
    instMesh.setMatrixAt(idx, dummy.matrix);
  });
  instMesh.instanceMatrix.needsUpdate = true;
  instMesh.instanceColor.needsUpdate = true;
  group.add(instMesh);

  group.userData.updateBloom = (progress, time = 0) => {
    const twigFade = smoothRange(progress, 0.05, 0.5);
    twigMat.opacity = 0.75 * twigFade;

    for (let i = 0; i < florets.length; i++) {
      const f = florets[i];
      const p = easeOutBack(smoothRange(progress, f.delay, Math.min(1, f.delay + 0.58)), 1.15);
      const sway = Math.sin(time * 1.8 + f.phase) * 0.008 * p;
      dummy.position.set(
        THREE.MathUtils.lerp(f.hub.x, f.pos.x, Math.min(1, p)) + sway,
        THREE.MathUtils.lerp(f.hub.y, f.pos.y, Math.min(1, p)) + sway * 0.5,
        THREE.MathUtils.lerp(f.hub.z, f.pos.z, Math.min(1, p))
      );
      dummy.rotation.copy(f.rot);
      dummy.scale.setScalar(Math.max(0.0001, f.scale * p));
      dummy.updateMatrix();
      instMesh.setMatrixAt(i, dummy.matrix);
    }
    instMesh.instanceMatrix.needsUpdate = true;
  };

  return group;
}

function buildMicroRosetteGeometry() {
  // Compact 3D fluffy micro-blossom made of 3 intersecting ruffled petal discs + tiny center sphere
  const positions = [];
  const normals = [];
  const indices = [];

  const disc = new THREE.SphereGeometry(0.032, 7, 6);
  const posAttr = disc.attributes.position;
  const normAttr = disc.attributes.normal;
  const idxArr = disc.index.array;

  const transforms = [
    { scale: [1.0, 0.55, 1.0], rot: [0.2, 0.0, 0.1], off: [0, 0, 0] },
    { scale: [0.92, 0.55, 0.92], rot: [1.1, 0.8, 0.3], off: [0.006, 0.005, -0.004] },
    { scale: [0.85, 0.55, 0.85], rot: [-0.9, 1.7, -0.4], off: [-0.005, 0.006, 0.005] },
  ];

  const m4 = new THREE.Matrix4();
  const n3 = new THREE.Matrix3();
  const obj = new THREE.Object3D();
  const v = new THREE.Vector3();
  let offset = 0;

  transforms.forEach((tr) => {
    obj.position.set(...tr.off);
    obj.rotation.set(...tr.rot);
    obj.scale.set(...tr.scale);
    obj.updateMatrix();
    m4.copy(obj.matrix);
    n3.getNormalMatrix(m4);

    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(m4);
      positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normAttr, i).applyMatrix3(n3).normalize();
      normals.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < idxArr.length; i++) {
      indices.push(idxArr[i] + offset);
    }
    offset += posAttr.count;
  });

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

/**
 * 7. DEEP EMERALD LANCEOLATE SPEAR LEAF (Sleek pointed dark-green architectural leaves framing the lilies)
 */
export function createLanceolateLeaf(materials, options = {}) {
  const { length = 0.88, halfWidth = 0.105, arch = 0.16, phase = 0 } = options;
  const pivot = new THREE.Group();
  pivot.userData.species = 'foliage';

  const geo = buildParametricGeometry(
    (u, v, target) => {
      const s = u * 2 - 1;
      // Sleek broad-base tapering cleanly to an acute spear point (like Dracaena / Oriental Lily leaf)
      const widthEnv = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.62)), 0.92);
      const x = s * halfWidth * widthEnv;
      const y = v * length;
      // Gentle outward arch + V-keeled midrib spine
      const bend = Math.pow(v, 1.85) * arch;
      const keel = Math.abs(s) * 0.018 * (1 - v * 0.6);
      const z = bend - keel;
      target.set(x, y, z);
    },
    10,
    22
  );

  const mesh = new THREE.Mesh(geo, materials.emeraldLeaf);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pivot.add(mesh);

  pivot.userData.updateBloom = (progress, time = 0) => {
    const p = easeOutCubic(smoothRange(progress, 0.0, 1.0));
    pivot.scale.set(0.35 + 0.65 * p, Math.max(0.02, p), 0.35 + 0.65 * p);
    mesh.rotation.x = THREE.MathUtils.lerp(-0.22, 0.0, p) + Math.sin(time * 1.15 + phase) * 0.022 * p;
  };

  return pivot;
}
