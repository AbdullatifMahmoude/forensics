import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

export const buildCyberLec6Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let adminMode = false;
  let showAds = true;
  let showMalwarePid = true;
  let selectedIdx = 0;
  let alertRay: THREE.Mesh | null = null;

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.2, 0.2);
    } else {
      camera.position.set(4.5, 4.8, 7.6);
    }
    controls.target.set(0, 1.4, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 2.4, h = 0.56) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 38, sub),
        side: THREE.DoubleSide,
      })
    );

  const rebuild = () => {
    clearGroup(root);
    alertRay = null;

    if (mode === 'arch') {
      const stack = [
        { name: 'HARDWARE', sub: 'CPU / RAM / Disk', y: 0.4, color: 0x334155, bg: '#1e293b' },
        { name: 'HAL', sub: 'Hardware Abstraction', y: 1.25, color: 0x4f46e5, bg: '#3730a3' },
        { name: 'KERNEL MODE', sub: 'Full Hardware Access', y: 2.15, color: 0xdc2626, bg: '#991b1b' },
        {
          name: 'USER MODE',
          sub: adminMode ? 'ADMIN ELEVATED (RISKY!)' : 'Isolated App Space',
          y: 3.15,
          color: adminMode ? 0xf59e0b : 0x2563eb,
          bg: adminMode ? '#b45309' : '#1e40af',
        },
      ];

      stack.forEach((s, idx) => {
        const isSel = selectedIdx === idx;
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.62, 2.4),
          createCleanMaterial(s.color, {
            emissive: isSel || (idx === 3 && adminMode) ? s.color : 0x000000,
            emissiveIntensity: isSel ? 0.3 : idx === 3 && adminMode ? 0.28 : 0,
            roughness: 0.44,
          })
        );
        block.position.set(0, s.y, 0);
        block.userData.pick = { kind: 'layer', index: idx };
        root.add(block);
        const l = label(s.name, s.sub, s.bg, 2.6, 0.5);
        l.position.set(0, s.y, 1.25);
        l.userData.pick = { kind: 'layer', index: idx };
        root.add(l);
      });

      // Protection wall between User & Kernel
      if (!adminMode) {
        const barrier = new THREE.Mesh(
          new THREE.BoxGeometry(4.8, 0.12, 2.8),
          createCleanMaterial(0x10b981, { opacity: 0.72 })
        );
        barrier.position.set(0, 2.66, 0);
        root.add(barrier);
      }
      return;
    }

    if (mode === 'ntfs') {
      const sectors = [
        { name: 'BOOT', sub: 'Points to MFT', x: -3.5, w: 1.35, color: 0x0f766e },
        { name: 'MFT', sub: 'File Records', x: -1.8, w: 1.7, color: 0x2563eb },
        { name: 'SYS', sub: 'Hidden Meta', x: 0.05, w: 1.5, color: 0x475569 },
        { name: 'FILES', sub: 'test.txt ($DATA)', x: 1.9, w: 1.8, color: 0x059669 },
        { name: 'BACKUP', sub: 'Boot Copy', x: 3.65, w: 1.3, color: 0x0f766e },
      ];
      sectors.forEach((s, idx) => {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(s.w, 1.15, 2.0),
          createCleanMaterial(s.color, {
            emissive: selectedIdx === idx ? s.color : 0x000000,
            emissiveIntensity: selectedIdx === idx ? 0.3 : 0,
          })
        );
        box.position.set(s.x, 0.65, 0);
        box.userData.pick = { kind: 'sector', index: idx };
        root.add(box);
        const l = label(s.name, s.sub, '#0f172a', Math.max(1.25, s.w), 0.5);
        l.position.set(s.x, 1.65, 0);
        root.add(l);
      });

      if (showAds) {
        const ads = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.65, 0.9),
          createCleanMaterial(0xef4444, { emissive: 0x991b1b, emissiveIntensity: 0.35 })
        );
        ads.position.set(1.9, 0.5, 1.85);
        root.add(ads);
        root.add(createRaySegment(new THREE.Vector3(1.9, 0.55, 0.95), new THREE.Vector3(1.9, 0.55, 1.4), 0.05, 0xef4444, 0.9));
        const al = label('test.txt:ADS', 'Hidden Stream', '#991b1b', 1.8, 0.48);
        al.position.set(1.9, 1.25, 1.85);
        root.add(al);
      }
      return;
    }

    // netstat -abno & WMI Stealth Monitor
    const procs = [
      { name: 'chrome.exe', pid: 'PID 2048', port: ':443', bad: false, z: -1.6 },
      { name: 'svchost.exe', pid: 'PID 884', port: ':445 SMB', bad: false, z: 0 },
      { name: 'updater?.exe', pid: 'PID 6612', port: ':4444 C2!', bad: true, z: 1.6 },
    ];
    procs.forEach((p, idx) => {
      if (p.bad && !showMalwarePid) return;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.78, 1.0),
        createCleanMaterial(p.bad ? 0xdc2626 : 0x2563eb)
      );
      box.position.set(-2.5, 0.55, p.z);
      box.userData.pick = { kind: 'proc', index: idx };
      root.add(box);
      const l = label(p.name, p.pid, p.bad ? '#991b1b' : '#1e3a8a', 1.85, 0.48);
      l.position.set(-2.5, 1.32, p.z);
      root.add(l);

      const sock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.7, 16),
        createCleanMaterial(p.bad ? 0xef4444 : 0x059669)
      );
      sock.position.set(2.5, 0.5, p.z);
      root.add(sock);
      const sl = label(p.port, p.bad ? 'Suspicious' : 'ESTABLISHED', p.bad ? '#7f1d1d' : '#065f46', 1.65, 0.48);
      sl.position.set(2.5, 1.25, p.z);
      root.add(sl);

      const ray = createRaySegment(new THREE.Vector3(-1.6, 0.55, p.z), new THREE.Vector3(2.0, 0.55, p.z), p.bad ? 0.065 : 0.035, p.bad ? 0xef4444 : 0x22c55e, 0.85);
      root.add(ray);
      if (p.bad) alertRay = ray;
    });

    const cmd = label('netstat -abno', 'Links Port → PID', '#0f172a', 2.5, 0.56);
    cmd.position.set(0, 2.55, 0);
    root.add(cmd);
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'arch');
    const na = Boolean(params.adminMode ?? false);
    const nads = Boolean(params.showAds ?? true);
    const nmw = Boolean(params.showMalwarePid ?? true);
    const ns = Number(params.selectedIdx ?? 0);
    if (nm !== mode || na !== adminMode || nads !== showAds || nmw !== showMalwarePid || ns !== selectedIdx) {
      mode = nm;
      adminMode = na;
      showAds = nads;
      showMalwarePid = nmw;
      selectedIdx = ns;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      if (alertRay) {
        (alertRay.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.45 * Math.sin(elapsed * 7);
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
