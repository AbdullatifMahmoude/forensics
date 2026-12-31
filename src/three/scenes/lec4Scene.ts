import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import {
  DEFAULT_GLCM_IMAGE,
  DEFAULT_LBP_IMAGE,
  DEFAULT_SOBEL_IMAGE,
  type GLCMAngle,
  solveGLCM,
  solveLBP,
  solveSobel,
} from '../../math/forensicsMath';

export const buildLec4Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(14));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'glcm') {
      camera.position.set(0.4, 5.8, 8.6);
      controls.target.set(0.3, 0.7, 0);
    } else if (mode === 'lbp') {
      camera.position.set(0, 5.6, 6.8);
      controls.target.set(0, 0.65, 0);
    } else {
      camera.position.set(0.2, 5.8, 8.4);
      controls.target.set(0.2, 0.75, 0);
    }
    controls.update();
  };

  const buildGLCM = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.glcmImage as number[][] | undefined) ?? DEFAULT_GLCM_IMAGE;
    const angle = (Number(params.glcmAngle ?? 135) as GLCMAngle) || 135;
    const activePairIdx = Number(params.glcmPairIdx ?? 0);
    const showNorm = Boolean(params.glcmShowNorm ?? false);

    const res = solveGLCM(img, angle, 3);
    const activePair = res.pairs[activePairIdx % Math.max(1, res.pairs.length)];

    // LEFT PLATFORM: 5x5 Image Grid
    const leftX = -2.6;
    const step = 0.78;
    const half = (4 * step) / 2;
    const colors = ['#1e293b', '#0e7490', '#047857'];
    const barHex = [0x334155, 0x06b6d4, 0x10b981];

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const isP1 = activePair && activePair.r1 === r && activePair.c1 === c;
        const isP2 = activePair && activePair.r2 === r && activePair.c2 === c;
        const h = 0.35 + val * 0.42;
        const border = isP1 ? '#f59e0b' : isP2 ? '#f43f5e' : '#475569';
        const topTex = createTextTileTexture(String(val), colors[val] || '#1e293b', '#f8fafc', border, 118);

        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, h, 0.68),
          [
            new THREE.MeshStandardMaterial({ color: isP1 ? 0xf59e0b : isP2 ? 0xf43f5e : barHex[val] ?? 0x334155 }),
            new THREE.MeshStandardMaterial({ color: isP1 ? 0xf59e0b : isP2 ? 0xf43f5e : barHex[val] ?? 0x334155 }),
            new THREE.MeshStandardMaterial({ map: topTex }),
            new THREE.MeshStandardMaterial({ color: 0x0f172a }),
            new THREE.MeshStandardMaterial({ color: isP1 ? 0xf59e0b : isP2 ? 0xf43f5e : barHex[val] ?? 0x334155 }),
            new THREE.MeshStandardMaterial({ color: isP1 ? 0xf59e0b : isP2 ? 0xf43f5e : barHex[val] ?? 0x334155 }),
          ]
        );
        cell.position.set(leftX + c * step - half, h / 2, r * step - half);
        root.add(cell);
      }
    }

    // Highlight active pair arc (i -> j)
    if (activePair) {
      const p1 = new THREE.Vector3(
        leftX + activePair.c1 * step - half,
        0.55 + activePair.i * 0.42,
        activePair.r1 * step - half
      );
      const p2 = new THREE.Vector3(
        leftX + activePair.c2 * step - half,
        0.55 + activePair.j * 0.42,
        activePair.r2 * step - half
      );
      const ctrl = p1.clone().lerp(p2, 0.5);
      ctrl.y += 1.0;
      root.add(createCurveTube(p1, ctrl, p2, 0xf59e0b, 0.045));
    }

    // RIGHT PLATFORM: 3x3 GLCM Matrix Bar Chart
    const rightX = 2.85;
    const gStep = 1.08;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const count = res.raw[i][j];
        const norm = res.normalized[i][j];
        const isTarget = activePair && activePair.i === i && activePair.j === j;
        const h = Math.max(0.18, count * 0.58);
        const label = showNorm ? norm.toFixed(2) : String(count);
        const topTex = createTextTileTexture(
          label,
          isTarget ? '#78350f' : count === 0 ? '#0f172a' : '#083344',
          '#f8fafc',
          isTarget ? '#f59e0b' : count > 0 ? '#06b6d4' : '#334155',
          showNorm ? 68 : 108
        );
        const barColor = isTarget ? 0xf59e0b : count > 0 ? 0x06b6d4 : 0x1e293b;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, h, 0.92),
          [
            new THREE.MeshStandardMaterial({ color: barColor, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ color: barColor, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ map: topTex }),
            new THREE.MeshStandardMaterial({ color: 0x0f172a }),
            new THREE.MeshStandardMaterial({ color: barColor, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ color: barColor, roughness: 0.3 }),
          ]
        );
        bar.position.set(rightX + (j - 1) * gStep, h / 2, (i - 1) * gStep);
        root.add(bar);
      }
    }

    // Arc connecting active image pair to GLCM target cell
    if (activePair) {
      const srcMid = new THREE.Vector3(
        leftX + ((activePair.c1 + activePair.c2) / 2) * step - half,
        1.1,
        ((activePair.r1 + activePair.r2) / 2) * step - half
      );
      const dstBar = new THREE.Vector3(
        rightX + (activePair.j - 1) * gStep,
        Math.max(0.18, res.raw[activePair.i][activePair.j] * 0.58) + 0.15,
        (activePair.i - 1) * gStep
      );
      const mid = srcMid.clone().lerp(dstBar, 0.5);
      mid.y += 1.65;
      root.add(createCurveTube(srcMid, mid, dstBar, 0x06b6d4, 0.032, 0.72));
    }
  };

  const buildLBP = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.lbpImage as number[][] | undefined) ?? DEFAULT_LBP_IMAGE;
    const cr = Number(params.lbpCenterR ?? 2);
    const cc = Number(params.lbpCenterC ?? 2);
    const res = solveLBP(img, cr, cc);

    const step = 0.96;
    const half = 2 * step;

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const isCenter = r === res.centerR && c === res.centerC;
        const nb = res.neighbors.find((n) => n.r === r && n.c === c);
        const h = 0.25 + val * 0.16;

        let color = 0x1e293b;
        let bg = '#0f172a';
        let border = '#334155';
        let sub: string | undefined;

        if (isCenter) {
          color = 0xf59e0b;
          bg = '#451a03';
          border = '#fbbf24';
          sub = 'CTR';
        } else if (nb) {
          if (nb.bit === 1) {
            color = 0x10b981;
            bg = '#064e3b';
            border = '#34d399';
            sub = `1 (${nb.weight})`;
          } else {
            color = 0x334155;
            bg = '#1e293b';
            border = '#64748b';
            sub = `0`;
          }
        }

        const topTex = createTextTileTexture(String(val), bg, '#f8fafc', border, 98, sub);
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, h, 0.84),
          [
            new THREE.MeshStandardMaterial({ color, roughness: 0.32 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.32 }),
            new THREE.MeshStandardMaterial({ map: topTex }),
            new THREE.MeshStandardMaterial({ color: 0x0f172a }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.32 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.32 }),
          ]
        );
        block.position.set(c * step - half, h / 2, r * step - half);
        root.add(block);
      }
    }

    // Golden clockwise loop connecting the 8 neighbors in order 2^7 -> 2^0
    const pts = res.neighbors.map((nb) => {
      const h = 0.25 + nb.value * 0.16;
      return new THREE.Vector3(nb.c * step - half, h + 0.16, nb.r * step - half);
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const mid = pts[i].clone().lerp(pts[i + 1], 0.5);
      mid.y += 0.22;
      root.add(createCurveTube(pts[i], mid, pts[i + 1], 0xfbbf24, 0.032, 0.88));
    }
  };

  const buildSobel = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.sobelImage as number[][] | undefined) ?? DEFAULT_SOBEL_IMAGE;
    const winIdx = Number(params.sobelWinIdx ?? 0);
    const layer = String(params.sobelLayer ?? 'G'); // 'Gx' | 'Gy' | 'G' | 'Edges'
    const res = solveSobel(img);
    const safeIdx = Math.max(0, Math.min(8, winIdx));
    const wr = Math.floor(safeIdx / 3);
    const wc = safeIdx % 3;

    // LEFT: 5x5 height grid
    const leftX = -2.65;
    const step = 0.78;
    const half = 2 * step;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const inWin = r >= wr && r < wr + 3 && c >= wc && c < wc + 3;
        const h = 0.2 + val * 0.1;
        const color = inWin ? 0xf43f5e : 0x334155;
        const topTex = createTextTileTexture(
          String(val),
          inWin ? '#4c0519' : '#0f172a',
          '#f8fafc',
          inWin ? '#fb7185' : '#475569',
          104
        );
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, h, 0.68),
          [
            new THREE.MeshStandardMaterial({ color, roughness: 0.35 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.35 }),
            new THREE.MeshStandardMaterial({ map: topTex }),
            new THREE.MeshStandardMaterial({ color: 0x0f172a }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.35 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.35 }),
          ]
        );
        block.position.set(leftX + c * step - half, h / 2, r * step - half);
        root.add(block);
      }
    }

    // Glowing 3x3 sliding window collar
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(3 * step + 0.06, 0.14, 3 * step + 0.06),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.35,
      })
    );
    collar.position.set(leftX + (wc + 1) * step - half, 0.12, (wr + 1) * step - half);
    root.add(collar);

    // RIGHT: 3x3 output matrix (Gx, Gy, |G|, or Edges)
    const rightX = 2.8;
    const oStep = 1.08;
    const mat =
      layer === 'Gx' ? res.gx : layer === 'Gy' ? res.gy : layer === 'Edges' ? res.edges : res.gRound;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const v = mat[r][c];
        const isActive = r === wr && c === wc;
        const isEdge = res.edges[r][c] === 1;
        const h =
          layer === 'Edges'
            ? v === 1
              ? 1.5
              : 0.25
            : Math.max(0.24, Math.abs(v) * 0.095 + 0.18);

        const color =
          layer === 'Edges'
            ? v === 1
              ? 0x10b981
              : 0x1e293b
            : layer === 'G'
            ? isEdge
              ? 0x10b981
              : 0x06b6d4
            : v >= 0
            ? 0x06b6d4
            : 0xf59e0b;

        const topTex = createTextTileTexture(
          String(v),
          isActive ? '#451a03' : '#0f172a',
          '#f8fafc',
          isActive ? '#fbbf24' : `#${color.toString(16).padStart(6, '0')}`,
          104
        );
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, h, 0.92),
          [
            new THREE.MeshStandardMaterial({ color, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ map: topTex }),
            new THREE.MeshStandardMaterial({ color: 0x0f172a }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.3 }),
            new THREE.MeshStandardMaterial({ color, roughness: 0.3 }),
          ]
        );
        bar.position.set(rightX + (c - 1) * oStep, h / 2, (r - 1) * oStep);
        root.add(bar);
      }
    }

    // Translucent threshold plane T cutting through |G|
    if (layer === 'G') {
      const tHeight = res.thresholdT * 0.095 + 0.18;
      const tPlane = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.04, 3.4),
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.28,
        })
      );
      tPlane.position.set(rightX, tHeight, 0);
      root.add(tPlane);
    }

    // Transfer beam
    const fromP = new THREE.Vector3(leftX + (wc + 1) * step - half, 0.9, (wr + 1) * step - half);
    const toP = new THREE.Vector3(rightX + (wc - 1) * oStep, 1.3, (wr - 1) * oStep);
    const mid = fromP.clone().lerp(toP, 0.5);
    mid.y += 1.5;
    root.add(createCurveTube(fromP, mid, toP, 0xfbbf24, 0.032, 0.78));
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'glcm');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'glcm') buildGLCM(params);
    else if (mode === 'lbp') buildLBP(params);
    else buildSobel(params);

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
