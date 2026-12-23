import * as THREE from 'three';
import { mulberry32 } from './geometryUtils.js';

/**
 * Generates high-resolution procedural PBR textures matching the exact first-date bouquet:
 * - Vintage kraft newsprint ("Original Graphing Collection", "GravurePrint", "Knowledge Center")
 * - Pink satin ribbon with dual champagne-gold edge pinstripes
 * - White Oriental Lily tepal (chartreuse throat star -> ivory-white velvet + micro-veins)
 * - Creamy-Ivory Rose petal texture
 * - White Gerbera strap-petal ribbed texture
 * - Deep emerald parallel-veined lanceolate leaf texture
 */
export function createBouquetTextures(maxAnisotropy = 8) {
  const newspaper = createNewspaperTextures(maxAnisotropy);
  const ribbon = createRibbonTextures(maxAnisotropy);
  const lily = createLilyTepalTextures(maxAnisotropy);
  const rose = createRosePetalTexture(maxAnisotropy);
  const gerbera = createGerberaPetalTexture(maxAnisotropy);
  const leaf = createEmeraldLeafTexture(maxAnisotropy);

  return {
    newspaper,
    ribbon,
    lily,
    rose,
    gerbera,
    leaf,
  };
}

function configureTexture(canvas, maxAnisotropy, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createNewspaperTextures(maxAnisotropy) {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 1024;
  bumpCanvas.height = 1024;
  const bCtx = bumpCanvas.getContext('2d');

  const rand = mulberry32(192837);

  // Base warm vintage kraft parchment tone matching the photo
  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#dfd2b5');
  baseGrad.addColorStop(0.35, '#d6c6a5');
  baseGrad.addColorStop(0.7, '#decfb1');
  baseGrad.addColorStop(1, '#cfbda0');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 1024);

  // Subtle warm paper fibers & pulp mottling
  for (let i = 0; i < 14000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 26;
    const ang = rand() * Math.PI * 2;
    const light = rand() > 0.5;
    ctx.strokeStyle = light ? 'rgba(248, 241, 224, 0.16)' : 'rgba(155, 134, 101, 0.14)';
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    if (i < 5500) {
      const bx = (x / size) * 1024;
      const by = (y / size) * 1024;
      bCtx.strokeStyle = light ? 'rgba(205,205,205,0.22)' : 'rgba(65,65,65,0.22)';
      bCtx.lineWidth = 1.1;
      bCtx.beginPath();
      bCtx.moveTo(bx, by);
      bCtx.lineTo(bx + Math.cos(ang) * (len * 0.5), by + Math.sin(ang) * (len * 0.5));
      bCtx.stroke();
    }
  }

  // Soft fold crease lines in bump & albedo
  for (let c = 0; c < 14; c++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const ang = (rand() - 0.5) * 0.6 + (c % 2 === 0 ? 0 : Math.PI * 0.5);
    ctx.strokeStyle = 'rgba(128, 109, 82, 0.10)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(ang) * 900, cy - Math.sin(ang) * 900);
    ctx.lineTo(cx + Math.cos(ang) * 900, cy + Math.sin(ang) * 900);
    ctx.stroke();

    bCtx.strokeStyle = 'rgba(195, 195, 195, 0.35)';
    bCtx.lineWidth = 3;
    bCtx.beginPath();
    bCtx.moveTo((cx / size) * 1024 - Math.cos(ang) * 450, (cy / size) * 1024 - Math.sin(ang) * 450);
    bCtx.lineTo((cx / size) * 1024 + Math.cos(ang) * 450, (cy / size) * 1024 + Math.sin(ang) * 450);
    bCtx.stroke();
  }

  // Newspaper typography ink color (aged sepia charcoal)
  const ink = '#2d2721';
  const inkSoft = '#3e362e';

  // Exact vintage newspaper mastheads visible on the bouquet wrapping in the photo!
  const headlines = [
    'Original Graphing Collection',
    'GravurePrint',
    'Original Graphing Collection',
    'Capital Edition  •  Knowledge Center',
    'International Botanical Chronicle',
    'Original Graphing Collection',
    'GravurePrint   •   Taipei & London Edition',
  ];

  const words = [
    'morning', 'bouquet', 'memory', 'first', 'avenue', 'garden', 'chronicle', 'edition',
    'collection', 'botanical', 'harmony', 'letterpress', 'atelier', 'blooming', 'gentle',
    'light', 'promenade', 'archive', 'classic', 'printing', 'gravure', 'paper', 'poetry',
    'season', 'forever', 'chapter', 'grace', 'whisper', 'sunlight', 'petals', 'devotion',
    'sincere', 'moment', 'cherished', 'timeless', 'story', 'journal', 'crafted', 'velvet',
  ];

  const makeLine = (charTarget) => {
    let s = '';
    while (s.length < charTarget) {
      const w = words[Math.floor(rand() * words.length)];
      s += (s ? ' ' : '') + w;
    }
    return s.slice(0, charTarget + 3);
  };

  const margin = 46;
  let cursorY = 54;

  for (let band = 0; band < 5; band++) {
    // Top double rule
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(margin, cursorY);
    ctx.lineTo(size - margin, cursorY);
    ctx.stroke();

    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(margin, cursorY + 7);
    ctx.lineTo(size - margin, cursorY + 7);
    ctx.stroke();

    // Masthead headline matching the photo's bold serif lettering
    const title = headlines[band % headlines.length];
    ctx.fillStyle = ink;
    ctx.font = 'bold 64px Georgia, "Times New Roman", serif';
    ctx.fillText(title, margin + 6, cursorY + 64);

    // Sub-banner metadata rule
    ctx.font = 'italic 21px Georgia, "Times New Roman", serif';
    ctx.fillStyle = inkSoft;
    ctx.fillText(
      'VOL. XXIV  —  ORIGINAL GRAPHING COLLECTION  •  FINE GRAVURE PRINT ARCHIVE  •  NO. 14',
      margin + 8,
      cursorY + 94
    );

    ctx.strokeStyle = inkSoft;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(margin, cursorY + 106);
    ctx.lineTo(size - margin, cursorY + 106);
    ctx.stroke();

    // 6 newspaper columns of dense justified serif print
    const colCount = 6;
    const colGap = 14;
    const totalW = size - margin * 2;
    const colW = (totalW - colGap * (colCount - 1)) / colCount;
    const colTop = cursorY + 122;
    const linesPerCol = 16;
    const lineH = 17.2;

    for (let col = 0; col < colCount; col++) {
      const cx = margin + col * (colW + colGap);

      // Column vertical divider
      if (col > 0) {
        ctx.strokeStyle = 'rgba(45, 39, 33, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - colGap * 0.5, colTop - 12);
        ctx.lineTo(cx - colGap * 0.5, colTop + linesPerCol * lineH);
        ctx.stroke();
      }

      // Small column sub-heading
      ctx.fillStyle = ink;
      ctx.font = 'bold 19px Georgia, "Times New Roman", serif';
      const subHeads = [
        'Knowledge Center',
        'Original Graphing',
        'Botanical Notes',
        'Capital Review',
        'Gravure Studio',
        'First Impression',
      ];
      ctx.fillText(subHeads[(col + band) % subHeads.length], cx, colTop + 4, colW - 2);

      ctx.font = '16.5px Georgia, "Times New Roman", serif';
      ctx.fillStyle = '#332c24';
      for (let ln = 1; ln < linesPerCol; ln++) {
        const lineText = makeLine(46);
        ctx.fillText(lineText, cx, colTop + 6 + ln * lineH, colW - 2);
      }
    }

    cursorY += 404;
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
    bumpMap: configureTexture(bumpCanvas, maxAnisotropy, false, 1, 1),
  };
}

function createRibbonTextures(maxAnisotropy) {
  // Pink florist satin ribbon with two thin metallic gold/champagne pinstripes near both edges!
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = w;
  metalCanvas.height = h;
  const mCtx = metalCanvas.getContext('2d');

  // Across u (width of ribbon strip: 0..w) — Rich candy rose-pink satin matching the photo
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0.0, '#dc649c');
  grad.addColorStop(0.10, '#ef80b6');
  grad.addColorStop(0.5, '#f89dca');
  grad.addColorStop(0.90, '#ef80b6');
  grad.addColorStop(1.0, '#dc649c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  mCtx.fillStyle = '#080808';
  mCtx.fillRect(0, 0, w, h);

  // Fine satin weave lines along v
  for (let x = 0; x < w; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(255, 232, 244, 0.14)' : 'rgba(196, 86, 139, 0.08)';
    ctx.fillRect(x, 0, 1, h);
  }

  // Dual metallic gold/champagne pinstripe lines along left & right borders (visible in photo!)
  const stripePositions = [0.085, 0.145, 0.855, 0.915];
  const stripeWidth = 7;
  stripePositions.forEach((pos) => {
    const sx = pos * w - stripeWidth * 0.5;
    const gStripe = ctx.createLinearGradient(sx, 0, sx + stripeWidth, 0);
    gStripe.addColorStop(0, '#c8a055');
    gStripe.addColorStop(0.5, '#f6e1a4');
    gStripe.addColorStop(1, '#c59b4d');
    ctx.fillStyle = gStripe;
    ctx.fillRect(sx, 0, stripeWidth, h);

    mCtx.fillStyle = '#e6e6e6';
    mCtx.fillRect(sx, 0, stripeWidth, h);
  });

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
    metalnessMap: configureTexture(metalCanvas, maxAnisotropy, false, 1, 1),
  };
}

function createLilyTepalTextures(maxAnisotropy) {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  // v = 0 at base (bottom of canvas or top: CanvasTexture flips Y by default so y = h is v = 0!)
  // Remember in Three.js CanvasTexture (flipY = true), canvas y = h corresponds to v = 0 (petal base)
  // and canvas y = 0 corresponds to v = 1 (petal tip)!
  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#b5d475'); // Deep apple-chartreuse nectar base
  grad.addColorStop(0.14, '#d5e7a7'); // Soft lime-cream throat
  grad.addColorStop(0.32, '#f3f6e4'); // Transition to luminous ivory
  grad.addColorStop(0.55, '#fbfbf8'); // Pure velvety white body
  grad.addColorStop(1.0, '#ffffff'); // Crisp snow-white tip
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Central chartreuse midrib star extending smoothly up the tepal spine
  const ribGrad = ctx.createLinearGradient(0, h, 0, h * 0.25);
  ribGrad.addColorStop(0.0, 'rgba(143, 184, 72, 0.72)');
  ribGrad.addColorStop(0.45, 'rgba(187, 214, 126, 0.35)');
  ribGrad.addColorStop(1.0, 'rgba(245, 248, 235, 0.0)');
  ctx.fillStyle = ribGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h);
  ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.5, h * 0.22);
  ctx.quadraticCurveTo(w * 0.52, h * 0.5, w * 0.58, h);
  ctx.closePath();
  ctx.fill();

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Delicate longitudinal cellular petal veins
  for (let i = -18; i <= 18; i++) {
    const uNorm = i / 18;
    const xBase = w * 0.5 + uNorm * 38;
    const xMid = w * 0.5 + uNorm * (w * 0.46);
    const xTip = w * 0.5 + uNorm * 18;

    ctx.strokeStyle = i === 0 ? 'rgba(185, 206, 138, 0.32)' : 'rgba(226, 229, 216, 0.28)';
    ctx.lineWidth = i === 0 ? 4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(xBase, h);
    ctx.quadraticCurveTo(xMid, h * 0.48, xTip, 0);
    ctx.stroke();

    bCtx.strokeStyle = i === 0 ? 'rgba(215, 215, 215, 0.55)' : 'rgba(165, 165, 165, 0.28)';
    bCtx.lineWidth = i === 0 ? 5 : 1.8;
    bCtx.beginPath();
    bCtx.moveTo(xBase, h);
    bCtx.quadraticCurveTo(xMid, h * 0.48, xTip, 0);
    bCtx.stroke();
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
    bumpMap: configureTexture(bumpCanvas, maxAnisotropy, false, 1, 1),
  };
}

function createRosePetalTexture(maxAnisotropy) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Canvas y = size is v = 0 (petal base, warm buttery cream); y = 0 is v = 1 (outer ivory edge)
  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, '#e3be72');
  grad.addColorStop(0.28, '#f2dc9e');
  grad.addColorStop(0.65, '#f9efd2');
  grad.addColorStop(1.0, '#fdfaf0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle fan venation
  for (let i = -14; i <= 14; i++) {
    const t = i / 14;
    ctx.strokeStyle = 'rgba(225, 206, 164, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + t * 35, size);
    ctx.quadraticCurveTo(size * 0.5 + t * 230, size * 0.45, size * 0.5 + t * 190, 0);
    ctx.stroke();
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
  };
}

function createGerberaPetalTexture(maxAnisotropy) {
  const w = 128;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#dce3b3');
  grad.addColorStop(0.14, '#f4f5ea');
  grad.addColorStop(0.35, '#fcfcfa');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 3 subtle longitudinal Gerbera ray-floret grooves
  [0.32, 0.5, 0.68].forEach((u) => {
    ctx.strokeStyle = 'rgba(215, 218, 208, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(w * u, h);
    ctx.lineTo(w * u, 0);
    ctx.stroke();
  });

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
  };
}

function createEmeraldLeafTexture(maxAnisotropy) {
  const w = 256;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#163a1c');
  grad.addColorStop(0.45, '#1f4f27');
  grad.addColorStop(0.85, '#286030');
  grad.addColorStop(1.0, '#326e38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Parallel monocot lanceolate leaf veins
  for (let i = -10; i <= 10; i++) {
    const t = i / 10;
    ctx.strokeStyle = i === 0 ? 'rgba(86, 146, 78, 0.55)' : 'rgba(65, 118, 62, 0.25)';
    ctx.lineWidth = i === 0 ? 4.5 : 1.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + t * 24, h);
    ctx.quadraticCurveTo(w * 0.5 + t * 118, h * 0.5, w * 0.5 + t * 8, 0);
    ctx.stroke();
  }

  return {
    map: configureTexture(canvas, maxAnisotropy, true, 1, 1),
  };
}
