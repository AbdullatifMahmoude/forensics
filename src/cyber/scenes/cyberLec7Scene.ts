import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

export const buildCyberLec7Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let chmodKey = '764';
  let originalDeleted = false;
  let hardened = false;
  let pulseMeshes: THREE.Mesh[] = [];

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.2, 0.2);
    } else {
      camera.position.set(0, 5.2, 8.6);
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
    pulseMeshes = [];

    if (mode === 'perms') {
      const roles = ['OWNER (u)', 'GROUP (g)', 'OTHERS (o)'];
      const bits = [4, 2, 1];
      const names = ['r', 'w', 'x'];
      const digits = chmodKey.split('').map((ch) => Math.max(0, Math.min(7, Number(ch) || 0)));

      // Top chmod rwx 3x3 cube grid
      digits.forEach((d, rIdx) => {
        const z = (rIdx - 1) * 1.45 - 0.8;
        const rl = label(roles[rIdx], `Octal ${d}`, '#0f172a', 1.65, 0.46);
        rl.position.set(-2.9, 0.75, z);
        root.add(rl);

        bits.forEach((b, bIdx) => {
          const on = (d & b) !== 0;
          const x = (bIdx - 1) * 1.45;
          const cube = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, on ? 1.15 : 0.35, 0.95),
            createCleanMaterial(on ? (bIdx === 0 ? 0x2563eb : bIdx === 1 ? 0xd97706 : 0x059669) : 0x334155, {
              emissive: on ? 0x1e293b : 0x000000,
              emissiveIntensity: 0.25,
            })
          );
          cube.position.set(x, on ? 0.58 : 0.18, z);
          cube.userData.pick = { kind: 'chmodBit', r: rIdx, c: bIdx };
          root.add(cube);

          const bl = label(names[bIdx].toUpperCase(), on ? `ON (${b})` : 'OFF (0)', on ? '#1e3a8a' : '#1e293b', 0.92, 0.4);
          bl.position.set(x, (on ? 1.15 : 0.35) + 0.34, z);
          root.add(bl);
        });
      });

      // Bottom Hard Link vs Symlink demo
      const inodePos = new THREE.Vector3(2.9, 0.65, 0.6);
      const inode = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.9, 20), createCleanMaterial(0x10b981));
      inode.position.copy(inodePos);
      root.add(inode);
      const il = label('INODE #42', 'File Data Safe!', '#065f46', 1.65, 0.44);
      il.position.set(2.9, 1.48, 0.6);
      root.add(il);

      const hardPos = new THREE.Vector3(1.8, 0.45, 2.3);
      const hard = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.75), createCleanMaterial(0x2563eb));
      hard.position.copy(hardPos);
      root.add(hard);
      root.add(createRaySegment(hardPos, inodePos, 0.04, 0x22c55e, 0.9));
      const hl = label('Hard Link', 'OK! Points inode', '#1e40af', 1.5, 0.42);
      hl.position.set(1.8, 1.05, 2.3);
      root.add(hl);

      const symPos = new THREE.Vector3(3.9, 0.45, 2.3);
      const sym = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.75), createCleanMaterial(originalDeleted ? 0xdc2626 : 0xf59e0b));
      sym.position.copy(symPos);
      root.add(sym);
      root.add(createRaySegment(symPos, new THREE.Vector3(2.9, 0.45, -1.0), 0.03, originalDeleted ? 0xef4444 : 0xf59e0b, originalDeleted ? 0.35 : 0.8));
      const sl = label('Symlink', originalDeleted ? 'BROKEN!' : 'Path → orig', originalDeleted ? '#991b1b' : '#92400e', 1.5, 0.42);
      sl.position.set(3.9, 1.05, 2.3);
      root.add(sl);

      const orig = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.55, 0.75),
        createCleanMaterial(originalDeleted ? 0x475569 : 0x059669, { opacity: originalDeleted ? 0.3 : 1 })
      );
      orig.position.set(2.9, 0.45, -1.1);
      root.add(orig);
      const ol = label(originalDeleted ? 'DELETED' : 'orig.txt', originalDeleted ? 'rm orig.txt' : 'Target File', originalDeleted ? '#475569' : '#065f46', 1.5, 0.42);
      ol.position.set(2.9, 1.05, -1.1);
      root.add(ol);
      return;
    }

    // Well-Known Ports & Hardening + Endpoint TPM/Faraday Shield
    const ports = [
      { p: '22 SSH', safe: true, x: -3.2 },
      { p: '23 Telnet', safe: false, x: -1.6 },
      { p: '21 FTP', safe: false, x: 0 },
      { p: '80 HTTP', safe: false, x: 1.6 },
      { p: '443 HTTPS', safe: true, x: 3.2 },
    ];
    ports.forEach((pt) => {
      const closed = hardened && !pt.safe;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, closed ? 0.35 : 1.35, 1.2),
        createCleanMaterial(closed ? 0x334155 : pt.safe ? 0x059669 : 0xdc2626)
      );
      box.position.set(pt.x, closed ? 0.18 : 0.68, -0.5);
      root.add(box);
      if (!pt.safe && !closed) pulseMeshes.push(box);

      const l = label(pt.p, closed ? 'BLOCKED (UFW)' : pt.safe ? 'ALLOWED' : 'EXPOSED!', closed ? '#334155' : pt.safe ? '#065f46' : '#991b1b', 1.45, 0.48);
      l.position.set(pt.x, (closed ? 0.35 : 1.35) + 0.48, -0.5);
      root.add(l);
    });

    if (hardened) {
      const tpm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 1.2), createCleanMaterial(0x2563eb, { emissive: 0x1d4ed8, emissiveIntensity: 0.25 }));
      tpm.position.set(0, 0.45, 1.9);
      root.add(tpm);
      const tl = label('TPM + BitLocker', 'FDE Hardware Root', '#1e40af', 2.2, 0.48);
      tl.position.set(0, 1.2, 1.9);
      root.add(tl);
    }

    const badge = label(hardened ? 'HARDENED LINUX HOST' : 'DEFAULT EXPOSED PORTS', hardened ? 'UFW + Least Privilege' : 'Disable Telnet/FTP!', hardened ? '#065f46' : '#991b1b', 3.0, 0.58);
    badge.position.set(0, 2.75, -0.5);
    root.add(badge);
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'perms');
    const nc = String(params.chmodOctal ?? '764');
    const nd = Boolean(params.originalDeleted ?? false);
    const nh = Boolean(params.hardened ?? false);
    if (nm !== mode || nc !== chmodKey || nd !== originalDeleted || nh !== hardened) {
      mode = nm;
      chmodKey = nc;
      originalDeleted = nd;
      hardened = nh;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      pulseMeshes.forEach((m, i) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0x991b1b);
        mat.emissiveIntensity = 0.15 + 0.25 * Math.sin(elapsed * 5 + i);
      });
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
