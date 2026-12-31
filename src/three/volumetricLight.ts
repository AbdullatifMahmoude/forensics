import * as THREE from 'three';

export interface VolumetricConeOptions {
  height?: number;
  topRadius?: number;
  bottomRadius?: number;
  color?: number;
  opacity?: number;
}

const VOL_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const VOL_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = abs(dot(normalize(vNormalView), viewDir));
    float edgeSoft = pow(fresnel, 2.0);
    float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
    float topBoost = mix(0.28, 1.0, vUv.y);
    float shimmer = 0.92 + 0.08 * sin(uTime * 1.4 + vUv.y * 8.0 + vUv.x * 6.2831);
    float alpha = edgeSoft * verticalFade * topBoost * shimmer * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Custom GLSL volumetric light cone with Fresnel soft edge & atmospheric shimmer.
 */
export function createVolumetricCone(opts: VolumetricConeOptions = {}): THREE.Mesh {
  const height = opts.height ?? 6.5;
  const topRadius = opts.topRadius ?? 0.38;
  const bottomRadius = opts.bottomRadius ?? 3.6;
  const color = opts.color ?? 0x93c5fd;
  const opacity = opts.opacity ?? 0.12;

  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 36, 1, true);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: VOL_VERT,
    fragmentShader: VOL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.isVolumetric = true;
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Oriented volumetric beam connecting any two 3D points (optics, sun rays, verification lasers).
 */
export function createVolumetricBeam(
  from: THREE.Vector3,
  to: THREE.Vector3,
  radiusTop = 0.06,
  radiusBottom = 0.14,
  color = 0x60a5fa,
  opacity = 0.32
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.05, dir.length());
  const mesh = createVolumetricCone({
    height: len,
    topRadius: radiusTop,
    bottomRadius: radiusBottom,
    color,
    opacity,
  });
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  return mesh;
}

interface PhotonSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
}

/**
 * Procedural instanced floating light motes drifting inside studio volumetric lights.
 */
export function createInstancedPhotons(
  count = 110,
  spreadXZ = 6.5,
  minY = 0.35,
  maxY = 5.4,
  color = 0xdbeafe
): THREE.InstancedMesh {
  const geo = new THREE.IcosahedronGeometry(0.032, 0);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const seeds: PhotonSeed[] = [];
  let s = 202607;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    seeds.push({
      x: (rand() - 0.5) * spreadXZ * 2,
      y: minY + rand() * (maxY - minY),
      z: (rand() - 0.5) * spreadXZ * 2,
      speed: 0.25 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      scale: 0.55 + rand() * 1.1,
    });
  }
  mesh.userData.photonSeeds = seeds;
  mesh.userData.isPhotons = true;
  animateInstancedPhotons(mesh, 0);
  return mesh;
}

const _dummy = new THREE.Object3D();

export function animateInstancedPhotons(mesh: THREE.InstancedMesh, elapsed: number): void {
  const seeds = mesh.userData.photonSeeds as PhotonSeed[] | undefined;
  if (!seeds) return;
  for (let i = 0; i < seeds.length; i++) {
    const p = seeds[i];
    _dummy.position.set(
      p.x + Math.sin(elapsed * p.speed + p.phase) * 0.25,
      p.y + Math.cos(elapsed * p.speed * 0.8 + p.phase) * 0.18,
      p.z + Math.cos(elapsed * p.speed * 0.6 + p.phase) * 0.25
    );
    const pulse = 0.72 + 0.35 * Math.sin(elapsed * 2.1 + p.phase);
    _dummy.scale.setScalar(p.scale * pulse);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function updateVolumetricUniforms(root: THREE.Object3D, elapsed: number): void {
  root.traverse((obj) => {
    if (obj.userData?.isVolumetric && obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.ShaderMaterial;
      if (mat.uniforms?.uTime) {
        mat.uniforms.uTime.value = elapsed;
      }
    }
    if (obj.userData?.isPhotons && obj instanceof THREE.InstancedMesh) {
      animateInstancedPhotons(obj, elapsed);
    }
  });
}
