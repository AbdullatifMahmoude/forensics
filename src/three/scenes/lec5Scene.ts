import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createStudioFloor,
} from '../sceneUtils';
import { createForensicPhotoPBR } from '../pbrTextures';
import {
  createCrispLabelSprite,
  createForensicWorkstation,
  createMagnifyingLoupe,
  createStudioEasel,
} from '../forensicsModels';

export const buildLec5Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let scannerLoupe: THREE.Group | null = null;

  const setDefaultCamera = (mode: string) => {
    if (mode === 'block') {
      camera.position.set(0.4, 4.4, 8.8);
      controls.target.set(0.2, 1.5, 0);
    } else {
      camera.position.set(0, 3.8, 7.9);
      controls.target.set(0, 1.65, 0);
    }
    controls.update();
  };

  const buildBlock = (params: Record<string, unknown>) => {
    clearGroup(root);
    const rotated = Boolean(params.cmfRotated ?? false);
    const photo = createForensicPhotoPBR('original');

    // Real Studio Lightbox Easel
    const easel = createStudioEasel(photo.map, { width: 5.55, height: 3.25, centerY: 1.95 });
    easel.position.set(-1.3, 0, 0);
    root.add(easel);

    const dots = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }),
      48
    );
    const dummy = new THREE.Object3D();
    let di = 0;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 8; c++) {
        dummy.position.set(-3.65 + c * 0.68, 0.72 + r * 0.48, 0.14);
        dummy.updateMatrix();
        dots.setMatrixAt(di++, dummy.matrix);
      }
    }
    dots.instanceMatrix.needsUpdate = true;
    root.add(dots);

    const srcPos = new THREE.Vector3(-2.6, 1.85, 0.24);
    const dstPos = new THREE.Vector3(0.1, 1.85, 0.24);

    const mkPatch = (pos: THREE.Vector3, color: number, rotZ = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.12, 0.12), createCleanMaterial(color, { opacity: 0.52 }));
      m.position.copy(pos);
      m.rotation.z = rotZ;
      root.add(m);
    };

    mkPatch(srcPos, 0x10b981, 0);
    mkPatch(dstPos, rotated ? 0xf59e0b : 0xf43f5e, rotated ? 0.48 : 0);

    // Real moving Forensic Magnifying Loupe (replaces wireframe box!)
    scannerLoupe = createMagnifyingLoupe({ rimColor: 0x38bdf8, scale: 1.05 });
    scannerLoupe.position.set(-2.6, 1.85, 0.42);
    root.add(scannerLoupe);

    // Right: Forensic Workstation + Sorted Feature Stack
    const stackX = 3.35;
    const ws = createForensicWorkstation({ headline: rotated ? 'MISS' : 'MATCH', accent: rotated ? 0xf59e0b : 0x38bdf8, scale: 0.72 });
    ws.position.set(stackX, 0, 1.35);
    ws.rotation.y = -0.35;
    root.add(ws);

    const header = createCrispLabelSprite(
      rotated ? 'Rotation Breaks Match!' : 'Sorted Block Vectors',
      rotated ? 'Block-Based Weakness' : 'Lexicographic Pairs',
      { bg: rotated ? '#78350f' : '#083344', accent: rotated ? '#fbbf24' : '#38bdf8', width: 2.3 }
    );
    header.position.set(stackX, 3.35, 0.1);
    root.add(header);

    [0.22, 0.38, 0.56, 0.57, 0.72, 0.85].forEach((v, i) => {
      const isPair = (i === 2 || i === 3) && !rotated;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.6 + v * 1.15, 0.24, 0.28),
        createCleanMaterial(isPair ? 0xf43f5e : 0x334155)
      );
      bar.position.set(stackX, 2.75 - i * 0.4, 0);
      root.add(bar);
    });

    if (!rotated) {
      root.add(createCurveTube(new THREE.Vector3(srcPos.x, srcPos.y + 0.62, 0.26), new THREE.Vector3(-1.25, 3.35, 0.9), new THREE.Vector3(dstPos.x, dstPos.y + 0.62, 0.26), 0xf43f5e, 0.036));
      root.add(createCurveTube(new THREE.Vector3(dstPos.x + 0.5, dstPos.y, 0.26), new THREE.Vector3(1.85, 2.45, 0.75), new THREE.Vector3(stackX - 0.7, 1.75, 0.15), 0x38bdf8, 0.028));
    }
  };

  const buildKeypoint = (params: Record<string, unknown>) => {
    clearGroup(root);
    scannerLoupe = null;
    const rotRad = THREE.MathUtils.degToRad(Number(params.kpRotation ?? 28));
    const scaleFactor = Number(params.kpScale ?? 1.0);
    const photo = createForensicPhotoPBR('original');

    const easel = createStudioEasel(photo.map, { width: 5.55, height: 3.25, centerY: 1.95 });
    root.add(easel);

    const srcPts = [
      new THREE.Vector3(-1.65, 2.35, 0.22),
      new THREE.Vector3(-1.15, 2.65, 0.22),
      new THREE.Vector3(-1.35, 1.95, 0.22),
      new THREE.Vector3(-0.95, 1.65, 0.22),
      new THREE.Vector3(-1.75, 1.55, 0.22),
    ];

    const centerSrc = new THREE.Vector3(-1.35, 2.02, 0.22);
    const centerDst = new THREE.Vector3(1.45, 2.02, 0.22);

    const homPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55 * scaleFactor, 1.65 * scaleFactor),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    homPlane.position.copy(centerDst);
    homPlane.rotation.z = rotRad;
    root.add(homPlane);

    const kpInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 14, 14), createCleanMaterial(0xffffff), srcPts.length * 2);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    srcPts.forEach((p, idx) => {
      dummy.position.copy(p);
      dummy.updateMatrix();
      kpInst.setMatrixAt(idx, dummy.matrix);
      col.setHex(0x10b981);
      kpInst.setColorAt(idx, col);

      const rel = p.clone().sub(centerSrc);
      const rx = (rel.x * Math.cos(rotRad) - rel.y * Math.sin(rotRad)) * scaleFactor;
      const ry = (rel.x * Math.sin(rotRad) + rel.y * Math.cos(rotRad)) * scaleFactor;
      const dPos = new THREE.Vector3(centerDst.x + rx, centerDst.y + ry, 0.22);

      dummy.position.copy(dPos);
      dummy.updateMatrix();
      kpInst.setMatrixAt(srcPts.length + idx, dummy.matrix);
      col.setHex(0xfbbf24);
      kpInst.setColorAt(srcPts.length + idx, col);

      const mid = p.clone().lerp(dPos, 0.5);
      mid.z += 0.9 + idx * 0.14;
      mid.y += 0.55;
      root.add(createCurveTube(p, mid, dPos, 0x38bdf8, 0.024, 0.88));
    });
    kpInst.instanceMatrix.needsUpdate = true;
    if (kpInst.instanceColor) kpInst.instanceColor.needsUpdate = true;
    root.add(kpInst);

    const lbl = createCrispLabelSprite('Keypoint Matching (SIFT/ORB)', `Rot ${Number(params.kpRotation ?? 28)}° • Scale ${scaleFactor.toFixed(1)}×`, { accent: '#fbbf24', width: 2.75 });
    lbl.position.set(0, 3.85, 0.2);
    root.add(lbl);
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'block');
    const changed = mode !== activeMode;
    activeMode = mode;
    if (mode === 'block') buildBlock(params);
    else buildKeypoint(params);
    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (activeMode === 'block' && scannerLoupe) {
        const t = (Math.sin(elapsed * 0.9) + 1) / 2;
        scannerLoupe.position.x = THREE.MathUtils.lerp(-3.4, 0.85, t);
        scannerLoupe.position.y = 1.85 + Math.sin(elapsed * 2.0) * 0.52;
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
