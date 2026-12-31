import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../../three/sceneUtils';
import { SHARED_RESPONSIBILITY_MATRIX, type CloudModel } from '../math/cyberSim';

export const buildCyberLec8Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let mode = '';
  let cloudModel: CloudModel = 'iaas';
  let microseg = true;

  const setView = (view: 'iso' | 'top') => {
    if (view === 'top') {
      camera.position.set(0, 12.6, 0.2);
    } else {
      camera.position.set(4.5, 5.2, 8.2);
    }
    controls.target.set(0, 1.5, 0);
    controls.update();
  };
  setView('iso');

  const label = (text: string, sub: string, bg: string, w = 2.0, h = 0.5) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(text, bg, '#ffffff', '#334155', 36, sub),
        side: THREE.DoubleSide,
      })
    );

  const rebuild = () => {
    clearGroup(root);

    if (mode === 'virt') {
      const cols = [
        { x: -3.2, title: 'TYPE I', sub: 'Bare-Metal', layers: ['Hardware', 'Hypervisor', 'Guest VMs'] },
        { x: -1.0, title: 'TYPE II', sub: 'Hosted App', layers: ['Hardware', 'Host OS', 'Hypervisor', 'Guest VMs'] },
        { x: 1.2, title: 'CONTAINERS', sub: 'Docker / K8s', layers: ['Hardware', 'Host OS', 'Engine', 'App+Deps'] },
        { x: 3.4, title: 'EDGE→FOG', sub: 'Low Latency', layers: ['Sensors/Edge', 'Fog Gateway', 'Cloud DC'] },
      ];
      cols.forEach((col, cIdx) => {
        col.layers.forEach((ly, i) => {
          const color = cIdx === 3 ? (i === 0 ? 0x10b981 : i === 1 ? 0x0ea5e9 : 0x4f46e5) : i === 0 ? 0x334155 : i === 1 ? 0x2563eb : i === 2 ? 0x0f766e : 0xf59e0b;
          const m = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 1.45), createCleanMaterial(color));
          m.position.set(col.x, 0.4 + i * 0.68, 0);
          root.add(m);
          const l = label(ly, '', '#0f172a', 1.65, 0.34);
          l.position.set(col.x, 0.4 + i * 0.68, 0.76);
          root.add(l);
        });
        const top = label(col.title, col.sub, '#1e293b', 1.85, 0.48);
        top.position.set(col.x, 0.6 + col.layers.length * 0.68 + 0.35, 0);
        root.add(top);
      });
      return;
    }

    // Shared Responsibility 7-Layer Tower (exact Lec 8 slide 15 table)
    const reversed = [...SHARED_RESPONSIBILITY_MATRIX].reverse(); // bottom=Physical, top=Data
    reversed.forEach((row, idx) => {
      const owner = row[cloudModel];
      const color = owner === 'Client' ? 0x2563eb : owner === 'Shared' ? 0xf59e0b : 0x059669;
      const bg = owner === 'Client' ? '#1e40af' : owner === 'Shared' ? '#b45309' : '#065f46';
      const y = 0.35 + idx * 0.58;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.48, 2.2),
        createCleanMaterial(color, { roughness: 0.42 })
      );
      slab.position.set(0, y, 0);
      root.add(slab);
      const l = label(row.layer, owner.toUpperCase(), bg, 2.75, 0.42);
      l.position.set(0, y, 1.14);
      root.add(l);
    });

    const head = label(cloudModel.toUpperCase(), 'Blue=Client • Amber=Shared • Green=CSP', '#0f172a', 3.4, 0.55);
    head.position.set(0, 4.7, 0);
    root.add(head);

    if (microseg) {
      const wall1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 2.6), createCleanMaterial(0x38bdf8, { opacity: 0.55 }));
      wall1.position.set(-2.6, 0.85, 0);
      const wall2 = wall1.clone();
      wall2.position.set(2.6, 0.85, 0);
      root.add(wall1, wall2);
      root.add(createRaySegment(new THREE.Vector3(-3.3, 0.85, 0), new THREE.Vector3(-2.65, 0.85, 0), 0.05, 0xef4444, 0.85));
      const ml = label('Microseg', 'Blocks Lateral', '#0369a1', 1.45, 0.42);
      ml.position.set(-2.9, 1.95, 0);
      root.add(ml);
    }
  };

  const apply = (params: Record<string, unknown>) => {
    const nm = String(params.mode ?? 'shared');
    const ncm = (params.cloudModel ?? 'iaas') as CloudModel;
    const nms = Boolean(params.microseg ?? true);
    if (nm !== mode || ncm !== cloudModel || nms !== microseg) {
      mode = nm;
      cloudModel = ncm;
      microseg = nms;
      rebuild();
    }
  };

  apply(initialParams);

  return {
    update: apply,
    resetCamera: () => setView('iso'),
    setCameraView: setView,
  };
};
