import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createLine,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';
import { createCrispLabelSprite, createStudioEasel } from '../forensicsModels';
import { DEFAULT_SIFT_CUBE, solveSIFTExtrema } from '../../math/forensicsMath';

export const buildLec6Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'pyramid') {
      camera.position.set(5.8, 5.2, 8.6);
      controls.target.set(0, 2.0, 0);
    } else if (mode === 'extrema26') {
      camera.position.set(4.2, 3.6, 5.4);
      controls.target.set(0, 1.5, 0);
    } else if (mode === 'descriptor128') {
      camera.position.set(0.2, 5.4, 6.4);
      controls.target.set(0, 0.5, 0);
    } else {
      camera.position.set(0, 3.7, 8.4);
      controls.target.set(0, 1.65, 0);
    }
    controls.update();
  };

  const setCameraView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 8.2, 0.01);
      controls.target.set(0, 0.4, 0);
      controls.update();
    } else {
      setDefaultCamera(activeMode);
    }
  };

  const buildPyramid = (params: Record<string, unknown>) => {
    clearGroup(root);
    const explode = Number(params.explode ?? 0.55);
    const origTex = createForensicPhotoPBR('original').map;
    const blurTex = createForensicPhotoPBR('blurred').map;

    const octaveScales = [2.6, 1.9, 1.35, 0.95];
    let yBase = 0.45;

    octaveScales.forEach((sz, oct) => {
      const gap = 0.14 + explode * 0.24;
      for (let s = 0; s < 5; s++) {
        const plane = new THREE.Mesh(
          new THREE.BoxGeometry(sz, 0.04, sz * 0.65),
          createCleanMaterial(0xffffff, { map: s >= 2 ? blurTex : origTex, opacity: 0.92 - s * 0.08 })
        );
        plane.position.set(-1.95, yBase + s * gap, 0);
        root.add(plane);
      }

      for (let d = 0; d < 4; d++) {
        const isFocus = oct === 1 && d === 1;
        const dog = new THREE.Mesh(
          new THREE.BoxGeometry(sz, 0.036, sz * 0.65),
          createCleanMaterial(isFocus ? 0xf59e0b : 0x38bdf8, { opacity: isFocus ? 0.85 : 0.48 })
        );
        dog.position.set(1.95, yBase + (d + 0.5) * gap, 0);
        root.add(dog);
      }

      yBase += 5 * gap + 0.42 + explode * 0.35;
    });

    const baseTag = createCrispLabelSprite('Gaussian Pyramid', '5 Scales × 4 Octaves', { bg: '#083344', accent: '#38bdf8', width: 2.35 });
    baseTag.position.set(-1.95, 0.55, 1.75);
    const dogTag = createCrispLabelSprite('DoG Stack', '4 Levels × 4 Octaves', { bg: '#451a03', accent: '#f59e0b', width: 2.25 });
    dogTag.position.set(1.95, 0.55, 1.75);
    root.add(baseTag, dogTag);
  };

  const buildExtrema26 = (params: Record<string, unknown>) => {
    clearGroup(root);
    const cube = (params.siftCube as number[][][] | undefined) ?? DEFAULT_SIFT_CUBE;
    const res = solveSIFTExtrema(cube);
    const spacing = 1.15;
    const centerPos = new THREE.Vector3(0, 1.75, 0);

    for (let s = 0; s < 3; s++) {
      const y = 0.6 + s * spacing;
      const slice = new THREE.Mesh(
        new THREE.BoxGeometry(3.25, 0.025, 3.25),
        new THREE.MeshBasicMaterial({ color: s === 1 ? 0xf59e0b : 0x38bdf8, transparent: true, opacity: 0.14 })
      );
      slice.position.set(0, y, 0);
      root.add(slice);

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const val = cube[s][r][c];
          const isCenter = s === 1 && r === 1 && c === 1;
          const x = (c - 1) * spacing;
          const z = (r - 1) * spacing;
          const color = isCenter ? (res.isExtrema ? 0x10b981 : 0xf43f5e) : val >= res.centerValue ? 0xf43f5e : 0x38bdf8;
          const bg = isCenter ? (res.isExtrema ? '#064e3b' : '#4c0519') : val >= res.centerValue ? '#4c0519' : '#083344';

          const voxel = new THREE.Mesh(
            new THREE.BoxGeometry(isCenter ? 0.56 : 0.42, isCenter ? 0.56 : 0.42, isCenter ? 0.56 : 0.42),
            createCleanMaterial(0xffffff, {
              map: createTextTileTexture(String(val), bg, '#f8fafc', `#${color.toString(16).padStart(6, '0')}`, 110),
            })
          );
          voxel.position.set(x, y, z);
          root.add(voxel);

          if (!isCenter) {
            root.add(createLine(centerPos, new THREE.Vector3(x, y, z), val >= res.centerValue ? 0xf43f5e : 0x38bdf8, false, 0.45));
          }
        }
      }
    }

    const lbl = createCrispLabelSprite(
      res.isExtrema ? 'EXTREMA KEYPOINT ✓' : 'NOT EXTREMA',
      '26-Neighbor DoG Check',
      { bg: res.isExtrema ? '#064e3b' : '#7f1d1d', accent: res.isExtrema ? '#34d399' : '#f87171', width: 2.5 }
    );
    lbl.position.set(0, 3.85, 0);
    root.add(lbl);
  };

  const buildDescriptor128 = (params: Record<string, unknown>) => {
    clearGroup(root);
    const activeBlock = Number(params.siftSubBlock ?? 5);
    const metal = createBrushedMetalPBR('#1b2230', '#39465c', 55);
    const spacing = 1.18;
    const offset = 1.5 * spacing;

    const spokes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 1, 0.11), createCleanMaterial(0xffffff), 128);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let si = 0;

    for (let br = 0; br < 4; br++) {
      for (let bc = 0; bc < 4; bc++) {
        const idx = br * 4 + bc;
        const isSel = idx === activeBlock;
        const cx = bc * spacing - offset;
        const cz = br * spacing - offset;

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.04, 0.16, 1.04),
          new THREE.MeshStandardMaterial({
            map: metal.map,
            roughnessMap: metal.roughnessMap,
            color: isSel ? 0x38bdf8 : 0x94a3b8,
            metalness: 0.4,
            roughness: 0.5,
          })
        );
        pad.position.set(cx, 0.08, cz);
        pad.userData.pick = { kind: 'sift-subblock', index: idx };
        root.add(pad);

        for (let bin = 0; bin < 8; bin++) {
          const angle = (bin / 8) * Math.PI * 2;
          const seedMag = 0.24 + ((Math.sin(idx * 2.1 + bin * 1.7) + 1) / 2) * 0.65;
          const h = isSel ? seedMag * 1.65 : seedMag * 0.72;
          dummy.position.set(cx + Math.cos(angle) * 0.32, 0.16 + h / 2, cz + Math.sin(angle) * 0.32);
          dummy.scale.set(1, h, 1);
          dummy.updateMatrix();
          spokes.setMatrixAt(si, dummy.matrix);
          col.setHex(isSel ? (bin === 2 ? 0xf59e0b : 0x10b981) : 0x38bdf8);
          spokes.setColorAt(si, col);
          si++;
        }
      }
    }
    spokes.instanceMatrix.needsUpdate = true;
    if (spokes.instanceColor) spokes.instanceColor.needsUpdate = true;
    root.add(spokes);

    const lbl = createCrispLabelSprite('SIFT 128-D Descriptor', `4×4 Sub-Blocks × 8 Bins • Block #${activeBlock + 1}`, { accent: '#38bdf8', width: 2.85 });
    lbl.position.set(0, 2.1, -2.5);
    root.add(lbl);
  };

  const buildAttacks = (params: Record<string, unknown>) => {
    clearGroup(root);
    const attack = String(params.cmfAttack ?? 'geometric');
    const origPhoto = createForensicPhotoPBR('original');
    const dstPhoto =
      attack === 'post' ? createForensicPhotoPBR('blurred') : attack === 'hybrid' ? createForensicPhotoPBR('noisy') : origPhoto;

    // Real Studio Photo Easels
    const srcEasel = createStudioEasel(origPhoto.map, { width: 2.25, height: 1.85, borderColor: 0x10b981, centerY: 1.55 });
    srcEasel.position.set(-2.15, 0, 0);
    srcEasel.rotation.y = 0.2;
    root.add(srcEasel);
    const sLbl = createCrispLabelSprite('Original Region', 'Source Evidence', { bg: '#064e3b', accent: '#34d399', width: 2.0 });
    sLbl.position.set(-2.15, 3.05, 0);
    root.add(sLbl);

    const makeDst = (x: number, y: number, border: number, rotZ = 0, scale = 1, rotY = 0) => {
      const e = createStudioEasel(dstPhoto.map, { width: 2.25 * scale, height: 1.85 * scale, borderColor: border, centerY: y });
      e.position.set(x, 0, attack === 'deform' ? 0.35 : 0);
      e.rotation.set(0, rotY, rotZ);
      root.add(e);
    };

    if (attack === 'basic') makeDst(2.15, 1.55, 0x38bdf8, 0, 1, -0.2);
    else if (attack === 'geometric') makeDst(2.15, 1.55, 0xf59e0b, 0.28, 0.86, -0.15);
    else if (attack === 'post') makeDst(2.15, 1.55, 0x0ea5e9, 0, 1, -0.2);
    else if (attack === 'deform') makeDst(2.15, 1.55, 0xf43f5e, 0.08, 0.96, -0.52);
    else if (attack === 'multi') {
      makeDst(1.25, 1.75, 0x10b981, 0.14, 0.65, -0.1);
      makeDst(3.05, 1.25, 0xf59e0b, -0.2, 0.65, -0.2);
    } else makeDst(2.15, 1.55, 0xf43f5e, -0.25, 0.82, -0.38);

    const dLbl = createCrispLabelSprite(`Attack: ${attack.toUpperCase()}`, 'Copy-Move Variant', { bg: '#7f1d1d', accent: '#fbbf24', width: 2.25 });
    dLbl.position.set(2.15, 3.05, 0);
    root.add(dLbl);
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'pyramid');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'pyramid') buildPyramid(params);
    else if (mode === 'extrema26') buildExtrema26(params);
    else if (mode === 'descriptor128') buildDescriptor128(params);
    else buildAttacks(params);

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    resetCamera: () => setDefaultCamera(activeMode),
    setCameraView,
  };
};
