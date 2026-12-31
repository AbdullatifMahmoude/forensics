import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

const STAGES = [
  { key: '1', title: 'FOOTPRINTING', sub: 'WHOIS / OSINT', color: 0x3b82f6 },
  { key: '2', title: 'SCANNING', sub: 'Ports & Hosts', color: 0x0ea5e9 },
  { key: '3', title: 'ENUMERATION', sub: 'Users & Shares', color: 0xf59e0b },
  { key: '4', title: 'VULN ANALYSIS', sub: 'Flaw Priority', color: 0xf97316 },
  { key: '5', title: 'SYS HACKING', sub: 'Gain / Persist / Clear', color: 0xdc2626 },
];

export const buildCyberLec10Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeStage = 0;
  let authorized = true;
  let orb: THREE.Mesh | null = null;
  let stagePositions: THREE.Vector3[] = [];

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.2, 0.2);
    } else {
      camera.position.set(0, 4.9, 8.8);
    }
    controls.target.set(0, 1.0, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 1.68, h = 0.52) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 34, sub),
        side: THREE.DoubleSide,
      })
    );

  const rebuild = () => {
    clearGroup(root);
    orb = null;
    stagePositions = [];

    // Ethical Scope & NDA Boundary Ring
    const boundary = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.08, 10, 48),
      createCleanMaterial(authorized ? 0x10b981 : 0xef4444, {
        emissive: authorized ? 0x059669 : 0x991b1b,
        emissiveIntensity: 0.35,
      })
    );
    boundary.rotation.x = Math.PI / 2;
    boundary.position.y = 0.08;
    root.add(boundary);

    STAGES.forEach((s, idx) => {
      const x = (idx - 2) * 2.0;
      const z = Math.sin((idx / 4) * Math.PI) * -0.8;
      const h = idx === activeStage ? 1.85 : 1.0 + idx * 0.1;
      const pos = new THREE.Vector3(x, h / 2, z);
      stagePositions.push(new THREE.Vector3(x, h + 0.18, z));

      const isActive = idx === activeStage;
      const isDone = idx < activeStage;
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, h, 1.25),
        createCleanMaterial(isActive ? s.color : isDone ? 0x0f766e : 0x334155, {
          emissive: isActive ? s.color : 0x000000,
          emissiveIntensity: isActive ? 0.35 : 0,
          roughness: 0.44,
        })
      );
      col.position.copy(pos);
      col.userData.pick = { kind: 'stage', stage: idx };
      root.add(col);

      const l = label(`${s.key}. ${s.title}`, s.sub, isActive ? '#0f172a' : '#1e293b', 1.68, 0.5);
      l.position.set(x, h + 0.58, z);
      l.userData.pick = { kind: 'stage', stage: idx };
      root.add(l);

      if (idx > 0) {
        const prevX = (idx - 1 - 2) * 2.0;
        const prevZ = Math.sin(((idx - 1) / 4) * Math.PI) * -0.8;
        root.add(
          createRaySegment(
            new THREE.Vector3(prevX, 0.55, prevZ),
            new THREE.Vector3(x, 0.55, z),
            0.045,
            idx <= activeStage ? 0x38bdf8 : 0x475569,
            0.85
          )
        );
      }
    });

    orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 14),
      createCleanMaterial(authorized ? 0x22c55e : 0xef4444, {
        emissive: authorized ? 0x15803d : 0x991b1b,
        emissiveIntensity: 0.5,
      })
    );
    root.add(orb);

    const status = label(
      authorized ? 'AUTHORIZED • WHITE HAT' : 'NO CONSENT • ILLEGAL!',
      authorized ? 'Signed Contract + NDA + Scope' : 'Egypt Law 175/2018 Applies',
      authorized ? '#065f46' : '#991b1b',
      3.1,
      0.58
    );
    status.position.set(0, 3.1, 0);
    root.add(status);
  };

  const apply = (params: Record<string, unknown>) => {
    const ns = Math.max(0, Math.min(4, Number(params.chmStage ?? 0)));
    const na = Boolean(params.authorized ?? true);
    if (ns !== activeStage || na !== authorized) {
      activeStage = ns;
      authorized = na;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (orb && stagePositions[activeStage]) {
        const base = stagePositions[activeStage];
        orb.position.set(base.x, base.y + Math.sin(elapsed * 3.5) * 0.12 + 0.15, base.z + 0.85);
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
