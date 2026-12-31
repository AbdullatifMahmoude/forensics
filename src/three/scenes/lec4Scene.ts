import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR } from '../pbrTextures';
import { createCrispLabelSprite, createMagnifyingLoupe } from '../forensicsModels';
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
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'glcm') {
      camera.position.set(0.3, 5.8, 8.8);
      controls.target.set(0.25, 0.7, 0);
    } else if (mode === 'lbp') {
      camera.position.set(0, 5.6, 7.0);
      controls.target.set(0, 0.65, 0);
    } else {
      camera.position.set(0.2, 5.8, 8.6);
      controls.target.set(0.2, 0.75, 0);
    }
    controls.update();
  };

  const setCameraView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      const tx = activeMode === 'lbp' ? 0 : 0.2;
      camera.position.set(tx, activeMode === 'lbp' ? 8.2 : 10.6, 0.01);
      controls.target.set(tx, 0.5, 0);
      controls.update();
    } else {
      setDefaultCamera(activeMode);
    }
  };

  const addBaseTray = (x: number, w: number, d: number) => {
    const metal = createBrushedMetalPBR('#1b2230', '#384459', Math.round(Math.abs(x) * 10 + 7));
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.14, d),
      new THREE.MeshStandardMaterial({ map: metal.map, roughnessMap: metal.roughnessMap, metalness: 0.35, roughness: 0.58 })
    );
    tray.position.set(x, 0.07, 0);
    root.add(tray);
  };

  const buildGLCM = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.glcmImage as number[][] | undefined) ?? DEFAULT_GLCM_IMAGE;
    const angle = (Number(params.glcmAngle ?? 135) as GLCMAngle) || 135;
    const activePairIdx = Number(params.glcmPairIdx ?? 0);
    const showNorm = Boolean(params.glcmShowNorm ?? false);

    const res = solveGLCM(img, angle, 3);
    const activePair = res.pairs[activePairIdx % Math.max(1, res.pairs.length)];

    const leftX = -2.6;
    const step = 0.78;
    const half = 2 * step;
    addBaseTray(leftX, 4.2, 4.2);

    const colors = ['#1e293b', '#0e7490', '#047857'];
    const barHex = [0x334155, 0x0ea5e9, 0x10b981];

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const isP1 = activePair && activePair.r1 === r && activePair.c1 === c;
        const isP2 = activePair && activePair.r2 === r && activePair.c2 === c;
        const h = 0.34 + val * 0.42;
        const border = isP1 ? '#f59e0b' : isP2 ? '#f43f5e' : '#475569';
        const sideMat = createCleanMaterial(isP1 ? 0xf59e0b : isP2 ? 0xf43f5e : barHex[val] ?? 0x334155);
        const topTex = createTextTileTexture(String(val), colors[val] || '#1e293b', '#f8fafc', border, 114);
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, h, 0.68),
          [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
        );
        cell.position.set(leftX + c * step - half, 0.14 + h / 2, r * step - half);
        root.add(cell);
      }
    }

    if (activePair) {
      const p1 = new THREE.Vector3(leftX + activePair.c1 * step - half, 0.68 + activePair.i * 0.42, activePair.r1 * step - half);
      const p2 = new THREE.Vector3(leftX + activePair.c2 * step - half, 0.68 + activePair.j * 0.42, activePair.r2 * step - half);
      const ctrl = p1.clone().lerp(p2, 0.5);
      ctrl.y += 1.0;
      root.add(createCurveTube(p1, ctrl, p2, 0xfbbf24, 0.04));
    }

    const rightX = 2.85;
    const gStep = 1.08;
    addBaseTray(rightX, 3.6, 3.6);

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const count = res.raw[i][j];
        const norm = res.normalized[i][j];
        const isTarget = activePair && activePair.i === i && activePair.j === j;
        const h = Math.max(0.2, count * 0.58);
        const label = showNorm ? norm.toFixed(2) : String(count);
        const topTex = createTextTileTexture(
          label,
          isTarget ? '#78350f' : count === 0 ? '#0f172a' : '#083344',
          '#f8fafc',
          isTarget ? '#fbbf24' : count > 0 ? '#38bdf8' : '#334155',
          showNorm ? 68 : 104
        );
        const sideMat = createCleanMaterial(isTarget ? 0xf59e0b : count > 0 ? 0x0ea5e9 : 0x1e293b);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, h, 0.92),
          [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
        );
        bar.position.set(rightX + (j - 1) * gStep, 0.14 + h / 2, (i - 1) * gStep);
        bar.userData.pick = { kind: 'glcm-cell', i, j };
        root.add(bar);
      }
    }

    if (activePair) {
      const srcMid = new THREE.Vector3(leftX + ((activePair.c1 + activePair.c2) / 2) * step - half, 1.25, ((activePair.r1 + activePair.r2) / 2) * step - half);
      const dstBar = new THREE.Vector3(rightX + (activePair.j - 1) * gStep, Math.max(0.2, res.raw[activePair.i][activePair.j] * 0.58) + 0.3, (activePair.i - 1) * gStep);
      const mid = srcMid.clone().lerp(dstBar, 0.5);
      mid.y += 1.55;
      root.add(createCurveTube(srcMid, mid, dstBar, 0x38bdf8, 0.03, 0.85));
    }

    const l1 = createCrispLabelSprite('Input 5×5 Image', `Angle θ = ${angle}°`, { accent: '#10b981', width: 2.1 });
    l1.position.set(leftX, 2.35, -2.15);
    const l2 = createCrispLabelSprite('GLCM Matrix 3×3', showNorm ? 'Normalized P(i,j)' : 'Pair Frequency', { accent: '#38bdf8', width: 2.15 });
    l2.position.set(rightX, 2.35, -1.9);
    root.add(l1, l2);
  };

  const buildLBP = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.lbpImage as number[][] | undefined) ?? DEFAULT_LBP_IMAGE;
    const cr = Number(params.lbpCenterR ?? 2);
    const cc = Number(params.lbpCenterC ?? 2);
    const res = solveLBP(img, cr, cc);

    const step = 0.96;
    const half = 2 * step;
    addBaseTray(0, 5.1, 5.1);

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const isCenter = r === res.centerR && c === res.centerC;
        const nb = res.neighbors.find((n) => n.r === r && n.c === c);
        const h = 0.25 + val * 0.16;

        let color = 0x1e293b, bg = '#0f172a', border = '#334155';
        let sub: string | undefined;

        if (isCenter) {
          color = 0xf59e0b; bg = '#451a03'; border = '#fbbf24'; sub = 'CTR';
        } else if (nb) {
          if (nb.bit === 1) {
            color = 0x10b981; bg = '#064e3b'; border = '#34d399'; sub = `1 (${nb.weight})`;
          } else {
            color = 0x334155; bg = '#1e293b'; border = '#64748b'; sub = '0';
          }
        }

        const sideMat = createCleanMaterial(color);
        const topTex = createTextTileTexture(String(val), bg, '#f8fafc', border, 96, sub);
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, h, 0.84),
          [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
        );
        block.position.set(c * step - half, 0.14 + h / 2, r * step - half);
        block.userData.pick = { kind: 'lbp-cell', r, c };
        root.add(block);
      }
    }

    const pts = res.neighbors.map((nb) => new THREE.Vector3(nb.c * step - half, 0.14 + 0.25 + nb.value * 0.16 + 0.16, nb.r * step - half));
    for (let i = 0; i < pts.length - 1; i++) {
      const mid = pts[i].clone().lerp(pts[i + 1], 0.5);
      mid.y += 0.2;
      root.add(createCurveTube(pts[i], mid, pts[i + 1], 0xfbbf24, 0.03));
    }

    const loupe = createMagnifyingLoupe({ rimColor: 0xfbbf24, scale: 0.72 });
    loupe.position.set(2.9, 1.45, -1.65);
    root.add(loupe);
    const lLbl = createCrispLabelSprite('LBP 3×3 Ring', `Decimal = ${res.decimal}`, { bg: '#451a03', accent: '#fbbf24', width: 2.25 });
    lLbl.position.set(0, 2.55, -2.55);
    root.add(lLbl);
  };

  const buildSobel = (params: Record<string, unknown>) => {
    clearGroup(root);
    const img = (params.sobelImage as number[][] | undefined) ?? DEFAULT_SOBEL_IMAGE;
    const winIdx = Number(params.sobelWinIdx ?? 0);
    const layer = String(params.sobelLayer ?? 'G');
    const res = solveSobel(img);
    const safeIdx = Math.max(0, Math.min(8, winIdx));
    const wr = Math.floor(safeIdx / 3);
    const wc = safeIdx % 3;

    const leftX = -2.65;
    const step = 0.78;
    const half = 2 * step;
    addBaseTray(leftX, 4.2, 4.2);

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const val = img[r][c];
        const inWin = r >= wr && r < wr + 3 && c >= wc && c < wc + 3;
        const h = 0.22 + val * 0.1;
        const sideMat = createCleanMaterial(inWin ? 0xf43f5e : 0x334155);
        const topTex = createTextTileTexture(String(val), inWin ? '#4c0519' : '#0f172a', '#f8fafc', inWin ? '#fb7185' : '#475569', 100);
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, h, 0.68),
          [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
        );
        block.position.set(leftX + c * step - half, 0.14 + h / 2, r * step - half);
        root.add(block);
      }
    }

    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(3 * step + 0.08, 0.14, 3 * step + 0.08),
      createCleanMaterial(0xf43f5e, { opacity: 0.28 })
    );
    collar.position.set(leftX + (wc + 1) * step - half, 0.25, (wr + 1) * step - half);
    root.add(collar);

    const rightX = 2.8;
    const oStep = 1.08;
    addBaseTray(rightX, 3.6, 3.6);
    const mat = layer === 'Gx' ? res.gx : layer === 'Gy' ? res.gy : layer === 'Edges' ? res.edges : res.gRound;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const v = mat[r][c];
        const isActive = r === wr && c === wc;
        const isEdge = res.edges[r][c] === 1;
        const h = layer === 'Edges' ? (v === 1 ? 1.55 : 0.26) : Math.max(0.24, Math.abs(v) * 0.095 + 0.18);
        const color =
          layer === 'Edges'
            ? v === 1 ? 0x10b981 : 0x1e293b
            : layer === 'G'
            ? isEdge ? 0x10b981 : 0x0ea5e9
            : v >= 0 ? 0x0ea5e9 : 0xf59e0b;

        const sideMat = createCleanMaterial(color);
        const topTex = createTextTileTexture(String(v), isActive ? '#451a03' : '#0f172a', '#f8fafc', isActive ? '#fbbf24' : `#${color.toString(16).padStart(6, '0')}`, 100);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, h, 0.92),
          [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
        );
        bar.position.set(rightX + (c - 1) * oStep, 0.14 + h / 2, (r - 1) * oStep);
        bar.userData.pick = { kind: 'sobel-win', index: r * 3 + c };
        root.add(bar);
      }
    }

    if (layer === 'G') {
      const tPlane = new THREE.Mesh(
        new THREE.BoxGeometry(3.48, 0.035, 3.48),
        createCleanMaterial(0xf59e0b, { opacity: 0.25 })
      );
      tPlane.position.set(rightX, 0.14 + res.thresholdT * 0.095 + 0.18, 0);
      root.add(tPlane);
    }

    const fromP = new THREE.Vector3(leftX + (wc + 1) * step - half, 1.05, (wr + 1) * step - half);
    const toP = new THREE.Vector3(rightX + (wc - 1) * oStep, 1.45, (wr - 1) * oStep);
    const mid = fromP.clone().lerp(toP, 0.5);
    mid.y += 1.45;
    root.add(createCurveTube(fromP, mid, toP, 0xfbbf24, 0.032, 0.88));

    const l1 = createCrispLabelSprite('Sobel 3×3 Window', `Center (${wr + 1},${wc + 1})`, { bg: '#4c0519', accent: '#fb7185', width: 2.2 });
    l1.position.set(leftX, 2.35, -2.15);
    const l2 = createCrispLabelSprite(`Output: ${layer}`, layer === 'G' ? `Threshold T = ${res.thresholdT.toFixed(1)}` : 'Edge Response', { accent: '#38bdf8', width: 2.15 });
    l2.position.set(rightX, 2.35, -1.9);
    root.add(l1, l2);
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
    setCameraView,
  };
};
