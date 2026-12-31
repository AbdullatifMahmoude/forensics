import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createClearcoatMaterial,
  createCurveTube,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR } from '../pbrTextures';
import { createVolumetricBeam, createVolumetricCone } from '../volumetricLight';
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
  scene.add(createStudioFloor(12, { volumetricColor: 0x60a5fa }));
  const root = new THREE.Group();
  scene.add(root);

  let activeMode = '';
  let animatedItems: THREE.Object3D[] = [];

  const setDefaultCamera = (mode: string) => {
    if (mode === 'lsb') {
      camera.position.set(5.4, 4.6, 6.2);
      controls.target.set(0, 1.8, 0);
    } else if (mode === 'dwt') {
      camera.position.set(0.2, 5.4, 7.6);
      controls.target.set(0, 1.0, 0);
    } else if (mode === 'spread') {
      camera.position.set(0, 4.4, 8.6);
      controls.target.set(0, 1.15, 0);
    } else {
      camera.position.set(0, 3.8, 8.6);
      controls.target.set(0, 1.25, 0);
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
    const gap = 1.48;
    const pos: [number, number][] = [
      [-gap / 2, -gap / 2],
      [gap / 2, -gap / 2],
      [-gap / 2, gap / 2],
      [gap / 2, gap / 2],
    ];

    // 8 floating clearcoat glass bit-plane sheets (Bit 0 LSB -> Bit 7 MSB)
    for (let b = 0; b < 8; b++) {
      const isLSB = b === 0;
      const y = 0.56 + b * 0.42;
      const color = isLSB ? (jpegAttack ? 0xf43f5e : embed ? 0x10b981 : 0xf59e0b) : 0x38bdf8;
      const plane = new THREE.Mesh(
        new THREE.BoxGeometry(3.45, 0.04, 3.45),
        new THREE.MeshPhysicalMaterial({
          color,
          transparent: true,
          opacity: isLSB ? 0.42 : 0.1 + (b / 7) * 0.07,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          emissive: isLSB ? color : 0x000000,
          emissiveIntensity: isLSB ? 1.1 : 0,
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

    // Procedural InstancedMesh of shattering crimson shards during JPEG attack
    if (jpegAttack) {
      const shardGeo = new THREE.TetrahedronGeometry(0.11, 0);
      const shardMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 1.8,
        roughness: 0.25,
      });
      const shards = new THREE.InstancedMesh(shardGeo, shardMat, 36);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        const r = 1.65 + ((i * 37) % 10) * 0.12;
        dummy.position.set(Math.cos(ang) * r, 0.45 + ((i * 19) % 7) * 0.1, Math.sin(ang) * r);
        dummy.rotation.set(i * 0.4, i * 0.7, i * 0.2);
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
      root.add(shards);
    }

    // 4 pixel towers with clearcoat value tiles
    res.steps.slice(0, 4).forEach((s, idx) => {
      const [px, pz] = pos[idx];
      const bin = embed ? s.watermarkedBin : s.originalBin;
      const val = embed ? s.watermarked : s.original;

      const baseTex = createTextTileTexture(
        String(val),
        embed && s.delta !== 0 ? '#064e3b' : '#0f172a',
        '#f8fafc',
        embed && s.delta !== 0 ? '#10b981' : '#334155',
        86,
        embed ? (s.delta === 0 ? '±0' : s.delta > 0 ? '+1' : '-1') : 'orig'
      );
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.2, 1.12),
        createClearcoatMaterial(0xffffff, { map: baseTex, roughness: 0.25 })
      );
      base.position.set(px, 0.1, pz);
      root.add(base);

      for (let b = 0; b < 8; b++) {
        const bitChar = bin[7 - b];
        const isOne = bitChar === '1';
        const isLSB = b === 0;
        const y = 0.56 + b * 0.42;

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
          createClearcoatMaterial(0xffffff, {
            map: tex,
            emissive: isLSB ? cubeColor : 0x000000,
            emissiveIntensity: isLSB ? 0.6 : 0,
            roughness: 0.2,
          })
        );
        cell.position.set(px, y, pz);
        if (isLSB && jpegAttack) {
          cell.position.x += (idx % 2 === 0 ? -1 : 1) * 0.24;
          cell.position.z += (idx < 2 ? -1 : 1) * 0.2;
          cell.rotation.set(0.32 * (idx - 1.5), 0.4, 0.24);
        }
        root.add(cell);
      }
    });
  };

  const buildDWT = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const metal = createBrushedMetalPBR('#1c2432', '#39465c', 31);
    const img = (params.dwtImage as number[][] | undefined) ?? DEFAULT_DWT_IMAGE;
    const wm = (params.dwtWatermark as number[][] | undefined) ?? DEFAULT_DWT_WATERMARK;
    const alpha = Number(params.dwtAlpha ?? DEFAULT_DWT_ALPHA);
    const showWatermarked = Boolean(params.dwtShowWatermarked ?? true);
    const res = solveDWT(img, wm, alpha);

    // Volumetric highlight column above LL' sub-band reflecting embedding strength alpha
    if (showWatermarked) {
      const beam = createVolumetricCone({
        height: 2.2 + alpha * 0.14,
        topRadius: 0.55,
        bottomRadius: 1.55,
        color: 0x10b981,
        opacity: Math.min(0.24, 0.08 + alpha * 0.012),
      });
      beam.position.set(-2.0, 1.8 + alpha * 0.06, -1.8);
      root.add(beam);
    }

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
      { name: 'HL', mat: res.HLRound, cx: 2.0, cz: -1.8, color: 0x38bdf8, bg: '#083344', scale: 0.26 },
      { name: 'LH', mat: res.LHRound, cx: -2.0, cz: 1.8, color: 0xf59e0b, bg: '#451a03', scale: 0.26 },
      { name: 'HH', mat: res.HHRound, cx: 2.0, cz: 1.8, color: 0xf43f5e, bg: '#4c0519', scale: 0.26 },
    ];

    bands.forEach((band) => {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.16, 2.9),
        new THREE.MeshStandardMaterial({
          map: metal.map,
          roughnessMap: metal.roughnessMap,
          bumpMap: metal.bumpMap,
          bumpScale: 0.015,
          metalness: 0.72,
          roughness: 0.32,
        })
      );
      plate.position.set(band.cx, 0.08, band.cz);
      root.add(plate);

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
      tag.position.set(band.cx, 0.42, band.cz + 1.5);
      root.add(tag);

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const val = band.mat[r][c];
          const baseVal = band.baseMat ? band.baseMat[r][c] : val;
          const isModified = showWatermarked && band.baseMat && val !== baseVal;
          const h = Math.max(0.28, Math.abs(val) * band.scale + 0.18);
          const hex = `#${(isModified ? 0xf59e0b : band.color).toString(16).padStart(6, '0')}`;
          const topTex = createTextTileTexture(String(val), band.bg, '#f8fafc', hex, 98);
          const barColor = isModified ? 0xf59e0b : band.color;
          const sideMat = createClearcoatMaterial(barColor, {
            emissive: isModified ? 0xf59e0b : 0x000000,
            emissiveIntensity: isModified ? 0.45 : 0,
            roughness: 0.18,
          });
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(1.06, h, 1.06),
            [sideMat, sideMat, createClearcoatMaterial(0xffffff, { map: topTex, roughness: 0.2 }), sideMat, sideMat, sideMat]
          );
          bar.position.set(
            band.cx + (c === 0 ? -0.62 : 0.62),
            0.16 + h / 2,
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

    // Instanced original X bars (back row)
    const boxGeo = new THREE.BoxGeometry(0.62, 1, 0.54);
    const origInst = new THREE.InstancedMesh(boxGeo, createClearcoatMaterial(0x38bdf8, { roughness: 0.2 }), n);
    const pnGeo = new THREE.CylinderGeometry(0.13, 0.13, 1, 16);
    const pnInst = new THREE.InstancedMesh(
      pnGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.1, roughness: 0.25 }),
      n
    );
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < n; i++) {
      const x = startX + i * spacing;
      const origH = Math.max(0.25, res.signal[i] * 0.12);
      const wmH = Math.max(0.25, res.watermarked[i] * 0.12);

      dummy.position.set(x, origH / 2, -1.15);
      dummy.scale.set(1, origH, 1);
      dummy.updateMatrix();
      origInst.setMatrixAt(i, dummy.matrix);

      const pnSign = res.pn[i] >= 0 ? 1 : -1;
      const pnH = Math.max(0.28, Math.abs(res.deltas[i]) * 0.24 + 0.22);
      dummy.position.set(x, 0.5 + pnSign * (pnH / 2 + 0.05), 0);
      dummy.scale.set(1, pnH, 1);
      dummy.updateMatrix();
      pnInst.setMatrixAt(i, dummy.matrix);
      color.setHex(pnSign > 0 ? 0xf59e0b : 0xf43f5e);
      pnInst.setColorAt(i, color);

      // Watermarked X' bar with crisp numeric top tile
      const topTex = createTextTileTexture(String(res.watermarked[i]), '#064e3b', '#f8fafc', '#10b981', 100);
      const sideMat = createClearcoatMaterial(0x10b981, { roughness: 0.18 });
      const wmBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, wmH, 0.54),
        [sideMat, sideMat, createClearcoatMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
      );
      wmBar.position.set(x, wmH / 2, 1.15);
      root.add(wmBar);
    }
    origInst.instanceMatrix.needsUpdate = true;
    pnInst.instanceMatrix.needsUpdate = true;
    if (pnInst.instanceColor) pnInst.instanceColor.needsUpdate = true;
    root.add(origInst, pnInst);

    const baseLine = new THREE.Mesh(
      new THREE.BoxGeometry(n * spacing, 0.03, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, transparent: true, opacity: 0.5 })
    );
    baseLine.position.set(0, 0.5, 0);
    root.add(baseLine);
  };

  const buildSignature = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const tamper = Boolean(params.sigTamper ?? false);

    const imgColor = tamper ? 0xf43f5e : 0x38bdf8;
    const imgSlab = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.85, 0.25),
      createClearcoatMaterial(imgColor, { emissive: imgColor, emissiveIntensity: 0.28, roughness: 0.18 })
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
          tamper ? '#f43f5e' : '#38bdf8',
          64
        ),
      })
    );
    imgBadge.position.set(-3.4, 1.25, 0.14);
    root.add(imgBadge);

    // Clearcoat cryptographic hash prism
    const hashCube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      createClearcoatMaterial(tamper ? 0xf43f5e : 0xf59e0b, {
        emissive: tamper ? 0xf43f5e : 0xf59e0b,
        emissiveIntensity: 1.45,
        metalness: 0.5,
        roughness: 0.12,
      })
    );
    hashCube.position.set(-1.1, 1.25, 0);
    root.add(hashCube);
    animatedItems.push(hashCube);

    // Private Key Seal (metallic gold ring)
    const seal = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.15, 20, 48),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.16 })
    );
    seal.position.set(1.2, 1.25, 0);
    root.add(seal);

    // Public Key Verification Gate + Volumetric beam
    const gateColor = tamper ? 0xf43f5e : 0x10b981;
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.9, 0.32),
      new THREE.MeshPhysicalMaterial({
        color: gateColor,
        emissive: gateColor,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.44,
        roughness: 0.08,
        clearcoat: 1.0,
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

    root.add(createVolumetricBeam(new THREE.Vector3(-2.6, 1.25, 0), new THREE.Vector3(3.0, 1.25, 0), 0.16, 0.16, gateColor, 0.18));
    root.add(createCurveTube(new THREE.Vector3(-2.6, 1.25, 0), new THREE.Vector3(-1.9, 1.85, 0), new THREE.Vector3(-1.55, 1.25, 0), 0x38bdf8, 0.032, 0.9, 1.3));
    root.add(createCurveTube(new THREE.Vector3(-0.5, 1.25, 0), new THREE.Vector3(0.35, 1.9, 0), new THREE.Vector3(0.75, 1.25, 0), 0xf59e0b, 0.032, 0.9, 1.3));
    root.add(createCurveTube(new THREE.Vector3(1.8, 1.25, 0), new THREE.Vector3(2.4, 1.9, 0), new THREE.Vector3(2.8, 1.25, 0), gateColor, 0.032, 0.95, 1.6));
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
        if (activeMode === 'signature') item.rotation.y = elapsed * 0.9;
        else if (activeMode === 'lsb') item.rotation.z = Math.sin(elapsed * 2 + idx) * 0.07 + 0.1;
      });
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
