import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';
import { evaluateZpfPacket, type FirewallZone, type ZpfAction } from '../math/cyberSim';

export const buildCyberLec5Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let depthStyle = 'onion';
  let peelCount = 0;
  let srcZone: FirewallZone = 'private';
  let dstZone: FirewallZone = 'public';
  let zpfAction: ZpfAction = 'inspect';
  let port = 443;

  let outPacket: THREE.Mesh | null = null;
  let retPacket: THREE.Mesh | null = null;
  let outCurve: THREE.QuadraticBezierCurve3 | null = null;
  let retCurve: THREE.QuadraticBezierCurve3 | null = null;
  let evalRes = evaluateZpfPacket('private', 'public', 'inspect', 443);

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.6, 0.2);
    } else {
      camera.position.set(0.6, 5.4, 8.8);
    }
    controls.target.set(0, 0.9, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 1.9, h = 0.56) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 38, sub),
        side: THREE.DoubleSide,
      })
    );

  const zoneCoords: Record<FirewallZone, THREE.Vector3> = {
    private: new THREE.Vector3(-3.4, 0.9, 0),
    dmz: new THREE.Vector3(0, 0.9, -2.5),
    public: new THREE.Vector3(3.4, 0.9, 0),
  };

  const rebuild = () => {
    clearGroup(root);
    outPacket = null;
    retPacket = null;
    outCurve = null;
    retCurve = null;

    if (mode === 'onion') {
      const layers = [
        { name: 'DATA', r: 0.72, color: 0xf59e0b },
        { name: 'IAM / Host', r: 1.35, color: 0x10b981 },
        { name: 'IPS / App', r: 2.0, color: 0x2563eb },
        { name: 'Firewall', r: 2.65, color: 0x4f46e5 },
        { name: 'Edge R1', r: 3.3, color: 0x334155 },
      ];

      layers.forEach((ly, idx) => {
        const isCore = idx === 0;
        const peeled = !isCore && layers.length - 1 - idx < peelCount;
        if (depthStyle === 'onion') {
          if (peeled) return;
          const h = 0.5 + (layers.length - idx) * 0.25;
          const geo = new THREE.CylinderGeometry(ly.r, ly.r, h, 36, 1, false, 0, isCore ? Math.PI * 2 : Math.PI * 1.45);
          const mesh = new THREE.Mesh(geo, createCleanMaterial(ly.color, { roughness: 0.45 }));
          mesh.position.y = h / 2;
          mesh.rotation.y = Math.PI * 0.25;
          root.add(mesh);
        } else {
          // Artichoke petals
          if (isCore) {
            const core = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 24), createCleanMaterial(ly.color, { emissive: 0xb45309, emissiveIntensity: 0.25 }));
            core.position.y = 0.85;
            root.add(core);
          } else if (!peeled) {
            const petalCount = 6;
            for (let p = 0; p < petalCount; p++) {
              const ang = (p / petalCount) * Math.PI * 2 + idx * 0.2;
              const petal = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0 + (4 - idx) * 0.15, 0.24), createCleanMaterial(ly.color));
              petal.position.set(Math.cos(ang) * ly.r * 0.88, 0.65, Math.sin(ang) * ly.r * 0.88);
              petal.rotation.y = -ang + Math.PI / 2;
              petal.rotation.x = 0.28;
              root.add(petal);
            }
          }
        }
      });

      const title = label(
        depthStyle === 'onion' ? 'SECURITY ONION' : 'SECURITY ARTICHOKE',
        peelCount > 0 ? `Stripped: ${peelCount} layer(s)` : 'All Layers Intact',
        depthStyle === 'onion' ? '#1e3a8a' : '#7c2d12',
        2.9,
        0.62
      );
      title.position.set(0, 3.05, 0);
      root.add(title);
      return;
    }

    // ZPF / DMZ 3-Zone Firewall Simulator
    const fwPos = new THREE.Vector3(0, 0.9, 0);
    const fw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.75, 1.5), createCleanMaterial(0xd97706, { roughness: 0.35 }));
    fw.position.copy(fwPos);
    root.add(fw);
    const fwLbl = label('ZPF / DMZ', 'Firewall Core', '#92400e', 1.7, 0.52);
    fwLbl.position.set(0, 2.35, 0);
    root.add(fwLbl);

    const zones: { id: FirewallZone; title: string; sub: string; color: number }[] = [
      { id: 'private', title: 'PRIVATE', sub: 'Internal LAN', color: 0x059669 },
      { id: 'dmz', title: 'DMZ', sub: 'Web/DNS/Mail', color: 0x2563eb },
      { id: 'public', title: 'PUBLIC', sub: 'Internet', color: 0xdc2626 },
    ];
    zones.forEach((z) => {
      const pos = zoneCoords[z.id];
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.45, 28), createCleanMaterial(z.color));
      pad.position.set(pos.x, 0.22, pos.z);
      pad.userData.pick = { kind: 'zone', index: z.id === 'private' ? 0 : z.id === 'dmz' ? 1 : 2 };
      root.add(pad);
      const l = label(z.title, z.sub, '#0f172a', 1.7, 0.5);
      l.position.set(pos.x, 1.35, pos.z);
      root.add(l);
    });

    evalRes = evaluateZpfPacket(srcZone, dstZone, zpfAction, port);
    const p1 = zoneCoords[srcZone].clone().setY(1.0);
    const p2 = zoneCoords[dstZone].clone().setY(1.0);

    if (srcZone === dstZone) {
      outCurve = new THREE.QuadraticBezierCurve3(p1.clone().add(new THREE.Vector3(-0.7, 0, 0)), p1.clone().add(new THREE.Vector3(0, 1.3, 0.4)), p1.clone().add(new THREE.Vector3(0.7, 0, 0)));
      root.add(createCurveTube(outCurve.v0, outCurve.v1, outCurve.v2, 0x22c55e, 0.04));
    } else {
      const endOut = evalRes.allowedOutbound ? p2 : fwPos.clone().setY(1.0);
      outCurve = new THREE.QuadraticBezierCurve3(p1, new THREE.Vector3((p1.x + endOut.x) / 2, 2.1, (p1.z + endOut.z) / 2), endOut);
      root.add(createCurveTube(outCurve.v0, outCurve.v1, outCurve.v2, evalRes.allowedOutbound ? 0x22c55e : 0xef4444, 0.042));

      if (evalRes.allowedReturn) {
        retCurve = new THREE.QuadraticBezierCurve3(p2, new THREE.Vector3((p1.x + p2.x) / 2, 1.15, (p1.z + p2.z) / 2 + 0.55), p1);
        root.add(createCurveTube(retCurve.v0, retCurve.v1, retCurve.v2, 0x38bdf8, 0.036));
      }
    }

    outPacket = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      createCleanMaterial(evalRes.allowedOutbound ? 0x22c55e : 0xef4444, {
        emissive: evalRes.allowedOutbound ? 0x15803d : 0x991b1b,
        emissiveIntensity: 0.4,
      })
    );
    root.add(outPacket);

    if (retCurve) {
      retPacket = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 12),
        createCleanMaterial(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.4 })
      );
      root.add(retPacket);
    }

    const resBadge = label(
      evalRes.allowedOutbound ? (evalRes.allowedReturn ? 'ALLOW + RETURN' : 'PASS ONE-WAY') : 'DROP / BLOCKED',
      `${srcZone.toUpperCase()} → ${dstZone.toUpperCase()} :${port}`,
      evalRes.allowedOutbound ? (evalRes.allowedReturn ? '#065f46' : '#92400e') : '#991b1b',
      2.9,
      0.6
    );
    resBadge.position.set(0, 3.05, 0);
    root.add(resBadge);
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'onion');
    const nd = String(params.depthStyle ?? 'onion');
    const np = Number(params.peelCount ?? 0);
    const ns = (params.srcZone ?? 'private') as FirewallZone;
    const ndst = (params.dstZone ?? 'public') as FirewallZone;
    const na = (params.zpfAction ?? 'inspect') as ZpfAction;
    const nport = Number(params.port ?? 443);
    if (nm !== mode || nd !== depthStyle || np !== peelCount || ns !== srcZone || ndst !== dstZone || na !== zpfAction || nport !== port) {
      mode = nm;
      depthStyle = nd;
      peelCount = np;
      srcZone = ns;
      dstZone = ndst;
      zpfAction = na;
      port = nport;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (outPacket && outCurve) {
        const t = (elapsed * 0.58) % 1;
        outPacket.position.copy(outCurve.getPoint(t));
      }
      if (retPacket && retCurve) {
        const t = (elapsed * 0.58 + 0.5) % 1;
        retPacket.position.copy(retCurve.getPoint(t));
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
