import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createLine,
  createSamplePhotoTexture,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { DEFAULT_SIFT_CUBE, solveSIFTExtrema } from '../../math/forensicsMath';

export const buildLec6Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(14));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'pyramid') {
      camera.position.set(5.8, 5.2, 8.2);
      controls.target.set(0, 2.0, 0);
    } else if (mode === 'extrema26') {
      camera.position.set(4.2, 3.6, 5.2);
      controls.target.set(0, 1.5, 0);
    } else if (mode === 'descriptor128') {
      camera.position.set(0.2, 5.4, 6.2);
      controls.target.set(0, 0.5, 0);
    } else {
      camera.position.set(0, 3.6, 7.6);
      controls.target.set(0, 1.5, 0);
    }
    controls.update();
  };

  const buildPyramid = (params: Record<string, unknown>) => {
    clearGroup(root);
    const explode = Number(params.explode ?? 0.55);
    const origTex = createSamplePhotoTexture('original');
    const blurTex = createSamplePhotoTexture('blurred');

    // 4 Octaves stacked vertically, 5 Gaussian scales per octave on left + 4 DoG plates on right
    const octaveScales = [2.6, 1.9, 1.35, 0.95];
    let yBase = 0.45;

    octaveScales.forEach((sz, oct) => {
      const gap = 0.14 + explode * 0.24;
      for (let s = 0; s < 5; s++) {
        const y = yBase + s * gap;
        const plane = new THREE.Mesh(
          new THREE.BoxGeometry(sz, 0.04, sz * 0.65),
          new THREE.MeshStandardMaterial({
            map: s >= 2 ? blurTex : origTex,
            roughness: 0.4,
            metalness: 0.1,
            transparent: true,
            opacity: 0.92 - s * 0.08,
          })
        );
        plane.position.set(-1.95, y, 0);
        root.add(plane);
      }

      // 4 Difference-of-Gaussian (DoG) glowing plates
      for (let d = 0; d < 4; d++) {
        const y = yBase + (d + 0.5) * gap;
        const dogColor = oct === 1 && d === 1 ? 0xf59e0b : 0x06b6d4;
        const dog = new THREE.Mesh(
          new THREE.BoxGeometry(sz, 0.035, sz * 0.65),
          new THREE.MeshPhysicalMaterial({
            color: dogColor,
            emissive: dogColor,
            emissiveIntensity: oct === 1 && d === 1 ? 0.55 : 0.18,
            transparent: true,
            opacity: 0.52,
            roughness: 0.15,
          })
        );
        dog.position.set(1.95, y, 0);
        root.add(dog);
      }

      yBase += 5 * gap + 0.42 + explode * 0.35;
    });

    // Octave transfer guide lines
    const baseTag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.55),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture('GAUSS', '#083344', '#f8fafc', '#06b6d4', 66, '5×4'),
      })
    );
    baseTag.position.set(-1.95, 0.3, 1.55);
    root.add(baseTag);

    const dogTag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.55),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture('DoG', '#451a03', '#f8fafc', '#f59e0b', 74, '4×4'),
      })
    );
    dogTag.position.set(1.95, 0.3, 1.55);
    root.add(dogTag);
  };

  const buildExtrema26 = (params: Record<string, unknown>) => {
    clearGroup(root);
    const cube = (params.siftCube as number[][][] | undefined) ?? DEFAULT_SIFT_CUBE;
    const res = solveSIFTExtrema(cube);

    const spacing = 1.15;
    const centerPos = new THREE.Vector3(0, 1.75, 0);

    for (let s = 0; s < 3; s++) {
      const y = 0.6 + s * spacing;
      // Subtle glass scale slice
      const slice = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.03, 3.2),
        new THREE.MeshBasicMaterial({
          color: s === 1 ? 0xf59e0b : 0x06b6d4,
          transparent: true,
          opacity: 0.14,
        })
      );
      slice.position.set(0, y, 0);
      root.add(slice);

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const val = cube[s][r][c];
          const isCenter = s === 1 && r === 1 && c === 1;
          const x = (c - 1) * spacing;
          const z = (r - 1) * spacing;

          const color = isCenter
            ? res.isExtrema
              ? 0x10b981
              : 0xf43f5e
            : val >= res.centerValue
            ? 0xf43f5e
            : 0x06b6d4;

          const bg = isCenter
            ? res.isExtrema
              ? '#064e3b'
              : '#4c0519'
            : val >= res.centerValue
            ? '#4c0519'
            : '#083344';

          const voxel = new THREE.Mesh(
            new THREE.BoxGeometry(isCenter ? 0.56 : 0.42, isCenter ? 0.56 : 0.42, isCenter ? 0.56 : 0.42),
            new THREE.MeshStandardMaterial({
              map: createTextTileTexture(String(val), bg, '#f8fafc', `#${color.toString(16).padStart(6, '0')}`, 112),
              emissive: isCenter ? color : 0x000000,
              emissiveIntensity: isCenter ? 0.45 : 0,
            })
          );
          voxel.position.set(x, y, z);
          root.add(voxel);

          if (!isCenter) {
            root.add(
              createLine(
                centerPos,
                new THREE.Vector3(x, y, z),
                val >= res.centerValue ? 0xf43f5e : 0x38bdf8,
                false,
                0.45
              )
            );
          }
        }
      }
    }
  };

  const buildDescriptor128 = (params: Record<string, unknown>) => {
    clearGroup(root);
    const activeBlock = Number(params.siftSubBlock ?? 5); // 0..15
    const spacing = 1.18;
    const offset = 1.5 * spacing;

    for (let br = 0; br < 4; br++) {
      for (let bc = 0; bc < 4; bc++) {
        const idx = br * 4 + bc;
        const isSel = idx === activeBlock;
        const cx = bc * spacing - offset;
        const cz = br * spacing - offset;

        // 4x4 sub-block pad
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.04, 0.14, 1.04),
          new THREE.MeshStandardMaterial({
            color: isSel ? 0x0891b2 : 0x1e293b,
            emissive: isSel ? 0x06b6d4 : 0x000000,
            emissiveIntensity: isSel ? 0.35 : 0,
            roughness: 0.4,
          })
        );
        pad.position.set(cx, 0.07, cz);
        root.add(pad);

        // 8-bin radial orientation spokes (45° each -> 16 * 8 = 128 dims!)
        for (let bin = 0; bin < 8; bin++) {
          const angle = (bin / 8) * Math.PI * 2;
          const seedMag = 0.22 + ((Math.sin(idx * 2.1 + bin * 1.7) + 1) / 2) * 0.65;
          const h = isSel ? seedMag * 1.55 : seedMag * 0.72;
          const sx = cx + Math.cos(angle) * 0.32;
          const sz = cz + Math.sin(angle) * 0.32;

          const spoke = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, h, 0.11),
            new THREE.MeshStandardMaterial({
              color: isSel ? (bin === 2 ? 0xf59e0b : 0x10b981) : 0x38bdf8,
              emissive: isSel ? 0x10b981 : 0x000000,
              emissiveIntensity: isSel ? 0.35 : 0,
            })
          );
          spoke.position.set(sx, 0.14 + h / 2, sz);
          root.add(spoke);
        }
      }
    }

    // Center red keypoint pin
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.2 })
    );
    pin.position.set(0, 0.32, 0);
    root.add(pin);
  };

  const buildAttacks = (params: Record<string, unknown>) => {
    clearGroup(root);
    const attack = String(params.cmfAttack ?? 'geometric');

    const origTex = createSamplePhotoTexture('original');
    const dstTex =
      attack === 'post'
        ? createSamplePhotoTexture('blurred')
        : attack === 'hybrid'
        ? createSamplePhotoTexture('noisy')
        : origTex;

    const src = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.1, 0.2),
      new THREE.MeshStandardMaterial({ map: origTex, roughness: 0.4 })
    );
    src.position.set(-1.9, 1.5, 0);
    root.add(src);

    const makeDst = (x: number, y: number, color: number, rotZ = 0, scale = 1, rotY = 0) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.75 * scale, 2.1 * scale, 0.2),
        new THREE.MeshStandardMaterial({
          map: dstTex,
          color,
          roughness: 0.4,
        })
      );
      m.position.set(x, y, attack === 'deform' ? 0.35 : 0);
      m.rotation.set(0, rotY, rotZ);
      root.add(m);
    };

    if (attack === 'basic') {
      makeDst(1.9, 1.5, 0xffffff, 0, 1, 0);
    } else if (attack === 'geometric') {
      makeDst(1.9, 1.5, 0xfef08a, 0.42, 0.86, 0);
    } else if (attack === 'post') {
      makeDst(1.9, 1.5, 0xbae6fd, 0, 1, 0);
    } else if (attack === 'deform') {
      makeDst(1.9, 1.5, 0xfecdd3, 0.12, 1.0, -0.52);
    } else if (attack === 'multi') {
      makeDst(1.1, 1.9, 0xa7f3d0, 0.18, 0.65, 0);
      makeDst(2.65, 1.1, 0xfde68a, -0.28, 0.65, 0);
    } else {
      makeDst(1.9, 1.5, 0xfda4af, -0.35, 0.82, -0.38);
    }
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
  };
};
