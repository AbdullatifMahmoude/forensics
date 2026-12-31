import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createRaySegment,
  createStudioFloor,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';
import {
  createCourtPodiumGavel,
  createCrispLabelSprite,
  createDocumentClipboard,
  createDslrCamera,
  createEvidenceBriefcase,
  createForensicWorkstation,
  createMagnifyingLoupe,
  createPadlock,
  createStudioEasel,
  createStudioSoftbox,
} from '../forensicsModels';

const PIPELINE_STAGES = [
  { id: '1', title: '1. Identify', sub: 'Acquire Evidence', color: 0x38bdf8, accent: '#38bdf8' },
  { id: '2', title: '2. Preserve', sub: 'Write-Block & Lock', color: 0x34d399, accent: '#34d399' },
  { id: '3', title: '3. Analyze', sub: 'ELA / Noise / Meta', color: 0xfbbf24, accent: '#fbbf24' },
  { id: '4', title: '4. Document', sub: 'Forensic Report', color: 0xa78bfa, accent: '#a78bfa' },
  { id: '5', title: '5. Present', sub: 'Court Admissible', color: 0x60a5fa, accent: '#60a5fa' },
];

export const buildLec1Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let dataOrb: THREE.Mesh | null = null;
  let animObjects: THREE.Object3D[] = [];
  let activeMode = '';
  let activeStage = 0;
  let forgeryType = 'cg';

  const setDefaultCamera = (mode: string) => {
    if (mode === 'pipeline') {
      camera.position.set(0, 4.4, 10.2);
      controls.target.set(0, 1.15, 0);
    } else {
      camera.position.set(0.5, 3.6, 7.8);
      controls.target.set(0, 1.55, 0);
    }
    controls.update();
  };

  const buildPipeline = (stageIdx: number) => {
    clearGroup(root);
    animObjects = [];
    const metal = createBrushedMetalPBR('#232b38', '#4b5563', 14);
    const spacing = 2.35;
    const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;

    PIPELINE_STAGES.forEach((st, i) => {
      const x = startX + i * spacing;
      const isSel = i === stageIdx;
      const pick = { kind: 'lec1-stage', stage: i };

      // Brushed metal pedestal
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.96, isSel ? 0.34 : 0.22, 28),
        new THREE.MeshStandardMaterial({
          map: metal.map,
          roughnessMap: metal.roughnessMap,
          bumpMap: metal.bumpMap,
          bumpScale: 0.012,
          metalness: 0.48,
          roughness: 0.46,
          color: isSel ? 0xe2e8f0 : 0x94a3b8,
        })
      );
      base.position.set(x, (isSel ? 0.34 : 0.22) / 2, 0);
      base.userData.pick = pick;
      root.add(base);

      // Glow ring on selected stage
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.04, 10, 32),
        createCleanMaterial(st.color, {
          emissive: st.color,
          emissiveIntensity: isSel ? 0.65 : 0.12,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, isSel ? 0.35 : 0.23, 0);
      root.add(ring);

      const py = isSel ? 0.34 : 0.22;
      let model: THREE.Group;
      if (i === 0) {
        model = createDslrCamera({ withTripod: false, scale: isSel ? 1.1 : 0.92, pick });
        model.position.set(x, py, 0);
        model.rotation.y = 0.3;
      } else if (i === 1) {
        model = createEvidenceBriefcase({ scale: isSel ? 1.08 : 0.9, pick });
        model.position.set(x, py, 0);
        const lock = createPadlock({ locked: true, color: 0x10b981, scale: 0.42 });
        lock.position.set(x + 0.45, py, 0.35);
        root.add(lock);
      } else if (i === 2) {
        model = createForensicWorkstation({ headline: 'ELA SCAN', accent: 0xfbbf24, scale: isSel ? 0.88 : 0.76, pick });
        model.position.set(x, py, 0);
        const loupe = createMagnifyingLoupe({ scale: 0.52 });
        loupe.position.set(x - 0.58, py + 0.55, 0.5);
        root.add(loupe);
      } else if (i === 3) {
        model = createDocumentClipboard({ scale: isSel ? 1.08 : 0.9, pick });
        model.position.set(x, py, 0);
      } else {
        model = createCourtPodiumGavel({ scale: isSel ? 1.05 : 0.88, pick });
        model.position.set(x, py, 0);
      }
      root.add(model);
      if (isSel) animObjects.push(model);

      const lbl = createCrispLabelSprite(st.title, st.sub, {
        bg: isSel ? '#0f172a' : '#1e293b',
        accent: st.accent,
        width: 2.05,
        pick,
      });
      lbl.position.set(x, py + 1.98, 0);
      root.add(lbl);

      if (i < PIPELINE_STAGES.length - 1) {
        const passed = i < stageIdx;
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.042, spacing - 1.6, 10),
          createCleanMaterial(passed ? 0x34d399 : 0x475569, { roughness: 0.45 })
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x + spacing / 2, 0.14, 0);
        root.add(rail);
      }
    });

    const targetX = startX + stageIdx * spacing;
    dataOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      createCleanMaterial(PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8, {
        emissive: PIPELINE_STAGES[stageIdx]?.color ?? 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    dataOrb.position.set(targetX, 2.85, 0);
    root.add(dataOrb);
  };

  const buildForgery = (type: string) => {
    clearGroup(root);
    dataOrb = null;
    animObjects = [];

    const photo = createForensicPhotoPBR(
      type === 'cg' ? 'cg' : type === 'context' ? 'spliced' : 'original'
    );
    const easel = createStudioEasel(photo.map, { width: 5.55, height: 3.34, centerY: 1.95 });
    root.add(easel);

    if (type === 'cg') {
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 24, 20),
        createCleanMaterial(0x94a3b8, { roughness: 0.3, metalness: 0.52 })
      );
      sphere.position.set(0.85, 1.85, 0.78);
      root.add(sphere);

      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(0.69, 14, 10),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.3 })
      );
      wire.position.copy(sphere.position);
      root.add(wire);

      const lampA = createStudioSoftbox({ color: 0xfde047, scale: 0.92 });
      lampA.position.set(-2.35, 3.25, 1.45);
      lampA.lookAt(sphere.position);
      const lampB = createStudioSoftbox({ color: 0xf43f5e, scale: 0.92 });
      lampB.position.set(2.55, 2.65, 1.55);
      lampB.lookAt(sphere.position);
      root.add(lampA, lampB);

      root.add(createRaySegment(lampA.position, sphere.position, 0.025, 0xfde047, 0.72));
      root.add(createRaySegment(lampB.position, sphere.position, 0.025, 0xf43f5e, 0.72));
      const laLbl = createCrispLabelSprite('Light A (Warm)', 'Synthetic Source 1', { accent: '#fde047', width: 2.0 });
      laLbl.position.set(-2.35, 3.85, 1.45);
      const lbLbl = createCrispLabelSprite('Light B (Conflict)', 'Synthetic Source 2', { bg: '#7f1d1d', accent: '#f87171', width: 2.15 });
      lbLbl.position.set(2.55, 3.25, 1.55);
      root.add(laLbl, lbLbl);
      animObjects.push(sphere);
    } else if (type === 'content') {
      const src = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.14),
        createCleanMaterial(0x10b981, { opacity: 0.45 })
      );
      src.position.set(-1.05, 1.72, 0.24);
      const dst = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.14),
        createCleanMaterial(0xf43f5e, { opacity: 0.45 })
      );
      dst.position.set(1.35, 1.72, 0.24);
      root.add(src, dst);
      root.add(
        createCurveTube(
          new THREE.Vector3(-1.05, 2.42, 0.32),
          new THREE.Vector3(0.15, 3.55, 1.05),
          new THREE.Vector3(1.35, 2.42, 0.32),
          0xf43f5e,
          0.038
        )
      );
      const loupe = createMagnifyingLoupe({ rimColor: 0xf43f5e, scale: 0.92 });
      loupe.position.set(1.35, 1.85, 0.6);
      root.add(loupe);
      const sLbl = createCrispLabelSprite('Original Patch', 'Source Region', { bg: '#064e3b', accent: '#34d399', width: 1.9 });
      sLbl.position.set(-1.05, 3.1, 0.35);
      const dLbl = createCrispLabelSprite('Cloned Copy', 'Copy-Move Tamper', { bg: '#7f1d1d', accent: '#f87171', width: 1.9 });
      dLbl.position.set(1.35, 3.1, 0.35);
      root.add(sLbl, dLbl);
      animObjects.push(loupe);
    } else {
      const extPhoto = createForensicPhotoPBR('spliced');
      const extEasel = createStudioEasel(extPhoto.map, { width: 1.75, height: 1.15, borderColor: 0xf43f5e, centerY: 2.0 });
      extEasel.position.set(1.75, 0, 1.25);
      extEasel.rotation.y = -0.32;
      root.add(extEasel);
      const cam = createDslrCamera({ scale: 0.72 });
      cam.position.set(2.45, 0, 2.35);
      cam.rotation.y = -0.6;
      root.add(cam);
      root.add(createRaySegment(new THREE.Vector3(1.7, 2.0, 1.18), new THREE.Vector3(1.05, 1.9, 0.18), 0.028, 0xf59e0b, 0.8));
      const eLbl = createCrispLabelSprite('External Spliced Source', 'Different Context / Camera', { bg: '#7f1d1d', accent: '#fbbf24', width: 2.4 });
      eLbl.position.set(1.75, 3.05, 1.25);
      root.add(eLbl);
      animObjects.push(extEasel);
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
        const spacing = 2.35;
        const startX = -((PIPELINE_STAGES.length - 1) * spacing) / 2;
        dataOrb.position.x = THREE.MathUtils.lerp(dataOrb.position.x, startX + activeStage * spacing, 0.1);
        dataOrb.position.y = 2.85 + Math.sin(elapsed * 2.2) * 0.09;
      } else if (activeMode === 'forgery' && animObjects.length > 0) {
        if (forgeryType === 'context') {
          animObjects[0].position.z = 1.2 + Math.sin(elapsed * 1.4) * 0.16;
        } else if (forgeryType === 'cg') {
          animObjects[0].rotation.y = elapsed * 0.4;
        } else {
          animObjects[0].position.y = 1.85 + Math.sin(elapsed * 1.8) * 0.12;
        }
      }
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
