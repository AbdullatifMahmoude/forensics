import * as THREE from 'three';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PBRTextureSet>();
const simpleCache = new Map<string, { map: THREE.CanvasTexture; bumpMap?: THREE.CanvasTexture; roughnessMap?: THREE.CanvasTexture }>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTex(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.userData.cached = true;
  return tex;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Cached lightweight (256x256) brushed anodized metal PBR set. */
export function createBrushedMetalPBR(
  baseHex = '#1f2633',
  streakHex = '#384357',
  seed = 11
): PBRTextureSet {
  const key = `metal|${baseHex}|${streakHex}|${seed}`;
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const rand = seededRand(seed);

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#707070';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  for (let i = 0; i < 160; i++) {
    const y = rand() * sz;
    const x = rand() * sz;
    const len = 24 + rand() * 110;
    ctxC.strokeStyle = streakHex;
    ctxC.globalAlpha = 0.08 + rand() * 0.1;
    ctxC.lineWidth = 1;
    ctxC.beginPath();
    ctxC.moveTo(x, y);
    ctxC.lineTo(x + len, y);
    ctxC.stroke();

    const bv = Math.floor(100 + rand() * 55);
    ctxB.strokeStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.globalAlpha = 0.35;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + len, y);
    ctxB.stroke();
  }
  ctxC.globalAlpha = 1;
  ctxB.globalAlpha = 1;

  const set: PBRTextureSet = {
    map: finalizeTex(cCol, true),
    roughnessMap: finalizeTex(cRgh, false),
    bumpMap: finalizeTex(cBmp, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** Cached lightweight (256x256) CMOS silicon wafer PBR set. */
export function createSiliconWaferPBR(): PBRTextureSet {
  const key = 'silicon';
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);

  ctxC.fillStyle = '#0f172a';
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#606060';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#686868';
  ctxB.fillRect(0, 0, sz, sz);

  const cells = 12;
  const step = sz / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * step;
      const y = r * step;
      ctxC.strokeStyle = '#334e6e';
      ctxC.lineWidth = 1.5;
      ctxC.strokeRect(x + 1, y + 1, step - 2, step - 2);
      ctxC.fillStyle = (r + c) % 2 === 0 ? '#182b47' : '#14233b';
      ctxC.fillRect(x + 3, y + 3, step - 6, step - 6);
      ctxB.fillStyle = '#383838';
      ctxB.fillRect(x + 3, y + 3, step - 6, step - 6);
    }
  }

  const set: PBRTextureSet = {
    map: finalizeTex(cCol, true),
    roughnessMap: finalizeTex(cRgh, false),
    bumpMap: finalizeTex(cBmp, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** Cached lightweight (256x256) wood crate PBR set. */
export function createWoodCratePBR(): PBRTextureSet {
  const key = 'wood';
  const hit = pbrCache.get(key);
  if (hit) return hit;

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cRgh, ctxR] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const rand = seededRand(77);

  ctxC.fillStyle = '#966b3f';
  ctxC.fillRect(0, 0, sz, sz);
  ctxR.fillStyle = '#c8c8c8';
  ctxR.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  const planks = 6;
  const ph = sz / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctxC.fillStyle = i % 2 === 0 ? '#a47849' : '#8e6438';
    ctxC.fillRect(0, y, sz, ph - 2);
    for (let g = 0; g < 10; g++) {
      const gy = y + rand() * (ph - 3);
      ctxC.strokeStyle = rand() > 0.5 ? 'rgba(65,40,18,0.22)' : 'rgba(220,185,135,0.14)';
      ctxC.lineWidth = 1;
      ctxC.beginPath();
      ctxC.moveTo(0, gy);
      ctxC.lineTo(sz, gy + (rand() - 0.5) * 3);
      ctxC.stroke();
    }
    ctxC.fillStyle = 'rgba(35,20,8,0.42)';
    ctxC.fillRect(0, y + ph - 3, sz, 3);
    ctxB.fillStyle = '#202020';
    ctxB.fillRect(0, y + ph - 3, sz, 3);
  }

  ctxC.strokeStyle = '#6e4925';
  ctxC.lineWidth = 20;
  ctxC.strokeRect(10, 10, sz - 20, sz - 20);
  ctxC.beginPath();
  ctxC.moveTo(16, 16);
  ctxC.lineTo(sz - 16, sz - 16);
  ctxC.lineWidth = 12;
  ctxC.stroke();

  const set: PBRTextureSet = {
    map: finalizeTex(cCol, true),
    roughnessMap: finalizeTex(cRgh, false),
    bumpMap: finalizeTex(cBmp, false),
  };
  pbrCache.set(key, set);
  return set;
}

/** Cached lightweight (256x256) human eye iris texture & bump map. */
export function createIrisPBR(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const key = 'iris';
  const hit = simpleCache.get(key);
  if (hit && hit.bumpMap) return { map: hit.map, bumpMap: hit.bumpMap };

  const sz = 256;
  const [cCol, ctxC] = makeCanvas(sz, sz);
  const [cBmp, ctxB] = makeCanvas(sz, sz);
  const cx = sz / 2;
  const cy = sz / 2;
  const rand = seededRand(99);

  ctxC.fillStyle = '#efede7';
  ctxC.fillRect(0, 0, sz, sz);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, sz, sz);

  ctxC.beginPath();
  ctxC.arc(cx, cy, 56, 0, Math.PI * 2);
  const irisGrad = ctxC.createRadialGradient(cx, cy, 18, cx, cy, 56);
  irisGrad.addColorStop(0, '#473a2a');
  irisGrad.addColorStop(0.28, '#2d6d8f');
  irisGrad.addColorStop(0.75, '#1b4965');
  irisGrad.addColorStop(1, '#08121c');
  ctxC.fillStyle = irisGrad;
  ctxC.fill();

  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const light = rand() > 0.45;
    ctxC.strokeStyle = light ? 'rgba(130,212,238,0.28)' : 'rgba(12,30,48,0.3)';
    ctxC.lineWidth = 1;
    ctxC.beginPath();
    ctxC.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
    ctxC.lineTo(cx + Math.cos(a) * 53, cy + Math.sin(a) * 53);
    ctxC.stroke();

    ctxB.strokeStyle = light ? '#c0c0c0' : '#484848';
    ctxB.beginPath();
    ctxB.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
    ctxB.lineTo(cx + Math.cos(a) * 53, cy + Math.sin(a) * 53);
    ctxB.stroke();
  }

  ctxC.beginPath();
  ctxC.arc(cx, cy, 20, 0, Math.PI * 2);
  ctxC.fillStyle = '#030508';
  ctxC.fill();

  const out = { map: finalizeTex(cCol, true), bumpMap: finalizeTex(cBmp, false) };
  simpleCache.set(key, out);
  return out;
}

/** Cached lightweight (320x200) forensic test photo texture. */
export function createForensicPhotoPBR(
  variant: 'original' | 'cg' | 'spliced' | 'blurred' | 'noisy' = 'original'
): { map: THREE.CanvasTexture } {
  const key = `photo|${variant}`;
  const hit = simpleCache.get(key);
  if (hit) return { map: hit.map };

  const w = 320;
  const h = 200;
  const [cCol, ctx] = makeCanvas(w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  if (variant === 'cg') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(1, '#38bdf8');
  } else if (variant === 'spliced') {
    sky.addColorStop(0, '#1e293b');
    sky.addColorStop(1, '#f59e0b');
  } else {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#60a5fa');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(w * 0.22, h * 0.24, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1f324a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.62);
  ctx.lineTo(w * 0.2, h * 0.42);
  ctx.lineTo(w * 0.42, h * 0.56);
  ctx.lineTo(w * 0.66, h * 0.34);
  ctx.lineTo(w, h * 0.5);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f2537';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(w * 0.31, h * 0.41, 16, h * 0.34);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(w * 0.31, h * 0.41, 16, 7);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(w * 0.31, h * 0.49, 16, 4);

  if (variant === 'blurred') {
    const [tmp, tctx] = makeCanvas(w, h);
    tctx.filter = 'blur(3px)';
    tctx.drawImage(cCol, 0, 0);
    ctx.drawImage(tmp, 0, 0);
  } else if (variant === 'noisy') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const rand = seededRand(42);
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() - 0.5) * 60;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const out = { map: finalizeTex(cCol, true) };
  simpleCache.set(key, out);
  return out;
}
