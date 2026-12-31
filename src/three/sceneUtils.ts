import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { createStudioSlatePBR } from './pbrTextures';
import { createInstancedPhotons, createVolumetricCone } from './volumetricLight';

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    // Safely dispose Reflector render targets if present
    const maybeDisposable = obj as { dispose?: () => void };
    if (obj !== root && typeof maybeDisposable.dispose === 'function') {
      maybeDisposable.dispose();
    }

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
  fg = '#f1f5f9',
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

  // Clean subtle inner border
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (subText) {
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.fillText(text, size / 2, size / 2 - 18);
    ctx.font = `600 32px "JetBrains Mono", monospace`;
    ctx.globalAlpha = 0.82;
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
  opacity = 0.92,
  emissiveIntensity = 1.25
): THREE.Mesh {
  const curve = new THREE.QuadraticBezierCurve3(p1, ctrl, p2);
  const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.25,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Gallery-grade studio stage featuring:
 * - Real-time Planar Reflection (Reflector)
 * - Translucent Clear-Coat PBR Slate diffuser disc
 * - Precision concentric lab rings
 * - Subtle overhead Volumetric Light Cone + Instanced floating light motes
 */
export function createStudioFloor(
  radius = 13,
  options?: { reflectionColor?: number; volumetricColor?: number; includeCone?: boolean }
): THREE.Group {
  const group = new THREE.Group();

  // 1. Real-time planar reflector beneath translucent slate glass
  const mirrorGeo = new THREE.CircleGeometry(radius, 48);
  const reflector = new Reflector(mirrorGeo, {
    clipBias: 0.004,
    textureWidth: 512,
    textureHeight: 512,
    color: options?.reflectionColor ?? 0x4b5568,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = -0.012;
  group.add(reflector);

  // 2. Translucent clearcoat PBR slate overlay for soft realistic reflection diffusion
  const slate = createStudioSlatePBR();
  const overlay = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 48),
    new THREE.MeshPhysicalMaterial({
      map: slate.map,
      roughnessMap: slate.roughnessMap,
      bumpMap: slate.bumpMap,
      bumpScale: 0.015,
      color: 0x1e2533,
      roughness: 0.26,
      metalness: 0.14,
      clearcoat: 0.88,
      clearcoatRoughness: 0.18,
      transparent: true,
      opacity: 0.72,
    })
  );
  overlay.rotation.x = -Math.PI / 2;
  overlay.position.y = -0.002;
  group.add(overlay);

  // 3. Outer anodized bevel rim
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.06, 12, 64),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0;
  group.add(rim);

  // 4. Precision subtle concentric lab rings
  [3.2, 6.2, 9.2].forEach((r, idx) => {
    if (r >= radius - 0.6) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.025, 64),
      new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x38bdf8 : 0x475569,
        transparent: true,
        opacity: idx === 0 ? 0.2 : 0.14,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.002;
    group.add(ring);
  });

  // 5. Overhead calm volumetric spotlight cone
  if (options?.includeCone !== false) {
    const cone = createVolumetricCone({
      height: 8.5,
      topRadius: 0.55,
      bottomRadius: 5.2,
      color: options?.volumetricColor ?? 0x93c5fd,
      opacity: 0.085,
    });
    cone.position.y = 4.25;
    group.add(cone);
  }

  // 6. Instanced drifting studio light dust motes
  const photons = createInstancedPhotons(110, Math.min(7, radius * 0.55), 0.35, 5.2, 0xe0f2fe);
  group.add(photons);

  return group;
}

/**
 * Helper to create a clearcoat glossy physical material for data blocks & chambers.
 */
export function createClearcoatMaterial(
  color: number,
  opts?: { emissive?: number; emissiveIntensity?: number; roughness?: number; metalness?: number; opacity?: number; map?: THREE.Texture }
): THREE.MeshPhysicalMaterial {
  const transparent = opts?.opacity !== undefined && opts.opacity < 1;
  return new THREE.MeshPhysicalMaterial({
    color,
    map: opts?.map,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    roughness: opts?.roughness ?? 0.2,
    metalness: opts?.metalness ?? 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent,
    opacity: opts?.opacity ?? 1,
  });
}
