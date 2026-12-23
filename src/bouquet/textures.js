import * as THREE from 'three';
import { mulberry32 } from './geometryUtils.js';

/**
 * Mobile-optimized procedural textures (< 40ms generation time, low VRAM footprint):
 * - 1024x1024 vintage kraft newsprint ("Original Graphing Collection" / "GravurePrint")
 * - 256x256 pink satin ribbon with champagne-gold edge pinstripes
 * - 256x512 lily tepal, rose petal, gerbera petal, and emerald leaf maps
 * Zero bump/metalness extra texture samplers so mobile fragment shaders stay ultra-fast.
 */
export function createBouquetTextures(maxAnisotropy = 2) {
  return {
    newspaper: createNewspaperTexture(maxAnisotropy),
    ribbon: createRibbonTexture(maxAnisotropy),
    lily: createLilyTepalTexture(maxAnisotropy),
    rose: createRosePetalTexture(maxAnisotropy),
    gerbera: createGerberaPetalTexture(maxAnisotropy),
    leaf: createEmeraldLeafTexture(maxAnisotropy),
  };
}

function makeTex(canvas, maxAnisotropy) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createNewspaperTexture(maxAnisotropy) {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(192837);

  // Warm kraft parchment base
  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#dfd2b5');
  baseGrad.addColorStop(0.5, '#d5c4a3');
  baseGrad.addColorStop(1, '#cbb998');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Fast batched paper grain (fillRect is 20x faster than stroke paths on mobile Canvas2D)
  ctx.fillStyle = 'rgba(250, 243, 228, 0.14)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 10, 1);
  }
  ctx.fillStyle = 'rgba(145, 124, 92, 0.12)';
  for (let i = 0; i < 600; i++) {
    ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 10, 1);
  }

  const ink = '#2c2620';
  const inkBody = '#383028';
  const headlines = [
    'Original Graphing Collection',
    'GravurePrint',
    'Original Graphing Collection',
    'Capital Edition  •  Knowledge Center',
    'Original Graphing Collection',
  ];

  const sampleLines = [
    'morning bouquet memory avenue garden chronicle edition print archive',
    'botanical harmony letterpress atelier blooming gentle light paper',
    'gravure collection classic season chapter grace sunlight petals',
    'sincere moment cherished timeless story journal crafted velvet',
    'promenade first edition archive studio floral column press note',
  ];

  const margin = 24;
  let cursorY = 26;

  for (let band = 0; band < 5; band++) {
    ctx.fillStyle = ink;
    ctx.fillRect(margin, cursorY, size - margin * 2, 1.5);
    ctx.fillRect(margin, cursorY + 4, size - margin * 2, 0.8);

    ctx.font = 'bold 32px Georgia, "Times New Roman", serif';
    ctx.fillText(headlines[band % headlines.length], margin + 3, cursorY + 33);

    ctx.font = 'italic 11px Georgia, "Times New Roman", serif';
    ctx.fillStyle = inkBody;
    ctx.fillText(
      'VOL. XXIV — ORIGINAL GRAPHING COLLECTION • FINE GRAVURE PRINT ARCHIVE',
      margin + 4,
      cursorY + 48
    );
    ctx.fillRect(margin, cursorY + 54, size - margin * 2, 0.9);

    const colCount = 6;
    const colGap = 8;
    const totalW = size - margin * 2;
    const colW = (totalW - colGap * (colCount - 1)) / colCount;
    const colTop = cursorY + 64;
    const linesPerCol = 14;
    const lineH = 9.0;

    const subHeads = [
      'Knowledge Center',
      'Original Graphing',
      'Botanical Notes',
      'Capital Review',
      'Gravure Studio',
      'First Edition',
    ];

    for (let col = 0; col < colCount; col++) {
      const cx = margin + col * (colW + colGap);
      if (col > 0) {
        ctx.fillStyle = 'rgba(44, 38, 32, 0.38)';
        ctx.fillRect(cx - colGap * 0.5, colTop - 6, 0.8, linesPerCol * lineH);
      }

      ctx.fillStyle = ink;
      ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
      ctx.fillText(subHeads[(col + band) % subHeads.length], cx, colTop + 2, colW - 1);

      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.fillStyle = inkBody;
      for (let ln = 1; ln < linesPerCol; ln++) {
        ctx.fillText(sampleLines[(ln + col + band) % sampleLines.length], cx, colTop + 3 + ln * lineH, colW - 1);
      }
    }

    cursorY += 200;
  }

  return makeTex(canvas, maxAnisotropy);
}

function createRibbonTexture(maxAnisotropy) {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#d95f97');
  grad.addColorStop(0.12, '#ef80b6');
  grad.addColorStop(0.5, '#f9a2ce');
  grad.addColorStop(0.88, '#ef80b6');
  grad.addColorStop(1.0, '#d95f97');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dual champagne-gold edge pinstripes
  ctx.fillStyle = '#efd58e';
  [0.085, 0.145, 0.855, 0.915].forEach((p) => {
    ctx.fillRect(p * w - 2, 0, 4, h);
  });

  return makeTex(canvas, maxAnisotropy);
}

function createLilyTepalTexture(maxAnisotropy) {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#b5d475');
  grad.addColorStop(0.15, '#d7e8a9');
  grad.addColorStop(0.34, '#f4f7e7');
  grad.addColorStop(0.6, '#fcfcfa');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Central apple-green midrib nectar star
  const ribGrad = ctx.createLinearGradient(0, h, 0, h * 0.25);
  ribGrad.addColorStop(0.0, 'rgba(140, 182, 70, 0.7)');
  ribGrad.addColorStop(0.5, 'rgba(186, 214, 126, 0.32)');
  ribGrad.addColorStop(1.0, 'rgba(245, 248, 235, 0)');
  ctx.fillStyle = ribGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.41, h);
  ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.5, h * 0.22);
  ctx.quadraticCurveTo(w * 0.52, h * 0.5, w * 0.59, h);
  ctx.closePath();
  ctx.fill();

  return makeTex(canvas, maxAnisotropy);
}

function createRosePetalTexture(maxAnisotropy) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, '#dfc072');
  grad.addColorStop(0.3, '#f2dd9f');
  grad.addColorStop(0.68, '#f9f0d4');
  grad.addColorStop(1.0, '#fdfaf1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return makeTex(canvas, maxAnisotropy);
}

function createGerberaPetalTexture(maxAnisotropy) {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#d8e0ae');
  grad.addColorStop(0.16, '#f4f5ea');
  grad.addColorStop(0.4, '#fcfcfa');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(210, 214, 204, 0.35)';
  ctx.fillRect(w * 0.32, 0, 1.2, h);
  ctx.fillRect(w * 0.66, 0, 1.2, h);

  return makeTex(canvas, maxAnisotropy);
}

function createEmeraldLeafTexture(maxAnisotropy) {
  const w = 64;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#163a1c');
  grad.addColorStop(0.5, '#205128');
  grad.addColorStop(1.0, '#316d37');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(90, 150, 82, 0.45)';
  ctx.fillRect(w * 0.48, 0, 2.5, h);

  return makeTex(canvas, maxAnisotropy);
}
