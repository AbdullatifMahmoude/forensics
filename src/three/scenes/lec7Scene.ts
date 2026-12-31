import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCheckerTexture,
  createCleanMaterial,
  createLine,
  createStudioFloor,
} from '../sceneUtils';
import { createBrushedMetalPBR, createWoodCratePBR } from '../pbrTextures';
import {
  createArchitecturalHouse,
  createCrispLabelSprite,
  createDslrCamera,
  createLampColumn,
  createSculptedVase,
  createStudioSoftbox,
} from '../forensicsModels';
import {
  LEC7_ZIGZAG_MATRIX,
  LENA_DCT_F,
  LUMINANCE_Q_TABLE,
  ZIGZAG_ORDER,
  solveDoubleJPEG,
  solveJPEGQuant,
} from '../../math/forensicsMath';

export const buildLec7Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'vanishing') {
      camera.position.set(0.2, 6.2, 8.2);
      controls.target.set(0, 0.7, 0);
    } else if (mode === 'reflection') {
      camera.position.set(4.6, 3.3, 6.9);
      controls.target.set(0, 1.0, 0);
    } else if (mode === 'shadow') {
      camera.position.set(3.8, 4.8, 7.6);
      controls.target.set(0, 0.8, 0);
    } else if (mode === 'dct') {
      camera.position.set(5.4, 5.2, 6.4);
      controls.target.set(0, 0.6, 0);
    } else {
      camera.position.set(0, 4.4, 9.6);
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
      new THREE.MeshStandardMaterial({ map: checker, roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    root.add(floor);

    // Real Architectural House + Wooden Crate + DSLR Camera on Tripod
    const house = createArchitecturalHouse({ scale: 1.0 });
    house.position.set(-1.35, 0.02, -0.35);
    root.add(house);

    const crateMat = new THREE.MeshStandardMaterial({ map: wood.map, roughnessMap: wood.roughnessMap, bumpMap: wood.bumpMap, bumpScale: 0.02, roughness: 0.75 });
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), crateMat);
    c2.position.set(1.25, 0.48, -0.45);
    root.add(c2);

    const cam = createDslrCamera({ withTripod: true, scale: 0.72 });
    cam.position.set(0, 0.02, 2.35);
    cam.rotation.y = Math.PI;
    root.add(cam);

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

    const trueCenter = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }));
    trueCenter.rotation.x = -Math.PI / 2;
    trueCenter.position.set(0, 0.07, -0.15);
    root.add(trueCenter);

    const orthoDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: tampered ? 0xf43f5e : 0xfbbf24 }));
    orthoDot.position.copy(ortho);
    root.add(orthoDot);

    const vp1L = createCrispLabelSprite('VP1', '', { accent: '#fbbf24', width: 1.1 });
    vp1L.position.set(-3.6, 0.72, -2.5);
    const vp2L = createCrispLabelSprite('VP2', '', { accent: '#fbbf24', width: 1.1 });
    vp2L.position.set(3.6, 0.72, -2.5);
    const oL = createCrispLabelSprite(
      tampered ? 'Principal Pt SHIFTED!' : 'Principal Point (OK)',
      'Orthocenter Check',
      { bg: tampered ? '#7f1d1d' : '#064e3b', accent: tampered ? '#f87171' : '#34d399', width: 2.3 }
    );
    oL.position.set(ortho.x, 2.25, ortho.z);
    root.add(vp1L, vp2L, oL);
  };

  const buildReflection = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.refTampered ?? false);
    const metal = createBrushedMetalPBR('#2a3242', '#526078', 71);

    // Real Framed Standing Studio Mirror
    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.7),
      createCleanMaterial(0x93c5fd, { opacity: 0.28, roughness: 0.22, metalness: 0.35 })
    );
    mirror.position.set(0, 1.4, -0.18);
    root.add(mirror);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 3.0, 0.12),
      new THREE.MeshStandardMaterial({ map: metal.map, roughnessMap: metal.roughnessMap, metalness: 0.48, roughness: 0.48 })
    );
    frame.position.set(0, 1.4, -0.25);
    root.add(frame);

    // Real Sculpted Vase & DSLR Camera in front + Reflections behind mirror
    const vaseReal = createSculptedVase({ color: 0xd97706, scale: 1.05 });
    vaseReal.position.set(-1.35, 0, 1.45);
    const vaseRefl = createSculptedVase({ color: 0xd97706, opacity: 0.5, scale: 1.05 });
    vaseRefl.position.set(-1.35, 0, -1.8);

    const camReal = createDslrCamera({ withTripod: false, scale: 0.95 });
    camReal.position.set(1.25, 0, 1.45);
    camReal.rotation.y = Math.PI;
    const camRefl = createDslrCamera({ withTripod: false, scale: 0.95 });
    camRefl.position.set(tampered ? 2.25 : 1.25, 0, -1.8);
    camRefl.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
        m.transparent = true;
        m.opacity = 0.5;
      }
    });
    root.add(vaseReal, vaseRefl, camReal, camRefl);

    const converge = new THREE.Vector3(0, 2.7, -4.4);
    root.add(createLine(new THREE.Vector3(-1.35, 1.05, 1.45), converge, 0xfbbf24));
    root.add(createLine(new THREE.Vector3(1.25, 0.72, 1.45), tampered ? new THREE.Vector3(2.9, 2.6, -4.4) : converge, tampered ? 0xf43f5e : 0xfbbf24));
    root.add(createLine(new THREE.Vector3(-1.35, 1.05, -1.8), converge, 0x38bdf8, true));
    root.add(createLine(camRefl.position.clone().add(new THREE.Vector3(0, 0.72, 0)), converge, tampered ? 0xf43f5e : 0x38bdf8, true));

    const vpDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    vpDot.position.copy(converge);
    root.add(vpDot);

    const mLbl = createCrispLabelSprite(
      tampered ? 'Reflection MISALIGNED!' : 'Mirror Reflection Converges ✓',
      'Vanishing Point Check',
      { bg: tampered ? '#7f1d1d' : '#064e3b', accent: tampered ? '#f87171' : '#34d399', width: 2.75 }
    );
    mLbl.position.set(0, 3.35, -0.2);
    root.add(mLbl);
  };

  const buildShadow = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.shadowTampered ?? false);
    const sunAz = THREE.MathUtils.degToRad(Number(params.sunAzimuth ?? 35));
    const sunPos = new THREE.Vector3(Math.sin(sunAz) * 4.4, 3.65, Math.cos(sunAz) * 3.2 - 1.5);

    // Sculpted Studio Sun/Lamp Softbox Fixture
    const sunFixture = createStudioSoftbox({ color: 0xfde047, scale: 1.05 });
    sunFixture.position.copy(sunPos);
    sunFixture.lookAt(0, 0, 0);
    root.add(sunFixture);
    const sLbl = createCrispLabelSprite('Light / Sun Source', '', { bg: '#422006', accent: '#facc15', width: 2.0 });
    sLbl.position.set(sunPos.x, sunPos.y + 0.65, sunPos.z);
    root.add(sLbl);

    const addColumn = (x: number, z: number, height: number, isFake: boolean) => {
      const col = createLampColumn({ height, isFake });
      col.position.set(x, 0, z);
      root.add(col);

      const dir = isFake ? new THREE.Vector3(0.95, 0, -0.4).normalize() : new THREE.Vector3(x - sunPos.x, 0, z - sunPos.z).normalize();
      const shadowLen = height * 1.15;
      const tip = new THREE.Vector3(x + dir.x * shadowLen, 0.04, z + dir.z * shadowLen);

      const shadow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, shadowLen), new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.78 }));
      shadow.position.set(x + dir.x * (shadowLen / 2), 0.02, z + dir.z * (shadowLen / 2));
      shadow.rotation.y = Math.atan2(dir.x, dir.z);
      root.add(shadow);

      root.add(createLine(tip, new THREE.Vector3(x, height, z), isFake ? 0xf43f5e : 0xfbbf24));
      if (!isFake) {
        root.add(createLine(new THREE.Vector3(x, height, z), sunPos, 0xfbbf24, true, 0.75));
      } else {
        root.add(createLine(new THREE.Vector3(x, height, z), new THREE.Vector3(x - dir.x * 3.8, height + 1.8, z - dir.z * 3.8), 0xf43f5e, true, 0.9));
        const fLbl = createCrispLabelSprite('Inconsistent Shadow!', 'Inserted Object Proof', { bg: '#7f1d1d', accent: '#f87171', width: 2.25 });
        fLbl.position.set(x, height + 0.85, z);
        root.add(fLbl);
      }
    };

    addColumn(-1.6, 0.5, 1.4, false);
    addColumn(0.2, 1.1, 1.1, false);
    addColumn(1.8, 0.2, 1.3, tampered);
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

    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5), createCleanMaterial(0xffffff), 64);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();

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
          new THREE.TubeGeometry(curve, Math.max(8, pts.length * 2), 0.038, 6, false),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        root.add(tube);
      }
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      head.position.copy(pts[pts.length - 1]);
      root.add(head);
    }

    const lbl = createCrispLabelSprite(
      showZigZag ? 'DCT 8×8 Zig-Zag Scan' : `Quantized DCT (Scale ${scale.toFixed(1)}×)`,
      'Green=DC • Red=High Freq',
      { accent: '#38bdf8', width: 2.7 }
    );
    lbl.position.set(0, 3.25, -2.2);
    root.add(lbl);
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

    const geo = new THREE.BoxGeometry(barW, 1, 0.55);
    const singleInst = new THREE.InstancedMesh(geo, createCleanMaterial(0x38bdf8, { opacity: 0.65 }), count);
    const doubleInst = new THREE.InstancedMesh(geo, createCleanMaterial(0xffffff), count);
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

      col.setHex(isEmptyGap ? 0xf43f5e : res.artifactType === 'double-peaks' && k % 2 === 0 ? 0xf59e0b : 0x10b981);
      doubleInst.setColorAt(i, col);
    }
    singleInst.instanceMatrix.needsUpdate = true;
    doubleInst.instanceMatrix.needsUpdate = true;
    if (doubleInst.instanceColor) doubleInst.instanceColor.needsUpdate = true;
    root.add(singleInst, doubleInst);

    const sLabel = createCrispLabelSprite(`Single JPEG (${stepA})`, 'Baseline Histogram', { bg: '#083344', accent: '#38bdf8', width: 2.35 });
    sLabel.position.set(-4.35, 1.35, -0.95);
    const dLabel = createCrispLabelSprite(
      `Double JPEG (${stepB}→${stepA})`,
      res.artifactType === 'empty-bins' ? 'Empty Bins Artifact!' : res.artifactType === 'double-peaks' ? 'Periodic Double Peaks!' : 'Same Step (Aligned)',
      {
        bg: res.artifactType === 'empty-bins' ? '#7f1d1d' : res.artifactType === 'double-peaks' ? '#78350f' : '#064e3b',
        accent: res.artifactType === 'empty-bins' ? '#f87171' : res.artifactType === 'double-peaks' ? '#fbbf24' : '#34d399',
        width: 2.55,
      }
    );
    dLabel.position.set(-4.35, 1.35, 0.85);
    root.add(sLabel, dLabel);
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
