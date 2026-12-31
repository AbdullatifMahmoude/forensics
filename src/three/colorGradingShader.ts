import * as THREE from 'three';

/**
 * Custom Filmic Color Grading ShaderPass:
 * - Subtle cool-slate shadows & warm-pearl highlights (split toning)
 * - Gentle micro-contrast & saturation lift
 * - Calm radial edge vignette so the 3D gallery stage feels grounded
 */
export const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uExposure: { value: 1.04 },
    uContrast: { value: 1.05 },
    uSaturation: { value: 1.06 },
    uVignette: { value: 0.24 },
    uShadowTint: { value: new THREE.Vector3(0.95, 0.98, 1.05) },
    uHighlightTint: { value: new THREE.Vector3(1.03, 1.01, 0.97) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uExposure;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb * uExposure;

      // Luminance
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

      // Split toning (cool slate shadows, warm pearl highlights)
      vec3 tint = mix(uShadowTint, uHighlightTint, smoothstep(0.18, 0.85, luma));
      col *= tint;

      // Soft contrast around neutral mid-grey
      col = (col - 0.5) * uContrast + 0.5;
      col = max(col, vec3(0.0));

      // Subtle saturation polish
      float luma2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma2), col, uSaturation);

      // Gentle radial gallery vignette
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.18, 0.72, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};
