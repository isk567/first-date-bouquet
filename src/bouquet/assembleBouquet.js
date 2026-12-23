import * as THREE from 'three';
import {
  buildTaperedStemGeometry,
  mergeTransformedGeometries,
  smoothRange,
  easeOutCubic,
} from './geometryUtils.js';
import {
  createBotanicalMaterials,
  createOrientalLily,
  createGreenLilyBud,
  createGerberaDaisy,
  createCreamRose,
  createPomponChrysanthemumSpray,
  createTwoToneFillerCloud,
  createLanceolateLeaf,
} from './flowers.js';
import { createBouquetWrapping } from './wrapping.js';

/**
 * Mobile-optimized First-Date Bouquet Assembler:
 * - Batches all focal flower stems into 1 single draw call
 * - Zero raycast clutter or chapter overhead
 * - Skips redundant petal matrix updates once bloom reaches 100%
 */
export function assembleFirstDateBouquet(textures) {
  const bouquet = new THREE.Group();
  const materials = createBotanicalMaterials(textures);

  const updaters = [];
  const stemParts = [];
  const waistOrigin = new THREE.Vector3(0.0, -0.76, 0.24);

  function mountFlower(flowerObj, pos, dirVec, roll = 0, stemRadius = 0.024, window = [0.35, 0.9]) {
    const holder = new THREE.Group();
    holder.position.copy(pos);

    const lookTarget = pos.clone().add(dirVec.clone().normalize());
    holder.lookAt(lookTarget);
    holder.rotateX(Math.PI * 0.5);
    if (roll !== 0) holder.rotateY(roll);

    holder.add(flowerObj);
    bouquet.add(holder);

    const backStep = dirVec.clone().normalize().multiplyScalar(-0.16);
    const midPt = new THREE.Vector3().lerpVectors(waistOrigin, pos, 0.54).add(backStep);
    const stemGeo = buildTaperedStemGeometry(
      [waistOrigin.clone(), midPt, pos.clone()],
      stemRadius * 1.15,
      stemRadius * 0.85,
      8,
      5
    );
    stemParts.push({ geometry: stemGeo, matrix: new THREE.Matrix4() });

    updaters.push((globalT) => {
      const stemGrow = easeOutCubic(smoothRange(globalT, 0.16, 0.52));
      holder.position.lerpVectors(waistOrigin, pos, stemGrow);
      holder.visible = stemGrow > 0.03;

      const bloomP = smoothRange(globalT, window[0], window[1]);
      if (flowerObj.userData.updateBloom) {
        flowerObj.userData.updateBloom(bloomP);
      }
    });
  }

  // 1. Vintage Newspaper Wrapping & Pink-Gold Satin Bow (4 draw calls total)
  const wrapping = createBouquetWrapping(textures);
  bouquet.add(wrapping);
  updaters.push((globalT) => {
    wrapping.userData.updateWrap(smoothRange(globalT, 0.0, 0.44));
  });

  // 2. Hero White Oriental Lilies + 2 Green Unopened Lily Buds
  mountFlower(
    createOrientalLily(materials, { scale: 1.06, seed: 101 }),
    new THREE.Vector3(0.02, 0.43, 0.68),
    new THREE.Vector3(0.06, 0.34, 0.94),
    0.52,
    0.028,
    [0.42, 0.96]
  );

  mountFlower(
    createOrientalLily(materials, { scale: 0.98, seed: 107 }),
    new THREE.Vector3(-0.74, 0.68, 0.44),
    new THREE.Vector3(-0.56, 0.46, 0.68),
    -0.35,
    0.026,
    [0.45, 0.98]
  );

  mountFlower(
    createGreenLilyBud(materials, { length: 0.56, radius: 0.092 }),
    new THREE.Vector3(-0.37, 1.04, 0.32),
    new THREE.Vector3(-0.16, 0.96, 0.22),
    0.0,
    0.025,
    [0.28, 0.76]
  );

  mountFlower(
    createGreenLilyBud(materials, { length: 0.49, radius: 0.088 }),
    new THREE.Vector3(0.06, 0.84, 0.44),
    new THREE.Vector3(0.03, 0.97, 0.23),
    0.4,
    0.024,
    [0.30, 0.78]
  );

  // 3. Two Front White Gerbera Daisies
  mountFlower(
    createGerberaDaisy(materials, { scale: 1.02, seed: 205 }),
    new THREE.Vector3(-0.50, -0.04, 0.78),
    new THREE.Vector3(-0.20, 0.16, 0.96),
    0.1,
    0.024,
    [0.36, 0.88]
  );

  mountFlower(
    createGerberaDaisy(materials, { scale: 1.06, seed: 211 }),
    new THREE.Vector3(0.08, -0.08, 0.84),
    new THREE.Vector3(0.05, 0.14, 0.99),
    -0.15,
    0.024,
    [0.38, 0.90]
  );

  // 4. Five Creamy-Ivory Roses
  const roseSpecs = [
    { pos: new THREE.Vector3(0.64, 0.20, 0.56), dir: new THREE.Vector3(0.42, 0.22, 0.88), scale: 1.05, seed: 301, win: [0.38, 0.90] },
    { pos: new THREE.Vector3(0.65, 0.62, 0.46), dir: new THREE.Vector3(0.44, 0.36, 0.82), scale: 0.98, seed: 307, win: [0.41, 0.92] },
    { pos: new THREE.Vector3(0.40, 1.12, 0.34), dir: new THREE.Vector3(0.22, 0.52, 0.82), scale: 0.96, seed: 313, win: [0.44, 0.94] },
    { pos: new THREE.Vector3(-0.42, 0.32, 0.60), dir: new THREE.Vector3(-0.18, 0.25, 0.95), scale: 0.84, seed: 319, win: [0.40, 0.91] },
    { pos: new THREE.Vector3(-0.56, 1.22, 0.18), dir: new THREE.Vector3(-0.26, 0.54, 0.80), scale: 0.92, seed: 331, win: [0.43, 0.93] },
  ];

  roseSpecs.forEach((rs, idx) => {
    mountFlower(createCreamRose(materials, { scale: rs.scale, seed: rs.seed }), rs.pos, rs.dir, idx * 0.6, 0.022, rs.win);
  });

  // Merge all 11 focal stems into 1 single draw call!
  const allFocalStems = new THREE.Mesh(
    mergeTransformedGeometries(stemParts, false, false),
    materials.stemGreen
  );
  bouquet.add(allFocalStems);
  updaters.push((globalT) => {
    const stemGrow = easeOutCubic(smoothRange(globalT, 0.16, 0.52));
    allFocalStems.scale.set(1, Math.max(0.01, stemGrow), 1);
    allFocalStems.position.y = waistOrigin.y * (1 - stemGrow);
  });

  // 5. Eight Deep Emerald Lanceolate Spear Leaves
  const leafConfigs = [
    { base: new THREE.Vector3(-0.49, 0.16, 0.54), rot: new THREE.Euler(0.06, -0.14, 0.07), length: 0.84, halfWidth: 0.105, arch: -0.08 },
    { base: new THREE.Vector3(-0.22, 0.62, 0.34), rot: new THREE.Euler(0.04, 0.08, 0.04), length: 1.08, halfWidth: 0.11, arch: 0.10 },
    { base: new THREE.Vector3(-0.66, 0.62, 0.24), rot: new THREE.Euler(0.08, 0.24, 0.24), length: 1.06, halfWidth: 0.10, arch: 0.14 },
    { base: new THREE.Vector3(0.32, 0.66, 0.28), rot: new THREE.Euler(0.10, -0.22, -0.44), length: 1.12, halfWidth: 0.115, arch: 0.15 },
    { base: new THREE.Vector3(0.42, 0.52, 0.32), rot: new THREE.Euler(0.14, -0.28, -0.68), length: 1.06, halfWidth: 0.11, arch: 0.16 },
    { base: new THREE.Vector3(0.34, 0.06, 0.50), rot: new THREE.Euler(0.24, -0.18, -1.24), length: 0.94, halfWidth: 0.10, arch: 0.14 },
    { base: new THREE.Vector3(0.14, 0.56, 0.28), rot: new THREE.Euler(0.06, -0.12, -0.18), length: 0.96, halfWidth: 0.10, arch: 0.10 },
    { base: new THREE.Vector3(-0.46, 0.14, 0.42), rot: new THREE.Euler(0.22, 0.26, 1.08), length: 0.86, halfWidth: 0.095, arch: 0.15 },
  ];

  leafConfigs.forEach((lc, idx) => {
    const leaf = createLanceolateLeaf(materials, {
      length: lc.length,
      halfWidth: lc.halfWidth,
      arch: lc.arch,
    });
    leaf.position.copy(lc.base);
    leaf.rotation.copy(lc.rot);
    bouquet.add(leaf);

    updaters.push((globalT) => {
      leaf.userData.updateBloom(smoothRange(globalT, 0.20 + idx * 0.02, 0.66 + idx * 0.02));
    });
  });

  // 6. Tall White Button Pompon Chrysanthemum Crown Spray (2 draw calls total)
  const pomponHeads = [
    { pos: new THREE.Vector3(0.24, 2.28, 0.08), dir: new THREE.Vector3(0.05, 0.85, 0.52), scale: 1.05 },
    { pos: new THREE.Vector3(-0.04, 2.20, 0.10), dir: new THREE.Vector3(-0.08, 0.82, 0.56), scale: 1.00 },
    { pos: new THREE.Vector3(0.50, 2.18, 0.12), dir: new THREE.Vector3(0.18, 0.80, 0.56), scale: 1.02 },
    { pos: new THREE.Vector3(0.32, 2.02, 0.16), dir: new THREE.Vector3(0.10, 0.72, 0.68), scale: 0.96 },
    { pos: new THREE.Vector3(0.08, 1.98, 0.18), dir: new THREE.Vector3(0.0, 0.70, 0.71), scale: 0.94 },
    { pos: new THREE.Vector3(-0.22, 1.92, 0.16), dir: new THREE.Vector3(-0.14, 0.68, 0.72), scale: 0.98 },
    { pos: new THREE.Vector3(0.58, 1.90, 0.22), dir: new THREE.Vector3(0.24, 0.65, 0.72), scale: 1.00 },
    { pos: new THREE.Vector3(0.74, 1.72, 0.28), dir: new THREE.Vector3(0.32, 0.56, 0.76), scale: 1.06 },
    { pos: new THREE.Vector3(0.42, 1.82, 0.24), dir: new THREE.Vector3(0.14, 0.62, 0.77), scale: 0.96 },
    { pos: new THREE.Vector3(0.16, 1.76, 0.24), dir: new THREE.Vector3(0.04, 0.58, 0.81), scale: 0.92 },
    { pos: new THREE.Vector3(-0.10, 1.72, 0.24), dir: new THREE.Vector3(-0.08, 0.58, 0.81), scale: 0.98 },
    { pos: new THREE.Vector3(-0.36, 1.66, 0.22), dir: new THREE.Vector3(-0.20, 0.56, 0.80), scale: 0.95 },
    { pos: new THREE.Vector3(-0.16, 1.56, 0.30), dir: new THREE.Vector3(-0.10, 0.48, 0.87), scale: 1.02 },
    { pos: new THREE.Vector3(-0.46, 1.54, 0.24), dir: new THREE.Vector3(-0.24, 0.52, 0.82), scale: 0.92 },
    { pos: new THREE.Vector3(0.04, 1.44, 0.36), dir: new THREE.Vector3(0.02, 0.36, 0.93), scale: 0.88 },
    { pos: new THREE.Vector3(0.20, 1.46, 0.36), dir: new THREE.Vector3(0.10, 0.38, 0.92), scale: 0.90 },
    { pos: new THREE.Vector3(0.28, 1.36, 0.38), dir: new THREE.Vector3(0.15, 0.35, 0.92), scale: 0.85 },
    { pos: new THREE.Vector3(-0.08, 1.34, 0.36), dir: new THREE.Vector3(-0.05, 0.35, 0.93), scale: 0.86 },
  ];

  const pomponSpray = createPomponChrysanthemumSpray(materials, pomponHeads);
  bouquet.add(pomponSpray);
  updaters.push((globalT) => {
    pomponSpray.userData.updateBloom(smoothRange(globalT, 0.26, 0.95));
  });

  // 7. Two-Tone Orchid-Pink & Snow-White Baby's Breath Cloud (2 draw calls total)
  const fillerAnchors = [
    { pos: new THREE.Vector3(-0.18, 0.72, 0.54), tone: 'pink', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.24, 0.70, 0.54), tone: 'mixed', count: 15, spread: 0.15 },
    { pos: new THREE.Vector3(0.34, 0.46, 0.60), tone: 'pink', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.32, 0.18, 0.66), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(-0.26, 0.12, 0.68), tone: 'pink', count: 13, spread: 0.13 },
    { pos: new THREE.Vector3(-0.48, 0.94, 0.42), tone: 'pink', count: 15, spread: 0.15 },
    { pos: new THREE.Vector3(-0.22, 1.12, 0.38), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.18, 1.08, 0.42), tone: 'white', count: 13, spread: 0.14 },
    { pos: new THREE.Vector3(-0.68, 0.38, 0.58), tone: 'mixed', count: 16, spread: 0.15 },
    { pos: new THREE.Vector3(-0.84, 0.52, 0.46), tone: 'pink', count: 12, spread: 0.14 },
    { pos: new THREE.Vector3(-0.74, 0.14, 0.64), tone: 'mixed', count: 12, spread: 0.13 },
    { pos: new THREE.Vector3(-0.28, -0.14, 0.72), tone: 'pink', count: 12, spread: 0.11 },
    { pos: new THREE.Vector3(0.34, -0.04, 0.68), tone: 'white', count: 13, spread: 0.12 },
    { pos: new THREE.Vector3(0.46, 0.86, 0.44), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.52, 0.42, 0.54), tone: 'white', count: 12, spread: 0.13 },
    { pos: new THREE.Vector3(0.0, 0.55, 0.30), tone: 'mixed', count: 18, spread: 0.24 },
  ];

  const fillerCloud = createTwoToneFillerCloud(materials, fillerAnchors);
  bouquet.add(fillerCloud);
  updaters.push((globalT) => {
    fillerCloud.userData.updateBloom(smoothRange(globalT, 0.48, 1.0));
  });

  let lastGlobalT = -1;
  function setTimeline(globalProgress, elapsedTime = 0) {
    if (Math.abs(globalProgress - lastGlobalT) > 0.0002) {
      lastGlobalT = globalProgress;
      for (let i = 0; i < updaters.length; i++) {
        updaters[i](globalProgress);
      }
    }
    // Single root transform gentle breathing sway — zero per-petal idle CPU cost!
    bouquet.rotation.y = Math.sin(elapsedTime * 0.32) * 0.035;
    bouquet.position.y = Math.sin(elapsedTime * 0.65) * 0.015;
  }

  setTimeline(0, 0);

  return {
    bouquet,
    setTimeline,
  };
}
