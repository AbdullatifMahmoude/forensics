import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCurveTube,
  createSamplePhotoTexture,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';

const PIPELINE_STAGES = [
  { id: '1', label: 'ID', sub: 'Identify', color: 0x06b6d4 },
  { id: '2', label: 'PR', sub: 'Preserve', color: 0x10b981 },
  { id: '3', label: 'AN', sub: 'Analyze', color: 0xf59e0b },
  { id: '4', label: 'DO', sub: 'Document', color: 0x8b5cf6 },
  { id: '5', label: 'PS', sub: 'Present', color: 0x38bdf8 },
];

export const buildLec1Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  const floor = createStudioFloor(12);
  scene.add(floor);

  const root = new THREE.Group();
  scene.add(root);

  let dataOrb: THREE.Mesh | null = null;
  let stageMeshes: THREE.Mesh[] = [];
  let activeMode = '';
  let activeStage = 0;
  let forgeryType = 'cg';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'pipeline') {
      camera.position.set(0, 4.4, 9.6);
      controls.target.set(0, 1.0, 0);
    } else {
      camera.position.set(0, 3.8, 7.6);
      controls.target.set(0, 1.15, 0);
    }
    controls.update();
  };

  const buildPipeline = (stageIdx: number) => {
    clearGroup(root);
    stageMeshes = [];
    const spacing = 2.15;
    const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;

    PIPELINE_STAGES.forEach((st, i) => {
      const x = startX + i * spacing;
      const isSelected = i === stageIdx;
      const h = isSelected ? 2.15 : 1.5;

      // Pedestal
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.86, 0.22, 32),
        new THREE.MeshStandardMaterial({
          color: isSelected ? st.color : 0x1e293b,
          emissive: isSelected ? st.color : 0x000000,
          emissiveIntensity: isSelected ? 0.4 : 0,
          metalness: 0.5,
          roughness: 0.35,
        })
      );
      base.position.set(x, 0.11, 0);
      root.add(base);

      // Glowing glass forensic chamber
      const chamber = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, h, 1.18),
        new THREE.MeshPhysicalMaterial({
          color: st.color,
          transparent: true,
          opacity: isSelected ? 0.42 : 0.18,
          roughness: 0.12,
          metalness: 0.1,
          transmission: 0.45,
          clearcoat: 1,
          emissive: st.color,
          emissiveIntensity: isSelected ? 0.32 : 0.06,
        })
      );
      chamber.position.set(x, 0.22 + h / 2, 0);
      root.add(chamber);
      stageMeshes.push(chamber);

      // Top crisp badge tile
      const tex = createTextTileTexture(
        st.label,
        isSelected ? '#0f172a' : '#09111f',
        '#f8fafc',
        `#${st.color.toString(16).padStart(6, '0')}`,
        104,
        st.sub
      );
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.96),
        new THREE.MeshBasicMaterial({ map: tex, transparent: false })
      );
      badge.position.set(x, 0.22 + h / 2, 0.61);
      root.add(badge);

      // Connector rail to next stage
      if (i < PIPELINE_STAGES.length - 1) {
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, spacing - 1.18, 12),
          new THREE.MeshStandardMaterial({
            color: i < stageIdx ? 0x10b981 : 0x334155,
            emissive: i < stageIdx ? 0x10b981 : 0x000000,
            emissiveIntensity: i < stageIdx ? 0.55 : 0,
            metalness: 0.6,
            roughness: 0.3,
          })
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x + spacing / 2, 0.95, 0);
        root.add(rail);
      }
    });

    // Moving evidence orb
    dataOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.6,
        roughness: 0.1,
      })
    );
    dataOrb.position.set(startX, 2.75, 0);
    root.add(dataOrb);
  };

  const buildForgery = (type: string) => {
    clearGroup(root);
    dataOrb = null;
    stageMeshes = [];

    // Main image slab
    const photoTex = createSamplePhotoTexture(
      type === 'cg' ? 'cg' : type === 'context' ? 'spliced' : 'original'
    );
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 3.6, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 })
    );
    frame.position.set(0, 1.9, 0);
    root.add(frame);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 3.3),
      new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.45, metalness: 0.05 })
    );
    screen.position.set(0, 1.9, 0.12);
    root.add(screen);

    if (type === 'cg') {
      // Synthetic CG/Deepfake mesh sphere + mismatched dual light rays
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 32, 32),
        new THREE.MeshPhysicalMaterial({
          color: 0x8b5cf6,
          roughness: 0.08,
          metalness: 0.15,
          clearcoat: 1,
          wireframe: false,
        })
      );
      sphere.position.set(0.85, 1.75, 0.72);
      root.add(sphere);

      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x06b6d4, wireframe: true, transparent: true, opacity: 0.45 })
      );
      wire.position.copy(sphere.position);
      root.add(wire);

      // Inconsistent lighting orbs (shows unnatural shadows/reflections cue)
      const sunA = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      sunA.position.set(-2.3, 3.1, 1.2);
      root.add(sunA);

      const sunB = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      sunB.position.set(2.4, 2.5, 1.5);
      root.add(sunB);

      root.add(createCurveTube(sunA.position, new THREE.Vector3(-0.7, 2.9, 1.1), sphere.position, 0xfde047, 0.028));
      root.add(createCurveTube(sunB.position, new THREE.Vector3(1.8, 2.3, 1.3), sphere.position, 0xf43f5e, 0.028));
      stageMeshes.push(sphere);
    } else if (type === 'content') {
      // Copy-Move within same image: source & cloned twin + glowing crimson arc
      const makeBox = (x: number, color: number) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.35, 0.16),
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.55,
          })
        );
        m.position.set(x, 1.65, 0.25);
        return m;
      };
      const src = makeBox(-1.05, 0x10b981);
      const dst = makeBox(1.35, 0xf43f5e);
      root.add(src, dst);
      root.add(
        createCurveTube(
          new THREE.Vector3(-1.05, 2.35, 0.3),
          new THREE.Vector3(0.15, 3.45, 1.1),
          new THREE.Vector3(1.35, 2.35, 0.3),
          0xf43f5e,
          0.04
        )
      );
      stageMeshes.push(src, dst);
    } else {
      // Context / Splicing: external image plate flying in and merging with red border
      const extPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 1.25, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.85,
        })
      );
      extPlate.position.set(1.65, 2.05, 1.35);
      extPlate.rotation.y = -0.35;
      root.add(extPlate);

      root.add(
        createCurveTube(
          new THREE.Vector3(1.65, 2.05, 1.3),
          new THREE.Vector3(1.4, 2.4, 0.8),
          new THREE.Vector3(1.05, 1.85, 0.25),
          0xf59e0b,
          0.036
        )
      );
      stageMeshes.push(extPlate);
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
        const spacing = 2.15;
        const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;
        const targetX = startX + activeStage * spacing;
        dataOrb.position.x = THREE.MathUtils.lerp(dataOrb.position.x, targetX, 0.08);
        dataOrb.position.y = 2.65 + Math.sin(elapsed * 2.8) * 0.14;
      } else if (activeMode === 'forgery' && stageMeshes.length > 0) {
        if (forgeryType === 'context') {
          stageMeshes[0].position.z = 1.15 + Math.sin(elapsed * 1.8) * 0.28;
        } else if (forgeryType === 'cg') {
          stageMeshes[0].rotation.y = elapsed * 0.5;
        } else {
          const pulse = 0.48 + Math.sin(elapsed * 3) * 0.15;
          stageMeshes.forEach((m) => {
            ((m.material as THREE.MeshStandardMaterial).opacity) = pulse;
          });
        }
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
