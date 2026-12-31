import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

export const buildCyberLec9Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let mfaCount = 2;
  let zeroTrust = true;
  let activeModel = 'rbac';
  let pulseMesh: THREE.Mesh | null = null;

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.2, 0.2);
    } else {
      camera.position.set(0, 5.2, 8.8);
    }
    controls.target.set(0, 1.0, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 1.9, h = 0.54) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 38, sub),
        side: THREE.DoubleSide,
      })
    );

  const rebuild = () => {
    clearGroup(root);
    pulseMesh = null;

    if (mode === 'aaa_zt') {
      // AAA Pipeline Gates
      const gates = [
        { x: -3.0, title: 'AUTHENTICATION', sub: `${mfaCount} Factor(s) MFA`, color: mfaCount >= 2 ? 0x059669 : 0xd97706 },
        { x: 0, title: 'AUTHORIZATION', sub: 'ACLs + Deny Override', color: 0x2563eb },
        { x: 3.0, title: 'ACCOUNTING', sub: 'Audit & Action Logs', color: 0x4f46e5 },
      ];
      gates.forEach((g) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 0.45), createCleanMaterial(g.color));
        frame.position.set(g.x, 1.1, -1.1);
        root.add(frame);
        const l = label(g.title, g.sub, '#0f172a', 2.05, 0.52);
        l.position.set(g.x, 2.55, -1.1);
        root.add(l);
      });
      root.add(createRaySegment(new THREE.Vector3(-3.0, 1.1, -1.1), new THREE.Vector3(3.0, 1.1, -1.1), 0.05, 0x38bdf8, 0.85));

      // Zero Trust 3 Pillars
      const pillars = [
        { x: -2.6, title: 'WORKFORCE', sub: 'Users & Devices' },
        { x: 0, title: 'WORKLOADS', sub: 'Apps / APIs / DB' },
        { x: 2.6, title: 'WORKPLACE', sub: 'IoT & Endpoints' },
      ];
      pillars.forEach((p, idx) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 0.85, 0.9, 24),
          createCleanMaterial(zeroTrust ? 0x0f766e : 0x475569)
        );
        col.position.set(p.x, 0.45, 1.9);
        root.add(col);
        const l = label(p.title, p.sub, zeroTrust ? '#115e59' : '#334155', 1.85, 0.48);
        l.position.set(p.x, 1.32, 1.9);
        root.add(l);

        if (zeroTrust && idx < 2) {
          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 1.4, 1.5),
            createCleanMaterial(0xef4444, { opacity: 0.68 })
          );
          wall.position.set(p.x + 1.3, 0.72, 1.9);
          root.add(wall);
          pulseMesh = wall;
        }
      });
      const ztLbl = label(zeroTrust ? 'ZERO TRUST ON' : 'NO MICRO-PERIMETERS', zeroTrust ? 'Never Trust, Always Verify' : 'Lateral Risk!', zeroTrust ? '#065f46' : '#991b1b', 2.8, 0.56);
      ztLbl.position.set(0, 2.25, 1.9);
      root.add(ztLbl);
      return;
    }

    // 6 Access Control Models Arena
    const models = [
      { id: 'dac', title: 'DAC', sub: 'Owner ACLs', x: -3.0, z: -1.4, color: 0x2563eb },
      { id: 'mac', title: 'MAC', sub: 'Strict Labels', x: 0, z: -1.4, color: 0xdc2626 },
      { id: 'rbac', title: 'RBAC', sub: 'Job Roles', x: 3.0, z: -1.4, color: 0x059669 },
      { id: 'abac', title: 'ABAC', sub: 'Attributes/Env', x: -3.0, z: 1.5, color: 0x9333ea },
      { id: 'rule', title: 'RULE-BASED', sub: 'IP / Protocols', x: 0, z: 1.5, color: 0xd97706 },
      { id: 'tac', title: 'TAC', sub: 'Time Windows', x: 3.0, z: 1.5, color: 0x0ea5e9 },
    ];
    models.forEach((m, idx) => {
      const sel = activeModel === m.id;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, sel ? 1.75 : 0.9, 1.45),
        createCleanMaterial(m.color, {
          emissive: sel ? m.color : 0x000000,
          emissiveIntensity: sel ? 0.32 : 0,
        })
      );
      box.position.set(m.x, (sel ? 1.75 : 0.9) / 2, m.z);
      box.userData.pick = { kind: 'model', index: idx };
      root.add(box);
      const l = label(m.title, m.sub, sel ? '#0f172a' : '#1e293b', 1.85, 0.52);
      l.position.set(m.x, (sel ? 1.75 : 0.9) + 0.45, m.z);
      l.userData.pick = { kind: 'model', index: idx };
      root.add(l);
    });
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'aaa_zt');
    const nmfa = Number(params.mfaCount ?? 2);
    const nzt = Boolean(params.zeroTrust ?? true);
    const nam = String(params.activeModel ?? 'rbac');
    if (nm !== mode || nmfa !== mfaCount || nzt !== zeroTrust || nam !== activeModel) {
      mode = nm;
      mfaCount = nmfa;
      zeroTrust = nzt;
      activeModel = nam;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (pulseMesh) {
        (pulseMesh.material as THREE.MeshStandardMaterial).opacity = 0.5 + 0.25 * Math.sin(elapsed * 3.5);
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
