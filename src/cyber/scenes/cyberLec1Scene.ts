import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

function makeLabelPlane(text: string, sub: string, bg: string, fg = '#f8fafc', w = 2.1, h = 0.72): THREE.Mesh {
  const tex = createTextTileTexture(text, bg, fg, '#475569', 42, sub);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  return mesh;
}

export const buildCyberLec1Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let pulseTargets: THREE.Mesh[] = [];
  let beamMesh: THREE.Mesh | null = null;
  let currentMode = '';
  let currentSelected = -1;
  let currentAttack = 'none';

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12, 0.2);
    } else {
      camera.position.set(5.8, 5.4, 7.6);
    }
    controls.target.set(0, 1.0, 0);
    controls.update();
  };
  setView('iso');

  const rebuild = (mode: string, selectedRing: number, attack: string) => {
    clearGroup(root);
    pulseTargets = [];
    beamMesh = null;

    if (mode === 'hierarchy') {
      const rings = [
        { label: 'InfoSec', sub: 'Digital + Physical', r: 4.3, h: 0.42, color: 0x334155, bg: '#1e293b' },
        { label: 'Cyber', sub: 'Networks & Data', r: 3.15, h: 0.78, color: 0x2563eb, bg: '#1d4ed8' },
        { label: 'SoftSec', sub: 'SSDLC & Code', r: 2.0, h: 1.18, color: 0x0f766e, bg: '#0f766e' },
        { label: 'Pentest', sub: 'Ethical Hacking', r: 0.95, h: 1.62, color: 0xd97706, bg: '#b45309' },
      ];

      rings.forEach((ring, idx) => {
        const isSel = selectedRing === idx;
        const geo = new THREE.CylinderGeometry(ring.r, ring.r, ring.h, 40);
        const mat = createCleanMaterial(ring.color, {
          emissive: isSel ? ring.color : 0x000000,
          emissiveIntensity: isSel ? 0.35 : 0,
          roughness: 0.48,
          metalness: 0.12,
        });
        const cyl = new THREE.Mesh(geo, mat);
        cyl.position.y = ring.h / 2;
        cyl.userData.pick = { kind: 'ring', index: idx };
        root.add(cyl);
        if (isSel) pulseTargets.push(cyl);

        const lbl = makeLabelPlane(ring.label, ring.sub, ring.bg, '#ffffff', idx === 3 ? 1.5 : 1.9, 0.56);
        lbl.position.set(0, ring.h + 0.03, idx === 3 ? 0 : ring.r - 0.55);
        lbl.rotation.x = -Math.PI / 2;
        lbl.userData.pick = { kind: 'ring', index: idx };
        root.add(lbl);
      });

      const title = makeLabelPlane('InfoSec ⊃ Cyber ⊃ SoftSec', 'Nested Scope', '#0f172a', '#e2e8f0', 3.4, 0.65);
      title.position.set(0, 3.05, 0);
      root.add(title);
      return;
    }

    // CIA Triad 3D Pyramid & Pillars
    const data = [
      { key: 'confidentiality', label: 'C', sub: 'Confidentiality', pos: new THREE.Vector3(-2.7, 0, 1.55), color: 0x2563eb, bg: '#1e40af' },
      { key: 'integrity', label: 'I', sub: 'Integrity', pos: new THREE.Vector3(2.7, 0, 1.55), color: 0x059669, bg: '#047857' },
      { key: 'availability', label: 'A', sub: 'Availability', pos: new THREE.Vector3(0, 0, -2.5), color: 0xd97706, bg: '#b45309' },
    ];

    const center = new THREE.Vector3(0, 2.35, 0.15);
    const coreMat = createCleanMaterial(attack === 'none' ? 0x10b981 : 0xef4444, {
      emissive: attack === 'none' ? 0x059669 : 0xdc2626,
      emissiveIntensity: 0.35,
      roughness: 0.38,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), coreMat);
    core.position.copy(center);
    root.add(core);
    pulseTargets.push(core);

    const baseCore = makeLabelPlane(
      attack === 'none' ? 'SECURE' : 'BREACH',
      attack === 'none' ? 'CIA Intact' : attack.toUpperCase(),
      attack === 'none' ? '#065f46' : '#991b1b',
      '#ffffff',
      1.9,
      0.6
    );
    baseCore.position.set(0, 3.45, 0.15);
    root.add(baseCore);

    data.forEach((p, idx) => {
      const hit = attack === p.key;
      const height = hit && attack === 'availability' ? 0.55 : 2.15;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.86, height, 24),
        createCleanMaterial(hit ? 0xdc2626 : p.color, {
          emissive: hit ? 0x991b1b : 0x000000,
          emissiveIntensity: hit ? 0.45 : 0,
          roughness: 0.45,
        })
      );
      col.position.set(p.pos.x, height / 2, p.pos.z);
      col.userData.pick = { kind: 'cia', index: idx };
      root.add(col);
      if (hit) pulseTargets.push(col);

      // Structural triangle link to apex
      const strut = createRaySegment(
        new THREE.Vector3(p.pos.x, height, p.pos.z),
        center,
        0.045,
        hit ? 0xef4444 : p.color,
        hit ? 0.45 : 0.88
      );
      root.add(strut);

      const tile = makeLabelPlane(p.label, p.sub, hit ? '#991b1b' : p.bg, '#ffffff', 1.85, 0.62);
      tile.position.set(p.pos.x, height + 0.52, p.pos.z);
      tile.userData.pick = { kind: 'cia', index: idx };
      root.add(tile);

      // Horizontal base struts
      const next = data[(idx + 1) % 3];
      root.add(
        createRaySegment(
          new THREE.Vector3(p.pos.x, 0.25, p.pos.z),
          new THREE.Vector3(next.pos.x, 0.25, next.pos.z),
          0.03,
          0x475569,
          0.7
        )
      );

      if (hit) {
        const attackerPos = p.pos.clone().multiplyScalar(1.8).setY(2.8);
        const atk = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.9, 6),
          createCleanMaterial(0xef4444, { emissive: 0x7f1d1d, emissiveIntensity: 0.35 })
        );
        atk.position.copy(attackerPos);
        atk.rotation.x = Math.PI;
        root.add(atk);

        beamMesh = createRaySegment(attackerPos, new THREE.Vector3(p.pos.x, height * 0.7, p.pos.z), 0.075, 0xf87171, 0.9);
        root.add(beamMesh);
      }
    });
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'hierarchy');
    const selectedRing = Number(params.selectedRing ?? 0);
    const attack = String(params.ciaAttack ?? 'none');
    if (mode !== currentMode || selectedRing !== currentSelected || attack !== currentAttack) {
      currentMode = mode;
      currentSelected = selectedRing;
      currentAttack = attack;
      rebuild(mode, selectedRing, attack);
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (pulseTargets.length > 0 && currentMode === 'cia') {
        const core = pulseTargets[0];
        if (core) {
          core.rotation.y = elapsed * 0.9;
          core.position.y = 2.35 + Math.sin(elapsed * 2.2) * 0.08;
        }
      }
      if (beamMesh) {
        const mat = beamMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.55 + Math.sin(elapsed * 8) * 0.35;
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
