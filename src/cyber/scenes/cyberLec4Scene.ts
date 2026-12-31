import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';
import { solveDiffieHellman } from '../math/cyberSim';

export const buildCyberLec4Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let dhStep = 0;
  let dhKey = '';
  let asymScenario = 'conf';
  let salted = true;
  let floatMeshes: THREE.Mesh[] = [];

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.2, 0.2);
    } else {
      camera.position.set(0, 5.1, 8.8);
    }
    controls.target.set(0, 1.0, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 2.0, h = 0.58) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 40, sub),
        side: THREE.DoubleSide,
      })
    );

  const rebuild = (params: Record<string, unknown>) => {
    clearGroup(root);
    floatMeshes = [];

    if (mode === 'dh') {
      const p = Number(params.dhP ?? 23);
      const g = Number(params.dhG ?? 5);
      const a = Number(params.dhA ?? 6);
      const b = Number(params.dhB ?? 15);
      const res = solveDiffieHellman(p, g, a, b);

      const mkVat = (x: number, color: number, title: string, sub: string, h = 1.6) => {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, h, 28),
          createCleanMaterial(color, { roughness: 0.35, metalness: 0.1 })
        );
        cyl.position.set(x, h / 2, 0);
        root.add(cyl);
        const l = label(title, sub, '#0f172a', 1.85, 0.56);
        l.position.set(x, h + 0.55, 0);
        root.add(l);
        return cyl;
      };

      // Shared public yellow base
      mkVat(-3.4, dhStep >= 3 ? 0x7c5806 : dhStep >= 1 ? 0xd97706 : 0xeab308, `ALICE`, dhStep >= 3 ? `S = ${res.sharedAlice}` : `a = ${res.a}`, 1.7);
      mkVat(0, 0xeab308, `PUBLIC`, `p=${res.p}, g=${res.g}`, 1.15);
      mkVat(3.4, dhStep >= 3 ? 0x7c5806 : dhStep >= 1 ? 0x059669 : 0xeab308, `BOB`, dhStep >= 3 ? `S = ${res.sharedBob}` : `b = ${res.b}`, 1.7);

      if (dhStep >= 2) {
        const t1 = createCurveTube(new THREE.Vector3(-2.6, 1.35, 0), new THREE.Vector3(0, 3.0, -0.6), new THREE.Vector3(2.6, 1.35, 0), 0xf97316, 0.045);
        const t2 = createCurveTube(new THREE.Vector3(2.6, 1.35, 0), new THREE.Vector3(0, 3.0, 0.6), new THREE.Vector3(-2.6, 1.35, 0), 0x10b981, 0.045);
        root.add(t1, t2);
        const mA = label(`A = ${res.A}`, 'g^a mod p', '#9a3412', 1.45, 0.48);
        mA.position.set(0, 3.3, -0.65);
        root.add(mA);
        const mB = label(`B = ${res.B}`, 'g^b mod p', '#065f46', 1.45, 0.48);
        mB.position.set(0, 3.3, 0.65);
        root.add(mB);
      }

      // Eve eavesdropping
      const eve = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.9, 6), createCleanMaterial(0x64748b));
      eve.position.set(0, 0.45, 2.55);
      root.add(eve);
      const eveLbl = label('EVE', 'Knows p,g,A,B only', '#334155', 1.85, 0.48);
      eveLbl.position.set(0, 1.35, 2.55);
      root.add(eveLbl);
      return;
    }

    if (mode === 'asym') {
      const aPos = new THREE.Vector3(-3.3, 0.9, 0);
      const bPos = new THREE.Vector3(3.3, 0.9, 0);
      const alice = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.1), createCleanMaterial(0x2563eb));
      alice.position.copy(aPos);
      root.add(alice);
      const bob = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 1.1), createCleanMaterial(0x059669));
      bob.position.copy(bPos);
      root.add(bob);

      const al = label('ALICE', 'Sender', '#1e40af', 1.5, 0.5);
      al.position.set(-3.3, 2.0, 0);
      root.add(al);
      const bl = label('BOB', 'Receiver', '#065f46', 1.5, 0.5);
      bl.position.set(3.3, 2.0, 0);
      root.add(bl);

      const encKey = asymScenario === 'conf' ? 'Bob PUBLIC' : asymScenario === 'auth' ? 'Alice PRIVATE' : 'Bob PUB + Alice PRIV';
      const decKey = asymScenario === 'conf' ? 'Bob PRIVATE' : asymScenario === 'auth' ? 'Alice PUBLIC' : 'Bob PRIV + Alice PUB';
      const color = asymScenario === 'conf' ? 0x2563eb : asymScenario === 'auth' ? 0xd97706 : 0x059669;

      const vault = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), createCleanMaterial(color, { emissive: color, emissiveIntensity: 0.28 }));
      vault.position.set(0, 1.5, 0);
      root.add(vault);
      floatMeshes.push(vault);

      root.add(createCurveTube(aPos, new THREE.Vector3(-1.6, 2.2, 0), new THREE.Vector3(0, 1.5, 0), color, 0.04));
      root.add(createCurveTube(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(1.6, 2.2, 0), bPos, color, 0.04));

      const k1 = label('ENCRYPT', encKey, '#0f172a', 2.0, 0.52);
      k1.position.set(-1.65, 2.65, 0);
      root.add(k1);
      const k2 = label('DECRYPT', decKey, '#0f172a', 2.0, 0.52);
      k2.position.set(1.65, 2.65, 0);
      root.add(k2);
      return;
    }

    // Hash + Salting vs Rainbow Table
    const users = [
      { name: 'User A', pwd: 'Pass@123', x: -2.6, salt: '9f2a' },
      { name: 'User B', pwd: 'Pass@123', x: 2.6, salt: '4c81' },
    ];
    users.forEach((u) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.1), createCleanMaterial(0x334155));
      box.position.set(u.x, 0.55, -1.2);
      root.add(box);
      const ul = label(u.name, u.pwd, '#1e293b', 1.6, 0.5);
      ul.position.set(u.x, 1.45, -1.2);
      root.add(ul);

      if (salted) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.9), createCleanMaterial(0x10b981));
        s.position.set(u.x, 0.45, 0.35);
        root.add(s);
        const sl = label('SALT', u.salt, '#065f46', 1.15, 0.42);
        sl.position.set(u.x, 1.15, 0.35);
        root.add(sl);
      }

      const hColor = salted ? (u.x < 0 ? 0x2563eb : 0x9333ea) : 0xef4444;
      const hashBox = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 1.0), createCleanMaterial(hColor));
      hashBox.position.set(u.x, 0.45, 2.0);
      root.add(hashBox);
      const hl = label(
        salted ? (u.x < 0 ? 'SHA: a81f...' : 'SHA: 7d02...') : 'SHA: 3e4b...',
        salted ? 'Unique Hash ✓' : 'IDENTICAL! ✗',
        salted ? '#1e3a8a' : '#991b1b',
        1.9,
        0.5
      );
      hl.position.set(u.x, 1.32, 2.0);
      root.add(hl);
    });

    const rb = label(salted ? 'RAINBOW TABLE BLOCKED' : 'RAINBOW TABLE MATCHES BOTH', salted ? 'Salted CSPRNG' : 'Vulnerable!', salted ? '#065f46' : '#991b1b', 3.4, 0.62);
    rb.position.set(0, 2.65, 1.8);
    root.add(rb);
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'dh');
    const ns = Number(params.dhStep ?? 3);
    const nk = `${params.dhP ?? 23}-${params.dhG ?? 5}-${params.dhA ?? 6}-${params.dhB ?? 15}`;
    const na = String(params.asymScenario ?? 'conf');
    const nsalt = Boolean(params.salted ?? true);
    if (nm !== mode || ns !== dhStep || nk !== dhKey || na !== asymScenario || nsalt !== salted) {
      mode = nm;
      dhStep = ns;
      dhKey = nk;
      asymScenario = na;
      salted = nsalt;
      rebuild(params);
    }
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      floatMeshes.forEach((m) => {
        m.rotation.y = elapsed * 1.1;
        m.position.y = 1.5 + Math.sin(elapsed * 2.2) * 0.1;
      });
    },
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
