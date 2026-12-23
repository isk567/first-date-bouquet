import * as THREE from 'three';
import {
  buildTaperedStemGeometry,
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
 * Master Bouquet Assembler — Reconstructs the exact First-Date Bouquet in 3D space
 * and exposes unified bloom choreography (`setTimeline(t, elapsed)`) + interactive raycast hotspots.
 */
export function assembleFirstDateBouquet(textures) {
  const bouquet = new THREE.Group();
  const materials = createBotanicalMaterials(textures);

  const updaters = [];
  const interactiveSections = [];
  const waistOrigin = new THREE.Vector3(0.0, -0.76, 0.24);

  // Helper to orient a flower head along a target normal vector and connect a green stem to the waist
  function mountFlowerWithStem(flowerObj, pos, dirVec, roll = 0, stemRadius = 0.024, window = [0.35, 0.9]) {
    const holder = new THREE.Group();
    holder.position.copy(pos);

    const lookTarget = pos.clone().add(dirVec.clone().normalize());
    holder.lookAt(lookTarget);
    // Our flower builders grow along local +Y (disc/throat normal = +Y), while lookAt aligns +Z with target!
    // Rotating +90 deg around local X aligns local +Y directly along `dirVec`!
    holder.rotateX(Math.PI * 0.5);
    if (roll !== 0) holder.rotateY(roll);

    holder.add(flowerObj);

    // Organic stem connecting from waistOrigin up into the flower's base
    const backStep = dirVec.clone().normalize().multiplyScalar(-0.16);
    const midPt = new THREE.Vector3().lerpVectors(waistOrigin, pos, 0.54).add(backStep);
    const stemGeo = buildTaperedStemGeometry(
      [waistOrigin.clone(), midPt, pos.clone()],
      stemRadius * 1.15,
      stemRadius * 0.85,
      16,
      7
    );
    const stemMesh = new THREE.Mesh(stemGeo, materials.stemGreen);
    stemMesh.castShadow = true;

    const unit = new THREE.Group();
    unit.add(stemMesh);
    unit.add(holder);
    bouquet.add(unit);

    updaters.push((globalT, time) => {
      // Stems rise during [0.18..0.52], then flower head blooms during `window`
      const stemGrow = easeOutCubic(smoothRange(globalT, 0.16, 0.52));
      stemMesh.scale.set(1, Math.max(0.01, stemGrow), 1);
      holder.position.lerpVectors(waistOrigin, pos, stemGrow);

      const bloomP = smoothRange(globalT, window[0], window[1]);
      holder.visible = stemGrow > 0.03;
      if (flowerObj.userData.updateBloom) {
        flowerObj.userData.updateBloom(bloomP, time);
      }
    });

    return { holder, flowerObj };
  }

  // ============================================================================
  // 1. VINTAGE NEWSPAPER WRAPPING & PINK-AND-GOLD SATIN PULL-BOW
  // ============================================================================
  const wrapping = createBouquetWrapping(textures);
  bouquet.add(wrapping);
  updaters.push((globalT, time) => {
    const wrapP = smoothRange(globalT, 0.0, 0.44);
    wrapping.userData.updateWrap(wrapP, time);
  });

  // ============================================================================
  // 2. HERO WHITE ORIENTAL LILIES (2 Open Blooms + 2 Plump Green Unopened Buds)
  // ============================================================================
  // Center Hero Open White Lily
  const centerLily = createOrientalLily(materials, { scale: 1.06, seed: 101 });
  const centerLilyMount = mountFlowerWithStem(
    centerLily,
    new THREE.Vector3(0.02, 0.43, 0.68),
    new THREE.Vector3(0.06, 0.34, 0.94),
    0.52,
    0.028,
    [0.42, 0.96]
  );

  // Mid-Left Open White Lily (sweeping gracefully out to the left-upward!)
  const leftLily = createOrientalLily(materials, { scale: 0.98, seed: 107 });
  mountFlowerWithStem(
    leftLily,
    new THREE.Vector3(-0.74, 0.68, 0.44),
    new THREE.Vector3(-0.56, 0.46, 0.68),
    -0.35,
    0.026,
    [0.45, 0.98]
  );

  // Upper-Left Plump Green Unopened Lily Bud
  const tallGreenBud = createGreenLilyBud(materials, { length: 0.56, radius: 0.092 });
  mountFlowerWithStem(
    tallGreenBud,
    new THREE.Vector3(-0.37, 1.04, 0.32),
    new THREE.Vector3(-0.16, 0.96, 0.22),
    0.0,
    0.025,
    [0.28, 0.76]
  );

  // Center Plump Green Unopened Lily Bud (right above the center open lily!)
  const centerGreenBud = createGreenLilyBud(materials, { length: 0.49, radius: 0.088 });
  mountFlowerWithStem(
    centerGreenBud,
    new THREE.Vector3(0.06, 0.84, 0.44),
    new THREE.Vector3(0.03, 0.97, 0.23),
    0.4,
    0.024,
    [0.30, 0.78]
  );

  // ============================================================================
  // 3. TWO WHITE GERBERA DAISIES (Front Lower Rim above Folded Newspaper Collar)
  // ============================================================================
  const leftGerbera = createGerberaDaisy(materials, { scale: 1.02, seed: 205 });
  mountFlowerWithStem(
    leftGerbera,
    new THREE.Vector3(-0.50, -0.04, 0.78),
    new THREE.Vector3(-0.20, 0.16, 0.96),
    0.1,
    0.024,
    [0.36, 0.88]
  );

  const rightFrontGerbera = createGerberaDaisy(materials, { scale: 1.06, seed: 211 });
  const gerberaMount = mountFlowerWithStem(
    rightFrontGerbera,
    new THREE.Vector3(0.08, -0.08, 0.84),
    new THREE.Vector3(0.05, 0.14, 0.99),
    -0.15,
    0.024,
    [0.38, 0.90]
  );

  // ============================================================================
  // 4. FIVE CREAMY-IVORY ROSES (Framing Right, Upper-Right, Center-Left, Upper-Left)
  // ============================================================================
  const roseSpecs = [
    // Lower-right full ivory rose
    {
      pos: new THREE.Vector3(0.64, 0.20, 0.56),
      dir: new THREE.Vector3(0.42, 0.22, 0.88),
      scale: 1.05,
      seed: 301,
      win: [0.38, 0.90],
    },
    // Mid-right classic spiraled cream rose
    {
      pos: new THREE.Vector3(0.65, 0.62, 0.46),
      dir: new THREE.Vector3(0.44, 0.36, 0.82),
      scale: 0.98,
      seed: 307,
      win: [0.41, 0.92],
    },
    // Upper-right ruffled cream bloom below the pompon crown
    {
      pos: new THREE.Vector3(0.40, 1.12, 0.34),
      dir: new THREE.Vector3(0.22, 0.52, 0.82),
      scale: 0.96,
      seed: 313,
      win: [0.44, 0.94],
    },
    // Center-left tucked cream rose (between center lily, left spear leaf & left gerbera!)
    {
      pos: new THREE.Vector3(-0.42, 0.32, 0.60),
      dir: new THREE.Vector3(-0.18, 0.25, 0.95),
      scale: 0.84,
      seed: 319,
      win: [0.40, 0.91],
    },
    // Upper-left soft cream rose behind left lily & tall green bud
    {
      pos: new THREE.Vector3(-0.56, 1.22, 0.18),
      dir: new THREE.Vector3(-0.26, 0.54, 0.80),
      scale: 0.92,
      seed: 331,
      win: [0.43, 0.93],
    },
  ];

  let heroRoseMount = null;
  roseSpecs.forEach((rs, idx) => {
    const rose = createCreamRose(materials, { scale: rs.scale, seed: rs.seed });
    const m = mountFlowerWithStem(rose, rs.pos, rs.dir, idx * 0.6, 0.022, rs.win);
    if (idx === 1) heroRoseMount = m;
  });

  // ============================================================================
  // 5. EIGHT DEEP EMERALD LANCEOLATE SPEAR LEAVES (Framing Lilies & Edges)
  // ============================================================================
  const leafConfigs = [
    // Iconic foreground vertical spear leaf rising between left lily & center lily!
    {
      base: new THREE.Vector3(-0.49, 0.16, 0.54),
      rot: new THREE.Euler(0.06, -0.14, 0.07),
      length: 0.84,
      halfWidth: 0.105,
      arch: -0.08,
    },
    // Tall center-left spear leaf rising proudly right next to the tall green lily bud!
    {
      base: new THREE.Vector3(-0.22, 0.62, 0.34),
      rot: new THREE.Euler(0.04, 0.08, 0.04),
      length: 1.08,
      halfWidth: 0.11,
      arch: 0.10,
    },
    // Tall upper-left spear leaf behind left lily
    {
      base: new THREE.Vector3(-0.66, 0.62, 0.24),
      rot: new THREE.Euler(0.08, 0.24, 0.24),
      length: 1.06,
      halfWidth: 0.10,
      arch: 0.14,
    },
    // Upper-right sweeping broad spear leaf #1
    {
      base: new THREE.Vector3(0.32, 0.66, 0.28),
      rot: new THREE.Euler(0.10, -0.22, -0.44),
      length: 1.12,
      halfWidth: 0.115,
      arch: 0.15,
    },
    // Upper-right sweeping outer spear leaf #2
    {
      base: new THREE.Vector3(0.42, 0.52, 0.32),
      rot: new THREE.Euler(0.14, -0.28, -0.68),
      length: 1.06,
      halfWidth: 0.11,
      arch: 0.16,
    },
    // Lower-right horizontal-diagonal spear leaf extending right beneath the cream roses!
    {
      base: new THREE.Vector3(0.34, 0.06, 0.50),
      rot: new THREE.Euler(0.24, -0.18, -1.24),
      length: 0.94,
      halfWidth: 0.10,
      arch: 0.14,
    },
    // Center-right inner leaf behind center green lily bud
    {
      base: new THREE.Vector3(0.14, 0.56, 0.28),
      rot: new THREE.Euler(0.06, -0.12, -0.18),
      length: 0.96,
      halfWidth: 0.10,
      arch: 0.10,
    },
    // Lower-left outer leaf above rolled newspaper cornet
    {
      base: new THREE.Vector3(-0.46, 0.14, 0.42),
      rot: new THREE.Euler(0.22, 0.26, 1.08),
      length: 0.86,
      halfWidth: 0.095,
      arch: 0.15,
    },
  ];

  leafConfigs.forEach((lc, idx) => {
    const leaf = createLanceolateLeaf(materials, {
      length: lc.length,
      halfWidth: lc.halfWidth,
      arch: lc.arch,
      phase: idx * 0.9,
    });
    leaf.position.copy(lc.base);
    leaf.rotation.copy(lc.rot);
    bouquet.add(leaf);

    updaters.push((globalT, time) => {
      const p = smoothRange(globalT, 0.20 + idx * 0.02, 0.66 + idx * 0.02);
      leaf.userData.updateBloom(p, time);
    });
  });

  // ============================================================================
  // 6. TALL WHITE BUTTON POMPON CHRYSANTHEMUM CROWN SPRAY (~19 airy top blooms)
  // ============================================================================
  const pomponHeads = [
    // Highest airy crown tier
    { pos: new THREE.Vector3(0.24, 2.28, 0.08), dir: new THREE.Vector3(0.05, 0.85, 0.52), scale: 1.05 },
    { pos: new THREE.Vector3(-0.04, 2.20, 0.10), dir: new THREE.Vector3(-0.08, 0.82, 0.56), scale: 1.00 },
    { pos: new THREE.Vector3(0.50, 2.18, 0.12), dir: new THREE.Vector3(0.18, 0.80, 0.56), scale: 1.02 },
    // Upper-mid crown tier
    { pos: new THREE.Vector3(0.32, 2.02, 0.16), dir: new THREE.Vector3(0.10, 0.72, 0.68), scale: 0.96 },
    { pos: new THREE.Vector3(0.08, 1.98, 0.18), dir: new THREE.Vector3(0.0, 0.70, 0.71), scale: 0.94 },
    { pos: new THREE.Vector3(-0.22, 1.92, 0.16), dir: new THREE.Vector3(-0.14, 0.68, 0.72), scale: 0.98 },
    { pos: new THREE.Vector3(0.58, 1.90, 0.22), dir: new THREE.Vector3(0.24, 0.65, 0.72), scale: 1.00 },
    { pos: new THREE.Vector3(0.74, 1.72, 0.28), dir: new THREE.Vector3(0.32, 0.56, 0.76), scale: 1.06 },
    // Mid crown tier bridging down toward the lily buds
    { pos: new THREE.Vector3(0.42, 1.82, 0.24), dir: new THREE.Vector3(0.14, 0.62, 0.77), scale: 0.96 },
    { pos: new THREE.Vector3(0.16, 1.76, 0.24), dir: new THREE.Vector3(0.04, 0.58, 0.81), scale: 0.92 },
    { pos: new THREE.Vector3(-0.10, 1.72, 0.24), dir: new THREE.Vector3(-0.08, 0.58, 0.81), scale: 0.98 },
    { pos: new THREE.Vector3(-0.36, 1.66, 0.22), dir: new THREE.Vector3(-0.20, 0.56, 0.80), scale: 0.95 },
    { pos: new THREE.Vector3(-0.16, 1.56, 0.30), dir: new THREE.Vector3(-0.10, 0.48, 0.87), scale: 1.02 },
    { pos: new THREE.Vector3(-0.46, 1.54, 0.24), dir: new THREE.Vector3(-0.24, 0.52, 0.82), scale: 0.92 },
    // Lower foreground pompon buttons right above the center green lily bud!
    { pos: new THREE.Vector3(0.04, 1.44, 0.36), dir: new THREE.Vector3(0.02, 0.36, 0.93), scale: 0.88 },
    { pos: new THREE.Vector3(0.20, 1.46, 0.36), dir: new THREE.Vector3(0.10, 0.38, 0.92), scale: 0.90 },
    { pos: new THREE.Vector3(0.28, 1.36, 0.38), dir: new THREE.Vector3(0.15, 0.35, 0.92), scale: 0.85 },
    { pos: new THREE.Vector3(-0.08, 1.34, 0.36), dir: new THREE.Vector3(-0.05, 0.35, 0.93), scale: 0.86 },
  ];

  const pomponSpray = createPomponChrysanthemumSpray(materials, pomponHeads);
  bouquet.add(pomponSpray);
  updaters.push((globalT, time) => {
    const p = smoothRange(globalT, 0.26, 0.95);
    pomponSpray.userData.updateBloom(p, time);
  });

  // ============================================================================
  // 7. TWO-TONE ORCHID-PINK & SNOW-WHITE BABY'S BREATH / GYPSOPHILA FILLER CLOUD
  // ============================================================================
  const fillerAnchors = [
    // Rich orchid-pink & white cushion framing the Center White Lily & Center Green Bud
    { pos: new THREE.Vector3(-0.18, 0.72, 0.54), tone: 'pink', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.24, 0.70, 0.54), tone: 'mixed', count: 15, spread: 0.15 },
    { pos: new THREE.Vector3(0.34, 0.46, 0.60), tone: 'pink', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.32, 0.18, 0.66), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(-0.26, 0.12, 0.68), tone: 'pink', count: 13, spread: 0.13 },
    // Around the Tall Green Lily Bud & Upper-Left Rose
    { pos: new THREE.Vector3(-0.48, 0.94, 0.42), tone: 'pink', count: 15, spread: 0.15 },
    { pos: new THREE.Vector3(-0.22, 1.12, 0.38), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.18, 1.08, 0.42), tone: 'white', count: 13, spread: 0.14 },
    // Left pocket around Mid-Left White Lily & Left Gerbera
    { pos: new THREE.Vector3(-0.68, 0.38, 0.58), tone: 'mixed', count: 16, spread: 0.15 },
    { pos: new THREE.Vector3(-0.84, 0.52, 0.46), tone: 'pink', count: 12, spread: 0.14 },
    { pos: new THREE.Vector3(-0.74, 0.14, 0.64), tone: 'mixed', count: 12, spread: 0.13 },
    // Lower front pockets around both White Gerberas
    { pos: new THREE.Vector3(-0.28, -0.14, 0.72), tone: 'pink', count: 12, spread: 0.11 },
    { pos: new THREE.Vector3(0.34, -0.04, 0.68), tone: 'white', count: 13, spread: 0.12 },
    // Right pockets between Cream Roses & Center Lily
    { pos: new THREE.Vector3(0.46, 0.86, 0.44), tone: 'mixed', count: 14, spread: 0.14 },
    { pos: new THREE.Vector3(0.52, 0.42, 0.54), tone: 'white', count: 12, spread: 0.13 },
    // Inner depth filler so center never looks hollow from side orbit angles
    { pos: new THREE.Vector3(0.0, 0.55, 0.30), tone: 'mixed', count: 18, spread: 0.24 },
    { pos: new THREE.Vector3(-0.30, 0.75, 0.24), tone: 'mixed', count: 15, spread: 0.20 },
    { pos: new THREE.Vector3(0.30, 0.75, 0.24), tone: 'white', count: 15, spread: 0.20 },
  ];

  const fillerCloud = createTwoToneFillerCloud(materials, fillerAnchors);
  bouquet.add(fillerCloud);
  updaters.push((globalT, time) => {
    const p = smoothRange(globalT, 0.48, 1.0);
    fillerCloud.userData.updateBloom(p, time);
  });

  // ============================================================================
  // INTERACTIVE CAMERA FOCUS CHAPTERS (For Guided Botanical Inspection Pills & Clicks)
  // ============================================================================
  interactiveSections.push(
    {
      id: 'full',
      label: 'Full Bouquet',
      subtitle: 'Our First Date Bouquet — Preserved Forever',
      meaning: 'Every petal, folded newspaper cone, and pink satin ribbon recreated from the bouquet of our very first date.',
      camPos: new THREE.Vector3(0.06, 0.14, 8.75),
      target: new THREE.Vector3(0.02, -0.12, 0.25),
    },
    {
      id: 'lily',
      label: 'White Lilies',
      subtitle: 'Lilium Orientale — Heart of the Bouquet',
      meaning: 'Two open white lilies and two fresh green buds symbolizing pure devotion, sincerity, and the promise of everything still waiting to bloom.',
      camPos: new THREE.Vector3(0.22, 0.68, 3.05),
      target: centerLilyMount.holder.position.clone().setY(0.55),
    },
    {
      id: 'gerbera',
      label: 'White Gerberas',
      subtitle: 'Gerbera Jamesonii — Joyful Sincerity',
      meaning: 'Two luminous white Gerbera daisies resting atop the folded newsprint collar — radiant warmth and effortless happiness from hello.',
      camPos: new THREE.Vector3(-0.34, 0.02, 3.00),
      target: gerberaMount.holder.position.clone().setX(-0.22),
    },
    {
      id: 'rose',
      label: 'Ivory Roses',
      subtitle: 'Rosa — Grace & Thoughtfulness',
      meaning: 'Five creamy-ivory roses tucked softly around the lilies, representing quiet admiration, tenderness, and timeless romance.',
      camPos: new THREE.Vector3(1.68, 0.64, 2.85),
      target: heroRoseMount ? heroRoseMount.holder.position.clone() : new THREE.Vector3(0.6, 0.5, 0.48),
    },
    {
      id: 'crown',
      label: 'Crown & Orchid Mist',
      subtitle: 'White Button Pompons & Two-Tone Gypsophila',
      meaning: 'Airy white button chrysanthemums rising above clouds of orchid-pink and snow-white baby’s breath — lighthearted magic and lasting affection.',
      camPos: new THREE.Vector3(0.24, 1.78, 3.45),
      target: new THREE.Vector3(0.08, 1.50, 0.24),
    },
    {
      id: 'wrap',
      label: 'Newsprint & Pink Bow',
      subtitle: 'Original Graphing Collection & Gold-Striped Satin',
      meaning: 'Vintage gravure newsprint rolled by hand and tied with a blush-pink & champagne-gold pull-bow — turning our first chapter into headline history.',
      camPos: new THREE.Vector3(-0.22, -0.68, 3.25),
      target: new THREE.Vector3(-0.02, -0.82, 0.42),
    }
  );

  function setTimeline(globalProgress, elapsedTime = 0) {
    for (let i = 0; i < updaters.length; i++) {
      updaters[i](globalProgress, elapsedTime);
    }
    // Subtle organic bouquet breathing float
    bouquet.rotation.y = Math.sin(elapsedTime * 0.35) * 0.035;
    bouquet.position.y = Math.sin(elapsedTime * 0.7) * 0.018;
  }

  // Initialize at t = 0
  setTimeline(0, 0);

  return {
    bouquet,
    setTimeline,
    interactiveSections,
  };
}
