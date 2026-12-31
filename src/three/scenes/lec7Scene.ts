import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCheckerTexture,
  createClearcoatMaterial,
  createLine,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createWoodCratePBR } from '../pbrTextures';
import { createVolumetricBeam } from '../volumetricLight';
import {
  LEC7_ZIGZAG_MATRIX,
  LENA_DCT_F,
  LUMINANCE_Q_TABLE,
  ZIGZAG_ORDER,
  solveDoubleJPEG,
  solveJPEGQuant,
} from '../../math/forensicsMath';

export const buildLec7Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(16, { volumetricColor: 0xfde68a, includeCone: false }));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'vanishing') {
      camera.position.set(0.2, 6.2, 7.6);
      controls.target.set(0, 0.6, 0);
    } else if (mode === 'reflection') {
      camera.position.set(4.5, 3.2, 6.6);
      controls.target.set(0, 1.0, 0);
    } else if (mode === 'shadow') {
      camera.position.set(3.5, 4.8, 7.2);
      controls.target.set(0, 0.8, 0);
    } else if (mode === 'dct') {
      camera.position.set(5.4, 5.2, 6.2);
      controls.target.set(0, 0.6, 0);
    } else {
      camera.position.set(0, 4.4, 9.2);
      controls.target.set(0, 1.1, 0);
    }
    controls.update();
  };

  const setCameraView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, activeMode === 'double-jpeg' ? 10.5 : 8.8, 0.01);
      controls.target.set(0, 0.4, 0);
      controls.update();
    } else {
      setDefaultCamera(activeMode);
    }
  };

  const buildVanishing = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.vpTampered ?? false);
    const checker = createCheckerTexture('#1e293b', '#0f172a', 8);
    const wood = createWoodCratePBR();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshPhysicalMaterial({ map: checker, roughness: 0.35, clearcoat: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    root.add(floor);

    const crateMat = new THREE.MeshStandardMaterial({
      map: wood.map,
      roughnessMap: wood.roughnessMap,
      bumpMap: wood.bumpMap,
      bumpScale: 0.03,
      roughness: 0.72,
    });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
    c1.position.set(-1.3, 0.49, 0.7);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
    c2.position.set(1.2, 0.49, -0.5);
    root.add(c1, c2);

    const vp1 = new THREE.Vector3(-3.6, 0.09, -2.5);
    const vp2 = new THREE.Vector3(3.6, 0.09, -2.5);
    const vp3 = new THREE.Vector3(tampered ? 1.8 : 0.0, 0.09, 3.6);

    root.add(createLine(vp1, vp2, 0xfbbf24));
    root.add(createLine(vp2, vp3, 0xfbbf24));
    root.add(createLine(vp3, vp1, 0xfbbf24));

    const foot1 = new THREE.Vector3(vp3.x, 0.09, vp1.z);
    const ortho = new THREE.Vector3(vp3.x, 0.16, tampered ? -0.95 : -0.15);
    root.add(createLine(vp3, foot1, tampered ? 0xf43f5e : 0x38bdf8, true));
    root.add(createLine(vp1, ortho, tampered ? 0xf43f5e : 0x38bdf8, true));
    root.add(createLine(vp2, ortho, tampered ? 0xf43f5e : 0x38bdf8, true));

    const trueCenter = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 32),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    trueCenter.rotation.x = -Math.PI / 2;
    trueCenter.position.set(0, 0.07, -0.15);
    root.add(trueCenter);

    // HDR blooming Orthocenter dot (Principal Point)
    const orthoDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 24),
      new THREE.MeshStandardMaterial({
        color: tampered ? 0xf43f5e : 0xfbbf24,
        emissive: tampered ? 0xf43f5e : 0xfbbf24,
        emissiveIntensity: 2.2,
      })
    );
    orthoDot.position.copy(ortho);
    root.add(orthoDot);
  };

  const buildReflection = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.refTampered ?? false);
    const wood = createWoodCratePBR();
    const metal = createBrushedMetalPBR('#2a3242', '#526078', 71);

    // REAL-TIME Planar Reflector Mirror framed in brushed anodized aluminum!
    const mirrorPlane = new Reflector(new THREE.PlaneGeometry(5.6, 2.7), {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0xbdd7f5,
    });
    mirrorPlane.position.set(0, 1.4, -0.18);
    root.add(mirrorPlane);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 2.98, 0.16),
      new THREE.MeshStandardMaterial({
        map: metal.map,
        roughnessMap: metal.roughnessMap,
        bumpMap: metal.bumpMap,
        bumpScale: 0.02,
        metalness: 0.85,
        roughness: 0.28,
      })
    );
    frame.position.set(0, 1.4, -0.28);
    root.add(frame);

    const crateMat = new THREE.MeshStandardMaterial({
      map: wood.map,
      roughnessMap: wood.roughnessMap,
      bumpMap: wood.bumpMap,
      bumpScale: 0.03,
      roughness: 0.72,
    });

    const real1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    real1.position.set(-1.35, 0.46, 1.45);
    const real2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    real2.position.set(1.25, 0.46, 1.45);
    root.add(real1, real2);

    // Tampered virtual ghost crate demonstrating misaligned reflection cue
    if (tampered) {
      const ghost = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.9, 0.9),
        new THREE.MeshStandardMaterial({
          map: wood.map,
          color: 0xfda4af,
          transparent: true,
          opacity: 0.7,
        })
      );
      ghost.position.set(2.25, 0.46, 0.45);
      root.add(ghost);
    }

    const converge = new THREE.Vector3(0, 2.7, -4.4);
    root.add(createLine(new THREE.Vector3(-1.35, 0.92, 1.45), converge, 0xfbbf24));
    root.add(
      createLine(
        new THREE.Vector3(1.25, 0.92, 1.45),
        tampered ? new THREE.Vector3(2.9, 2.6, -4.4) : converge,
        tampered ? 0xf43f5e : 0xfbbf24
      )
    );

    const vpDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 2.2 })
    );
    vpDot.position.copy(converge);
    root.add(vpDot);
  };

  const buildShadow = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.shadowTampered ?? false);
    const sunAz = THREE.MathUtils.degToRad(Number(params.sunAzimuth ?? 35));
    const sunPos = new THREE.Vector3(Math.sin(sunAz) * 4.4, 3.65, Math.cos(sunAz) * 3.2 - 1.5);
    const metal = createBrushedMetalPBR('#273142', '#4c5b75', 83);

    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 28, 28),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfde047, emissiveIntensity: 2.5 })
    );
    sunOrb.position.copy(sunPos);
    root.add(sunOrb);

    // Volumetric sunlight beam flooding across pillars
    root.add(createVolumetricBeam(sunPos, new THREE.Vector3(0, 0.1, 0.6), 0.35, 3.2, 0xfef08a, 0.13));

    const addPillar = (x: number, z: number, height: number, isFake: boolean) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, height, 24),
        new THREE.MeshStandardMaterial({
          map: metal.map,
          roughnessMap: metal.roughnessMap,
          bumpMap: metal.bumpMap,
          bumpScale: 0.015,
          color: isFake ? 0xf43f5e : 0xcbd5e1,
          metalness: 0.65,
          roughness: 0.3,
        })
      );
      p.position.set(x, height / 2, z);
      root.add(p);

      const dir = isFake
        ? new THREE.Vector3(0.95, 0, -0.4).normalize()
        : new THREE.Vector3(x - sunPos.x, 0, z - sunPos.z).normalize();
      const shadowLen = height * 1.15;
      const tip = new THREE.Vector3(x + dir.x * shadowLen, 0.04, z + dir.z * shadowLen);

      const shadow = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.02, shadowLen),
        new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.8 })
      );
      shadow.position.set(x + dir.x * (shadowLen / 2), 0.02, z + dir.z * (shadowLen / 2));
      shadow.rotation.y = Math.atan2(dir.x, dir.z);
      root.add(shadow);

      root.add(createLine(tip, new THREE.Vector3(x, height, z), isFake ? 0xf43f5e : 0xfbbf24));
      if (!isFake) {
        root.add(createLine(new THREE.Vector3(x, height, z), sunPos, 0xfbbf24, true, 0.72));
      } else {
        const fakeEnd = new THREE.Vector3(x - dir.x * 3.8, height + 1.8, z - dir.z * 3.8);
        root.add(createLine(new THREE.Vector3(x, height, z), fakeEnd, 0xf43f5e, true, 0.92));
      }
    };

    addPillar(-1.6, 0.5, 1.4, false);
    addPillar(0.2, 1.1, 1.1, false);
    addPillar(1.8, 0.2, 1.3, tampered);
  };

  const buildDCT = (params: Record<string, unknown>) => {
    clearGroup(root);
    const scale = Number(params.qScale ?? 1.0);
    const zzStep = Number(params.zzStep ?? 24);
    const showZigZag = Boolean(params.dctShowZigZag ?? true);

    const quantRes = solveJPEGQuant(LENA_DCT_F, LUMINANCE_Q_TABLE, scale);
    const mat = showZigZag ? LEC7_ZIGZAG_MATRIX : quantRes.fHat;

    const step = 0.62;
    const half = 3.5 * step;
    const topPositions: THREE.Vector3[] = [];

    // Single procedural InstancedMesh for ALL 64 (8×8) clearcoat DCT bars!
    const barGeo = new THREE.BoxGeometry(0.5, 1, 0.5);
    const barMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const inst = new THREE.InstancedMesh(barGeo, barMat, 64);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    // Index mapping back from instanceId to Zig-Zag step order
    const zzStepLookup = new Map<number, number>();
    ZIGZAG_ORDER.forEach(([rr, cc], idx) => zzStepLookup.set(rr * 8 + cc, idx));

    let id = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const val = mat[r][c];
        const isDC = r === 0 && c === 0;
        const zoneColor = isDC ? 0x10b981 : r + c <= 4 ? 0xf59e0b : r + c <= 8 ? 0x38bdf8 : 0xf43f5e;
        const h = showZigZag
          ? Math.max(0.08, Math.abs(val) * (isDC ? 0.032 : 0.22) + 0.08)
          : Math.max(0.06, Math.abs(val) * 0.19 + 0.06);

        const x = c * step - half;
        const z = r * step - half;
        dummy.position.set(x, h / 2, z);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(id, dummy.matrix);

        col.setHex(val === 0 ? 0x1e293b : zoneColor);
        inst.setColorAt(id, col);

        topPositions[r * 8 + c] = new THREE.Vector3(x, h + 0.12, z);
        id++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    // Entire 64-bar DCT matrix is clickable — hit.instanceId selects that cell!
    inst.userData.pick = { kind: 'dct-cell' };
    root.add(inst);

    if (showZigZag) {
      const limit = Math.max(1, Math.min(63, zzStep));
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= limit; i++) {
        const [r, c] = ZIGZAG_ORDER[i];
        pts.push(topPositions[r * 8 + c]);
      }
      if (pts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, Math.max(8, pts.length * 3), 0.04, 8, false),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 1.75,
          })
        );
        root.add(tube);
      }
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 2.3 })
      );
      head.position.copy(pts[pts.length - 1]);
      root.add(head);
    }
  };

  const buildDoubleJPEG = (params: Record<string, unknown>) => {
    clearGroup(root);
    const stepB = Number(params.stepB ?? 3);
    const stepA = Number(params.stepA ?? 2);
    const res = solveDoubleJPEG(stepB, stepA);

    const start = Math.max(0, Math.floor(res.maxBin * 0.16));
    const end = Math.min(res.maxBin - 1, Math.ceil(res.maxBin * 0.84));
    const count = Math.max(1, end - start + 1);
    const maxVal = Math.max(1, ...res.singleAHist, ...res.doubleHist);
    const span = 8.4;
    const stepX = span / count;
    const barW = Math.max(0.06, stepX * 0.72);

    // Two procedural InstancedMesh arrays for crisp 60fps histogram rendering!
    const geo = new THREE.BoxGeometry(barW, 1, 0.55);
    const singleInst = new THREE.InstancedMesh(
      geo,
      createClearcoatMaterial(0x38bdf8, { opacity: 0.65, roughness: 0.2 }),
      count
    );
    const doubleInst = new THREE.InstancedMesh(
      geo,
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.18, clearcoat: 1.0 }),
      count
    );
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

    for (let k = start; k <= end; k++) {
      const i = k - start;
      const x = -span / 2 + i * stepX + stepX / 2;

      const sH = Math.max(0.04, (res.singleAHist[k] / maxVal) * 2.8);
      dummy.position.set(x, sH / 2, -0.85);
      dummy.scale.set(1, sH, 1);
      dummy.updateMatrix();
      singleInst.setMatrixAt(i, dummy.matrix);

      const dVal = res.doubleHist[k];
      const isEmptyGap = dVal === 0 && res.singleAHist[k] > 10;
      const dH = isEmptyGap ? 0.05 : Math.max(0.04, (dVal / maxVal) * 2.8);
      dummy.position.set(x, dH / 2, 0.75);
      dummy.scale.set(1, dH, 1);
      dummy.updateMatrix();
      doubleInst.setMatrixAt(i, dummy.matrix);

      col.setHex(
        isEmptyGap
          ? 0xf43f5e
          : res.artifactType === 'double-peaks' && k % 2 === 0
          ? 0xf59e0b
          : 0x10b981
      );
      doubleInst.setColorAt(i, col);
    }
    singleInst.instanceMatrix.needsUpdate = true;
    doubleInst.instanceMatrix.needsUpdate = true;
    if (doubleInst.instanceColor) doubleInst.instanceColor.needsUpdate = true;
    root.add(singleInst, doubleInst);

    const sLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.5),
      new THREE.MeshBasicMaterial({ map: createTextTileTexture(`Single (${stepA})`, '#083344', '#f8fafc', '#38bdf8', 44) })
    );
    sLabel.position.set(-4.1, 0.45, -1.6);
    root.add(sLabel);

    const dLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.5),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(
          `Double (${stepB}→${stepA})`,
          res.artifactType === 'empty-bins' ? '#4c0519' : res.artifactType === 'double-peaks' ? '#451a03' : '#064e3b',
          '#f8fafc',
          res.artifactType === 'empty-bins' ? '#f43f5e' : res.artifactType === 'double-peaks' ? '#f59e0b' : '#10b981',
          40
        ),
      })
    );
    dLabel.position.set(-4.0, 0.45, 1.55);
    root.add(dLabel);
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'vanishing');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'vanishing') buildVanishing(params);
    else if (mode === 'reflection') buildReflection(params);
    else if (mode === 'shadow') buildShadow(params);
    else if (mode === 'dct') buildDCT(params);
    else buildDoubleJPEG(params);

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    resetCamera: () => setDefaultCamera(activeMode),
    setCameraView,
  };
};
