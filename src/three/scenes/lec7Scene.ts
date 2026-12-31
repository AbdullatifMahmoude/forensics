import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCheckerTexture,
  createCrateTexture,
  createLine,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import {
  LEC7_ZIGZAG_MATRIX,
  LENA_DCT_F,
  LUMINANCE_Q_TABLE,
  ZIGZAG_ORDER,
  solveDoubleJPEG,
  solveJPEGQuant,
} from '../../math/forensicsMath';

export const buildLec7Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(16));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'vanishing') {
      camera.position.set(0.2, 6.2, 7.6);
      controls.target.set(0, 0.6, 0);
    } else if (mode === 'reflection') {
      camera.position.set(4.8, 3.6, 6.8);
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

  const buildVanishing = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.vpTampered ?? false);
    const checker = createCheckerTexture('#1e293b', '#0f172a', 8);
    const crateTex = createCrateTexture();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshStandardMaterial({ map: checker, roughness: 0.7 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    root.add(floor);

    const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.65 });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
    c1.position.set(-1.3, 0.48, 0.7);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
    c2.position.set(1.2, 0.48, -0.5);
    root.add(c1, c2);

    // 3 Vanishing points forming triangle + perpendicular altitudes intersecting at Orthocenter
    const vp1 = new THREE.Vector3(-3.6, 0.08, -2.5);
    const vp2 = new THREE.Vector3(3.6, 0.08, -2.5);
    const vp3 = new THREE.Vector3(tampered ? 1.8 : 0.0, 0.08, 3.6);

    // Triangle edges (yellow)
    root.add(createLine(vp1, vp2, 0xfbbf24));
    root.add(createLine(vp2, vp3, 0xfbbf24));
    root.add(createLine(vp3, vp1, 0xfbbf24));

    // Altitudes (dashed cyan/rose)
    const foot1 = new THREE.Vector3(vp3.x, 0.08, vp1.z);
    const ortho = new THREE.Vector3(vp3.x, 0.14, tampered ? -0.95 : -0.15);
    root.add(createLine(vp3, foot1, tampered ? 0xf43f5e : 0x06b6d4, true));
    root.add(createLine(vp1, ortho, tampered ? 0xf43f5e : 0x06b6d4, true));
    root.add(createLine(vp2, ortho, tampered ? 0xf43f5e : 0x06b6d4, true));

    // True image center marker (emerald ring)
    const trueCenter = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 32),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    trueCenter.rotation.x = -Math.PI / 2;
    trueCenter.position.set(0, 0.06, -0.15);
    root.add(trueCenter);

    // Orthocenter dot (Camera Principal Point)
    const orthoDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 24),
      new THREE.MeshStandardMaterial({
        color: tampered ? 0xf43f5e : 0xfbbf24,
        emissive: tampered ? 0xf43f5e : 0xfbbf24,
        emissiveIntensity: 1.2,
      })
    );
    orthoDot.position.copy(ortho);
    root.add(orthoDot);
  };

  const buildReflection = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.refTampered ?? false);
    const crateTex = createCrateTexture();

    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 0.14),
      new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.35,
        metalness: 0.85,
        roughness: 0.04,
      })
    );
    mirror.position.set(0, 1.4, -0.2);
    root.add(mirror);

    const crateMat = new THREE.MeshStandardMaterial({ map: crateTex, roughness: 0.6 });
    const refMat = new THREE.MeshStandardMaterial({
      map: crateTex,
      transparent: true,
      opacity: 0.55,
      roughness: 0.6,
    });

    const real1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    real1.position.set(-1.35, 0.45, 1.4);
    const refl1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), refMat);
    refl1.position.set(-1.35, 0.45, -1.8);

    const real2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
    real2.position.set(1.25, 0.45, 1.4);
    const refl2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), refMat);
    refl2.position.set(tampered ? 2.15 : 1.25, 0.45, -1.8);

    root.add(real1, refl1, real2, refl2);

    // Parallel lines connecting object & reflection converge to common intersection point
    const converge = new THREE.Vector3(0, 2.6, -4.6);
    root.add(createLine(new THREE.Vector3(-1.35, 0.9, 1.4), converge, 0xfbbf24));
    root.add(
      createLine(
        new THREE.Vector3(1.25, 0.9, 1.4),
        tampered ? new THREE.Vector3(2.9, 2.6, -4.6) : converge,
        tampered ? 0xf43f5e : 0xfbbf24
      )
    );
    root.add(createLine(new THREE.Vector3(-1.35, 0.9, -1.8), converge, 0x06b6d4, true));
    root.add(createLine(refl2.position.clone().add(new THREE.Vector3(0, 0.45, 0)), converge, tampered ? 0xf43f5e : 0x06b6d4, true));

    const vpDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 1.4 })
    );
    vpDot.position.copy(converge);
    root.add(vpDot);
  };

  const buildShadow = (params: Record<string, unknown>) => {
    clearGroup(root);
    const tampered = Boolean(params.shadowTampered ?? false);
    const sunAz = THREE.MathUtils.degToRad(Number(params.sunAzimuth ?? 35));
    const sunPos = new THREE.Vector3(Math.sin(sunAz) * 4.4, 3.6, Math.cos(sunAz) * 3.2 - 1.5);

    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfde047, emissiveIntensity: 2 })
    );
    sunOrb.position.copy(sunPos);
    root.add(sunOrb);

    const addPillar = (x: number, z: number, height: number, isFake: boolean) => {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, height, 20),
        new THREE.MeshStandardMaterial({ color: isFake ? 0xf43f5e : 0x94a3b8, roughness: 0.4 })
      );
      p.position.set(x, height / 2, z);
      root.add(p);

      // Cast shadow ray tip on ground
      const dir = isFake
        ? new THREE.Vector3(0.95, 0, -0.4).normalize()
        : new THREE.Vector3(x - sunPos.x, 0, z - sunPos.z).normalize();
      const shadowLen = height * 1.15;
      const tip = new THREE.Vector3(x + dir.x * shadowLen, 0.04, z + dir.z * shadowLen);

      const shadow = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.03, shadowLen),
        new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.78 })
      );
      shadow.position.set(x + dir.x * (shadowLen / 2), 0.025, z + dir.z * (shadowLen / 2));
      shadow.rotation.y = Math.atan2(dir.x, dir.z);
      root.add(shadow);

      // Ray connecting shadow tip through pillar top back toward light source
      root.add(createLine(tip, new THREE.Vector3(x, height, z), isFake ? 0xf43f5e : 0xfbbf24));
      if (!isFake) {
        root.add(createLine(new THREE.Vector3(x, height, z), sunPos, 0xfbbf24, true, 0.7));
      } else {
        const fakeEnd = new THREE.Vector3(x - dir.x * 3.8, height + 1.8, z - dir.z * 3.8);
        root.add(createLine(new THREE.Vector3(x, height, z), fakeEnd, 0xf43f5e, true, 0.9));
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

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const val = mat[r][c];
        const isDC = r === 0 && c === 0;
        const zoneColor = isDC ? 0x10b981 : r + c <= 4 ? 0xf59e0b : r + c <= 8 ? 0x06b6d4 : 0xf43f5e;
        const h = showZigZag
          ? Math.max(0.08, Math.abs(val) * (isDC ? 0.032 : 0.22) + 0.08)
          : Math.max(0.06, Math.abs(val) * 0.19 + 0.06);

        const isZero = val === 0;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, h, 0.5),
          new THREE.MeshStandardMaterial({
            color: isZero ? 0x1e293b : zoneColor,
            emissive: isDC ? 0x10b981 : 0x000000,
            emissiveIntensity: isDC ? 0.45 : 0,
            transparent: isZero,
            opacity: isZero ? 0.45 : 1,
            roughness: 0.3,
          })
        );
        const x = c * step - half;
        const z = r * step - half;
        bar.position.set(x, h / 2, z);
        root.add(bar);
        topPositions[r * 8 + c] = new THREE.Vector3(x, h + 0.12, z);
      }
    }

    // Animated 3D Zig-Zag path ribbon connecting F(0,0) -> F(7,7)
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
            emissive: 0x06b6d4,
            emissiveIntensity: 0.85,
          })
        );
        root.add(tube);
      }
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 1.5 })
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

    // Show central informative window of bins
    const start = Math.max(0, Math.floor(res.maxBin * 0.16));
    const end = Math.min(res.maxBin - 1, Math.ceil(res.maxBin * 0.84));
    const count = Math.max(1, end - start + 1);
    const maxVal = Math.max(1, ...res.singleAHist, ...res.doubleHist);
    const span = 8.4;
    const stepX = span / count;
    const barW = Math.max(0.06, stepX * 0.72);

    for (let k = start; k <= end; k++) {
      const i = k - start;
      const x = -span / 2 + i * stepX + stepX / 2;

      // Back row: Single JPEG (cyan translucent)
      const sH = Math.max(0.04, (res.singleAHist[k] / maxVal) * 2.8);
      const sBar = new THREE.Mesh(
        new THREE.BoxGeometry(barW, sH, 0.55),
        new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          transparent: true,
          opacity: 0.65,
          roughness: 0.3,
        })
      );
      sBar.position.set(x, sH / 2, -0.85);
      root.add(sBar);

      // Front row: Double JPEG (emerald normal, crimson empty gap, amber periodic peak)
      const dVal = res.doubleHist[k];
      const isEmptyGap = dVal === 0 && res.singleAHist[k] > 10;
      const dH = isEmptyGap ? 0.05 : Math.max(0.04, (dVal / maxVal) * 2.8);
      const dColor = isEmptyGap
        ? 0xf43f5e
        : res.artifactType === 'double-peaks' && k % 2 === 0
        ? 0xf59e0b
        : 0x10b981;

      const dBar = new THREE.Mesh(
        new THREE.BoxGeometry(barW, dH, 0.55),
        new THREE.MeshStandardMaterial({
          color: dColor,
          emissive: isEmptyGap ? 0xf43f5e : 0x000000,
          emissiveIntensity: isEmptyGap ? 0.85 : 0,
          roughness: 0.25,
        })
      );
      dBar.position.set(x, dH / 2, 0.75);
      root.add(dBar);
    }

    // Small front/back row labels
    const sLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.5),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(`Single (${stepA})`, '#083344', '#f8fafc', '#06b6d4', 44),
      })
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
  };
};
