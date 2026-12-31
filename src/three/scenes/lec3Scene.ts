import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createEyeIrisTexture,
  createLine,
  createStudioFloor,
} from '../sceneUtils';

export const buildLec3Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let eyeLightOrb: THREE.Mesh | null = null;
  let eyeSpotlight: THREE.PointLight | null = null;
  let bayerPulses: THREE.Mesh[] = [];

  const setDefaultCamera = (mode: string) => {
    if (mode === 'chromatic') {
      camera.position.set(5.4, 3.8, 6.2);
      controls.target.set(0, 1.35, 0);
    } else if (mode === 'bayer') {
      camera.position.set(4.5, 4.9, 5.2);
      controls.target.set(0, 0.9, 0);
    } else {
      camera.position.set(0.2, 2.3, 6.2);
      controls.target.set(0, 1.45, 0);
    }
    controls.update();
  };

  const buildChromatic = (params: Record<string, unknown>) => {
    clearGroup(root);
    bayerPulses = [];
    const thetaDeg = Number(params.theta ?? 26);
    const tamperBlock = Boolean(params.tamperBlock ?? false);
    const theta = THREE.MathUtils.degToRad(thetaDeg);

    // CMOS sensor plane
    const sensor = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.16, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 })
    );
    sensor.position.set(0, 0.08, 0);
    root.add(sensor);

    // 2D Radial Aberration Vector Field
    for (let gx = -2.2; gx <= 2.21; gx += 0.74) {
      for (let gz = -2.2; gz <= 2.21; gz += 0.74) {
        const isTamper = tamperBlock && gx > 0.6 && gz > 0.6;
        const dir = isTamper
          ? new THREE.Vector3(-0.7, 0, -0.7).normalize()
          : new THREE.Vector3(gx, 0, gz);
        if (dir.length() < 0.15) continue;
        const len = isTamper ? 0.48 : Math.min(0.45, dir.length() * 0.14);
        dir.normalize();
        const arrow = new THREE.ArrowHelper(
          dir,
          new THREE.Vector3(gx, 0.2, gz),
          len,
          isTamper ? 0xf43f5e : 0x38bdf8,
          0.14,
          0.08
        );
        root.add(arrow);
      }
    }

    if (tamperBlock) {
      const highlight = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.04, 1.75),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.28 })
      );
      highlight.position.set(1.48, 0.18, 1.48);
      root.add(highlight);
    }

    // Optical glass biconvex lens
    const lensGeo = new THREE.SphereGeometry(2.0, 48, 32);
    lensGeo.scale(1, 0.18, 1);
    const lens = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.52,
        roughness: 0.04,
        metalness: 0,
        transmission: 0.75,
        ior: 1.5,
        clearcoat: 1,
      })
    );
    lens.position.set(0, 2.5, 0);
    root.add(lens);

    // Incident white ray -> split red (xr) & blue (xb) rays
    const lensCenter = new THREE.Vector3(0, 2.5, 0);
    const entryStart = new THREE.Vector3(
      -Math.sin(theta) * 2.2,
      2.5 + Math.cos(theta) * 2.2,
      0
    );
    const xr = Math.tan(theta * 0.92) * 2.34;
    const xb = Math.tan(theta * 1.18) * 2.34;
    const redHit = new THREE.Vector3(xr, 0.2, 0);
    const blueHit = new THREE.Vector3(xb, 0.2, 0);

    root.add(createLine(entryStart, lensCenter, 0xffffff, false));
    root.add(createLine(lensCenter, redHit, 0xf43f5e, true));
    root.add(createLine(lensCenter, blueHit, 0x3b82f6, false));

    const rDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.2 })
    );
    rDot.position.copy(redHit);
    const bDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 1.2 })
    );
    bDot.position.copy(blueHit);
    root.add(rDot, bDot);
  };

  const buildBayer = (params: Record<string, unknown>) => {
    clearGroup(root);
    bayerPulses = [];
    const showInterp = Boolean(params.showInterpolated ?? true);
    const tamper = Boolean(params.bayerTamper ?? false);

    const gridN = 6;
    const spacing = 0.72;
    const offset = ((gridN - 1) * spacing) / 2;

    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        const x = c * spacing - offset;
        const z = r * spacing - offset;

        // Bayer RGGB 2x2 repeating cell (50% G, 25% R, 25% B)
        let ch: 'R' | 'G' | 'B' = 'G';
        if (r % 2 === 0 && c % 2 === 0) ch = 'R';
        else if (r % 2 === 1 && c % 2 === 1) ch = 'B';

        // Tampered patch disrupts Bayer periodicity
        const isTampered = tamper && r >= 2 && r <= 3 && c >= 2 && c <= 3;
        if (isTampered) {
          ch = ch === 'G' ? 'R' : ch === 'R' ? 'B' : 'G';
        }

        const color = ch === 'R' ? 0xf43f5e : ch === 'G' ? 0x10b981 : 0x3b82f6;

        // CMOS sensor pixel cell at bottom
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.24, 0.62),
          new THREE.MeshStandardMaterial({
            color: isTampered ? 0x7f1d1d : 0x334155,
            metalness: 0.65,
            roughness: 0.3,
          })
        );
        cell.position.set(x, 0.12, z);
        root.add(cell);

        // Translucent Bayer filter tile hovering above
        const filterTile = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.12, 0.62),
          new THREE.MeshPhysicalMaterial({
            color,
            emissive: color,
            emissiveIntensity: isTampered ? 0.8 : 0.25,
            transparent: true,
            opacity: 0.72,
            roughness: 0.12,
          })
        );
        filterTile.position.set(x, 1.55, z);
        root.add(filterTile);

        // Light shaft representing 1/3 captured color channel
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 1.25, 12),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.28,
          })
        );
        shaft.position.set(x, 0.85, z);
        root.add(shaft);

        // Show 2/3 interpolated halo ring when enabled
        if (showInterp) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.26, 20),
            new THREE.MeshBasicMaterial({
              color: 0xf8fafc,
              transparent: true,
              opacity: isTampered ? 0.9 : 0.35,
              side: THREE.DoubleSide,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.26, z);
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
    const irisTex = createEyeIrisTexture();

    const makeEyeball = (x: number) => {
      const group = new THREE.Group();
      group.position.set(x, 1.5, 0);

      // Rotate sphere so canvas center maps to +Z facing viewer
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(1.12, 48, 36),
        new THREE.MeshPhysicalMaterial({
          map: irisTex,
          roughness: 0.08,
          metalness: 0.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.03,
        })
      );
      sclera.rotation.y = -Math.PI / 2;
      group.add(sclera);

      // Cornea clearcoat dome overlay for sharp specular white highlight dot
      const cornea = new THREE.Mesh(
        new THREE.SphereGeometry(1.145, 48, 36),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
          roughness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
        })
      );
      group.add(cornea);

      return group;
    };

    if (compositeFake) {
      root.add(makeEyeball(-1.55));
      root.add(makeEyeball(1.55));

      // Second conflicting fake light highlight orb (simulates spliced person)
      const fakeOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 2 })
      );
      fakeOrb.position.set(3.1, 2.55, 2.4);
      root.add(fakeOrb);

      const fakeLight = new THREE.PointLight(0xffccd5, 32, 8);
      fakeLight.position.copy(fakeOrb.position);
      root.add(fakeLight);
    } else {
      root.add(makeEyeball(0));
    }

    // Main movable 3D light orb
    eyeLightOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfde047,
        emissiveIntensity: 2.2,
      })
    );
    root.add(eyeLightOrb);

    eyeSpotlight = new THREE.PointLight(0xfffbeb, 48, 12);
    root.add(eyeSpotlight);

    updateEyeLight(params);
  };

  const updateEyeLight = (params: Record<string, unknown>) => {
    if (!eyeLightOrb || !eyeSpotlight) return;
    const az = THREE.MathUtils.degToRad(Number(params.lightAzimuth ?? -38));
    const el = THREE.MathUtils.degToRad(Number(params.lightElevation ?? 32));
    const r = 3.2;
    const x = Math.sin(az) * Math.cos(el) * r;
    const y = 1.5 + Math.sin(el) * r;
    const z = Math.cos(az) * Math.cos(el) * r;
    eyeLightOrb.position.set(x, y, z);
    eyeSpotlight.position.set(x, y, z);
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
