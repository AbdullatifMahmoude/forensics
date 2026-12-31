import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Grid2X2, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { disposeObject3D } from '../three/sceneUtils';

export interface PickEvent {
  kind: string;
  index?: number;
  stage?: number;
  r?: number;
  c?: number;
  i?: number;
  j?: number;
  instanceId?: number;
}

export interface SceneController {
  update: (params: Record<string, unknown>) => void;
  animate?: (elapsed: number, dt: number) => void;
  resetCamera?: () => void;
  setCameraView?: (view: 'iso' | 'top') => void;
  dispose?: () => void;
}

export type SceneBuilder = (
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  initialParams: Record<string, unknown>
) => SceneController;

interface ThreeViewportProps {
  sceneKey: string;
  builder: SceneBuilder;
  params: Record<string, unknown>;
  statusPill?: string;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onPick?: (event: PickEvent) => void;
  showTopViewToggle?: boolean;
}

function resolvePickMeta(obj: THREE.Object3D | null): PickEvent | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.pick) return cur.userData.pick as PickEvent;
    cur = cur.parent;
  }
  return null;
}

export function ThreeViewport({
  sceneKey,
  builder,
  params,
  statusPill,
  expanded,
  onToggleExpand,
  onPick,
  showTopViewToggle,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const paramsRef = useRef<Record<string, unknown>>(params);
  const onPickRef = useRef(onPick);
  paramsRef.current = params;
  onPickRef.current = onPick;

  const [camView, setCamView] = useState<'iso' | 'top'>('iso');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(10, container.clientWidth);
    const height = Math.max(10, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'default',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111622);

    // Lightweight calm 3-point lighting (no PMREM, no bloom, no glare)
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(6, 11, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.62);
    fillLight.position.set(-7, 5, -6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.34);
    rimLight.position.set(0, 4, -10);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(6, 5, 8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 28;
    controls.minDistance = 1.8;
    controls.maxPolarAngle = Math.PI * 0.485;

    const controller = builder(scene, camera, controls, paramsRef.current);
    controllerRef.current = controller;

    // Lightweight direct pointer raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getPickHit = (e: PointerEvent): { meta: PickEvent; instanceId?: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pickRoots: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (obj.userData?.pick) pickRoots.push(obj);
      });
      if (pickRoots.length === 0) return null;
      const hits = raycaster.intersectObjects(pickRoots, true);
      for (const hit of hits) {
        const meta = resolvePickMeta(hit.object);
        if (meta) return { meta, instanceId: hit.instanceId };
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!onPickRef.current) return;
      const hit = getPickHit(e);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!onPickRef.current) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const hit = getPickHit(e);
      if (!hit) return;
      onPickRef.current({ ...hit.meta, instanceId: hit.instanceId });
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(10, Math.floor(entry.contentRect.width));
      const h = Math.max(10, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      controller.animate?.(clock.elapsedTime, dt);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controller.dispose?.();
      controllerRef.current = null;
      disposeObject3D(scene);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sceneKey, builder]);

  useEffect(() => {
    controllerRef.current?.update(params);
  }, [params]);

  const handleReset = () => {
    setCamView('iso');
    controllerRef.current?.resetCamera?.();
  };

  const handleToggleTopView = () => {
    const next = camView === 'iso' ? 'top' : 'iso';
    setCamView(next);
    controllerRef.current?.setCameraView?.(next);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#111622] select-none rounded-[inherit]">
      <div ref={containerRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Clean minimal camera toolbar */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={handleReset}
          title="إعادة ضبط الكاميرا"
          className="viewport-pill h-8 w-8 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {showTopViewToggle && (
          <button
            type="button"
            onClick={handleToggleTopView}
            title={camView === 'top' ? 'منظور ثلاثي الأبعاد' : 'منظور علوي للمصفوفة'}
            className={`viewport-pill h-8 px-2.5 flex items-center gap-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
              camView === 'top' ? 'bg-white text-slate-900 border-white' : 'hover:bg-white/15'
            }`}
          >
            <Grid2X2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{camView === 'top' ? '3D' : 'علوي'}</span>
          </button>
        )}

        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'تصغير المشهد' : 'تكبير المشهد'}
            className="viewport-pill h-8 w-8 flex items-center justify-center rounded-full hover:bg-white/15 transition-colors cursor-pointer lg:hidden"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {statusPill && (
        <div className="absolute bottom-3 inset-x-3 flex justify-center pointer-events-none z-10">
          <div className="viewport-pill px-3.5 py-1 rounded-full text-[11px] font-medium truncate max-w-full">
            {statusPill}
          </div>
        </div>
      )}
    </div>
  );
}
