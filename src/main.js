import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createBouquetTextures } from './bouquet/textures.js';
import { assembleFirstDateBouquet } from './bouquet/assembleBouquet.js';
import { easeInOutCubic, clamp01 } from './bouquet/geometryUtils.js';

// ============================================================================
// PERSONALIZATION & GIFT LINK PARSING
// ============================================================================
const DEFAULT_GIFT = {
  to: '',
  date: 'OUR FIRST DATE • FOREVER IN BLOOM',
  msg: 'Real flowers eventually fade, so I wanted the exact bouquet from our first date to keep blooming for you forever — down to every white lily, ivory rose, gerbera daisy, folded newspaper sheet, and pink ribbon bow. Thank you for making the very beginning feel unforgettable.',
  from: 'Yours always, Intisar',
};

function loadGiftState() {
  const params = new URLSearchParams(window.location.search);
  const state = {
    to: params.get('to') ?? DEFAULT_GIFT.to,
    date: params.get('date') ?? DEFAULT_GIFT.date,
    msg: params.get('msg') ?? DEFAULT_GIFT.msg,
    from: params.get('from') ?? DEFAULT_GIFT.from,
    isRecipientLink: params.get('gift') === '1',
  };
  return state;
}

const giftState = loadGiftState();

function applyGiftTextToDOM(state) {
  const eyebrowEl = document.getElementById('eyebrow-date');
  const heroTitleEl = document.getElementById('hero-title');
  const noteDateEl = document.getElementById('note-date-line');
  const noteHeadingEl = document.getElementById('note-heading');
  const noteMsgEl = document.getElementById('note-message');
  const noteFromEl = document.getElementById('note-from');
  const btnCustomize = document.getElementById('btn-customize');

  eyebrowEl.textContent = state.date || DEFAULT_GIFT.date;
  noteDateEl.textContent = state.date || DEFAULT_GIFT.date;

  if (state.to && state.to.trim()) {
    const cleanName = state.to.trim();
    heroTitleEl.textContent = `For ${cleanName}, From Our First Date`;
    noteHeadingEl.textContent = `Dearest ${cleanName},`;
    document.title = `For ${cleanName} — Our First Date Bouquet`;
  } else {
    heroTitleEl.textContent = 'The Bouquet From Our First Date';
    noteHeadingEl.textContent = 'For My Favorite Person,';
  }

  noteMsgEl.textContent = state.msg || DEFAULT_GIFT.msg;
  noteFromEl.textContent = state.from || DEFAULT_GIFT.from;

  if (state.isRecipientLink && btnCustomize) {
    btnCustomize.style.display = 'none';
  }
}

applyGiftTextToDOM(giftState);

// ============================================================================
// THREE.JS STUDIO RENDERER, ENVIRONMENT & POST-PROCESSING
// ============================================================================
const container = document.getElementById('canvas-container');
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');

loaderBar.style.width = '38%';

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 60);
camera.position.set(0.45, -0.55, 4.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 2.0;
controls.maxDistance = 13.5;
controls.minPolarAngle = 0.28;
controls.maxPolarAngle = Math.PI * 0.78;
controls.target.set(0.02, -0.45, 0.35);

// Studio PMREM soft reflections for dewdrops, glossy emerald leaves & metallic gold ribbon stripes
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTexture;
scene.environmentIntensity = 0.52;

// 4-Point Botanical Atelier Lighting
const ambientLight = new THREE.HemisphereLight('#fff6ee', '#2b1e24', 0.65);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight('#fff7eb', 2.25);
keyLight.position.set(3.6, 5.4, 4.8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 18;
keyLight.shadow.camera.left = -3.4;
keyLight.shadow.camera.right = 3.4;
keyLight.shadow.camera.top = 3.8;
keyLight.shadow.camera.bottom = -3.4;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.018;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#dfe9ff', 0.78);
fillLight.position.set(-4.2, 2.2, 3.2);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('#ffd7e8', 1.25);
rimLight.position.set(-1.6, 3.8, -4.2);
scene.add(rimLight);

const warmRibbonGlow = new THREE.PointLight('#ffdfca', 0.7, 6.5);
warmRibbonGlow.position.set(0.2, -0.35, 2.2);
scene.add(warmRibbonGlow);

// Post-processing subtle ethereal bloom on sunlit white lily tips & crystal dewdrops
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.18, // subtle, never blown out
  0.55,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================================
// FLOATING GOLDEN & BLUSH BOTANICAL POLLEN MOTES
// ============================================================================
function createAtmosphericMotes() {
  const count = 85;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6.5;
    positions[i * 3 + 1] = (Math.random() - 0.45) * 6.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Soft circular glow sprite canvas
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 64;
  spCanvas.height = 64;
  const sCtx = spCanvas.getContext('2d');
  const g = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 240, 224, 1)');
  g.addColorStop(0.45, 'rgba(246, 186, 215, 0.55)');
  g.addColorStop(1, 'rgba(246, 186, 215, 0)');
  sCtx.fillStyle = g;
  sCtx.fillRect(0, 0, 64, 64);

  const mat = new THREE.PointsMaterial({
    size: 0.065,
    map: new THREE.CanvasTexture(spCanvas),
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  return {
    points,
    mat,
    update(time, progress) {
      mat.opacity = 0.55 * clamp01((progress - 0.25) / 0.6);
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] += Math.sin(time * 0.5 + phases[i]) * 0.0009 + 0.0006;
        arr[i * 3] += Math.cos(time * 0.35 + phases[i]) * 0.0005;
        if (arr[i * 3 + 1] > 3.3) arr[i * 3 + 1] = -2.8;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

const motes = createAtmosphericMotes();

// ============================================================================
// GENERATE TEXTURES & ASSEMBLE EXACT FIRST-DATE 3D BOUQUET
// ============================================================================
loaderBar.style.width = '72%';

const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const textures = createBouquetTextures(maxAniso);
const { bouquet, setTimeline, interactiveSections } = assembleFirstDateBouquet(textures);
scene.add(bouquet);

loaderBar.style.width = '100%';

// Responsive distance multiplier so tall portrait mobile screens never crop left/right newspaper wings
function getResponsiveDistanceScale() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 0.78 ? THREE.MathUtils.clamp(0.78 / aspect, 1.0, 1.48) : 1.0;
}

// ============================================================================
// BLOOM CHOREOGRAPHY & CAMERA GLIDE STATE
// ============================================================================
const INTRO_DURATION = 7.6; // seconds for complete build-up & blooming
let bloomProgress = 0.0;
let isAutoPlaying = true;
let isScrubbing = false;
let introCameraActive = true;

// Smooth camera chapter glide state
let camGlide = null;
let userInteracting = false;

controls.addEventListener('start', () => {
  userInteracting = true;
  introCameraActive = false;
  camGlide = null;
});
controls.addEventListener('end', () => {
  userInteracting = false;
});

function flyToSection(section, duration = 1.45) {
  introCameraActive = false;
  const distScale = getResponsiveDistanceScale();
  const dir = section.camPos.clone().sub(section.target).multiplyScalar(distScale);
  const destPos = section.target.clone().add(dir);

  camGlide = {
    startPos: camera.position.clone(),
    endPos: destPos,
    startTarget: controls.target.clone(),
    endTarget: section.target.clone(),
    elapsed: 0,
    duration,
  };

  // Update caption & active pill
  document.getElementById('meaning-subtitle').textContent = section.subtitle;
  document.getElementById('meaning-body').textContent = section.meaning;
  document.querySelectorAll('.chapter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.id === section.id);
  });
}

// Build chapter pills
const pillsContainer = document.getElementById('chapter-pills');
interactiveSections.forEach((sec, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `chapter-pill${idx === 0 ? ' active' : ''}`;
  btn.dataset.id = sec.id;
  btn.textContent = sec.label;
  btn.addEventListener('click', () => {
    // If bouquet hasn't bloomed enough to inspect flowers, advance smoothly to full bloom
    if (sec.id !== 'full' && bloomProgress < 0.85) {
      bloomProgress = 1.0;
      isAutoPlaying = false;
      updateTimelineUI(bloomProgress);
    }
    flyToSection(sec);
  });
  pillsContainer.appendChild(btn);
});

// Direct 3D Flower Tap/Click Raycasting -> Focuses the clicked flower species!
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();
const pointerNDC = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return; // Was a drag/orbit, not a tap

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hits = raycaster.intersectObjects(bouquet.children, true);
  if (hits.length > 0) {
    let curr = hits[0].object;
    let species = null;
    while (curr && curr !== bouquet) {
      if (curr.userData && curr.userData.species) {
        species = curr.userData.species;
        break;
      }
      curr = curr.parent;
    }

    const speciesToSectionId = {
      lily: 'lily',
      'lily-bud': 'lily',
      gerbera: 'gerbera',
      rose: 'rose',
      pompon: 'crown',
      'babys-breath': 'crown',
      wrapping: 'wrap',
    };
    const secId = speciesToSectionId[species];
    if (secId) {
      const targetSec = interactiveSections.find((s) => s.id === secId);
      if (targetSec) flyToSection(targetSec);
    }
  }
});

// ============================================================================
// TIMELINE SCRUBBER, REPLAY & STAGE CAPTIONS
// ============================================================================
const sliderEl = document.getElementById('bloom-slider');
const stageLabelEl = document.getElementById('stage-label');
const stagePctEl = document.getElementById('stage-pct');
const btnReplay = document.getElementById('btn-replay');

function getStageDescription(p) {
  if (p < 0.22) return 'Unfurling Vintage Newsprint…';
  if (p < 0.42) return 'Tying Blush-Pink & Gold Ribbon…';
  if (p < 0.62) return 'Rising Stems & Emerald Foliage…';
  if (p < 0.86) return 'Blooming Lilies, Gerberas & Ivory Roses…';
  if (p < 0.99) return 'Cascading Crown Pompons & Orchid Mist…';
  return 'In Full Eternal Bloom';
}

function updateTimelineUI(p) {
  sliderEl.value = String(Math.round(p * 1000));
  stagePctEl.textContent = `${Math.round(p * 100)}%`;
  stageLabelEl.textContent = getStageDescription(p);
}

sliderEl.addEventListener('input', () => {
  isScrubbing = true;
  isAutoPlaying = false;
  introCameraActive = false;
  bloomProgress = Number(sliderEl.value) / 1000;
  updateTimelineUI(bloomProgress);
});

sliderEl.addEventListener('change', () => {
  isScrubbing = false;
});

btnReplay.addEventListener('click', () => {
  bloomProgress = 0.0;
  isAutoPlaying = true;
  introCameraActive = true;
  camGlide = null;
  updateTimelineUI(0);

  // Reset active pill to Full Bouquet
  const fullSec = interactiveSections[0];
  document.getElementById('meaning-subtitle').textContent = fullSec.subtitle;
  document.getElementById('meaning-body').textContent = fullSec.meaning;
  document.querySelectorAll('.chapter-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.id === 'full');
  });
});

// ============================================================================
// LIGHTING MOOD SWITCHER (Atelier Dusk <-> Morning Light)
// ============================================================================
const btnTheme = document.getElementById('btn-theme');
const themeLabel = document.getElementById('theme-label');

btnTheme.addEventListener('click', () => {
  const isDusk = document.body.dataset.theme === 'dusk';
  const next = isDusk ? 'morning' : 'dusk';
  document.body.dataset.theme = next;

  if (next === 'morning') {
    themeLabel.textContent = 'Atelier Dusk';
    ambientLight.color.set('#ffffff');
    ambientLight.groundColor.set('#d8cbb8');
    ambientLight.intensity = 1.05;
    keyLight.intensity = 2.0;
    fillLight.intensity = 1.05;
    bloomPass.strength = 0.10;
    renderer.toneMappingExposure = 1.02;
  } else {
    themeLabel.textContent = 'Morning Light';
    ambientLight.color.set('#fff6ee');
    ambientLight.groundColor.set('#2b1e24');
    ambientLight.intensity = 0.65;
    keyLight.intensity = 2.25;
    fillLight.intensity = 0.78;
    bloomPass.strength = 0.18;
    renderer.toneMappingExposure = 1.06;
  }
});

// ============================================================================
// STATIONERY NOTE & PERSONALIZE GIFT LINK MODALS
// ============================================================================
const noteModal = document.getElementById('note-modal');
const custModal = document.getElementById('customize-modal');

document.getElementById('btn-note').addEventListener('click', () => {
  noteModal.classList.remove('hidden');
});
document.getElementById('close-note').addEventListener('click', () => {
  noteModal.classList.add('hidden');
});
noteModal.addEventListener('click', (e) => {
  if (e.target === noteModal) noteModal.classList.add('hidden');
});

const inputTo = document.getElementById('input-to');
const inputDate = document.getElementById('input-date');
const inputMsg = document.getElementById('input-msg');
const inputFrom = document.getElementById('input-from');
const copyFeedback = document.getElementById('copy-feedback');

document.getElementById('btn-customize').addEventListener('click', () => {
  inputTo.value = giftState.to;
  inputDate.value = giftState.date;
  inputMsg.value = giftState.msg;
  inputFrom.value = giftState.from;
  copyFeedback.textContent = '';
  custModal.classList.remove('hidden');
});
document.getElementById('close-customize').addEventListener('click', () => {
  custModal.classList.add('hidden');
});
custModal.addEventListener('click', (e) => {
  if (e.target === custModal) custModal.classList.add('hidden');
});

function readFormIntoState() {
  giftState.to = inputTo.value.trim();
  giftState.date = inputDate.value.trim() || DEFAULT_GIFT.date;
  giftState.msg = inputMsg.value.trim() || DEFAULT_GIFT.msg;
  giftState.from = inputFrom.value.trim() || DEFAULT_GIFT.from;
  applyGiftTextToDOM({ ...giftState, isRecipientLink: false });
}

document.getElementById('customize-form').addEventListener('submit', (e) => {
  e.preventDefault();
  readFormIntoState();
  copyFeedback.textContent = 'Preview updated live!';
});

document.getElementById('btn-copy-link').addEventListener('click', async () => {
  readFormIntoState();
  const url = new URL(window.location.href.split('?')[0]);
  url.searchParams.set('gift', '1');
  if (giftState.to) url.searchParams.set('to', giftState.to);
  if (giftState.date !== DEFAULT_GIFT.date) url.searchParams.set('date', giftState.date);
  if (giftState.msg !== DEFAULT_GIFT.msg) url.searchParams.set('msg', giftState.msg);
  if (giftState.from !== DEFAULT_GIFT.from) url.searchParams.set('from', giftState.from);

  try {
    await navigator.clipboard.writeText(url.toString());
    copyFeedback.textContent = 'Romantic gift link copied to clipboard!';
  } catch {
    copyFeedback.textContent = url.toString();
  }
});

// ============================================================================
// WINDOW RESIZE & MAIN ANIMATION LOOP
// ============================================================================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// Fade out preloader and begin cinematic bouquet assembly & bloom
setTimeout(() => {
  loaderEl.classList.add('fade-out');
}, 320);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (isAutoPlaying && !isScrubbing) {
    bloomProgress = clamp01(bloomProgress + dt / INTRO_DURATION);
    updateTimelineUI(bloomProgress);
    if (bloomProgress >= 1.0) {
      isAutoPlaying = false;
      introCameraActive = false;
    }
  }

  // Cinematic camera crane-and-orbit intro choreography during auto-bloom
  if (introCameraActive && !userInteracting) {
    const t = easeInOutCubic(bloomProgress);
    const distScale = getResponsiveDistanceScale();

    // Crane gracefully from intimate ribbon/collar close-up to full editorial portrait framing
    const angle = (1 - t) * 0.42;
    const dist = THREE.MathUtils.lerp(4.1, 8.75, t) * distScale;
    const camY = THREE.MathUtils.lerp(-0.42, 0.14, t);
    const targetY = THREE.MathUtils.lerp(-0.48, -0.12, t);

    camera.position.set(
      Math.sin(angle) * dist + 0.06 * t,
      camY,
      Math.cos(angle) * dist + 0.25
    );
    controls.target.set(0.02, targetY, 0.25);
  } else if (camGlide && !userInteracting) {
    camGlide.elapsed += dt;
    const u = clamp01(camGlide.elapsed / camGlide.duration);
    const e = easeInOutCubic(u);
    camera.position.lerpVectors(camGlide.startPos, camGlide.endPos, e);
    controls.target.lerpVectors(camGlide.startTarget, camGlide.endTarget, e);
    if (u >= 1.0) camGlide = null;
  }

  setTimeline(bloomProgress, elapsed);
  motes.update(elapsed, bloomProgress);

  controls.update();
  composer.render();
}

animate();
