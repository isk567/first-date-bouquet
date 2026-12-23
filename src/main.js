import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { createBouquetTextures } from './bouquet/textures.js';
import { assembleFirstDateBouquet } from './bouquet/assembleBouquet.js';
import { easeInOutCubic, clamp01 } from './bouquet/geometryUtils.js';

const container = document.getElementById('canvas-container');
const noteEl = document.getElementById('permanent-note');
const btnReplay = document.getElementById('btn-replay');

const isMobile = window.innerWidth <= 820 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

// Fast direct forward WebGL renderer (no EffectComposer, no shadow pass, capped mobile DPR)
const renderer = new THREE.WebGLRenderer({
  antialias: !isMobile || window.devicePixelRatio < 2,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.2, 40);
camera.position.set(0.45, -0.5, 4.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 3.2;
controls.maxDistance = 14.0;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = Math.PI * 0.76;

// Clean, zero-shadow 3-point studio lighting
const hemiLight = new THREE.HemisphereLight('#fff8f0', '#2e1f26', 0.95);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#fff6ea', 2.05);
keyLight.position.set(3.4, 5.2, 4.8);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#e3ecff', 0.72);
fillLight.position.set(-4.0, 2.0, 3.2);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight('#ffd6e7', 0.95);
rimLight.position.set(-1.5, 3.5, -4.0);
scene.add(rimLight);

// Build lightweight procedural textures & instanced 3D bouquet
const textures = createBouquetTextures(isMobile ? 1 : 4);
const { bouquet, setTimeline } = assembleFirstDateBouquet(textures);
scene.add(bouquet);

function getResponsiveDistanceScale() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 0.78 ? THREE.MathUtils.clamp(0.76 / aspect, 1.0, 1.44) : 1.0;
}

const INTRO_DURATION = 6.4;
let bloomProgress = 0.0;
let isAutoPlaying = true;
let introCameraActive = true;
let noteRevealed = false;

controls.addEventListener('start', () => {
  introCameraActive = false;
});

btnReplay.addEventListener('click', () => {
  bloomProgress = 0.0;
  isAutoPlaying = true;
  introCameraActive = true;
  noteRevealed = false;
  noteEl.classList.remove('visible');
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (isAutoPlaying) {
    bloomProgress = clamp01(bloomProgress + dt / INTRO_DURATION);

    // Reveal the permanent note gently as the bouquet enters full bloom
    if (!noteRevealed && bloomProgress >= 0.58) {
      noteRevealed = true;
      noteEl.classList.add('visible');
    }

    if (bloomProgress >= 1.0) {
      isAutoPlaying = false;
      introCameraActive = false;
    }
  }

  if (introCameraActive) {
    const t = easeInOutCubic(bloomProgress);
    const distScale = getResponsiveDistanceScale();
    const angle = (1 - t) * 0.38;
    const dist = THREE.MathUtils.lerp(4.4, 8.95, t) * distScale;
    const camY = THREE.MathUtils.lerp(-0.42, 0.08, t);
    const targetY = THREE.MathUtils.lerp(-0.48, -0.22, t);

    camera.position.set(
      Math.sin(angle) * dist + 0.05 * t,
      camY,
      Math.cos(angle) * dist + 0.25
    );
    controls.target.set(0.02, targetY, 0.25);
  }

  setTimeline(bloomProgress, elapsed);
  controls.update();
  renderer.render(scene, camera);
}

animate();
