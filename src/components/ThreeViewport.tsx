import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Grid2X2, Maximize2, Minimize2, RotateCcw, Sparkles } from 'lucide-react';
import { disposeObject3D } from '../three/sceneUtils';
import { ColorGradingShader } from '../three/colorGradingShader';
import { updateVolumetricUniforms } from '../three/volumetricLight';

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
  const fxRef = useRef(true);
  paramsRef.current = params;
  onPickRef.current = onPick;

  const [fxEnabled, setFxEnabled] = useState(true);
  const [camView, setCamView] = useState<'iso' | 'top'>('iso');
  fxRef.current = fxEnabled;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(10, container.clientWidth);
    const height = Math.max(10, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f19);
    scene.fog = new THREE.FogExp2(0x0b0f19, 0.02);

    // Studio IBL environment for clearcoat & PBR metal reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced calm studio lighting
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x111827, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    keyLight.position.set(7, 12, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(6, 5, 8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 30;
    controls.minDistance = 1.6;
    controls.maxPolarAngle = Math.PI * 0.485;

    const controller = builder(scene, camera, controls, paramsRef.current);
    controllerRef.current = controller;

    // Post-Processing Pipeline: Render -> Emissive UnrealBloom -> Filmic Color Grading -> OutputPass
    let renderTarget: THREE.WebGLRenderTarget;
    try {
      renderTarget = new THREE.WebGLRenderTarget(width * dpr, height * dpr, {
        type: THREE.HalfFloatType,
        samples: renderer.capabilities.isWebGL2 ? 4 : 0,
      });
    } catch {
      renderTarget = new THREE.WebGLRenderTarget(width * dpr, height * dpr, {
        type: THREE.HalfFloatType,
      });
    }

    const composer = new EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.34, // calm refined bloom strength
      0.55, // soft radius
      0.86  // high threshold so only HDR emissives glow
    );
    const gradingPass = new ShaderPass(ColorGradingShader);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(gradingPass);
    composer.addPass(outputPass);

    // Direct 3D Raycasting for hands-on practical click/tap interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getPickHit = (e: PointerEvent): THREE.Intersection | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const pickables: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (obj.userData?.pick) pickables.push(obj);
      });
      if (pickables.length === 0) return null;
      const hits = raycaster.intersectObjects(pickables, false);
      return hits.length > 0 ? hits[0] : null;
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
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // user was orbiting, not clicking
      const hit = getPickHit(e);
      if (!hit) return;
      const meta = hit.object.userData.pick as PickEvent;
      onPickRef.current({ ...meta, instanceId: hit.instanceId });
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
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      updateVolumetricUniforms(scene, elapsed);
      controller.animate?.(elapsed, dt);
      controls.update();
      if (fxRef.current) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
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
      envTex.dispose();
      bloomPass.dispose();
      composer.dispose();
      renderTarget.dispose();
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
    <div className="relative w-full h-full overflow-hidden bg-[#0b0f19] select-none rounded-[inherit]">
      <div ref={containerRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

      {/* Minimal refined camera & FX toolbar */}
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

        <button
          type="button"
          onClick={() => setFxEnabled((v) => !v)}
          title={fxEnabled ? 'إيقاف Bloom & Color Grading' : 'تفعيل Bloom & Color Grading'}
          className={`viewport-pill h-8 px-2.5 flex items-center gap-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
            fxEnabled ? 'text-amber-200 border-amber-300/35' : 'opacity-65 hover:opacity-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">FX</span>
        </button>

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

      {/* Single calm status pill at bottom edge */}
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
