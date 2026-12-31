import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createClearcoatMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';
import { createVolumetricBeam, createVolumetricCone } from '../volumetricLight';

const PIPELINE_STAGES = [
  { id: '1', label: 'ID', sub: 'Identify', color: 0x38bdf8 },
  { id: '2', label: 'PR', sub: 'Preserve', color: 0x34d399 },
  { id: '3', label: 'AN', sub: 'Analyze', color: 0xfbbf24 },
  { id: '4', label: 'DO', sub: 'Document', color: 0xa78bfa },
  { id: '5', label: 'PS', sub: 'Present', color: 0x60a5fa },
];

export const buildLec1Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12, { volumetricColor: 0x93c5fd, includeCone: false }));
  const root = new THREE.Group();
  scene.add(root);

  let dataOrb: THREE.Mesh | null = null;
  let stageSpotCone: THREE.Mesh | null = null;
  let animObjects: THREE.Object3D[] = [];
  let activeMode = '';
  let activeStage = 0;
  let forgeryType = 'cg';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'pipeline') {
      camera.position.set(0, 4.1, 9.4);
      controls.target.set(0, 1.1, 0);
    } else {
      camera.position.set(0.4, 3.6, 7.4);
      controls.target.set(0, 1.4, 0);
    }
    controls.update();
  };

  const buildPipeline = (stageIdx: number) => {
    clearGroup(root);
    animObjects = [];
    const metal = createBrushedMetalPBR('#232b38', '#4b5563', 14);
    const spacing = 2.18;
    const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;

    PIPELINE_STAGES.forEach((st, i) => {
      const x = startX + i * spacing;
      const isSelected = i === stageIdx;
      const h = isSelected ? 2.25 : 1.5;

      // Brushed metal anodized plinth
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.88, 0.24, 36),
        new THREE.MeshStandardMaterial({
          map: metal.map,
          roughnessMap: metal.roughnessMap,
          bumpMap: metal.bumpMap,
          bumpScale: 0.015,
          metalness: 0.78,
          roughness: 0.32,
          color: isSelected ? 0xe2e8f0 : 0x94a3b8,
        })
      );
      base.position.set(x, 0.12, 0);
      base.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(base);

      // Glowing HDR base ring for bloom accent
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.025, 12, 48),
        new THREE.MeshStandardMaterial({
          color: st.color,
          emissive: st.color,
          emissiveIntensity: isSelected ? 1.85 : 0.2,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.25, 0);
      root.add(ring);

      // Clear-coat optical glass chamber (clickable!)
      const chamber = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, h, 1.18),
        new THREE.MeshPhysicalMaterial({
          color: st.color,
          transparent: true,
          opacity: isSelected ? 0.36 : 0.16,
          roughness: 0.06,
          metalness: 0.08,
          transmission: 0.55,
          ior: 1.5,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          emissive: st.color,
          emissiveIntensity: isSelected ? 0.42 : 0.05,
        })
      );
      chamber.position.set(x, 0.24 + h / 2, 0);
      chamber.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(chamber);

      // Crisp badge face
      const tex = createTextTileTexture(
        st.label,
        isSelected ? '#0f172a' : '#111827',
        '#f8fafc',
        `#${st.color.toString(16).padStart(6, '0')}`,
        104,
        st.sub
      );
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, 0.94),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      badge.position.set(x, 0.24 + h / 2, 0.6);
      badge.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(badge);

      // Conduit connector rail
      if (i < PIPELINE_STAGES.length - 1) {
        const passed = i < stageIdx;
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.042, spacing - 1.18, 16),
          new THREE.MeshStandardMaterial({
            color: passed ? 0x34d399 : 0x334155,
            emissive: passed ? 0x34d399 : 0x000000,
            emissiveIntensity: passed ? 1.4 : 0,
            metalness: 0.6,
            roughness: 0.25,
          })
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x + spacing / 2, 0.98, 0);
        root.add(rail);
      }
    });

    // Procedural instanced indicator pins flanking the pipeline
    const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.25,
    });
    const pins = new THREE.InstancedMesh(pinGeo, pinMat, 24);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const side = i < 12 ? -1 : 1;
      const col = i % 12;
      dummy.position.set(-5.5 + col * 1.0, 0.07, side * 1.65);
      dummy.updateMatrix();
      pins.setMatrixAt(i, dummy.matrix);
    }
    pins.instanceMatrix.needsUpdate = true;
    root.add(pins);

    // Moving overhead volumetric spotlight cone focusing on active chamber
    const targetX = startX + stageIdx * spacing;
    stageSpotCone = createVolumetricCone({
      height: 5.8,
      topRadius: 0.28,
      bottomRadius: 1.55,
      color: PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8,
      opacity: 0.18,
    });
    stageSpotCone.position.set(targetX, 3.15, 0);
    root.add(stageSpotCone);

    // HDR Blooming evidence orb
    dataOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 28, 28),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8,
        emissiveIntensity: 2.2,
        roughness: 0.05,
      })
    );
    dataOrb.position.set(targetX, 2.85, 0);
    root.add(dataOrb);
  };

  const buildForgery = (type: string) => {
    clearGroup(root);
    dataOrb = null;
    stageSpotCone = null;
    animObjects = [];

    const metal = createBrushedMetalPBR('#1f2633', '#3b475c', 22);
    const photo = createForensicPhotoPBR(
      type === 'cg' ? 'cg' : type === 'context' ? 'spliced' : 'original'
    );

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.9, 3.68, 0.24),
      new THREE.MeshStandardMaterial({
        map: metal.map,
        roughnessMap: metal.roughnessMap,
        bumpMap: metal.bumpMap,
        bumpScale: 0.02,
        metalness: 0.78,
        roughness: 0.3,
      })
    );
    frame.position.set(0, 1.92, 0);
    root.add(frame);

    // Clearcoat display surface
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(5.55, 3.34),
      new THREE.MeshPhysicalMaterial({
        map: photo.map,
        roughnessMap: photo.roughnessMap,
        roughness: 0.25,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
      })
    );
    screen.position.set(0, 1.92, 0.13);
    root.add(screen);

    if (type === 'cg') {
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 40, 32),
        createClearcoatMaterial(0x94a3b8, { roughness: 0.06, metalness: 0.82 })
      );
      sphere.position.set(0.85, 1.78, 0.78);
      root.add(sphere);

      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(0.71, 18, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.32 })
      );
      wire.position.copy(sphere.position);
      root.add(wire);

      const sunA = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 2.2 })
      );
      sunA.position.set(-2.3, 3.2, 1.3);
      const sunB = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfda4af, emissive: 0xf43f5e, emissiveIntensity: 2.2 })
      );
      sunB.position.set(2.4, 2.55, 1.55);
      root.add(sunA, sunB);

      root.add(createVolumetricBeam(sunA.position, sphere.position, 0.06, 0.5, 0xfde047, 0.24));
      root.add(createVolumetricBeam(sunB.position, sphere.position, 0.06, 0.5, 0xf43f5e, 0.24));
      animObjects.push(sphere);
    } else if (type === 'content') {
      const src = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.16),
        createClearcoatMaterial(0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.6, opacity: 0.52 })
      );
      src.position.set(-1.05, 1.68, 0.26);
      const dst = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.16),
        createClearcoatMaterial(0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 0.6, opacity: 0.52 })
      );
      dst.position.set(1.35, 1.68, 0.26);
      root.add(src, dst);
      root.add(
        createCurveTube(
          new THREE.Vector3(-1.05, 2.38, 0.32),
          new THREE.Vector3(0.15, 3.55, 1.15),
          new THREE.Vector3(1.35, 2.38, 0.32),
          0xf43f5e,
          0.038,
          0.95,
          1.7
        )
      );
      animObjects.push(src, dst);
    } else {
      const extPhoto = createForensicPhotoPBR('spliced');
      const extPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.25, 0.14),
        createClearcoatMaterial(0xf43f5e, { map: extPhoto.map, emissive: 0xf43f5e, emissiveIntensity: 0.22, opacity: 0.92 })
      );
      extPlate.position.set(1.65, 2.05, 1.35);
      extPlate.rotation.y = -0.32;
      root.add(extPlate);

      root.add(
        createVolumetricBeam(
          new THREE.Vector3(1.65, 2.05, 1.25),
          new THREE.Vector3(1.05, 1.85, 0.2),
          0.12,
          0.35,
          0xf59e0b,
          0.25
        )
      );
      animObjects.push(extPlate);
    }
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'pipeline');
    const stage = Number(params.stage ?? 0);
    const fType = String(params.forgeryType ?? 'cg');
    const modeChanged = mode !== activeMode;

    activeMode = mode;
    activeStage = stage;
    forgeryType = fType;

    if (mode === 'pipeline') buildPipeline(stage);
    else buildForgery(fType);

    if (modeChanged) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (activeMode === 'pipeline' && dataOrb) {
        const spacing = 2.18;
        const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;
        const targetX = startX + activeStage * spacing;
        dataOrb.position.x = THREE.MathUtils.lerp(dataOrb.position.x, targetX, 0.08);
        dataOrb.position.y = 2.85 + Math.sin(elapsed * 2.6) * 0.12;
        if (stageSpotCone) {
          stageSpotCone.position.x = THREE.MathUtils.lerp(stageSpotCone.position.x, targetX, 0.08);
        }
      } else if (activeMode === 'forgery' && animObjects.length > 0) {
        if (forgeryType === 'context') {
          animObjects[0].position.z = 1.18 + Math.sin(elapsed * 1.8) * 0.24;
        } else if (forgeryType === 'cg') {
          animObjects[0].rotation.y = elapsed * 0.45;
        } else {
          const p = 0.45 + Math.sin(elapsed * 2.8) * 0.14;
          animObjects.forEach((m) => {
            ((m as THREE.Mesh).material as THREE.MeshPhysicalMaterial).opacity = p;
          });
        }
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
