import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

export const buildCyberLec2Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let malwareType = '';
  let mitmOn = false;
  let stepProgress = 0;

  let nodeMeshes: THREE.Mesh[] = [];
  let movingPacket: THREE.Mesh | null = null;
  let packetCurveA: THREE.QuadraticBezierCurve3 | null = null;
  let packetCurveB: THREE.QuadraticBezierCurve3 | null = null;
  let rootkitBurrow: THREE.Mesh | null = null;

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.5, 0.2);
    } else {
      camera.position.set(0, 5.2, 8.8);
    }
    controls.target.set(0, 0.9, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 1.65, h = 0.54) => {
    return new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 38, sub),
        side: THREE.DoubleSide,
      })
    );
  };

  const rebuild = () => {
    clearGroup(root);
    nodeMeshes = [];
    movingPacket = null;
    packetCurveA = null;
    packetCurveB = null;
    rootkitBurrow = null;

    if (mode === 'mitm') {
      const alicePos = new THREE.Vector3(-3.8, 0.85, 0);
      const routerPos = new THREE.Vector3(0, 0.85, 0);
      const bobPos = new THREE.Vector3(3.8, 0.85, 0);
      const evePos = new THREE.Vector3(0, 1.0, 2.75);

      const mkHost = (pos: THREE.Vector3, color: number, title: string, sub: string) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.1), createCleanMaterial(color, { roughness: 0.42 }));
        box.position.copy(pos);
        root.add(box);
        const l = label(title, sub, '#0f172a', 1.6, 0.52);
        l.position.set(pos.x, pos.y + 1.05, pos.z);
        root.add(l);
      };

      mkHost(alicePos, 0x2563eb, 'ALICE', 'Sender');
      mkHost(routerPos, 0x475569, 'ROUTER', 'Gateway');
      mkHost(bobPos, 0x059669, 'BOB', 'Receiver');

      if (!mitmOn) {
        packetCurveA = new THREE.QuadraticBezierCurve3(alicePos, new THREE.Vector3(-1.9, 1.9, 0), routerPos);
        packetCurveB = new THREE.QuadraticBezierCurve3(routerPos, new THREE.Vector3(1.9, 1.9, 0), bobPos);
        root.add(createCurveTube(alicePos, new THREE.Vector3(-1.9, 1.9, 0), routerPos, 0x22c55e, 0.04));
        root.add(createCurveTube(routerPos, new THREE.Vector3(1.9, 1.9, 0), bobPos, 0x22c55e, 0.04));
      } else {
        mkHost(evePos, 0xdc2626, 'ATTACKER', 'MitM Proxy');
        packetCurveA = new THREE.QuadraticBezierCurve3(alicePos, new THREE.Vector3(-2.1, 1.5, 2.0), evePos);
        packetCurveB = new THREE.QuadraticBezierCurve3(evePos, new THREE.Vector3(2.1, 1.5, 2.0), bobPos);
        root.add(createCurveTube(alicePos, new THREE.Vector3(-2.1, 1.5, 2.0), evePos, 0xef4444, 0.045));
        root.add(createCurveTube(evePos, new THREE.Vector3(2.1, 1.5, 2.0), bobPos, 0xf97316, 0.045));
        root.add(createRaySegment(alicePos, bobPos, 0.018, 0x475569, 0.35));
      }

      movingPacket = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.24, 0.24),
        createCleanMaterial(mitmOn ? 0xf59e0b : 0x38bdf8, {
          emissive: mitmOn ? 0xb45309 : 0x0284c7,
          emissiveIntensity: 0.45,
        })
      );
      root.add(movingPacket);
      return;
    }

    // Malware 3D Network Mesh (6 hosts)
    const positions = [
      new THREE.Vector3(-3.3, 0.65, -1.6),
      new THREE.Vector3(0, 0.65, -2.0),
      new THREE.Vector3(3.3, 0.65, -1.6),
      new THREE.Vector3(-3.1, 0.65, 1.7),
      new THREE.Vector3(0, 0.65, 1.2),
      new THREE.Vector3(3.1, 0.65, 1.7),
    ];

    const edges: [number, number][] = [
      [0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5],
    ];
    for (const [a, b] of edges) {
      root.add(createRaySegment(positions[a], positions[b], 0.032, 0x334155, 0.72));
    }

    positions.forEach((pos, idx) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.9, 1.0),
        createCleanMaterial(idx === 0 ? 0xdc2626 : 0x2563eb, { roughness: 0.44 })
      );
      m.position.copy(pos);
      m.userData.pick = { kind: 'host', index: idx };
      root.add(m);
      nodeMeshes.push(m);

      const lbl = label(idx === 0 ? 'HOST-0' : `HOST-${idx}`, idx === 0 ? 'Patient Zero' : 'Endpoint', idx === 0 ? '#7f1d1d' : '#1e293b', 1.32, 0.44);
      lbl.position.set(pos.x, 1.48, pos.z);
      root.add(lbl);
    });

    if (malwareType === 'rootkit') {
      rootkitBurrow = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.12, 12, 24),
        createCleanMaterial(0x9333ea, { emissive: 0x581c87, emissiveIntensity: 0.45 })
      );
      rootkitBurrow.rotation.x = Math.PI / 2;
      rootkitBurrow.position.set(positions[0].x, 0.12, positions[0].z);
      root.add(rootkitBurrow);
    }

    const badge = label(
      malwareType.toUpperCase(),
      malwareType === 'worm'
        ? 'Self-Replicates'
        : malwareType === 'trojan'
        ? 'No Self-Rep'
        : malwareType === 'virus'
        ? 'Needs Host File'
        : malwareType === 'rootkit'
        ? 'Hides in Kernel'
        : 'Encrypts Data',
      '#7f1d1d',
      2.6,
      0.66
    );
    badge.position.set(0, 2.75, 0);
    root.add(badge);
  };

  const apply = (params: Record<string, unknown>) => {
    const nextMode = String(params.mode ?? 'malware');
    const nextMalware = String(params.malwareType ?? 'worm');
    const nextMitm = Boolean(params.mitmEnabled ?? false);
    if (nextMode !== mode || nextMalware !== malwareType || nextMitm !== mitmOn) {
      mode = nextMode;
      malwareType = nextMalware;
      mitmOn = nextMitm;
      stepProgress = 0;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed, dt) => {
      if (mode === 'mitm' && movingPacket && packetCurveA && packetCurveB) {
        const t = (elapsed * 0.42) % 2;
        const pos = t < 1 ? packetCurveA.getPoint(t) : packetCurveB.getPoint(t - 1);
        movingPacket.position.copy(pos);
        movingPacket.rotation.y = elapsed * 2.2;
        const mat = movingPacket.material as THREE.MeshStandardMaterial;
        mat.color.setHex(mitmOn && t >= 1 ? 0xef4444 : 0x38bdf8);
        return;
      }

      if (mode === 'malware' && nodeMeshes.length > 0) {
        stepProgress = (stepProgress + dt * 0.65) % 6;
        nodeMeshes.forEach((m, idx) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          let infected = idx === 0;
          if (malwareType === 'worm') {
            infected = idx <= Math.floor(stepProgress);
          } else if (malwareType === 'virus') {
            infected = idx <= Math.floor(stepProgress * 0.6) && idx < 4;
          } else if (malwareType === 'ransomware') {
            infected = idx <= Math.floor(stepProgress * 1.15);
          } else if (malwareType === 'trojan') {
            infected = idx === 0;
          } else if (malwareType === 'rootkit') {
            infected = idx === 0;
          }

          if (infected) {
            const hex =
              malwareType === 'ransomware'
                ? 0xf59e0b
                : malwareType === 'rootkit'
                ? 0x9333ea
                : malwareType === 'trojan'
                ? 0xea580c
                : 0xdc2626;
            mat.color.setHex(hex);
            mat.emissive.setHex(hex);
            mat.emissiveIntensity = 0.25 + 0.12 * Math.sin(elapsed * 4 + idx);
          } else {
            mat.color.setHex(0x2563eb);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        });
        if (rootkitBurrow) {
          rootkitBurrow.rotation.z = elapsed * 1.8;
        }
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
