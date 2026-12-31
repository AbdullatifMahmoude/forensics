import * as THREE from 'three';
import type { SceneBuilder } from '../../components/ThreeViewport';
import {
  clearGroup,
  createCleanMaterial,
  createCurveTube,
  createRaySegment,
  createStudioFloor,
  createTextTileTexture,
} from '../sceneUtils';
import { createBrushedMetalPBR, createForensicPhotoPBR } from '../pbrTextures';
import {
  createCrispLabelSprite,
  createHashEngineChip,
  createPadlock,
  createPhysicalKey,
  createSecurityGate,
  createStudioEasel,
} from '../forensicsModels';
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
  scene.add(createStudioFloor(11));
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
      camera.position.set(0, 3.8, 9.2);
      controls.target.set(0, 1.35, 0);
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

    for (let b = 0; b < 8; b++) {
      const isLSB = b === 0;
      const y = 0.56 + b * 0.42;
      const color = isLSB ? (jpegAttack ? 0xf43f5e : embed ? 0x10b981 : 0xf59e0b) : 0x38bdf8;
      const plane = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.04, 3.4),
        createCleanMaterial(color, { opacity: isLSB ? 0.36 : 0.1 + (b / 7) * 0.06 })
      );
      plane.position.y = y;
      if (isLSB && jpegAttack) {
        plane.rotation.z = 0.12;
        plane.rotation.x = -0.09;
        animatedItems.push(plane);
      }
      root.add(plane);
    }

    const lsbLbl = createCrispLabelSprite(
      jpegAttack ? 'LSB DESTROYED!' : 'Bit 0 — LSB Plane',
      jpegAttack ? 'Lossy JPEG Compression' : embed ? 'Hidden Watermark Bits' : 'Original Pixel Bits',
      { bg: jpegAttack ? '#7f1d1d' : '#064e3b', accent: jpegAttack ? '#f87171' : '#34d399', width: 2.35 }
    );
    lsbLbl.position.set(2.45, 0.72, 1.5);
    root.add(lsbLbl);

    const msbLbl = createCrispLabelSprite('Bit 7 — MSB Plane', 'Visual Structure', { accent: '#38bdf8', width: 2.0 });
    msbLbl.position.set(2.45, 3.5, 1.5);
    root.add(msbLbl);

    if (jpegAttack) {
      const shards = new THREE.InstancedMesh(
        new THREE.TetrahedronGeometry(0.11, 0),
        createCleanMaterial(0xf43f5e, { roughness: 0.4 }),
        24
      );
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2;
        const r = 1.65 + ((i * 37) % 10) * 0.1;
        dummy.position.set(Math.cos(ang) * r, 0.45 + ((i * 19) % 6) * 0.1, Math.sin(ang) * r);
        dummy.rotation.set(i * 0.4, i * 0.7, i * 0.2);
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
      root.add(shards);
    }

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
        createCleanMaterial(0xffffff, { map: baseTex })
      );
      base.position.set(px, 0.1, pz);
      root.add(base);

      for (let b = 0; b < 8; b++) {
        const bitChar = bin[7 - b];
        const isOne = bitChar === '1';
        const isLSB = b === 0;
        const y = 0.56 + b * 0.42;

        const cubeColor = isLSB
          ? jpegAttack ? 0xf43f5e : embed ? 0x10b981 : 0xf59e0b
          : isOne ? 0x06b6d4 : 0x1e293b;

        const tex = createTextTileTexture(
          bitChar,
          isLSB ? (jpegAttack ? '#4c0519' : '#064e3b') : isOne ? '#083344' : '#0f172a',
          '#f8fafc',
          `#${cubeColor.toString(16).padStart(6, '0')}`,
          118
        );
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.2, 0.68),
          createCleanMaterial(0xffffff, { map: tex })
        );
        cell.position.set(px, y, pz);
        if (isLSB && jpegAttack) {
          cell.position.x += (idx % 2 === 0 ? -1 : 1) * 0.22;
          cell.position.z += (idx < 2 ? -1 : 1) * 0.18;
          cell.rotation.set(0.3 * (idx - 1.5), 0.35, 0.2);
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

    const bands: { name: string; sub: string; mat: number[][]; baseMat?: number[][]; cx: number; cz: number; color: number; bg: string; scale: number }[] = [
      { name: showWatermarked ? "LL' (Watermarked)" : 'LL (Approx)', sub: 'Low Frequency', mat: showWatermarked ? res.LLWatermarked : res.LLRound, baseMat: res.LLRound, cx: -2.0, cz: -1.8, color: 0x10b981, bg: '#064e3b', scale: 0.025 },
      { name: 'HL (Vertical)', sub: 'High-Low Band', mat: res.HLRound, cx: 2.0, cz: -1.8, color: 0x38bdf8, bg: '#083344', scale: 0.26 },
      { name: 'LH (Horizontal)', sub: 'Low-High Band', mat: res.LHRound, cx: -2.0, cz: 1.8, color: 0xf59e0b, bg: '#451a03', scale: 0.26 },
      { name: 'HH (Diagonal)', sub: 'High-High Band', mat: res.HHRound, cx: 2.0, cz: 1.8, color: 0xf43f5e, bg: '#4c0519', scale: 0.26 },
    ];

    bands.forEach((band) => {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.16, 2.9),
        new THREE.MeshStandardMaterial({ map: metal.map, roughnessMap: metal.roughnessMap, metalness: 0.35, roughness: 0.55 })
      );
      plate.position.set(band.cx, 0.08, band.cz);
      root.add(plate);

      const tag = createCrispLabelSprite(band.name, band.sub, {
        bg: band.bg,
        accent: `#${band.color.toString(16).padStart(6, '0')}`,
        width: 1.95,
      });
      tag.position.set(band.cx, 0.58, band.cz + 1.55);
      root.add(tag);

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const val = band.mat[r][c];
          const baseVal = band.baseMat ? band.baseMat[r][c] : val;
          const isModified = showWatermarked && band.baseMat && val !== baseVal;
          const h = Math.max(0.28, Math.abs(val) * band.scale + 0.18);
          const hex = `#${(isModified ? 0xf59e0b : band.color).toString(16).padStart(6, '0')}`;
          const sideMat = createCleanMaterial(isModified ? 0xf59e0b : band.color);
          const topTex = createTextTileTexture(String(val), band.bg, '#f8fafc', hex, 96);
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(1.06, h, 1.06),
            [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
          );
          bar.position.set(band.cx + (c === 0 ? -0.62 : 0.62), 0.16 + h / 2, band.cz + (r === 0 ? -0.62 : 0.62));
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

    const origInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 1, 0.54), createCleanMaterial(0x38bdf8), n);
    const pnInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 12), createCleanMaterial(0xffffff), n);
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

      const sideMat = createCleanMaterial(0x10b981);
      const topTex = createTextTileTexture(String(res.watermarked[i]), '#064e3b', '#f8fafc', '#10b981', 96);
      const wmBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, wmH, 0.54),
        [sideMat, sideMat, createCleanMaterial(0xffffff, { map: topTex }), sideMat, sideMat, sideMat]
      );
      wmBar.position.set(x, wmH / 2, 1.15);
      root.add(wmBar);
    }
    origInst.instanceMatrix.needsUpdate = true;
    pnInst.instanceMatrix.needsUpdate = true;
    if (pnInst.instanceColor) pnInst.instanceColor.needsUpdate = true;
    root.add(origInst, pnInst);

    const oLbl = createCrispLabelSprite('Original Signal', '', { accent: '#38bdf8', width: 1.85 });
    oLbl.position.set(startX - 1.25, 1.0, -1.15);
    const pLbl = createCrispLabelSprite('PN Sequence', '', { accent: '#f59e0b', width: 1.6 });
    pLbl.position.set(startX - 1.25, 0.9, 0);
    const wLbl = createCrispLabelSprite('Watermarked', '', { accent: '#10b981', width: 1.7 });
    wLbl.position.set(startX - 1.25, 1.0, 1.15);
    root.add(oLbl, pLbl, wLbl);
  };

  const buildSignature = (params: Record<string, unknown>) => {
    clearGroup(root);
    animatedItems = [];
    const tamper = Boolean(params.sigTamper ?? false);
    const photo = createForensicPhotoPBR(tamper ? 'spliced' : 'original');

    // 1. Real Studio Photo Easel
    const easel = createStudioEasel(photo.map, { width: 1.9, height: 1.25, borderColor: tamper ? 0xf43f5e : 0x38bdf8, centerY: 1.25 });
    easel.position.set(-3.45, 0, 0);
    easel.rotation.y = 0.25;
    root.add(easel);
    const imgLbl = createCrispLabelSprite(tamper ? 'Edited Image' : 'Original Image', tamper ? '1-Pixel Altered!' : 'Authentic Pixels', {
      bg: tamper ? '#7f1d1d' : '#083344',
      accent: tamper ? '#f87171' : '#38bdf8',
      width: 2.0,
    });
    imgLbl.position.set(-3.45, 2.55, 0);
    root.add(imgLbl);

    // 2. Real Silicon Hash Engine Chip
    const chip = createHashEngineChip({ accent: tamper ? 0xf43f5e : 0xf59e0b, scale: 1.05 });
    chip.position.set(-1.1, 0.9, 0);
    root.add(chip);
    animatedItems.push(chip);
    const hLbl = createCrispLabelSprite('SHA Hash Engine', tamper ? 'Digest Changed!' : 'Fixed-Length Hash', {
      bg: tamper ? '#7f1d1d' : '#78350f',
      accent: tamper ? '#f87171' : '#fbbf24',
      width: 2.05,
    });
    hLbl.position.set(-1.1, 2.15, 0);
    root.add(hLbl);

    // 3. Real Metallic Padlock + Golden Signing Key
    const lock = createPadlock({ locked: !tamper, color: tamper ? 0xef4444 : 0xf59e0b, scale: 1.05 });
    lock.position.set(1.2, 0.65, 0);
    root.add(lock);
    const key = createPhysicalKey({ color: 0xfbbf24, scale: 0.95 });
    key.position.set(1.2, 1.75, 0.2);
    root.add(key);
    animatedItems.push(key);
    const sLbl = createCrispLabelSprite('Digital Signature', 'Signed with Private Key', { accent: '#fbbf24', width: 2.15 });
    sLbl.position.set(1.2, 2.5, 0);
    root.add(sLbl);

    // 4. Real Verification Security Gate
    const gateColor = tamper ? 0xf43f5e : 0x10b981;
    const gate = createSecurityGate({ statusColor: gateColor, scale: 0.95 });
    gate.position.set(3.45, 0, 0);
    root.add(gate);
    const gLbl = createCrispLabelSprite(tamper ? 'VERIFY: FAIL ✗' : 'VERIFY: MATCH ✓', tamper ? 'Tamper Detected' : 'Integrity Verified', {
      bg: tamper ? '#7f1d1d' : '#064e3b',
      accent: tamper ? '#f87171' : '#34d399',
      width: 2.1,
    });
    gLbl.position.set(3.45, 2.55, 0);
    root.add(gLbl);

    root.add(createRaySegment(new THREE.Vector3(-2.45, 1.15, 0), new THREE.Vector3(2.8, 1.15, 0), 0.032, gateColor, 0.65));
    root.add(createCurveTube(new THREE.Vector3(-2.45, 1.25, 0), new THREE.Vector3(-1.8, 1.85, 0), new THREE.Vector3(-1.5, 1.15, 0), 0x38bdf8, 0.028));
    root.add(createCurveTube(new THREE.Vector3(-0.5, 1.15, 0), new THREE.Vector3(0.35, 1.85, 0), new THREE.Vector3(0.85, 1.15, 0), 0xf59e0b, 0.028));
    root.add(createCurveTube(new THREE.Vector3(1.65, 1.15, 0), new THREE.Vector3(2.25, 1.85, 0), new THREE.Vector3(2.75, 1.15, 0), gateColor, 0.028));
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
        if (activeMode === 'signature') item.rotation.y = elapsed * (idx === 0 ? 0.55 : 0.95);
        else if (activeMode === 'lsb') item.rotation.z = Math.sin(elapsed * 2 + idx) * 0.06 + 0.1;
      });
    },
    resetCamera: () => setDefaultCamera(activeMode),
  };
};
