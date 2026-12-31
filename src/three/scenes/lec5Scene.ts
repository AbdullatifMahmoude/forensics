import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCurveTube,
  createSamplePhotoTexture,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';

export const buildLec5Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let scannerBox: THREE.Mesh | null = null;
  let matchArcs: THREE.Mesh[] = [];

  const setDefaultCamera = (mode: string) => {
    if (mode === 'block') {
      camera.position.set(0.4, 4.6, 8.2);
      controls.target.set(0.2, 1.4, 0);
    } else {
      camera.position.set(0, 3.8, 7.6);
      controls.target.set(0, 1.6, 0);
    }
    controls.update();
  };

  const addBasePhoto = (offsetX = 0) => {
    const tex = createSamplePhotoTexture('original');
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 3.5, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 })
    );
    slab.position.set(offsetX, 1.85, 0);
    root.add(slab);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(5.55, 3.25),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })
    );
    face.position.set(offsetX, 1.85, 0.11);
    root.add(face);
  };

  const buildBlock = (params: Record<string, unknown>) => {
    clearGroup(root);
    matchArcs = [];
    const rotated = Boolean(params.cmfRotated ?? false);

    addBasePhoto(-1.25);

    // Source region & cloned region on same image
    const srcPos = new THREE.Vector3(-2.55, 1.75, 0.22);
    const dstPos = new THREE.Vector3(0.15, 1.75, 0.22);

    const mkPatch = (pos: THREE.Vector3, color: number, rotZ = 0) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 1.12, 0.12),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.62,
        })
      );
      m.position.copy(pos);
      m.rotation.z = rotZ;
      root.add(m);
    };

    mkPatch(srcPos, 0x10b981, 0);
    mkPatch(dstPos, rotated ? 0xf59e0b : 0xf43f5e, rotated ? 0.48 : 0);

    // Sliding overlapping block scanner frame
    scannerBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.96, 0.2),
      new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        wireframe: true,
      })
    );
    scannerBox.position.set(-2.55, 1.75, 0.28);
    root.add(scannerBox);

    // Right side: Lexicographically sorted 3D feature vector stack
    const stackX = 3.25;
    const header = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.48),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(
          rotated ? 'MISS' : 'SORTED',
          rotated ? '#451a03' : '#083344',
          '#f8fafc',
          rotated ? '#f59e0b' : '#06b6d4',
          62
        ),
      })
    );
    header.position.set(stackX, 3.35, 0.2);
    root.add(header);

    const rowValues = [0.22, 0.38, 0.56, 0.57, 0.72, 0.85];
    rowValues.forEach((v, i) => {
      const isPair = (i === 2 || i === 3) && !rotated;
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.6 + v * 1.15, 0.24, 0.28),
        new THREE.MeshStandardMaterial({
          color: isPair ? 0xf43f5e : 0x334155,
          emissive: isPair ? 0xf43f5e : 0x000000,
          emissiveIntensity: isPair ? 0.55 : 0,
        })
      );
      bar.position.set(stackX, 2.75 - i * 0.42, 0.1);
      root.add(bar);
    });

    // Connection arcs if detected (non-rotated)
    if (!rotated) {
      const arc = createCurveTube(
        new THREE.Vector3(srcPos.x, srcPos.y + 0.62, 0.28),
        new THREE.Vector3(-1.2, 3.25, 0.9),
        new THREE.Vector3(dstPos.x, dstPos.y + 0.62, 0.28),
        0xf43f5e,
        0.04
      );
      root.add(arc);
      matchArcs.push(arc);

      const vecArc = createCurveTube(
        new THREE.Vector3(dstPos.x + 0.5, dstPos.y, 0.26),
        new THREE.Vector3(1.8, 2.4, 0.75),
        new THREE.Vector3(stackX - 0.7, 1.7, 0.2),
        0x06b6d4,
        0.028
      );
      root.add(vecArc);
    }
  };

  const buildKeypoint = (params: Record<string, unknown>) => {
    clearGroup(root);
    scannerBox = null;
    matchArcs = [];
    const rotDeg = Number(params.kpRotation ?? 28);
    const scaleFactor = Number(params.kpScale ?? 1.0);
    const rotRad = THREE.MathUtils.degToRad(rotDeg);

    addBasePhoto(0);

    // 5 local keypoints on original object (left)
    const srcPts = [
      new THREE.Vector3(-1.65, 2.25, 0.22),
      new THREE.Vector3(-1.15, 2.55, 0.22),
      new THREE.Vector3(-1.35, 1.85, 0.22),
      new THREE.Vector3(-0.95, 1.55, 0.22),
      new THREE.Vector3(-1.75, 1.45, 0.22),
    ];

    const centerSrc = new THREE.Vector3(-1.35, 1.92, 0.22);
    const centerDst = new THREE.Vector3(1.45, 1.92, 0.22);

    // Translucent Homography transformation plane over target region
    const homPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55 * scaleFactor, 1.65 * scaleFactor),
      new THREE.MeshPhysicalMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    homPlane.position.copy(centerDst);
    homPlane.rotation.z = rotRad;
    root.add(homPlane);

    const sphereGeo = new THREE.SphereGeometry(0.11, 20, 20);
    const srcMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
    });
    const dstMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
    });

    srcPts.forEach((p, idx) => {
      const sDot = new THREE.Mesh(sphereGeo, srcMat);
      sDot.position.copy(p);
      root.add(sDot);

      // Apply 2D rotation + scaling around object center
      const rel = p.clone().sub(centerSrc);
      const rx = (rel.x * Math.cos(rotRad) - rel.y * Math.sin(rotRad)) * scaleFactor;
      const ry = (rel.x * Math.sin(rotRad) + rel.y * Math.cos(rotRad)) * scaleFactor;
      const dPos = new THREE.Vector3(centerDst.x + rx, centerDst.y + ry, 0.22);

      const dDot = new THREE.Mesh(sphereGeo, dstMat);
      dDot.position.copy(dPos);
      root.add(dDot);

      const mid = p.clone().lerp(dPos, 0.5);
      mid.z += 0.95 + idx * 0.14;
      mid.y += 0.55;
      const arc = createCurveTube(p, mid, dPos, 0x06b6d4, 0.024, 0.88);
      root.add(arc);
      matchArcs.push(arc);
    });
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
        scannerBox.position.y = 1.75 + Math.sin(elapsed * 2.1) * 0.6;
      }
      if (activeMode === 'keypoint') {
        matchArcs.forEach((a, i) => {
          ((a.material as THREE.MeshStandardMaterial).emissiveIntensity) =
            0.35 + Math.sin(elapsed * 3.0 + i * 0.6) * 0.25;
        });
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
