import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import { disposeObject3D } from '../three/sceneUtils';

export interface SceneController {
  update: (params: Record<string, unknown>) => void;
  animate?: (elapsed: number, dt: number) => void;
  resetCamera?: () => void;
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
}

export function ThreeViewport({
  sceneKey,
  builder,
  params,
  statusPill,
  expanded,
  onToggleExpand,
}: ThreeViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const paramsRef = useRef<Record<string, unknown>>(params);
  paramsRef.current = params;

  const defaultCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(6, 5, 8));
  const defaultTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.5, 0));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(10, container.clientWidth);
    const height = Math.max(10, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.022);

    // Realistic studio reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Base studio lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(7, 11, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.75);
    rimLight.position.set(-8, 5, -7);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(6, 5, 8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 32;
    controls.minDistance = 1.8;
    controls.maxPolarAngle = Math.PI * 0.49;

    const controller = builder(scene, camera, controls, paramsRef.current);
    controllerRef.current = controller;
    defaultCamPosRef.current.copy(camera.position);
    defaultTargetRef.current.copy(controls.target);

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
      const elapsed = clock.elapsedTime;
      controller.animate?.(elapsed, dt);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controller.dispose?.();
      controllerRef.current = null;
      disposeObject3D(scene);
      envTex.dispose();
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
    controllerRef.current?.resetCamera?.();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070B14] select-none">
      <div ref={containerRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Minimal top-right camera controls (never cluttered) */}
      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={handleReset}
          title="إعادة ضبط الكاميرا"
          className="glass-pill p-2 rounded-lg text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'تصغير المشهد' : 'تكبير المشهد'}
            className="glass-pill p-2 rounded-lg text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors cursor-pointer lg:hidden"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Single compact non-intrusive status pill at bottom edge */}
      {statusPill && (
        <div className="absolute bottom-2.5 inset-x-3 flex justify-center pointer-events-none z-10">
          <div className="glass-pill px-3 py-1 rounded-full text-[11px] sm:text-xs font-medium text-cyan-200 border border-cyan-500/25 truncate max-w-full">
            {statusPill}
          </div>
        </div>
      )}
    </div>
  );
}
