import * as THREE from 'three';

const tileCache = new Map<string, THREE.CanvasTexture>();
const MAX_TILE_CACHE = 300;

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
            const tex = val as THREE.Texture;
            if (!tex.userData?.cached) {
              tex.dispose();
            }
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

/**
 * Memoized lightweight 128x128 tile texture so slider dragging triggers zero canvas redraws.
 */
export function createTextTileTexture(
  text: string,
  bg = '#0f172a',
  fg = '#f1f5f9',
  border = '#334155',
  fontSize = 96,
  subText?: string
): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}|${border}|${fontSize}|${subText ?? ''}`;
  const existing = tileCache.get(key);
  if (existing) return existing;

  const size = 256;
  const scale = 1.0;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subText) {
    ctx.font = `700 ${Math.round(fontSize * scale)}px "JetBrains Mono", monospace`;
    ctx.fillText(text, size / 2, size / 2 - 20);
    ctx.font = `600 34px "JetBrains Mono", monospace`;
    ctx.globalAlpha = 0.88;
    ctx.fillText(subText, size / 2, size / 2 + 54);
    ctx.globalAlpha = 1;
  } else {
    ctx.font = `700 ${Math.round(fontSize * scale)}px "JetBrains Mono", monospace`;
    ctx.fillText(text, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.userData.cached = true;

  if (tileCache.size >= MAX_TILE_CACHE) {
    const oldest = tileCache.keys().next().value;
    if (oldest) {
      tileCache.get(oldest)?.dispose();
      tileCache.delete(oldest);
    }
  }
  tileCache.set(key, tex);
  return tex;
}

const checkerCache = new Map<string, THREE.CanvasTexture>();

export function createCheckerTexture(
  colorA = '#1f2937',
  colorB = '#111827',
  squares = 8
): THREE.CanvasTexture {
  const key = `${colorA}|${colorB}|${squares}`;
  const hit = checkerCache.get(key);
  if (hit) return hit;

  const size = 256;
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
  tex.userData.cached = true;
  checkerCache.set(key, tex);
  return tex;
}

export function createLine(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  color: number,
  dashed = false,
  opacity = 0.92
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
  radius = 0.028,
  opacity = 0.94
): THREE.Mesh {
  const curve = new THREE.QuadraticBezierCurve3(p1, ctrl, p2);
  const geo = new THREE.TubeGeometry(curve, 18, radius, 6, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.25,
    roughness: 0.42,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Clean lightweight ray cylinder connecting any two 3D points (zero volumetric shader overhead).
 */
export function createRaySegment(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius = 0.032,
  color = 0x60a5fa,
  opacity = 0.85
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.05, dir.length());
  const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return mesh;
}

/**
 * Ultra-lightweight matte studio stage:
 * 2 draw calls total. Zero Reflector passes, zero glare, zero floating snow/particles.
 */
export function createStudioFloor(radius = 12): THREE.Group {
  const group = new THREE.Group();

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 40),
    new THREE.MeshStandardMaterial({
      color: 0x131926,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -0.01;
  group.add(disc);

  const grid = new THREE.GridHelper(radius * 1.45, 16, 0x263248, 0x1b2436);
  grid.position.y = 0;
  group.add(grid);

  return group;
}

/**
 * Clean calm satin material helper (zero expensive clearcoat/bloom overhead).
 */
export function createCleanMaterial(
  color: number,
  opts?: { emissive?: number; emissiveIntensity?: number; roughness?: number; metalness?: number; opacity?: number; map?: THREE.Texture }
): THREE.MeshStandardMaterial {
  const transparent = opts?.opacity !== undefined && opts.opacity < 1;
  return new THREE.MeshStandardMaterial({
    color,
    map: opts?.map,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    roughness: opts?.roughness ?? 0.44,
    metalness: opts?.metalness ?? 0.08,
    transparent,
    opacity: opts?.opacity ?? 1,
  });
}
