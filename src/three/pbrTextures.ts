import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  if (repeat > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  return tex;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Brushed anodized aluminum / titanium PBR texture set.
 */
export function createBrushedMetalPBR(
  baseHex = '#1e2532',
  streakHex = '#384357',
  seed = 11
): PBRTextureSet {
  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const rand = seededRand(seed);

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#5c5c5c';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 420; i++) {
    const y = rand() * sz;
    const x = rand() * sz;
    const len = 30 + rand() * 140;
    const alpha = 0.05 + rand() * 0.12;
    ctxC.strokeStyle = streakHex;
    ctxC.globalAlpha = alpha;
    ctxC.lineWidth = rand() > 0.7 ? 1.5 : 0.8;
    ctxC.beginPath();
    ctxC.moveTo(x, y);
    ctxC.lineTo(x + len, y + (rand() - 0.5) * 1.2);
    ctxC.stroke();

    const rv = Math.floor(65 + rand() * 75);
    ctxR.strokeStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.globalAlpha = 0.35;
    ctxR.beginPath();
    ctxR.moveTo(x, y);
    ctxR.lineTo(x + len, y);
    ctxR.stroke();

    const bv = Math.floor(95 + rand() * 65);
    ctxB.strokeStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.globalAlpha = 0.4;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + len, y);
    ctxB.stroke();
  }
  ctxC.globalAlpha = 1;
  ctxR.globalAlpha = 1;
  ctxB.globalAlpha = 1;

  return {
    map: finalizeTex(cCol, true, 1),
    roughnessMap: finalizeTex(cRgh, false, 1),
    bumpMap: finalizeTex(cBmp, false, 1),
  };
}

/**
 * High-detail CMOS silicon wafer micro-grid PBR texture set.
 */
export function createSiliconWaferPBR(): PBRTextureSet {
  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);

  ctxC.fillStyle = '#0e1624';
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#484848';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#686868';
  ctxB.fillRect(0, 0, sz, sz);

  const cells = 16;
  const step = sz / cells;

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * step;
      const y = r * step;

      // Metallic copper/silver bus trace grid
      ctxC.strokeStyle = '#334e6e';
      ctxC.lineWidth = 2;
      ctxC.strokeRect(x + 1, y + 1, step - 2, step - 2);

      // Photodiode active cavity
      ctxC.fillStyle = (r + c) % 2 === 0 ? '#162844' : '#13223b';
      ctxC.fillRect(x + 5, y + 5, step - 10, step - 10);

      // Corner readout transistor pad
      ctxC.fillStyle = '#94a3b8';
      ctxC.fillRect(x + 6, y + 6, 4, 4);

      // Roughness: glossy cavities, satin borders
      ctxR.fillStyle = '#242424';
      ctxR.fillRect(x + 5, y + 5, step - 10, step - 10);
      ctxR.strokeStyle = '#a0a0a0';
      ctxR.lineWidth = 2;
      ctxR.strokeRect(x + 1, y + 1, step - 2, step - 2);

      // Bump: recessed cavities, raised metallic buses
      ctxB.fillStyle = '#383838';
      ctxB.fillRect(x + 5, y + 5, step - 10, step - 10);
      ctxB.strokeStyle = '#e0e0e0';
      ctxB.lineWidth = 2;
      ctxB.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  return {
    map: finalizeTex(cCol, true, 1),
    roughnessMap: finalizeTex(cRgh, false, 1),
    bumpMap: finalizeTex(cBmp, false, 1),
  };
}

/**
 * Architectural wood crate PBR texture set (color + grain bump + matte roughness).
 */
export function createWoodCratePBR(): PBRTextureSet {
  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const rand = seededRand(77);

  ctxC.fillStyle = '#966b3f';
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#bcbcbc';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  const planks = 6;
  const ph = sz / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctxC.fillStyle = i % 2 === 0 ? '#a47849' : '#8e6438';
    ctxC.fillRect(0, y, sz, ph - 4);

    // Fine wood grain fibers
    for (let g = 0; g < 26; g++) {
      const gy = y + rand() * (ph - 6);
      ctxC.strokeStyle = rand() > 0.5 ? 'rgba(65,40,18,0.22)' : 'rgba(220,185,135,0.16)';
      ctxC.lineWidth = 1 + rand() * 1.5;
      ctxC.beginPath();
      ctxC.moveTo(0, gy);
      ctxC.bezierCurveTo(sz * 0.3, gy + (rand() - 0.5) * 6, sz * 0.7, gy + (rand() - 0.5) * 6, sz, gy);
      ctxC.stroke();

      ctxB.strokeStyle = rand() > 0.5 ? '#6a6a6a' : '#969696';
      ctxB.lineWidth = 1;
      ctxB.beginPath();
      ctxB.moveTo(0, gy);
      ctxB.lineTo(sz, gy);
      ctxB.stroke();
    }

    // Plank seam
    ctxC.fillStyle = 'rgba(35, 20, 8, 0.45)';
    ctxC.fillRect(0, y + ph - 5, sz, 5);
    ctxB.fillStyle = '#181818';
    ctxB.fillRect(0, y + ph - 5, sz, 5);
    ctxR.fillStyle = '#f0f0f0';
    ctxR.fillRect(0, y + ph - 5, sz, 5);
  }

  // Frame and diagonal brace
  const drawFrame = (ctx: CanvasRenderingContext2D, color: string, w: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.strokeRect(w / 2, w / 2, sz - w, sz - w);
    ctx.beginPath();
    ctx.moveTo(w * 0.8, w * 0.8);
    ctx.lineTo(sz - w * 0.8, sz - w * 0.8);
    ctx.lineWidth = w * 0.65;
    ctx.stroke();
  };
  drawFrame(ctxC, '#6e4925', 40);
  drawFrame(ctxB, '#d8d8d8', 40);
  drawFrame(ctxR, '#9e9e9e', 40);

  return {
    map: finalizeTex(cCol, true, 1),
    roughnessMap: finalizeTex(cRgh, false, 1),
    bumpMap: finalizeTex(cBmp, false, 1),
  };
}

/**
 * Subtle studio slate stone floor PBR texture set for translucent planar reflection overlay.
 */
export function createStudioSlatePBR(): PBRTextureSet {
  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const rand = seededRand(2026);

  ctxC.fillStyle = '#111827';
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#383838';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 4500; i++) {
    const x = rand() * sz;
    const y = rand() * sz;
    const r = 0.6 + rand() * 1.8;
    const v = Math.floor(14 + rand() * 20);
    ctxC.fillStyle = `rgba(${v + 4},${v + 10},${v + 24},0.22)`;
    ctxC.fillRect(x, y, r, r);

    const rv = Math.floor(38 + rand() * 52);
    ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.fillRect(x, y, r * 1.4, r * 1.4);

    const bv = Math.floor(110 + rand() * 36);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.fillRect(x, y, r, r);
  }

  // Architectural precision tile seams
  ctxC.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctxC.lineWidth = 1;
  ctxB.strokeStyle = '#505050';
  ctxB.lineWidth = 1.5;
  for (let g = 0; g <= sz; g += 128) {
    ctxC.beginPath();
    ctxC.moveTo(g, 0);
    ctxC.lineTo(g, sz);
    ctxC.moveTo(0, g);
    ctxC.lineTo(sz, g);
    ctxC.stroke();
    ctxB.beginPath();
    ctxB.moveTo(g, 0);
    ctxB.lineTo(g, sz);
    ctxB.moveTo(0, g);
    ctxB.lineTo(sz, g);
    ctxB.stroke();
  }

  return {
    map: finalizeTex(cCol, true, 3),
    roughnessMap: finalizeTex(cRgh, false, 3),
    bumpMap: finalizeTex(cBmp, false, 3),
  };
}

/**
 * Detailed 3D human eye PBR textures (stroma fibers, subtle sclera vessels, radial bump).
 */
export function createIrisPBR(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const sz = 512;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const cx = sz / 2;
  const cy = sz / 2;
  const rand = seededRand(99);

  // Sclera base
  ctxC.fillStyle = '#f2f0ea';
  ctxC.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  // Warm limbal shading
  const sGrad = ctxC.createRadialGradient(cx, cy, 85, cx, cy, 260);
  sGrad.addColorStop(0, 'rgba(180, 165, 155, 0.42)');
  sGrad.addColorStop(0.55, 'rgba(242, 240, 234, 0)');
  sGrad.addColorStop(1, 'rgba(185, 150, 145, 0.35)');
  ctxC.fillStyle = sGrad;
  ctxC.fillRect(0, 0, sz, sz);

  // Delicate sclera capillaries near edges
  for (let v = 0; v < 18; v++) {
    const a = rand() * Math.PI * 2;
    ctxC.strokeStyle = 'rgba(185, 95, 95, 0.14)';
    ctxC.lineWidth = 1.2;
    ctxC.beginPath();
    ctxC.moveTo(cx + Math.cos(a) * 245, cy + Math.sin(a) * 245);
    ctxC.quadraticCurveTo(
      cx + Math.cos(a + 0.12) * 195,
      cy + Math.sin(a + 0.12) * 195,
      cx + Math.cos(a - 0.05) * 145,
      cy + Math.sin(a - 0.05) * 145
    );
    ctxC.stroke();
  }

  // Iris base ring
  ctxC.beginPath();
  ctxC.arc(cx, cy, 110, 0, Math.PI * 2);
  const irisGrad = ctxC.createRadialGradient(cx, cy, 34, cx, cy, 110);
  irisGrad.addColorStop(0, '#473a2a');
  irisGrad.addColorStop(0.22, '#2d6d8f');
  irisGrad.addColorStop(0.7, '#1b4965');
  irisGrad.addColorStop(0.92, '#0d2233');
  irisGrad.addColorStop(1, '#08121c');
  ctxC.fillStyle = irisGrad;
  ctxC.fill();

  // Radial stroma fibers in color + bump map
  for (let i = 0; i < 200; i++) {
    const a = (i / 200) * Math.PI * 2;
    const inner = 40 + rand() * 8;
    const outer = 98 + rand() * 10;
    const light = rand() > 0.45;
    ctxC.strokeStyle = light ? 'rgba(130, 212, 238, 0.28)' : 'rgba(12, 30, 48, 0.32)';
    ctxC.lineWidth = 1 + rand() * 1.4;
    ctxC.beginPath();
    ctxC.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctxC.lineTo(cx + Math.cos(a + (rand() - 0.5) * 0.04) * outer, cy + Math.sin(a + (rand() - 0.5) * 0.04) * outer);
    ctxC.stroke();

    ctxB.strokeStyle = light ? '#c8c8c8' : '#404040';
    ctxB.lineWidth = 1.4;
    ctxB.beginPath();
    ctxB.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctxB.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctxB.stroke();
  }

  // Pupil aperture
  ctxC.beginPath();
  ctxC.arc(cx, cy, 40, 0, Math.PI * 2);
  ctxC.fillStyle = '#030508';
  ctxC.fill();
  ctxB.beginPath();
  ctxB.arc(cx, cy, 40, 0, Math.PI * 2);
  ctxB.fillStyle = '#202020';
  ctxB.fill();

  return {
    map: finalizeTex(cCol, true, 1),
    bumpMap: finalizeTex(cBmp, false, 1),
  };
}

/**
 * Richer forensic test specimen photograph with matte/gloss roughness texture.
 */
export function createForensicPhotoPBR(
  variant: 'original' | 'cg' | 'spliced' | 'blurred' | 'noisy' = 'original'
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 320;
  const [cCol, ctx] = makeCanvas(w, h);
  const [cRgh, ctxR] = makeCanvas(w, h);

  // Subtle glossy display roughness
  ctxR.fillStyle = '#363636';
  ctxR.fillRect(0, 0, w, h);

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  if (variant === 'cg') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(0.65, '#3b82f6');
    sky.addColorStop(1, '#38bdf8');
  } else if (variant === 'spliced') {
    sky.addColorStop(0, '#1e293b');
    sky.addColorStop(0.6, '#475569');
    sky.addColorStop(1, '#f59e0b');
  } else {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.55, '#1e3a5f');
    sky.addColorStop(1, '#60a5fa');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Atmospheric sun halo
  const sunG = ctx.createRadialGradient(w * 0.22, h * 0.24, 6, w * 0.22, h * 0.24, 96);
  sunG.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
  sunG.addColorStop(0.28, 'rgba(253, 224, 71, 0.4)');
  sunG.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, w, h);

  // Layered distant mountains
  ctx.fillStyle = '#1f324a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.62);
  ctx.lineTo(w * 0.18, h * 0.42);
  ctx.lineTo(w * 0.38, h * 0.56);
  ctx.lineTo(w * 0.62, h * 0.34);
  ctx.lineTo(w * 0.85, h * 0.52);
  ctx.lineTo(w, h * 0.46);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Foreground ridge & calm horizon strip
  ctx.fillStyle = '#0f2537';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Architectural observation tower landmark (great for CMF & SIFT features)
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(w * 0.31, h * 0.41, 24, h * 0.34);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(w * 0.31, h * 0.41, 24, 10);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(w * 0.31, h * 0.49, 24, 6);
  // Tower antenna & window dots
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(w * 0.31 + 11, h * 0.31, 2, h * 0.1);
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(w * 0.31 + 5, h * 0.55 + i * 14, 5, 6);
    ctx.fillRect(w * 0.31 + 14, h * 0.55 + i * 14, 5, 6);
  }

  if (variant === 'blurred') {
    const [tmp, tctx] = makeCanvas(w, h);
    tctx.filter = 'blur(4px)';
    tctx.drawImage(cCol, 0, 0);
    ctx.drawImage(tmp, 0, 0);
  }

  if (variant === 'noisy') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const rand = seededRand(42);
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() - 0.5) * 68;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return {
    map: finalizeTex(cCol, true, 1),
    roughnessMap: finalizeTex(cRgh, false, 1),
  };
}
