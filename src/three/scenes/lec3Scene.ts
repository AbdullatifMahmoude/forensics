import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import { clearGroup, createCleanMaterial, createRaySegment, createStudioFloor } from '../sceneUtils';
import { createIrisPBR, createSiliconWaferPBR } from '../pbrTextures';

export const buildLec3Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(11));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let activeCompositeFake: boolean | null = null;
  let eyeLightOrb: THREE.Mesh | null = null;
  let eyeSpotlight: THREE.PointLight | null = null;
  let eyeRay: THREE.Mesh | null = null;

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
    activeCompositeFake = null;
    eyeLightOrb = null;
    eyeSpotlight = null;
    eyeRay = null;

    const thetaDeg = Number(params.theta ?? 26);
    const tamperBlock = Boolean(params.tamperBlock ?? false);
    const theta = THREE.MathUtils.degToRad(thetaDeg);

    const wafer = createSiliconWaferPBR();
    const sensor = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.16, 5.8),
      new THREE.MeshStandardMaterial({ map: wafer.map, bumpMap: wafer.bumpMap, bumpScale: 0.02, roughness: 0.5, metalness: 0.35 })
    );
    sensor.position.set(0, 0.08, 0);
    root.add(sensor);

    // Lightweight InstancedMesh of 100 aberration vectors
    const N = 10;
    const total = N * N;
    const shafts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.032, 0.026, 1), createCleanMaterial(0xffffff), total);
    const headGeo = new THREE.ConeGeometry(0.055, 0.12, 6);
    headGeo.rotateX(Math.PI / 2);
    const heads = new THREE.InstancedMesh(headGeo, createCleanMaterial(0xffffff), total);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let idx = 0;

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const gx = -2.35 + (c / (N - 1)) * 4.7;
        const gz = -2.35 + (r / (N - 1)) * 4.7;
        const isTamper = tamperBlock && gx > 0.6 && gz > 0.6;
        const len = isTamper ? 0.38 : Math.max(0.06, Math.min(0.4, Math.hypot(gx, gz) * 0.13));
        const yaw = isTamper ? Math.atan2(-1, -1) : Math.atan2(gx, gz);

        dummy.position.set(gx, 0.2, gz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, len);
        dummy.updateMatrix();
        shafts.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(gx + Math.sin(yaw) * (len * 0.52), 0.2, gz + Math.cos(yaw) * (len * 0.52));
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
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.04, 1.75), new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.25 }));
      hl.position.set(1.5, 0.18, 1.5);
      root.add(hl);
    }

    // Clean translucent glass lens (no heavy transmission pass)
    const lensGeo = new THREE.SphereGeometry(2.0, 32, 20);
    lensGeo.scale(1, 0.18, 1);
    const lens = new THREE.Mesh(lensGeo, createCleanMaterial(0xbae6fd, { opacity: 0.36, roughness: 0.18, metalness: 0.1 }));
    lens.position.set(0, 2.55, 0);
    root.add(lens);

    const mount = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.05, 10, 48), createCleanMaterial(0x475569, { metalness: 0.6, roughness: 0.4 }));
    mount.rotation.x = Math.PI / 2;
    mount.position.set(0, 2.55, 0);
    root.add(mount);

    const lensCenter = new THREE.Vector3(0, 2.55, 0);
    const entryStart = new THREE.Vector3(-Math.sin(theta) * 2.25, 2.55 + Math.cos(theta) * 2.25, 0);
    const redHit = new THREE.Vector3(Math.tan(theta * 0.92) * 2.38, 0.2, 0);
    const blueHit = new THREE.Vector3(Math.tan(theta * 1.18) * 2.38, 0.2, 0);

    root.add(createRaySegment(entryStart, lensCenter, 0.032, 0xf8fafc, 0.9));
    root.add(createRaySegment(lensCenter, redHit, 0.032, 0xf43f5e, 0.9));
    root.add(createRaySegment(lensCenter, blueHit, 0.032, 0x3b82f6, 0.9));

    const rDot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    rDot.position.copy(redHit);
    const bDot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
    bDot.position.copy(blueHit);
    root.add(rDot, bDot);
  };

  const buildBayer = (params: Record<string, unknown>) => {
    clearGroup(root);
    activeCompositeFake = null;
    eyeLightOrb = null;
    eyeSpotlight = null;
    eyeRay = null;

    const showInterp = Boolean(params.showInterpolated ?? true);
    const tamper = Boolean(params.bayerTamper ?? false);

    const wafer = createSiliconWaferPBR();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.16, 5.2),
      new THREE.MeshStandardMaterial({ map: wafer.map, bumpMap: wafer.bumpMap, bumpScale: 0.015, roughness: 0.55 })
    );
    base.position.set(0, 0.08, 0);
    root.add(base);

    // 144 Instanced micro-photodiodes
    const diodes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), createCleanMaterial(0x475569, { metalness: 0.5, roughness: 0.45 }), 144);
    const dummy = new THREE.Object3D();
    let dIdx = 0;
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 12; c++) {
        dummy.position.set(-2.05 + (c / 11) * 4.1, 0.23, -2.05 + (r / 11) * 4.1);
        dummy.updateMatrix();
        diodes.setMatrixAt(dIdx++, dummy.matrix);
      }
    }
    diodes.instanceMatrix.needsUpdate = true;
    root.add(diodes);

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

        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.64, 0.12, 0.64),
          createCleanMaterial(color, { opacity: 0.72, emissive: isTampered ? color : 0x000000, emissiveIntensity: isTampered ? 0.35 : 0 })
        );
        tile.position.set(x, 1.65, z);
        root.add(tile);

        root.add(createRaySegment(new THREE.Vector3(x, 1.58, z), new THREE.Vector3(x, 0.3, z), 0.06, color, isTampered ? 0.55 : 0.25));

        if (showInterp) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.25, 16),
            new THREE.MeshBasicMaterial({ color: isTampered ? 0xfda4af : 0xe2e8f0, transparent: true, opacity: isTampered ? 0.85 : 0.32, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.32, z);
          root.add(ring);
        }
      }
    }
  };

  const buildEye3D = (compositeFake: boolean) => {
    clearGroup(root);
    activeCompositeFake = compositeFake;
    const iris = createIrisPBR();

    const makeEyeball = (x: number) => {
      const group = new THREE.Group();
      group.position.set(x, 1.52, 0);

      // Keep clearcoat strictly on the cornea so real specular white dot demonstrates Lec 3 concept!
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 36, 26),
        new THREE.MeshPhysicalMaterial({
          map: iris.map,
          bumpMap: iris.bumpMap,
          bumpScale: 0.015,
          roughness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
        })
      );
      sclera.rotation.y = -Math.PI / 2;
      group.add(sclera);
      return group;
    };

    if (compositeFake) {
      root.add(makeEyeball(-1.55));
      root.add(makeEyeball(1.55));
      const fakePos = new THREE.Vector3(3.15, 2.55, 2.35);
      const fakeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      fakeOrb.position.copy(fakePos);
      root.add(fakeOrb);
      root.add(createRaySegment(fakePos, new THREE.Vector3(1.55, 1.52, 0.9), 0.02, 0xf43f5e, 0.55));
      const fakeLight = new THREE.PointLight(0xffccd5, 36, 10);
      fakeLight.position.copy(fakePos);
      root.add(fakeLight);
    } else {
      root.add(makeEyeball(0));
    }

    eyeLightOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    eyeSpotlight = new THREE.PointLight(0xfffbeb, 50, 14);
    eyeRay = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 }));
    root.add(eyeLightOrb, eyeSpotlight, eyeRay);
  };

  // Fast-path: moving light sliders NEVER rebuilds eyeball geometry!
  const updateEyeLight = (params: Record<string, unknown>) => {
    if (!eyeLightOrb || !eyeSpotlight || !eyeRay) return;
    const az = THREE.MathUtils.degToRad(Number(params.lightAzimuth ?? -38));
    const el = THREE.MathUtils.degToRad(Number(params.lightElevation ?? 32));
    const r = 3.2;
    const pos = new THREE.Vector3(Math.sin(az) * Math.cos(el) * r, 1.52 + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r);
    const target = new THREE.Vector3(Boolean(params.compositeFake) ? -1.55 : 0, 1.52, 0.9);
    eyeLightOrb.position.copy(pos);
    eyeSpotlight.position.copy(pos);

    const dir = new THREE.Vector3().subVectors(target, pos);
    eyeRay.position.copy(pos).addScaledVector(dir, 0.5);
    eyeRay.scale.set(1, Math.max(0.1, dir.length()), 1);
    eyeRay.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'chromatic');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'chromatic') {
      buildChromatic(params);
    } else if (mode === 'bayer') {
      buildBayer(params);
    } else {
      const cf = Boolean(params.compositeFake ?? false);
      if (changed || activeCompositeFake !== cf) {
        buildEye3D(cf);
      }
      updateEyeLight(params);
    }

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
