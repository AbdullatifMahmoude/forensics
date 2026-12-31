import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';

export const buildCyberLec3Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let floodType = 'syn';
  let mitigated = false;
  let vulnType = 'buffer';

  const ZOMBIE_COUNT = 12;
  const PACKET_COUNT = 24;
  let packetMesh: THREE.InstancedMesh | null = null;
  let packetPhases: number[] = [];
  let zombiePositions: THREE.Vector3[] = [];
  let targetPos = new THREE.Vector3(3.6, 0.9, 0);
  let shieldPos = new THREE.Vector3(1.8, 0.9, 0);
  let queueBar: THREE.Mesh | null = null;
  let dynamicMeshes: THREE.Mesh[] = [];
  const dummy = new THREE.Object3D();

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.8, 0.2);
    } else {
      camera.position.set(0.5, 5.8, 9.2);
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

  const rebuild = () => {
    clearGroup(root);
    packetMesh = null;
    queueBar = null;
    dynamicMeshes = [];
    zombiePositions = [];

    if (mode === 'ddos') {
      // Attacker + C2
      const atkPos = new THREE.Vector3(-4.5, 0.85, 0);
      const c2Pos = new THREE.Vector3(-2.6, 0.85, 0);
      const atk = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 6), createCleanMaterial(0xef4444));
      atk.position.copy(atkPos);
      root.add(atk);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.95), createCleanMaterial(0x9333ea));
      c2.position.copy(c2Pos);
      root.add(c2);
      root.add(createRaySegment(atkPos, c2Pos, 0.035, 0xef4444, 0.85));

      const c2Lbl = label('C2', 'Bot Handler', '#581c87', 1.4, 0.48);
      c2Lbl.position.set(-2.6, 1.95, 0);
      root.add(c2Lbl);

      // 12 Instanced Zombies
      const zGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
      const zMat = createCleanMaterial(0xf97316, { roughness: 0.45 });
      const zombies = new THREE.InstancedMesh(zGeo, zMat, ZOMBIE_COUNT);
      for (let i = 0; i < ZOMBIE_COUNT; i++) {
        const row = i % 4;
        const col = Math.floor(i / 4);
        const zp = new THREE.Vector3(-0.9 + col * 0.85, 0.5, (row - 1.5) * 1.45);
        zombiePositions.push(zp);
        dummy.position.copy(zp);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        zombies.setMatrixAt(i, dummy.matrix);
        root.add(createRaySegment(c2Pos, zp, 0.014, 0x7e22ce, 0.4));
      }
      root.add(zombies);

      // Target Server + Half-Open Queue Bar
      const server = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 1.4), createCleanMaterial(mitigated ? 0x059669 : 0x334155));
      server.position.copy(targetPos);
      root.add(server);
      const sLbl = label('TARGET', `${floodType.toUpperCase()} Flood`, mitigated ? '#065f46' : '#991b1b', 1.8, 0.55);
      sLbl.position.set(targetPos.x, 2.55, 0);
      root.add(sLbl);

      queueBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 2.2, 0.45),
        createCleanMaterial(mitigated ? 0x22c55e : 0xef4444, {
          emissive: mitigated ? 0x15803d : 0x991b1b,
          emissiveIntensity: 0.35,
        })
      );
      queueBar.position.set(targetPos.x + 1.15, 1.1, 0);
      root.add(queueBar);

      const qLbl = label(floodType === 'syn' ? 'SYN Queue' : 'CPU Load', mitigated ? 'Healthy' : 'Saturated', '#0f172a', 1.45, 0.46);
      qLbl.position.set(targetPos.x + 1.15, 2.55, 0);
      root.add(qLbl);

      if (mitigated) {
        const shield = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.8, 5.2),
          createCleanMaterial(0x38bdf8, { opacity: 0.35, emissive: 0x0284c7, emissiveIntensity: 0.25 })
        );
        shield.position.copy(shieldPos);
        root.add(shield);
      }

      // Instanced animated flood packets
      const pColor = floodType === 'syn' ? 0xef4444 : floodType === 'http' ? 0xf59e0b : floodType === 'udp' ? 0x38bdf8 : 0xa855f7;
      packetMesh = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        createCleanMaterial(pColor, { emissive: pColor, emissiveIntensity: 0.5 }),
        PACKET_COUNT
      );
      packetPhases = Array.from({ length: PACKET_COUNT }, (_, i) => i / PACKET_COUNT);
      root.add(packetMesh);
      return;
    }

    // Hardware & Software Vulnerabilities 3D Visualizer
    if (vulnType === 'buffer') {
      const cells = ['BUF[0]', 'BUF[1]', 'BUF[2]', 'BUF[3]', 'RET ADDR'];
      cells.forEach((c, idx) => {
        const isRet = idx === 4;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.62, 1.25),
          createCleanMaterial(isRet ? 0xdc2626 : 0x2563eb, {
            emissive: isRet ? 0x7f1d1d : 0x000000,
            emissiveIntensity: isRet ? 0.35 : 0,
          })
        );
        m.position.set(0, 0.4 + idx * 0.72, 0);
        root.add(m);
        dynamicMeshes.push(m);
        const l = label(c, isRet ? 'OVERWRITTEN!' : 'Stack Slot', isRet ? '#991b1b' : '#1e3a8a', 1.8, 0.44);
        l.position.set(0, 0.4 + idx * 0.72, 0.65);
        root.add(l);
      });
      return;
    }

    if (vulnType === 'rowhammer') {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 6; c++) {
          const isVictim = r === 1 && c === 3;
          const isAgg = r !== 1;
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 0.55, 0.7),
            createCleanMaterial(isVictim ? 0xef4444 : isAgg ? 0xf59e0b : 0x334155)
          );
          m.position.set((c - 2.5) * 0.9, 0.5, (r - 1) * 1.15);
          root.add(m);
          if (isVictim || isAgg) dynamicMeshes.push(m);
        }
      }
      const l = label('ROWHAMMER', 'RAM Bit Flip', '#991b1b', 2.4, 0.6);
      l.position.set(0, 2.2, 0);
      root.add(l);
      return;
    }

    if (vulnType === 'meltdown') {
      const user = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), createCleanMaterial(0x2563eb));
      user.position.set(-2.2, 0.9, 0);
      root.add(user);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 2.4, 2.4),
        createCleanMaterial(0xf59e0b, { opacity: 0.55 })
      );
      wall.position.set(0, 1.2, 0);
      root.add(wall);
      const kernel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), createCleanMaterial(0xdc2626));
      kernel.position.set(2.2, 0.9, 0);
      root.add(kernel);
      const leak = createRaySegment(new THREE.Vector3(-2.2, 1.1, 0), new THREE.Vector3(2.2, 1.1, 0), 0.08, 0xef4444, 0.9);
      root.add(leak);
      dynamicMeshes.push(leak);

      const ul = label('USER SPACE', 'Unprivileged', '#1e40af', 1.9, 0.52);
      ul.position.set(-2.2, 2.2, 0);
      root.add(ul);
      const kl = label('KERNEL RAM', 'Boundary Broken', '#991b1b', 1.9, 0.52);
      kl.position.set(2.2, 2.2, 0);
      root.add(kl);
      return;
    }

    // Spectre speculative branch leak
    const cpu = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.4), createCleanMaterial(0x475569));
    cpu.position.set(-2.8, 0.85, 0);
    root.add(cpu);
    const validBranch = createRaySegment(new THREE.Vector3(-2.0, 0.85, 0), new THREE.Vector3(2.8, 0.85, -1.5), 0.06, 0x22c55e, 0.85);
    const specBranch = createRaySegment(new THREE.Vector3(-2.0, 0.85, 0), new THREE.Vector3(2.8, 0.85, 1.5), 0.06, 0xef4444, 0.85);
    root.add(validBranch, specBranch);
    dynamicMeshes.push(specBranch);
    const l1 = label('VALID PATH', 'Committed', '#065f46', 1.8, 0.5);
    l1.position.set(2.8, 1.45, -1.5);
    root.add(l1);
    const l2 = label('SPECULATIVE', 'Cache Side-Channel', '#991b1b', 2.0, 0.5);
    l2.position.set(2.8, 1.45, 1.5);
    root.add(l2);
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'ddos');
    const nf = String(params.floodType ?? 'syn');
    const nmit = Boolean(params.mitigated ?? false);
    const nv = String(params.vulnType ?? 'buffer');
    if (nm !== mode || nf !== floodType || nmit !== mitigated || nv !== vulnType) {
      mode = nm;
      floodType = nf;
      mitigated = nmit;
      vulnType = nv;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed, dt) => {
      if (mode === 'ddos' && packetMesh && zombiePositions.length > 0) {
        const endX = mitigated ? shieldPos.x - 0.1 : targetPos.x - 0.7;
        for (let i = 0; i < PACKET_COUNT; i++) {
          packetPhases[i] = (packetPhases[i] + dt * (floodType === 'udp' ? 1.4 : 0.95)) % 1;
          const p = packetPhases[i];
          const src = zombiePositions[i % ZOMBIE_COUNT];
          const x = src.x + (endX - src.x) * p;
          const z = src.z + (0 - src.z) * p;
          const y = 0.55 + Math.sin(p * Math.PI) * 0.45;
          dummy.position.set(x, y, z);
          dummy.scale.setScalar(mitigated && p > 0.9 ? 0.3 : 1);
          dummy.updateMatrix();
          packetMesh.setMatrixAt(i, dummy.matrix);
        }
        packetMesh.instanceMatrix.needsUpdate = true;

        if (queueBar) {
          const fill = mitigated ? 0.22 + 0.05 * Math.sin(elapsed * 2) : 0.85 + 0.14 * Math.sin(elapsed * 5);
          queueBar.scale.y = fill;
          queueBar.position.y = 1.1 * fill;
        }
      } else if (mode === 'hardware_sw' && dynamicMeshes.length > 0) {
        if (vulnType === 'buffer') {
          const top = dynamicMeshes[dynamicMeshes.length - 1];
          top.position.x = Math.sin(elapsed * 5) * 0.08;
        } else {
          dynamicMeshes.forEach((m, idx) => {
            const mat = m.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
            if ('emissiveIntensity' in mat) {
              mat.emissiveIntensity = 0.2 + 0.25 * Math.sin(elapsed * 6 + idx);
            } else {
              mat.opacity = 0.45 + 0.45 * Math.sin(elapsed * 5);
            }
          });
        }
      }
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
