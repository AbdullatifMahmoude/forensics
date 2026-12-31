import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';

export const buildLec5Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(11));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let scannerBox: THREE.Mesh | null = null;

  const setDefaultCamera = (mode: string) => {
    if (mode === 'block') {
      camera.position.set(0.4, 4.5, 8.2);
      controls.target.set(0.2, 1.4, 0);
    } else {
      camera.position.set(0, 3.8, 7.6);
      controls.target.set(0, 1.6, 0);
    }
    controls.update();
  };

  const addBasePhoto = (offsetX = 0) => {
    const metal = createBrushedMetalPBR('#1f2633', '#3b475c', 41);
    const photo = createForensicPhotoPBR('original');
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(5.85, 3.55, 0.22),
      new THREE.MeshStandardMaterial({ map: metal.map, roughnessMap: metal.roughnessMap, metalness: 0.45, roughness: 0.5 })
    );
    slab.position.set(offsetX, 1.85, 0);
    root.add(slab);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(5.55, 3.25),
      new THREE.MeshStandardMaterial({ map: photo.map, roughness: 0.55 })
    );
    face.position.set(offsetX, 1.85, 0.12);
    root.add(face);
  };

  const buildBlock = (params: Record<string, unknown>) => {
    clearGroup(root);
    const rotated = Boolean(params.cmfRotated ?? false);

    addBasePhoto(-1.25);

    const dots = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }),
      48
    );
    const dummy = new THREE.Object3D();
    let di = 0;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 8; c++) {
        dummy.position.set(-3.6 + c * 0.68, 0.65 + r * 0.48, 0.14);
        dummy.updateMatrix();
        dots.setMatrixAt(di++, dummy.matrix);
      }
    }
    dots.instanceMatrix.needsUpdate = true;
    root.add(dots);

    const srcPos = new THREE.Vector3(-2.55, 1.75, 0.24);
    const dstPos = new THREE.Vector3(0.15, 1.75, 0.24);

    const mkPatch = (pos: THREE.Vector3, color: number, rotZ = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.12, 0.12), createCleanMaterial(color, { opacity: 0.52 }));
      m.position.copy(pos);
      m.rotation.z = rotZ;
      root.add(m);
    };

    mkPatch(srcPos, 0x10b981, 0);
    mkPatch(dstPos, rotated ? 0xf59e0b : 0xf43f5e, rotated ? 0.48 : 0);

    scannerBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.96, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
    );
    scannerBox.position.set(-2.55, 1.75, 0.26);
    root.add(scannerBox);

    const stackX = 3.25;
    const header = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.5),
      new THREE.MeshBasicMaterial({ map: createTextTileTexture(rotated ? 'MISS' : 'SORTED', rotated ? '#451a03' : '#083344', '#f8fafc', rotated ? '#f59e0b' : '#38bdf8', 60) })
    );
    header.position.set(stackX, 3.35, 0.2);
    root.add(header);

    [0.22, 0.38, 0.56, 0.57, 0.72, 0.85].forEach((v, i) => {
      const isPair = (i === 2 || i === 3) && !rotated;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.6 + v * 1.15, 0.24, 0.28),
        createCleanMaterial(isPair ? 0xf43f5e : 0x334155)
      );
      bar.position.set(stackX, 2.75 - i * 0.42, 0.1);
      root.add(bar);
    });

    if (!rotated) {
      root.add(createCurveTube(new THREE.Vector3(srcPos.x, srcPos.y + 0.62, 0.26), new THREE.Vector3(-1.2, 3.25, 0.9), new THREE.Vector3(dstPos.x, dstPos.y + 0.62, 0.26), 0xf43f5e, 0.036));
      root.add(createCurveTube(new THREE.Vector3(dstPos.x + 0.5, dstPos.y, 0.26), new THREE.Vector3(1.8, 2.4, 0.75), new THREE.Vector3(stackX - 0.7, 1.7, 0.2), 0x38bdf8, 0.026));
    }
  };

  const buildKeypoint = (params: Record<string, unknown>) => {
    clearGroup(root);
    scannerBox = null;
    const rotRad = THREE.MathUtils.degToRad(Number(params.kpRotation ?? 28));
    const scaleFactor = Number(params.kpScale ?? 1.0);

    addBasePhoto(0);

    const srcPts = [
      new THREE.Vector3(-1.65, 2.25, 0.22),
      new THREE.Vector3(-1.15, 2.55, 0.22),
      new THREE.Vector3(-1.35, 1.85, 0.22),
      new THREE.Vector3(-0.95, 1.55, 0.22),
      new THREE.Vector3(-1.75, 1.45, 0.22),
    ];

    const centerSrc = new THREE.Vector3(-1.35, 1.92, 0.22);
    const centerDst = new THREE.Vector3(1.45, 1.92, 0.22);

    const homPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55 * scaleFactor, 1.65 * scaleFactor),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.2, side: THREE.DoubleSide })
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
      if (activeMode === 'block' && scannerBox) {
        const t = (Math.sin(elapsed * 0.9) + 1) / 2;
        scannerBox.position.x = THREE.MathUtils.lerp(-3.4, 0.9, t);
        scannerBox.position.y = 1.75 + Math.sin(elapsed * 2.0) * 0.55;
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
