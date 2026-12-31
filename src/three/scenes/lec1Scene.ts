import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';

const PIPELINE_STAGES = [
  { id: '1', label: 'ID', sub: 'Identify', color: 0x38bdf8 },
  { id: '2', label: 'PR', sub: 'Preserve', color: 0x34d399 },
  { id: '3', label: 'AN', sub: 'Analyze', color: 0xfbbf24 },
  { id: '4', label: 'DO', sub: 'Document', color: 0xa78bfa },
  { id: '5', label: 'PS', sub: 'Present', color: 0x60a5fa },
];

export const buildLec1Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(11));
  const root = new THREE.Group();
  scene.add(root);

  let dataOrb: THREE.Mesh | null = null;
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
      const h = isSelected ? 2.15 : 1.45;

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.86, 0.22, 24),
        new THREE.MeshStandardMaterial({
          map: metal.map,
          roughnessMap: metal.roughnessMap,
          bumpMap: metal.bumpMap,
          bumpScale: 0.012,
          metalness: 0.45,
          roughness: 0.48,
          color: isSelected ? 0xe2e8f0 : 0x94a3b8,
        })
      );
      base.position.set(x, 0.11, 0);
      base.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(base);

      const chamber = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, h, 1.18),
        createCleanMaterial(st.color, {
          opacity: isSelected ? 0.48 : 0.24,
          roughness: 0.35,
          emissive: st.color,
          emissiveIntensity: isSelected ? 0.15 : 0,
        })
      );
      chamber.position.set(x, 0.22 + h / 2, 0);
      chamber.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(chamber);

      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, 0.94),
        new THREE.MeshBasicMaterial({
          map: createTextTileTexture(
            st.label,
            isSelected ? '#0f172a' : '#1e293b',
            '#f8fafc',
            `#${st.color.toString(16).padStart(6, '0')}`,
            100,
            st.sub
          ),
        })
      );
      badge.position.set(x, 0.22 + h / 2, 0.6);
      badge.userData.pick = { kind: 'lec1-stage', stage: i };
      root.add(badge);

      if (i < PIPELINE_STAGES.length - 1) {
        const passed = i < stageIdx;
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, spacing - 1.18, 10),
          createCleanMaterial(passed ? 0x34d399 : 0x475569, { roughness: 0.45 })
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x + spacing / 2, 0.95, 0);
        root.add(rail);
      }
    });

    const targetX = startX + stageIdx * spacing;
    dataOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 16),
      createCleanMaterial(PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8, {
        emissive: PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    dataOrb.position.set(targetX, 2.75, 0);
    root.add(dataOrb);
  };

  const buildForgery = (type: string) => {
    clearGroup(root);
    dataOrb = null;
    animObjects = [];

    const metal = createBrushedMetalPBR('#1f2633', '#3b475c', 22);
    const photo = createForensicPhotoPBR(
      type === 'cg' ? 'cg' : type === 'context' ? 'spliced' : 'original'
    );

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.85, 3.65, 0.22),
      new THREE.MeshStandardMaterial({
        map: metal.map,
        roughnessMap: metal.roughnessMap,
        metalness: 0.45,
        roughness: 0.5,
      })
    );
    frame.position.set(0, 1.9, 0);
    root.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(5.55, 3.34),
      new THREE.MeshStandardMaterial({ map: photo.map, roughness: 0.55 })
    );
    screen.position.set(0, 1.9, 0.12);
    root.add(screen);

    if (type === 'cg') {
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 24, 20),
        createCleanMaterial(0x94a3b8, { roughness: 0.32, metalness: 0.5 })
      );
      sphere.position.set(0.85, 1.78, 0.78);
      root.add(sphere);

      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(0.69, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.32 })
      );
      wire.position.copy(sphere.position);
      root.add(wire);

      const sunA = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      sunA.position.set(-2.2, 3.1, 1.25);
      const sunB = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      sunB.position.set(2.35, 2.55, 1.45);
      root.add(sunA, sunB);

      root.add(createRaySegment(sunA.position, sphere.position, 0.024, 0xfde047, 0.75));
      root.add(createRaySegment(sunB.position, sphere.position, 0.024, 0xf43f5e, 0.75));
      animObjects.push(sphere);
    } else if (type === 'content') {
      const src = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.16),
        createCleanMaterial(0x10b981, { opacity: 0.5 })
      );
      src.position.set(-1.05, 1.68, 0.25);
      const dst = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.16),
        createCleanMaterial(0xf43f5e, { opacity: 0.5 })
      );
      dst.position.set(1.35, 1.68, 0.25);
      root.add(src, dst);
      root.add(
        createCurveTube(
          new THREE.Vector3(-1.05, 2.38, 0.32),
          new THREE.Vector3(0.15, 3.45, 1.05),
          new THREE.Vector3(1.35, 2.38, 0.32),
          0xf43f5e,
          0.036
        )
      );
      animObjects.push(src, dst);
    } else {
      const extPhoto = createForensicPhotoPBR('spliced');
      const extPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.25, 0.12),
        createCleanMaterial(0xf43f5e, { map: extPhoto.map, opacity: 0.94 })
      );
      extPlate.position.set(1.65, 2.05, 1.25);
      extPlate.rotation.y = -0.3;
      root.add(extPlate);
      root.add(createRaySegment(new THREE.Vector3(1.65, 2.05, 1.18), new THREE.Vector3(1.05, 1.85, 0.2), 0.028, 0xf59e0b, 0.8));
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
        dataOrb.position.x = THREE.MathUtils.lerp(dataOrb.position.x, startX + activeStage * spacing, 0.1);
        dataOrb.position.y = 2.75 + Math.sin(elapsed * 2.2) * 0.1;
      } else if (activeMode === 'forgery' && animObjects.length > 0) {
        if (forgeryType === 'context') {
          animObjects[0].position.z = 1.18 + Math.sin(elapsed * 1.6) * 0.2;
        } else if (forgeryType === 'cg') {
          animObjects[0].rotation.y = elapsed * 0.4;
        }
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
