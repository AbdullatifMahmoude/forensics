// Lightweight procedural 3D Hardware, Studio & Forensics Model Library for FCS482.
// Zero external asset downloads, zero bloom/reflector overhead, razor-sharp 512px typography.

import * as THREE from 'three';
import type { PickEvent } from '../components/ThreeViewport';

/* -------------------------------------------------------------------------- */
/* Texture Caches                                                             */
/* -------------------------------------------------------------------------- */

const labelCache = new Map<string, THREE.CanvasTexture>();
const screenCache = new Map<string, THREE.CanvasTexture>();
const MAX_CACHE = 240;

function trimCache(map: Map<string, THREE.CanvasTexture>) {
  if (map.size >= MAX_CACHE) {
    const first = map.keys().next().value;
    if (first) {
      map.get(first)?.dispose();
      map.delete(first);
    }
  }
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  startSize: number,
  minSize: number,
  weight: string,
  family: string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxW) return size;
    size -= 2;
  }
  return minSize;
}

function stdMat(
  color: number,
  roughness = 0.44,
  metalness = 0.16,
  emissive = 0x000000,
  emissiveIntensity = 0,
  opacity = 1
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
    transparent: opacity < 1,
    opacity,
  });
}

export function tagPickable(obj: THREE.Object3D, pick: PickEvent): void {
  obj.userData.pick = pick;
}

/* -------------------------------------------------------------------------- */
/* 1. Razor-Sharp Aspect-Matched Sprite Badge (512px)                         */
/* -------------------------------------------------------------------------- */

export interface LabelOpts {
  bg?: string;
  fg?: string;
  accent?: string;
  width?: number;
  subColor?: string;
  pick?: PickEvent;
}

export function createCrispLabelSprite(
  title: string,
  subtitle = '',
  opts?: LabelOpts
): THREE.Sprite {
  const hasSub = subtitle.trim().length > 0;
  const W = 512;
  const H = hasSub ? 160 : 112;
  const bg = opts?.bg ?? '#0f172a';
  const fg = opts?.fg ?? '#f8fafc';
  const accent = opts?.accent ?? '#38bdf8';
  const subColor = opts?.subColor ?? '#cbd5e1';

  const key = `${title}|${subtitle}|${bg}|${fg}|${accent}|${subColor}`;
  let tex = labelCache.get(key);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);

    roundRectPath(ctx, 8, 8, W - 16, H - 16, 26);
    ctx.fillStyle = bg;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    roundRectPath(ctx, 24, 28, 10, H - 56, 5);
    ctx.fillStyle = accent;
    ctx.fill();

    const family = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';
    const maxTextW = W - 76;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (hasSub) {
      const tSize = fitFontSize(ctx, title, maxTextW, 44, 24, '700', family);
      ctx.font = `700 ${tSize}px ${family}`;
      ctx.fillStyle = fg;
      ctx.fillText(title, W / 2 + 6, H * 0.37);

      const sSize = fitFontSize(ctx, subtitle, maxTextW, 27, 17, '600', family);
      ctx.font = `600 ${sSize}px ${family}`;
      ctx.fillStyle = subColor;
      ctx.fillText(subtitle, W / 2 + 6, H * 0.72);
    } else {
      const tSize = fitFontSize(ctx, title, maxTextW, 48, 26, '700', family);
      ctx.font = `700 ${tSize}px ${family}`;
      ctx.fillStyle = fg;
      ctx.fillText(title, W / 2 + 6, H / 2 + 2);
    }

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    tex.userData.cached = true;
    trimCache(labelCache);
    labelCache.set(key, tex);
  }

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false })
  );
  const worldW = opts?.width ?? 2.0;
  sprite.scale.set(worldW, worldW * (H / W), 1);
  if (opts?.pick) sprite.userData.pick = opts.pick;
  return sprite;
}

/* -------------------------------------------------------------------------- */
/* Screen Texture for Forensic Workstation (512 x 320)                        */
/* -------------------------------------------------------------------------- */

function getForensicScreenTex(headline = 'ELA / FFT'): THREE.CanvasTexture {
  const key = `fscr|${headline}`;
  const hit = screenCache.get(key);
  if (hit) return hit;

  const W = 512, H = 320;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#091526';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#142742';
  ctx.fillRect(0, 0, W, 38);
  ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, i) => {
    ctx.beginPath(); ctx.arc(24 + i * 22, 19, 6, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
  });
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(headline, 98, 25);

  // Waveform / Histogram bars
  const bars = [30, 52, 95, 130, 88, 60, 118, 162, 104, 70, 48, 86, 140, 102, 55, 42];
  bars.forEach((h, i) => {
    ctx.fillStyle = i === 7 || i === 12 ? '#f59e0b' : '#38bdf8';
    ctx.fillRect(36 + i * 28, 268 - h, 18, h);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.userData.cached = true;
  trimCache(screenCache);
  screenCache.set(key, tex);
  return tex;
}

/* -------------------------------------------------------------------------- */
/* 2. Real DSLR Camera (with optional Tripod)                                 */
/* -------------------------------------------------------------------------- */

export function createDslrCamera(opts?: {
  withTripod?: boolean;
  scale?: number;
  pick?: PickEvent;
}): THREE.Group {
  const g = new THREE.Group();
  const yOff = opts?.withTripod ? 0.92 : 0;

  if (opts?.withTripod) {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.12, 14), stdMat(0x334155, 0.4, 0.6));
    hub.position.y = yOff - 0.18;
    g.add(hub);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.5;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.95, 8), stdMat(0x1e293b, 0.45, 0.5));
      leg.position.set(Math.cos(ang) * 0.24, yOff * 0.42, Math.sin(ang) * 0.24);
      leg.rotation.z = Math.cos(ang) * 0.45;
      leg.rotation.x = -Math.sin(ang) * 0.45;
      g.add(leg);
    }
  }

  // Ergonomic body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.64, 0.54), stdMat(0x1e293b, 0.48, 0.35));
  body.position.set(0, yOff + 0.32, 0);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.6, 0.66), stdMat(0x0f172a, 0.72, 0.12));
  grip.position.set(0.42, yOff + 0.3, 0.08);
  // Pentaprism viewfinder hump
  const prism = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.42), stdMat(0x1e293b, 0.45, 0.4));
  prism.position.set(0, yOff + 0.74, -0.02);
  // Hot shoe + shutter button
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.2), stdMat(0x94a3b8, 0.25, 0.85));
  shoe.position.set(0, yOff + 0.88, -0.02);
  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), stdMat(0xef4444, 0.3, 0.4));
  shutter.position.set(0.4, yOff + 0.65, 0.12);
  g.add(body, grip, prism, shoe, shutter);

  // Telescopic multi-ring lens barrel
  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.34, 24), stdMat(0x334155, 0.38, 0.55));
  barrel1.rotation.x = Math.PI / 2;
  barrel1.position.set(-0.04, yOff + 0.32, 0.42);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 24), stdMat(0x38bdf8, 0.25, 0.7));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(-0.04, yOff + 0.32, 0.52);
  const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.28, 24), stdMat(0x0f172a, 0.42, 0.5));
  barrel2.rotation.x = Math.PI / 2;
  barrel2.position.set(-0.04, yOff + 0.32, 0.68);
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 24),
    stdMat(0x0ea5e9, 0.08, 0.65, 0x0284c7, 0.28)
  );
  glass.position.set(-0.04, yOff + 0.32, 0.825);
  g.add(barrel1, ring, barrel2, glass);

  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 3. Real Metallic Forensic Evidence Briefcase                               */
/* -------------------------------------------------------------------------- */

export function createEvidenceBriefcase(opts?: { scale?: number; pick?: PickEvent }): THREE.Group {
  const g = new THREE.Group();
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.36), stdMat(0x334155, 0.34, 0.68));
  caseBody.position.y = 0.36;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.38), stdMat(0x10b981, 0.3, 0.4, 0x059669, 0.3));
  trim.position.y = 0.48;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 18, Math.PI), stdMat(0x0f172a, 0.55, 0.2));
  handle.position.set(0, 0.72, 0);
  [-0.3, 0.3].forEach((x) => {
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.05), stdMat(0xf59e0b, 0.25, 0.85));
    clasp.position.set(x, 0.48, 0.195);
    g.add(clasp);
  });
  g.add(caseBody, trim, handle);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 4. Real Forensic Analyst Desktop Workstation                               */
/* -------------------------------------------------------------------------- */

export function createForensicWorkstation(opts?: {
  headline?: string;
  accent?: number;
  scale?: number;
  pick?: PickEvent;
}): THREE.Group {
  const g = new THREE.Group();
  const accent = opts?.accent ?? 0xfbbf24;

  const matPad = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.04, 1.0), stdMat(0x1e293b, 0.85, 0.05));
  matPad.position.set(0, 0.02, 0.06);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), stdMat(0x475569, 0.35, 0.55));
  base.position.set(-0.18, 0.06, -0.14);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.06), stdMat(0x64748b, 0.35, 0.6));
  neck.position.set(-0.18, 0.24, -0.2);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.66, 0.06), stdMat(0x0f172a, 0.4, 0.35));
  bezel.position.set(-0.18, 0.56, -0.15);
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 0.58),
    new THREE.MeshBasicMaterial({ map: getForensicScreenTex(opts?.headline) })
  );
  scr.position.set(-0.18, 0.56, -0.118);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.76, 0.68), stdMat(0x334155, 0.4, 0.38));
  tower.position.set(0.58, 0.42, -0.05);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), stdMat(accent, 0.2, 0.1, accent, 0.85));
  led.position.set(0.58, 0.68, 0.295);

  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.032, 0.24), stdMat(0x475569, 0.5, 0.2));
  kb.position.set(-0.18, 0.055, 0.24);
  g.add(matPad, base, neck, bezel, scr, tower, led, kb);

  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 5. Real Forensic Magnifying Loupe                                          */
/* -------------------------------------------------------------------------- */

export function createMagnifyingLoupe(opts?: {
  rimColor?: number;
  scale?: number;
  pick?: PickEvent;
}): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.055, 12, 28),
    stdMat(opts?.rimColor ?? 0xcbd5e1, 0.22, 0.88)
  );
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24),
    stdMat(0xbae6fd, 0.08, 0.15, 0x38bdf8, 0.18, 0.38)
  );
  lens.rotation.x = Math.PI / 2;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.68, 12), stdMat(0x1e293b, 0.55, 0.2));
  handle.position.set(0.46, -0.46, 0);
  handle.rotation.z = Math.PI / 4;
  g.add(rim, lens, handle);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 6. Real Forensic Report Clipboard                                          */
/* -------------------------------------------------------------------------- */

export function createDocumentClipboard(opts?: { scale?: number; pick?: PickEvent }): THREE.Group {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.22, 0.06), stdMat(0x475569, 0.55, 0.3));
  board.position.y = 0.65;
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.06, 0.03), stdMat(0xf8fafc, 0.82, 0.02));
  paper.position.set(0, 0.62, 0.04);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.08), stdMat(0xcbd5e1, 0.25, 0.85));
  clip.position.set(0, 1.2, 0.055);
  // Crisp text lines
  for (let i = 0; i < 5; i++) {
    const ln = new THREE.Mesh(new THREE.BoxGeometry(i === 0 ? 0.45 : 0.62, 0.045, 0.01), stdMat(i === 0 ? 0x7c3aed : 0x64748b, 0.7, 0));
    ln.position.set(0, 0.96 - i * 0.16, 0.06);
    g.add(ln);
  }
  g.add(board, paper, clip);
  g.rotation.x = -0.18;
  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 7. Real Courtroom Podium & Wooden Gavel (Stage 5 Present)                  */
/* -------------------------------------------------------------------------- */

export function createCourtPodiumGavel(opts?: { scale?: number; pick?: PickEvent }): THREE.Group {
  const g = new THREE.Group();
  const wood = 0x78350f;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.75), stdMat(wood, 0.55, 0.1));
  base.position.y = 0.06;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.52), stdMat(0x92400e, 0.58, 0.08));
  body.position.y = 0.58;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.64), stdMat(wood, 0.45, 0.12));
  top.position.y = 1.08;
  top.rotation.x = 0.18;
  // Gavel head + handle
  const gHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 14), stdMat(0x451a03, 0.4, 0.2));
  gHead.rotation.z = Math.PI / 2;
  gHead.position.set(0, 1.24, 0.02);
  const gHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.48, 10), stdMat(0xb45309, 0.42, 0.15));
  gHandle.rotation.x = Math.PI / 2;
  gHandle.position.set(0, 1.24, 0.26);
  g.add(base, body, top, gHead, gHandle);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  if (opts?.pick) tagPickable(g, opts.pick);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 8. Real Metallic Studio Lightbox Easel                                     */
/* -------------------------------------------------------------------------- */

export function createStudioEasel(
  photoMap: THREE.Texture,
  opts?: { width?: number; height?: number; borderColor?: number; centerY?: number }
): THREE.Group {
  const g = new THREE.Group();
  const w = opts?.width ?? 5.6;
  const h = opts?.height ?? 3.35;
  const cy = opts?.centerY ?? 1.95;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.26, h + 0.26, 0.18),
    stdMat(opts?.borderColor ?? 0x1e293b, 0.38, 0.55)
  );
  frame.position.set(0, cy, 0);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: photoMap, roughness: 0.5 })
  );
  face.position.set(0, cy, 0.1);
  // Twin vertical aluminum easel legs & feet
  [-w * 0.36, w * 0.36].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, cy - h * 0.45 + 0.2, 10), stdMat(0x475569, 0.35, 0.65));
    leg.position.set(x, (cy - h * 0.45) / 2, -0.02);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.92), stdMat(0x334155, 0.4, 0.6));
    foot.position.set(x, 0.04, 0);
    g.add(leg, foot);
  });
  g.add(frame, face);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 9. Real Photography Studio Softbox Lamp                                    */
/* -------------------------------------------------------------------------- */

export function createStudioSoftbox(opts?: { color?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const col = opts?.color ?? 0xfef08a;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.42), stdMat(0x0f172a, 0.55, 0.3));
  const diff = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.38), stdMat(col, 0.2, 0.05, col, 0.88));
  diff.position.z = 0.215;
  g.add(housing, diff);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 10. Real Silicon Hash Chip, Padlock, Key & Verification Gate               */
/* -------------------------------------------------------------------------- */

export function createHashEngineChip(opts?: { accent?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 1.35), stdMat(0x065f46, 0.5, 0.15));
  const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.95), stdMat(0x94a3b8, 0.24, 0.85));
  ihs.position.y = 0.1;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.03, 0.54),
    stdMat(opts?.accent ?? 0xf59e0b, 0.3, 0.2, opts?.accent ?? 0xf59e0b, 0.42)
  );
  core.position.y = 0.17;
  g.add(pcb, ihs, core);
  const pinMat = stdMat(0xf59e0b, 0.25, 0.88);
  for (let i = -3; i <= 3; i++) {
    const off = i * 0.17;
    [[-0.71, off], [0.71, off], [off, -0.71], [off, 0.71]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), pinMat);
      p.position.set(px, -0.02, pz);
      g.add(p);
    });
  }
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

export function createPadlock(opts?: { locked?: boolean; color?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const locked = opts?.locked ?? true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.3), stdMat(opts?.color ?? 0xeab308, 0.32, 0.72));
  body.position.y = 0.31;
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 12, 24, Math.PI), stdMat(0xcbd5e1, 0.22, 0.88));
  shackle.position.set(locked ? 0 : 0.16, locked ? 0.6 : 0.76, 0);
  if (!locked) shackle.rotation.z = -0.35;
  g.add(body, shackle);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

export function createPhysicalKey(opts?: { color?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const mat = stdMat(opts?.color ?? 0xf59e0b, 0.22, 0.85);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 10, 20), mat);
  bow.position.x = -0.32;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 10), mat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.14;
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.04), mat);
  t1.position.set(0.26, -0.09, 0);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.04), mat);
  t2.position.set(0.39, -0.07, 0);
  g.add(bow, shaft, t1, t2);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

export function createSecurityGate(opts?: { statusColor?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const sc = opts?.statusColor ?? 0x22c55e;
  [-0.74, 0.74].forEach((x) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.36), stdMat(0x334155, 0.38, 0.55));
    p.position.set(x, 0.95, 0);
    g.add(p);
  });
  const arch = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 0.4), stdMat(0x334155, 0.38, 0.55));
  arch.position.set(0, 1.96, 0);
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.06), stdMat(sc, 0.2, 0.1, sc, 0.85));
  led.position.set(0, 1.96, 0.21);
  g.add(arch, led);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

/* -------------------------------------------------------------------------- */
/* 11. Architectural House, Vase & Lamp Column (Lec 7 Perspective/Shadows)    */
/* -------------------------------------------------------------------------- */

export function createArchitecturalHouse(opts?: { scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.95, 1.1), stdMat(0xe2e8f0, 0.78, 0.04));
  walls.position.y = 0.48;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.62, 4), stdMat(0x9a3412, 0.72, 0.08));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.24;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.04), stdMat(0x451a03, 0.6, 0.1));
  door.position.set(0, 0.24, 0.56);
  [-0.36, 0.36].forEach((x) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.04), stdMat(0x38bdf8, 0.2, 0.4, 0x0284c7, 0.25));
    win.position.set(x, 0.62, 0.56);
    g.add(win);
  });
  g.add(walls, roof, door);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

export function createSculptedVase(opts?: { color?: number; opacity?: number; scale?: number }): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.22, 0.66),
    new THREE.Vector2(0.16, 0.88),
    new THREE.Vector2(0.24, 1.02),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  const m = new THREE.Mesh(geo, stdMat(opts?.color ?? 0xd97706, 0.32, 0.25, 0, 0, opts?.opacity ?? 1));
  g.add(m);
  if (opts?.scale) g.scale.setScalar(opts.scale);
  return g;
}

export function createLampColumn(opts?: { height?: number; isFake?: boolean }): THREE.Group {
  const g = new THREE.Group();
  const h = opts?.height ?? 1.4;
  const col = opts?.isFake ? 0xf43f5e : 0xcbd5e1;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), stdMat(0x334155, 0.5, 0.35));
  base.position.y = 0.1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h - 0.38, 16), stdMat(col, 0.38, 0.48));
  shaft.position.y = 0.2 + (h - 0.38) / 2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.16, 16), stdMat(0x1e293b, 0.4, 0.5));
  cap.position.y = h - 0.08;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), stdMat(opts?.isFake ? 0xf43f5e : 0xfef08a, 0.2, 0.1, opts?.isFake ? 0xe11d48 : 0xfbbf24, 0.65));
  lantern.position.y = h + 0.06;
  g.add(base, shaft, cap, lantern);
  return g;
}
