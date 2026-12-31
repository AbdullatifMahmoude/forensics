import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import { clearGroup, createStudioFloor } from '../sceneUtils';
import { createIrisPBR, createSiliconWaferPBR } from '../pbrTextures';
import { createVolumetricBeam } from '../volumetricLight';

export const buildLec3Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12, { volumetricColor: 0xbae6fd, includeCone: false }));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let eyeLightOrb: THREE.Mesh | null = null;
  let eyeSpotlight: THREE.PointLight | null = null;
  let eyeBeam: THREE.Mesh | null = null;
  let bayerPulses: THREE.Mesh[] = [];

  const setDefaultCamera = (mode: string) => {
    if (mode === 'chromatic') {
      camera.position.set(5.2, 3.8, 6.2);
      controls.target.set(0, 1.35, 0);
    } else if (mode === 'bayer') {
      camera.position.set(4.6, 4.9, 5.4);
      controls.target.set(0, 0.9, 0);
    } else {
      camera.position.set(0.2, 2.25, 5.9);
      controls.target.set(0, 1.48, 0);
    }
    controls.update();
  };

  const buildChromatic = (params: Record<string, unknown>) => {
    clearGroup(root);
    bayerPulses = [];
    eyeLightOrb = null;
    eyeBeam = null;

    const thetaDeg = Number(params.theta ?? 26);
    const tamperBlock = Boolean(params.tamperBlock ?? false);
    const theta = THREE.MathUtils.degToRad(thetaDeg);

    // High-detail PBR Silicon Wafer CMOS Sensor
    const wafer = createSiliconWaferPBR();
    const sensor = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.18, 5.8),
      new THREE.MeshStandardMaterial({
        map: wafer.map,
        roughnessMap: wafer.roughnessMap,
        bumpMap: wafer.bumpMap,
        bumpScale: 0.025,
        metalness: 0.65,
        roughness: 0.3,
      })
    );
    sensor.position.set(0, 0.09, 0);
    root.add(sensor);

    // Procedural InstancedMesh of 100 (10×10) Lateral Chromatic Aberration Vectors
    const shaftGeo = new THREE.BoxGeometry(0.032, 0.028, 1);
    const headGeo = new THREE.ConeGeometry(0.055, 0.12, 8);
    headGeo.rotateX(Math.PI / 2);
    const vecMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });

    const N = 10;
    const total = N * N;
    const shafts = new THREE.InstancedMesh(shaftGeo, vecMat, total);
    const heads = new THREE.InstancedMesh(headGeo, vecMat, total);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const gx = -2.35 + (c / (N - 1)) * 4.7;
        const gz = -2.35 + (r / (N - 1)) * 4.7;
        const isTamper = tamperBlock && gx > 0.6 && gz > 0.6;
        const rad = Math.hypot(gx, gz);
        const len = isTamper ? 0.38 : Math.max(0.06, Math.min(0.4, rad * 0.13));
        const yaw = isTamper ? Math.atan2(-1, -1) : Math.atan2(gx, gz);

        dummy.position.set(gx, 0.22, gz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, len);
        dummy.updateMatrix();
        shafts.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(gx + Math.sin(yaw) * (len * 0.52), 0.22, gz + Math.cos(yaw) * (len * 0.52));
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        heads.setMatrixAt(idx, dummy.matrix);

        col.setHex(isTamper ? 0xf43f5e : 0x38bdf8);
        shafts.setColorAt(idx, col);
        heads.setColorAt(idx, col);
        idx++;
      }
    }
    shafts.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    if (shafts.instanceColor) shafts.instanceColor.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    root.add(shafts, heads);

    if (tamperBlock) {
      const highlight = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.04, 1.75),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.24 })
      );
      highlight.position.set(1.5, 0.2, 1.5);
      root.add(highlight);
    }

    // Clear-coat Optical Glass Biconvex Lens
    const lensGeo = new THREE.SphereGeometry(2.05, 56, 36);
    lensGeo.scale(1, 0.19, 1);
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.48,
        roughness: 0.03,
        metalness: 0,
        transmission: 0.85,
        ior: 1.52,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      })
    );
    lens.position.set(0, 2.55, 0);
    root.add(lens);

    // Anodized lens mount rim
    const mount = new THREE.Mesh(
      new THREE.TorusGeometry(2.06, 0.055, 16, 64),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.28 })
    );
    mount.rotation.x = Math.PI / 2;
    mount.position.set(0, 2.55, 0);
    root.add(mount);

    // Volumetric white incident light splitting into Volumetric Red (xr) & Blue (xb) beams
    const lensCenter = new THREE.Vector3(0, 2.55, 0);
    const entryStart = new THREE.Vector3(
      -Math.sin(theta) * 2.25,
      2.55 + Math.cos(theta) * 2.25,
      0
    );
    const xr = Math.tan(theta * 0.92) * 2.38;
    const xb = Math.tan(theta * 1.18) * 2.38;
    const redHit = new THREE.Vector3(xr, 0.22, 0);
    const blueHit = new THREE.Vector3(xb, 0.22, 0);

    root.add(createVolumetricBeam(entryStart, lensCenter, 0.06, 0.1, 0xffffff, 0.36));
    root.add(createVolumetricBeam(lensCenter, redHit, 0.05, 0.09, 0xf43f5e, 0.44));
    root.add(createVolumetricBeam(lensCenter, blueHit, 0.05, 0.09, 0x3b82f6, 0.44));

    // HDR blooming sensor focal dots
    const rDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 2.3 })
    );
    rDot.position.copy(redHit);
    const bDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 2.3 })
    );
    bDot.position.copy(blueHit);
    root.add(rDot, bDot);
  };

  const buildBayer = (params: Record<string, unknown>) => {
    clearGroup(root);
    bayerPulses = [];
    eyeLightOrb = null;
    eyeBeam = null;

    const showInterp = Boolean(params.showInterpolated ?? true);
    const tamper = Boolean(params.bayerTamper ?? false);

    // Silicon wafer substrate
    const wafer = createSiliconWaferPBR();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.16, 5.2),
      new THREE.MeshStandardMaterial({
        map: wafer.map,
        roughnessMap: wafer.roughnessMap,
        bumpMap: wafer.bumpMap,
        bumpScale: 0.02,
        metalness: 0.7,
        roughness: 0.3,
      })
    );
    base.position.set(0, 0.08, 0);
    root.add(base);

    // Procedural InstancedMesh of 144 (12×12) metallic micro-photodiodes
    const diodeGeo = new THREE.BoxGeometry(0.28, 0.16, 0.28);
    const diodeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 });
    const diodes = new THREE.InstancedMesh(diodeGeo, diodeMat, 144);
    const dummy = new THREE.Object3D();
    let dIdx = 0;
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 12; c++) {
        dummy.position.set(-2.05 + (c / 11) * 4.1, 0.24, -2.05 + (r / 11) * 4.1);
        dummy.updateMatrix();
        diodes.setMatrixAt(dIdx++, dummy.matrix);
      }
    }
    diodes.instanceMatrix.needsUpdate = true;
    root.add(diodes);

    // 6×6 Clearcoat Bayer RGGB color filter tiles + volumetric light shafts
    const gridN = 6;
    const spacing = 0.74;
    const offset = ((gridN - 1) * spacing) / 2;

    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        const x = c * spacing - offset;
        const z = r * spacing - offset;

        let ch: 'R' | 'G' | 'B' = 'G';
        if (r % 2 === 0 && c % 2 === 0) ch = 'R';
        else if (r % 2 === 1 && c % 2 === 1) ch = 'B';

        const isTampered = tamper && r >= 2 && r <= 3 && c >= 2 && c <= 3;
        if (isTampered) ch = ch === 'G' ? 'R' : ch === 'R' ? 'B' : 'G';

        const color = ch === 'R' ? 0xf43f5e : ch === 'G' ? 0x10b981 : 0x3b82f6;

        const filterTile = new THREE.Mesh(
          new THREE.BoxGeometry(0.64, 0.12, 0.64),
          new THREE.MeshPhysicalMaterial({
            color,
            emissive: color,
            emissiveIntensity: isTampered ? 1.5 : 0.35,
            transparent: true,
            opacity: 0.72,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
          })
        );
        filterTile.position.set(x, 1.65, z);
        root.add(filterTile);

        root.add(
          createVolumetricBeam(
            new THREE.Vector3(x, 1.6, z),
            new THREE.Vector3(x, 0.28, z),
            0.14,
            0.18,
            color,
            isTampered ? 0.42 : 0.18
          )
        );

        if (showInterp) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.26, 20),
            new THREE.MeshBasicMaterial({
              color: isTampered ? 0xfda4af : 0xf8fafc,
              transparent: true,
              opacity: isTampered ? 0.92 : 0.32,
              side: THREE.DoubleSide,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.33, z);
          root.add(ring);
          bayerPulses.push(ring);
        }
      }
    }
  };

  const buildEye3D = (params: Record<string, unknown>) => {
    clearGroup(root);
    bayerPulses = [];
    const compositeFake = Boolean(params.compositeFake ?? false);
    const iris = createIrisPBR();

    const makeEyeball = (x: number) => {
      const group = new THREE.Group();
      group.position.set(x, 1.52, 0);

      // Detailed PBR iris + sclera with radial stroma fiber bump map
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 56, 40),
        new THREE.MeshPhysicalMaterial({
          map: iris.map,
          bumpMap: iris.bumpMap,
          bumpScale: 0.018,
          roughness: 0.09,
          metalness: 0.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.015,
        })
      );
      sclera.rotation.y = -Math.PI / 2;
      group.add(sclera);

      // Ultra-gloss clearcoat cornea dome for crisp specular white catchlight
      const cornea = new THREE.Mesh(
        new THREE.SphereGeometry(1.148, 56, 40),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
          roughness: 0.015,
          ior: 1.38,
          clearcoat: 1.0,
          clearcoatRoughness: 0.01,
        })
      );
      group.add(cornea);

      return group;
    };

    if (compositeFake) {
      root.add(makeEyeball(-1.55));
      root.add(makeEyeball(1.55));

      const fakePos = new THREE.Vector3(3.15, 2.55, 2.35);
      const fakeOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xfecdd3, emissive: 0xf43f5e, emissiveIntensity: 2.3 })
      );
      fakeOrb.position.copy(fakePos);
      root.add(fakeOrb);

      root.add(createVolumetricBeam(fakePos, new THREE.Vector3(1.55, 1.52, 0.9), 0.1, 0.55, 0xf43f5e, 0.2));

      const fakeLight = new THREE.PointLight(0xffccd5, 36, 9);
      fakeLight.position.copy(fakePos);
      root.add(fakeLight);
    } else {
      root.add(makeEyeball(0));
    }

    eyeLightOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfde047,
        emissiveIntensity: 2.5,
      })
    );
    root.add(eyeLightOrb);

    eyeSpotlight = new THREE.PointLight(0xfffbeb, 52, 14);
    root.add(eyeSpotlight);

    eyeBeam = createVolumetricBeam(new THREE.Vector3(0, 3, 2), new THREE.Vector3(0, 1.52, 0.9), 0.1, 0.65, 0xfef08a, 0.16);
    root.add(eyeBeam);

    updateEyeLight(params);
  };

  const updateEyeLight = (params: Record<string, unknown>) => {
    if (!eyeLightOrb || !eyeSpotlight) return;
    const az = THREE.MathUtils.degToRad(Number(params.lightAzimuth ?? -38));
    const el = THREE.MathUtils.degToRad(Number(params.lightElevation ?? 32));
    const r = 3.2;
    const x = Math.sin(az) * Math.cos(el) * r;
    const y = 1.52 + Math.sin(el) * r;
    const z = Math.cos(az) * Math.cos(el) * r;
    eyeLightOrb.position.set(x, y, z);
    eyeSpotlight.position.set(x, y, z);

    if (eyeBeam) {
      root.remove(eyeBeam);
      eyeBeam.geometry.dispose();
      (eyeBeam.material as THREE.Material).dispose();
      const targetX = Boolean(params.compositeFake) ? -1.55 : 0;
      eyeBeam = createVolumetricBeam(
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(targetX, 1.52, 0.85),
        0.1,
        0.65,
        0xfef08a,
        0.16
      );
      root.add(eyeBeam);
    }
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'chromatic');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'chromatic') buildChromatic(params);
    else if (mode === 'bayer') buildBayer(params);
    else buildEye3D(params);

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (activeMode === 'bayer') {
        bayerPulses.forEach((ring, i) => {
          const s = 0.85 + Math.sin(elapsed * 2.5 + i * 0.2) * 0.14;
          ring.scale.set(s, s, 1);
        });
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
