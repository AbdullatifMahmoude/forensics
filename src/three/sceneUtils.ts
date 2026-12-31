import * as THREE from 'three';

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const m of list) {
        for (const key of Object.keys(m)) {
          const val = (m as unknown as Record<string, unknown>)[key];
          if (val && typeof val === 'object' && 'isTexture' in val) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

export function clearGroup(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    disposeObject3D(child);
  }
}

export function createTextTileTexture(
  text: string,
  bg = '#0f172a',
  fg = '#e2e8f0',
  border = '#334155',
  fontSize = 96,
  subText?: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle rounded inner border
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subText) {
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillText(text, size / 2, size / 2 - 18);
    ctx.font = `600 34px "JetBrains Mono", monospace`;
    ctx.globalAlpha = 0.8;
    ctx.fillText(subText, size / 2, size / 2 + 56);
    ctx.globalAlpha = 1;
  } else {
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillText(text, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCrateTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9c7143';
  ctx.fillRect(0, 0, size, size);

  // Wood planks
  for (let i = 0; i < 6; i++) {
    const y = (i * size) / 6;
    ctx.fillStyle = i % 2 === 0 ? '#a87d4c' : '#946a3e';
    ctx.fillRect(0, y, size, size / 6 - 2);
    ctx.fillStyle = 'rgba(50,30,10,0.22)';
    ctx.fillRect(0, y + size / 6 - 3, size, 3);
  }

  // Diagonal brace & frame
  ctx.strokeStyle = '#6f4b27';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, size - 22, size - 22);
  ctx.beginPath();
  ctx.moveTo(20, 20);
  ctx.lineTo(size - 20, size - 20);
  ctx.lineWidth = 14;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCheckerTexture(
  colorA = '#1e293b',
  colorB = '#0f172a',
  squares = 8
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cell = size / squares;

  for (let r = 0; r < squares; r++) {
    for (let c = 0; c < squares; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createEyeIrisTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Sclera base
  ctx.fillStyle = '#ecebe6';
  ctx.fillRect(0, 0, size, size);

  // Subtle limbal shading
  const scleraGrad = ctx.createRadialGradient(cx, cy, 85, cx, cy, 250);
  scleraGrad.addColorStop(0, 'rgba(200,190,180,0.45)');
  scleraGrad.addColorStop(0.5, 'rgba(236,235,230,0)');
  scleraGrad.addColorStop(1, 'rgba(180,150,150,0.28)');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Iris outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  const irisGrad = ctx.createRadialGradient(cx, cy, 28, cx, cy, 108);
  irisGrad.addColorStop(0, '#1e3a5f');
  irisGrad.addColorStop(0.35, '#2b6b8e');
  irisGrad.addColorStop(0.75, '#19465f');
  irisGrad.addColorStop(1, '#0b1826');
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Radial fibers
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(130, 210, 235, 0.25)' : 'rgba(15, 35, 55, 0.28)';
    ctx.lineWidth = i % 2 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
    ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.stroke();
  }

  // Pupil
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#05070b';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSamplePhotoTexture(
  variant: 'original' | 'cg' | 'spliced' | 'blurred' | 'noisy' = 'original'
): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  if (variant === 'cg') {
    sky.addColorStop(0, '#1e1b4b');
    sky.addColorStop(1, '#06b6d4');
  } else if (variant === 'spliced') {
    sky.addColorStop(0, '#1e293b');
    sky.addColorStop(1, '#f59e0b');
  } else {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#38bdf8');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Mountains / silhouette
  ctx.fillStyle = variant === 'cg' ? '#312e81' : '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.62);
  ctx.lineTo(w * 0.25, h * 0.38);
  ctx.lineTo(w * 0.48, h * 0.58);
  ctx.lineTo(w * 0.72, h * 0.32);
  ctx.lineTo(w, h * 0.55);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Foreground strip
  ctx.fillStyle = '#0f2f2b';
  ctx.fillRect(0, h * 0.7, w, h * 0.3);

  // Sun / light sphere
  ctx.beginPath();
  ctx.arc(w * 0.2, h * 0.24, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#fde68a';
  ctx.fill();

  // Subtle tower/object
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(w * 0.36, h * 0.45, 22, h * 0.28);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(w * 0.36, h * 0.45, 22, 8);

  if (variant === 'blurred') {
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext('2d')!;
    tctx.filter = 'blur(4px)';
    tctx.drawImage(canvas, 0, 0);
    ctx.drawImage(tmp, 0, 0);
  }

  if (variant === 'noisy') {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    let seed = 42;
    for (let i = 0; i < d.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n = ((seed & 0xff) - 128) * 0.28;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLine(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  color: number,
  dashed = false,
  opacity = 0.9
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color,
        dashSize: 0.18,
        gapSize: 0.12,
        transparent: opacity < 1,
        opacity,
      })
    : new THREE.LineBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
      });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

export function createCurveTube(
  p1: THREE.Vector3,
  ctrl: THREE.Vector3,
  p2: THREE.Vector3,
  color: number,
  radius = 0.025,
  opacity = 0.9
): THREE.Mesh {
  const curve = new THREE.QuadraticBezierCurve3(p1, ctrl, p2);
  const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.Mesh(geo, mat);
}

export function createStudioFloor(radius = 14): THREE.Group {
  const group = new THREE.Group();
  const discGeo = new THREE.CylinderGeometry(radius, radius + 0.4, 0.12, 64);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.78,
    metalness: 0.2,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = -0.08;
  group.add(disc);

  const grid = new THREE.GridHelper(radius * 1.6, 20, 0x1e3a5f, 0x142138);
  grid.position.y = -0.01;
  group.add(grid);

  return group;
}
