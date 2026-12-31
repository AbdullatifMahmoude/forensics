import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import {
  DEFAULT_DWT_ALPHA,
  DEFAULT_DWT_IMAGE,
  DEFAULT_DWT_WATERMARK,
  DEFAULT_LSB_BITS,
  DEFAULT_LSB_PIXELS,
  DEFAULT_SS_ALPHA,
  DEFAULT_SS_PN,
  DEFAULT_SS_SIGNAL,
  DEFAULT_SS_W,
  solveDWT,
  solveLSB,
  solveSpreadSpectrum,
} from '../../math/forensicsMath';

export const buildLec2Scene: SceneBuilder = (scene, camera, controls, initialParams) => {
  scene.add(createStudioFloor(12));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let animatedItems: THREE.Object3D[] = [];

  const setDefaultCamera = (mode: string) => {
    if (mode === 'lsb') {
      camera.position.set(5.4, 4.6, 6.2);
      controls.target.set(0, 1.8, 0);
    } else if (mode === 'dwt') {
      camera.position.set(0.2, 5.6, 7.6);
      controls.target.set(0, 1.0, 0);
    } else if (mode === 'spread') {
      camera.position.set(0, 4.5, 8.6);
      controls.target.set(0, 1.2, 0);
    } else {
      camera.position.set(0, 4.0, 8.8);
      controls.target.set(0, 1.2, 0);
    }
    controls.update();
  };

  const buildLSB = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const pixels = (params.lsbPixels as number[][] | undefined) ?? DEFAULT_LSB_PIXELS;
    const bits = String(params.lsbBits ?? DEFAULT_LSB_BITS);
    const embed = Boolean(params.embed ?? true);
    const jpegAttack = Boolean(params.jpegAttack ?? false);

    const res = solveLSB(pixels, bits);
    const gap = 1.45;
    const pos: [number, number][] = [
      [-gap / 2, -gap / 2],
      [gap / 2, -gap / 2],
      [-gap / 2, gap / 2],
      [gap / 2, gap / 2],
    ];

    // 8 floating translucent bit-plane frames (Bit 7 MSB on top -> Bit 0 LSB at bottom)
    for (let b = 0; b < 8; b++) {
      const isLSB = b === 0;
      const y = 0.55 + b * 0.42;
      const color = isLSB ? (jpegAttack ? 0xf43f5e : embed ? 0x10b981 : 0xf59e0b) : 0x38bdf8;
      const plane = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, 0.045, 3.35),
        new THREE.MeshPhysicalMaterial({
          color,
          transparent: true,
          opacity: isLSB ? 0.45 : 0.12 + (b / 7) * 0.08,
          roughness: 0.15,
          emissive: isLSB ? color : 0x000000,
          emissiveIntensity: isLSB ? 0.45 : 0,
        })
      );
      plane.position.y = y;
      if (isLSB && jpegAttack) {
        plane.rotation.z = 0.12;
        plane.rotation.x = -0.09;
        animatedItems.push(plane);
      }
      root.add(plane);
    }

    // 4 pixel bit towers with crisp bit tiles on each level
    res.steps.slice(0, 4).forEach((s, idx) => {
      const [px, pz] = pos[idx];
      const bin = embed ? s.watermarkedBin : s.originalBin;
      const val = embed ? s.watermarked : s.original;

      // Bottom base value tile
      const baseTex = createTextTileTexture(
        String(val),
        embed && s.delta !== 0 ? '#064e3b' : '#0f172a',
        '#f8fafc',
        embed && s.delta !== 0 ? '#10b981' : '#334155',
        86,
        embed ? (s.delta === 0 ? '±0' : s.delta > 0 ? '+1' : '-1') : 'orig'
      );
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.18, 1.1),
        new THREE.MeshStandardMaterial({ map: baseTex, roughness: 0.35 })
      );
      base.position.set(px, 0.09, pz);
      root.add(base);

      for (let b = 0; b < 8; b++) {
        // b=0 is LSB (rightmost char in 8-bit string)
        const bitChar = bin[7 - b];
        const isOne = bitChar === '1';
        const isLSB = b === 0;
        const y = 0.55 + b * 0.42;

        const cubeColor = isLSB
          ? jpegAttack
            ? 0xf43f5e
            : embed
            ? 0x10b981
            : 0xf59e0b
          : isOne
          ? 0x06b6d4
          : 0x1e293b;

        const tex = createTextTileTexture(
          bitChar,
          isLSB ? (jpegAttack ? '#4c0519' : '#064e3b') : isOne ? '#083344' : '#0f172a',
          '#f8fafc',
          `#${cubeColor.toString(16).padStart(6, '0')}`,
          120
        );
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.2, 0.68),
          new THREE.MeshStandardMaterial({
            map: tex,
            emissive: isLSB ? cubeColor : 0x000000,
            emissiveIntensity: isLSB ? 0.35 : 0,
            roughness: 0.3,
          })
        );
        cell.position.set(px, y, pz);
        if (isLSB && jpegAttack) {
          cell.position.x += (idx % 2 === 0 ? -1 : 1) * 0.22;
          cell.position.z += (idx < 2 ? -1 : 1) * 0.18;
          cell.rotation.set(0.35 * (idx - 1.5), 0.4, 0.25);
        }
        root.add(cell);
      }
    });
  };

  const buildDWT = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const img = (params.dwtImage as number[][] | undefined) ?? DEFAULT_DWT_IMAGE;
    const wm = (params.dwtWatermark as number[][] | undefined) ?? DEFAULT_DWT_WATERMARK;
    const alpha = Number(params.dwtAlpha ?? DEFAULT_DWT_ALPHA);
    const showWatermarked = Boolean(params.dwtShowWatermarked ?? true);
    const res = solveDWT(img, wm, alpha);

    // Sub-bands in 2x2 raised quadrants
    const bands: {
      name: string;
      mat: number[][];
      baseMat?: number[][];
      cx: number;
      cz: number;
      color: number;
      bg: string;
      scale: number;
    }[] = [
      {
        name: showWatermarked ? "LL'" : 'LL',
        mat: showWatermarked ? res.LLWatermarked : res.LLRound,
        baseMat: res.LLRound,
        cx: -2.0,
        cz: -1.8,
        color: 0x10b981,
        bg: '#064e3b',
        scale: 0.025,
      },
      { name: 'HL', mat: res.HLRound, cx: 2.0, cz: -1.8, color: 0x06b6d4, bg: '#083344', scale: 0.26 },
      { name: 'LH', mat: res.LHRound, cx: -2.0, cz: 1.8, color: 0xf59e0b, bg: '#451a03', scale: 0.26 },
      { name: 'HH', mat: res.HHRound, cx: 2.0, cz: 1.8, color: 0xf43f5e, bg: '#4c0519', scale: 0.26 },
    ];

    bands.forEach((band) => {
      // Base plate
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(2.85, 0.14, 2.85),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.6,
          metalness: 0.3,
        })
      );
      plate.position.set(band.cx, 0.07, band.cz);
      root.add(plate);

      // Sub-band tag plate in front edge
      const labelTex = createTextTileTexture(
        band.name,
        band.bg,
        '#f8fafc',
        `#${band.color.toString(16).padStart(6, '0')}`,
        112
      );
      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.5),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      tag.position.set(band.cx, 0.42, band.cz + 1.48);
      root.add(tag);

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const val = band.mat[r][c];
          const baseVal = band.baseMat ? band.baseMat[r][c] : val;
          const isModified = showWatermarked && band.baseMat && val !== baseVal;
          const h = Math.max(0.28, Math.abs(val) * band.scale + 0.18);
          const hex = `#${(isModified ? 0xf59e0b : band.color).toString(16).padStart(6, '0')}`;
          const topTex = createTextTileTexture(String(val), band.bg, '#f8fafc', hex, 98);
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(1.05, h, 1.05),
            [
              new THREE.MeshStandardMaterial({ color: isModified ? 0xf59e0b : band.color, roughness: 0.35 }),
              new THREE.MeshStandardMaterial({ color: isModified ? 0xf59e0b : band.color, roughness: 0.35 }),
              new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.3 }),
              new THREE.MeshStandardMaterial({ color: 0x0f172a }),
              new THREE.MeshStandardMaterial({ color: isModified ? 0xf59e0b : band.color, roughness: 0.35 }),
              new THREE.MeshStandardMaterial({ color: isModified ? 0xf59e0b : band.color, roughness: 0.35 }),
            ]
          );
          bar.position.set(
            band.cx + (c === 0 ? -0.62 : 0.62),
            0.14 + h / 2,
            band.cz + (r === 0 ? -0.62 : 0.62)
          );
          root.add(bar);
        }
      }
    });
  };

  const buildSpread = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const signal = (params.ssSignal as number[] | undefined) ?? DEFAULT_SS_SIGNAL;
    const pn = (params.ssPN as number[] | undefined) ?? DEFAULT_SS_PN;
    const wBit = Number(params.ssW ?? DEFAULT_SS_W);
    const alpha = Number(params.ssAlpha ?? DEFAULT_SS_ALPHA);
    const res = solveSpreadSpectrum(signal, pn, wBit, alpha);

    const n = res.signal.length;
    const spacing = 1.08;
    const startX = -((n - 1) * spacing) / 2;

    for (let i = 0; i < n; i++) {
      const x = startX + i * spacing;
      const origH = Math.max(0.25, res.signal[i] * 0.12);
      const wmH = Math.max(0.25, res.watermarked[i] * 0.12);

      // Original X bar (back row, cyan)
      const origBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, origH, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, transparent: true, opacity: 0.78 })
      );
      origBar.position.set(x, origH / 2, -1.15);
      root.add(origBar);

      // PN bipolar spike (middle row, amber)
      const pnSign = res.pn[i] >= 0 ? 1 : -1;
      const pnBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, Math.max(0.3, Math.abs(res.deltas[i]) * 0.25 + 0.25), 16),
        new THREE.MeshStandardMaterial({
          color: pnSign > 0 ? 0xf59e0b : 0xf43f5e,
          emissive: pnSign > 0 ? 0xf59e0b : 0xf43f5e,
          emissiveIntensity: 0.4,
        })
      );
      pnBar.position.set(x, 0.45 + pnSign * 0.25, 0);
      root.add(pnBar);

      // Watermarked X' bar (front row, emerald)
      const topTex = createTextTileTexture(String(res.watermarked[i]), '#064e3b', '#f8fafc', '#10b981', 100);
      const wmBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, wmH, 0.55),
        [
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }),
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }),
          new THREE.MeshStandardMaterial({ map: topTex }),
          new THREE.MeshStandardMaterial({ color: 0x064e3b }),
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }),
          new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3 }),
        ]
      );
      wmBar.position.set(x, wmH / 2, 1.15);
      root.add(wmBar);
    }

    // Zero baseline plane for PN row
    const baseLine = new THREE.Mesh(
      new THREE.BoxGeometry(n * spacing, 0.04, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, transparent: true, opacity: 0.5 })
    );
    baseLine.position.set(0, 0.45, 0);
    root.add(baseLine);
  };

  const buildSignature = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const tamper = Boolean(params.sigTamper ?? false);

    // 1. Image slab
    const imgSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.8, 0.25),
      new THREE.MeshStandardMaterial({
        color: tamper ? 0xf43f5e : 0x06b6d4,
        emissive: tamper ? 0xf43f5e : 0x06b6d4,
        emissiveIntensity: 0.22,
        roughness: 0.3,
      })
    );
    imgSlab.position.set(-3.4, 1.25, 0);
    root.add(imgSlab);

    const imgBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.7),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(
          tamper ? 'EDITED' : 'IMAGE',
          tamper ? '#4c0519' : '#083344',
          '#f8fafc',
          tamper ? '#f43f5e' : '#06b6d4',
          64
        ),
      })
    );
    imgBadge.position.set(-3.4, 1.25, 0.14);
    root.add(imgBadge);

    // 2. Hash cube
    const hashCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({
        color: tamper ? 0xf43f5e : 0xf59e0b,
        emissive: tamper ? 0xf43f5e : 0xf59e0b,
        emissiveIntensity: 0.35,
        metalness: 0.6,
        roughness: 0.2,
      })
    );
    hashCube.position.set(-1.1, 1.25, 0);
    root.add(hashCube);
    animatedItems.push(hashCube);

    // 3. Private Key Seal
    const seal = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.16, 16, 40),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 })
    );
    seal.position.set(1.2, 1.25, 0);
    root.add(seal);

    // 4. Public Key Verification Gate
    const gateColor = tamper ? 0xf43f5e : 0x10b981;
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.9, 0.32),
      new THREE.MeshPhysicalMaterial({
        color: gateColor,
        emissive: gateColor,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.45,
        roughness: 0.15,
      })
    );
    gate.position.set(3.4, 1.25, 0);
    root.add(gate);

    const statusBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.72),
      new THREE.MeshBasicMaterial({
        map: createTextTileTexture(
          tamper ? 'FAIL' : 'MATCH',
          tamper ? '#4c0519' : '#064e3b',
          '#f8fafc',
          tamper ? '#f43f5e' : '#10b981',
          72
        ),
      })
    );
    statusBadge.position.set(3.4, 1.25, 0.18);
    root.add(statusBadge);

    root.add(createCurveTube(new THREE.Vector3(-2.6, 1.25, 0), new THREE.Vector3(-1.9, 1.8, 0), new THREE.Vector3(-1.55, 1.25, 0), 0x06b6d4, 0.035));
    root.add(createCurveTube(new THREE.Vector3(-0.5, 1.25, 0), new THREE.Vector3(0.35, 1.9, 0), new THREE.Vector3(0.75, 1.25, 0), 0xf59e0b, 0.035));
    root.add(createCurveTube(new THREE.Vector3(1.8, 1.25, 0), new THREE.Vector3(2.4, 1.9, 0), new THREE.Vector3(2.8, 1.25, 0), gateColor, 0.035));
  };

  const apply = (params: Record<string, unknown>) => {
    const mode = String(params.mode ?? 'lsb');
    const changed = mode !== activeMode;
    activeMode = mode;

    if (mode === 'lsb') buildLSB(params);
    else if (mode === 'dwt') buildDWT(params);
    else if (mode === 'spread') buildSpread(params);
    else buildSignature(params);

    if (changed) setDefaultCamera(mode);
  };

  apply(initialParams);

  return {
    update: apply,
    animate: (elapsed) => {
      animatedItems.forEach((item, idx) => {
        if (activeMode === 'signature') {
          item.rotation.y = elapsed * 0.9;
        } else if (activeMode === 'lsb') {
          item.rotation.z = Math.sin(elapsed * 2 + idx) * 0.08 + 0.1;
        }
      });
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
