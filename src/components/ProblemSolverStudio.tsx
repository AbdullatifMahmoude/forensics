import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Pause, Play, RotateCcw } from 'lucide-react';
import type { SolverId } from '../data/lectures';
import { ThreeViewport, type PickEvent, type SceneBuilder } from './ThreeViewport';
import { buildLec2Scene } from '../three/scenes/lec2Scene';
import { buildLec4Scene } from '../three/scenes/lec4Scene';
import { buildLec6Scene } from '../three/scenes/lec6Scene';
import { buildLec7Scene } from '../three/scenes/lec7Scene';
import {
  DEFAULT_DWT_ALPHA,
  DEFAULT_DWT_IMAGE,
  DEFAULT_DWT_WATERMARK,
  DEFAULT_GLCM_IMAGE,
  DEFAULT_LBP_IMAGE,
  DEFAULT_LSB_BITS,
  DEFAULT_LSB_PIXELS,
  DEFAULT_SIFT_CUBE,
  DEFAULT_SOBEL_IMAGE,
  DEFAULT_SS_ALPHA,
  DEFAULT_SS_PN,
  DEFAULT_SS_SIGNAL,
  DEFAULT_SS_W,
  type GLCMAngle,
  LEC7_ZIGZAG_MATRIX,
  LENA_DCT_F,
  LUMINANCE_Q_TABLE,
  type Matrix2D,
  SOBEL_KX,
  SOBEL_KY,
  ZIGZAG_ORDER,
  solveDWT,
  solveDoubleJPEG,
  solveGLCM,
  solveJPEGQuant,
  solveLBP,
  solveLSB,
  solveRGBtoYUV,
  solveSIFTExtrema,
  solveSIFTGradient,
  solveSobel,
  solveSpreadSpectrum,
  solveZigZag,
} from '../math/forensicsMath';

const SOLVERS: { id: SolverId; label: string; short: string; lec: string }[] = [
  { id: 'lsb', label: 'LSB', short: 'LSB', lec: 'م2' },
  { id: 'dwt', label: 'DWT', short: 'DWT', lec: 'م2' },
  { id: 'spread', label: 'Spread', short: 'SS', lec: 'م2' },
  { id: 'glcm', label: 'GLCM', short: 'GLC', lec: 'م4' },
  { id: 'lbp', label: 'LBP', short: 'LBP', lec: 'م4' },
  { id: 'sobel', label: 'Sobel', short: 'SBL', lec: 'م4' },
  { id: 'sift', label: 'SIFT', short: 'SFT', lec: 'م6' },
  { id: 'jpeg', label: 'JPEG', short: 'JPG', lec: 'م7' },
];

const cloneMat = (m: Matrix2D): Matrix2D => m.map((r) => [...r]);

interface ProblemSolverStudioProps {
  activeSolver: SolverId;
  onSelectSolver: (id: SolverId) => void;
}

export function ProblemSolverStudio({ activeSolver, onSelectSolver }: ProblemSolverStudioProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [hide3dMobile, setHide3dMobile] = useState(false);
  const [autoScan, setAutoScan] = useState(false);

  const [lsbPixels, setLsbPixels] = useState<Matrix2D>(cloneMat(DEFAULT_LSB_PIXELS));
  const [lsbBits, setLsbBits] = useState(DEFAULT_LSB_BITS);
  const [lsbEmbed, setLsbEmbed] = useState(true);

  const [dwtImg] = useState<Matrix2D>(cloneMat(DEFAULT_DWT_IMAGE));
  const [dwtWm, setDwtWm] = useState<Matrix2D>(cloneMat(DEFAULT_DWT_WATERMARK));
  const [dwtAlpha, setDwtAlpha] = useState(DEFAULT_DWT_ALPHA);
  const [dwtStep, setDwtStep] = useState(2);

  const [ssSignal, setSsSignal] = useState<number[]>([...DEFAULT_SS_SIGNAL]);
  const [ssPN, setSsPN] = useState<number[]>([...DEFAULT_SS_PN]);
  const [ssW, setSsW] = useState(DEFAULT_SS_W);
  const [ssAlpha, setSsAlpha] = useState(DEFAULT_SS_ALPHA);

  const [glcmImg, setGlcmImg] = useState<Matrix2D>(cloneMat(DEFAULT_GLCM_IMAGE));
  const [glcmAngle, setGlcmAngle] = useState<GLCMAngle>(135);
  const [glcmPairIdx, setGlcmPairIdx] = useState(0);
  const [glcmShowNorm, setGlcmShowNorm] = useState(false);

  const [lbpImg, setLbpImg] = useState<Matrix2D>(cloneMat(DEFAULT_LBP_IMAGE));
  const [lbpCenterR, setLbpCenterR] = useState(2);
  const [lbpCenterC, setLbpCenterC] = useState(2);

  const [sobelImg, setSobelImg] = useState<Matrix2D>(cloneMat(DEFAULT_SOBEL_IMAGE));
  const [sobelWinIdx, setSobelWinIdx] = useState(0);
  const [sobelLayer, setSobelLayer] = useState<'Gx' | 'Gy' | 'G' | 'Edges'>('G');

  const [siftCenterVal, setSiftCenterVal] = useState(DEFAULT_SIFT_CUBE[1][1][1]);
  const [siftDxPos, setSiftDxPos] = useState(80);
  const [siftDxNeg, setSiftDxNeg] = useState(50);
  const [siftDyPos, setSiftDyPos] = useState(90);
  const [siftDyNeg, setSiftDyNeg] = useState(50);

  const [jpegSub, setJpegSub] = useState<'double' | 'dct' | 'yuv'>('double');
  const [djB, setDjB] = useState(3);
  const [djA, setDjA] = useState(2);
  const [qScale, setQScale] = useState(1.0);
  const [zzStep, setZzStep] = useState(24);
  const [dctShowZigZag, setDctShowZigZag] = useState(true);
  const [yuvR, setYuvR] = useState(120);
  const [yuvG, setYuvG] = useState(180);
  const [yuvB, setYuvB] = useState(90);

  const siftCube = useMemo(() => {
    const c = DEFAULT_SIFT_CUBE.map((s) => s.map((r) => [...r]));
    c[1][1][1] = siftCenterVal;
    return c;
  }, [siftCenterVal]);

  const lsbRes = useMemo(() => solveLSB(lsbPixels, lsbBits), [lsbPixels, lsbBits]);
  const dwtRes = useMemo(() => solveDWT(dwtImg, dwtWm, dwtAlpha), [dwtImg, dwtWm, dwtAlpha]);
  const ssRes = useMemo(() => solveSpreadSpectrum(ssSignal, ssPN, ssW, ssAlpha), [ssSignal, ssPN, ssW, ssAlpha]);
  const glcmRes = useMemo(() => solveGLCM(glcmImg, glcmAngle, 3), [glcmImg, glcmAngle]);
  const lbpRes = useMemo(() => solveLBP(lbpImg, lbpCenterR, lbpCenterC), [lbpImg, lbpCenterR, lbpCenterC]);
  const sobelRes = useMemo(() => solveSobel(sobelImg), [sobelImg]);
  const siftExtrema = useMemo(() => solveSIFTExtrema(siftCube), [siftCube]);
  const siftGrad = useMemo(() => solveSIFTGradient(siftDxPos, siftDxNeg, siftDyPos, siftDyNeg), [siftDxPos, siftDxNeg, siftDyPos, siftDyNeg]);
  const djRes = useMemo(() => solveDoubleJPEG(djB, djA), [djB, djA]);
  const jqRes = useMemo(() => solveJPEGQuant(LENA_DCT_F, LUMINANCE_Q_TABLE, qScale), [qScale]);
  const zzRes = useMemo(() => solveZigZag(LEC7_ZIGZAG_MATRIX), []);
  const yuvRes = useMemo(() => solveRGBtoYUV(yuvR, yuvG, yuvB, 640, 480), [yuvR, yuvG, yuvB]);

  useEffect(() => {
    setAutoScan(false);
  }, [activeSolver]);

  useEffect(() => {
    if (!autoScan) return;
    const t = setInterval(() => {
      if (activeSolver === 'glcm') setGlcmPairIdx((i) => (i + 1) % glcmRes.totalPairs);
      else if (activeSolver === 'sobel') setSobelWinIdx((i) => (i + 1) % 9);
      else if (activeSolver === 'jpeg' && jpegSub === 'dct' && dctShowZigZag) {
        setZzStep((s) => (s >= 63 ? 1 : s + 1));
      }
    }, 900);
    return () => clearInterval(t);
  }, [autoScan, activeSolver, glcmRes.totalPairs, jpegSub, dctShowZigZag]);

  const canAutoScan =
    activeSolver === 'glcm' ||
    activeSolver === 'sobel' ||
    (activeSolver === 'jpeg' && jpegSub === 'dct' && dctShowZigZag);

  // Bidirectional 3D Raycast click sync!
  const handlePick = useCallback(
    (ev: PickEvent) => {
      if (ev.kind === 'glcm-cell' && typeof ev.i === 'number' && typeof ev.j === 'number') {
        const idx = glcmRes.pairs.findIndex((p) => p.i === ev.i && p.j === ev.j);
        if (idx >= 0) setGlcmPairIdx(idx);
      } else if (ev.kind === 'lbp-cell' && typeof ev.r === 'number' && typeof ev.c === 'number') {
        setLbpCenterR(ev.r);
        setLbpCenterC(ev.c);
      } else if (ev.kind === 'sobel-win' && typeof ev.index === 'number') {
        setSobelWinIdx(ev.index);
      } else if (ev.kind === 'dct-cell' && typeof ev.instanceId === 'number') {
        const r = Math.floor(ev.instanceId / 8);
        const c = ev.instanceId % 8;
        const zzIdx = ZIGZAG_ORDER.findIndex(([zr, zc]) => zr === r && zc === c);
        if (zzIdx >= 0) setZzStep(Math.max(1, zzIdx));
      }
    },
    [glcmRes.pairs]
  );

  const resetActive = () => {
    setAutoScan(false);
    switch (activeSolver) {
      case 'lsb':
        setLsbPixels(cloneMat(DEFAULT_LSB_PIXELS));
        setLsbBits(DEFAULT_LSB_BITS);
        setLsbEmbed(true);
        break;
      case 'dwt':
        setDwtWm(cloneMat(DEFAULT_DWT_WATERMARK));
        setDwtAlpha(DEFAULT_DWT_ALPHA);
        setDwtStep(2);
        break;
      case 'spread':
        setSsSignal([...DEFAULT_SS_SIGNAL]);
        setSsPN([...DEFAULT_SS_PN]);
        setSsW(DEFAULT_SS_W);
        setSsAlpha(DEFAULT_SS_ALPHA);
        break;
      case 'glcm':
        setGlcmImg(cloneMat(DEFAULT_GLCM_IMAGE));
        setGlcmAngle(135);
        setGlcmPairIdx(0);
        setGlcmShowNorm(false);
        break;
      case 'lbp':
        setLbpImg(cloneMat(DEFAULT_LBP_IMAGE));
        setLbpCenterR(2);
        setLbpCenterC(2);
        break;
      case 'sobel':
        setSobelImg(cloneMat(DEFAULT_SOBEL_IMAGE));
        setSobelWinIdx(0);
        setSobelLayer('G');
        break;
      case 'sift':
        setSiftCenterVal(42);
        setSiftDxPos(80);
        setSiftDxNeg(50);
        setSiftDyPos(90);
        setSiftDyNeg(50);
        break;
      case 'jpeg':
        setDjB(3);
        setDjA(2);
        setQScale(1);
        setZzStep(24);
        setYuvR(120);
        setYuvG(180);
        setYuvB(90);
        break;
    }
  };

  const { builder, sceneKey, params, statusPill, showTop } = useMemo<{
    builder: SceneBuilder;
    sceneKey: string;
    params: Record<string, unknown>;
    statusPill: string;
    showTop: boolean;
  }>(() => {
    switch (activeSolver) {
      case 'lsb':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'lsb', lsbPixels, lsbBits, embed: lsbEmbed, jpegAttack: false },
          statusPill: `LSB • ${lsbRes.bitsUsed} • PSNR ${lsbRes.psnr ? `${lsbRes.psnr.toFixed(1)} dB` : '∞'}`,
          showTop: false,
        };
      case 'dwt':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'dwt', dwtImage: dwtImg, dwtWatermark: dwtWm, dwtAlpha, dwtShowWatermarked: dwtStep >= 2 },
          statusPill: `DWT • α=${dwtAlpha} • LL'=[[${dwtRes.LLWatermarked[0]}],[${dwtRes.LLWatermarked[1]}]]`,
          showTop: false,
        };
      case 'spread':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'spread', ssSignal, ssPN, ssW, ssAlpha },
          statusPill: `Spread-Spectrum • W=${ssW > 0 ? '+1' : '-1'} • Detected=${ssRes.detectedW > 0 ? '+1' : '-1'}`,
          showTop: false,
        };
      case 'glcm':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: { mode: 'glcm', glcmImage: glcmImg, glcmAngle, glcmPairIdx, glcmShowNorm },
          statusPill: `GLCM ${glcmAngle}° • انقر على خلية 3×3 • Hom=${glcmRes.homogeneity.toFixed(4)}`,
          showTop: true,
        };
      case 'lbp':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: { mode: 'lbp', lbpImage: lbpImg, lbpCenterR, lbpCenterC },
          statusPill: `LBP (${lbpCenterR},${lbpCenterC}) • انقر على أي بكسل • ${lbpRes.decimal}`,
          showTop: true,
        };
      case 'sobel':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: { mode: 'sobel', sobelImage: sobelImg, sobelWinIdx, sobelLayer },
          statusPill: `Sobel (${Math.floor(sobelWinIdx / 3)},${sobelWinIdx % 3}) • انقر على الناتج • T=${sobelRes.thresholdT}`,
          showTop: true,
        };
      case 'sift':
        return {
          builder: buildLec6Scene,
          sceneKey: 'solver-lec6',
          params: { mode: 'extrema26', siftCube },
          statusPill: `SIFT 26-Neighbors • ${siftExtrema.isExtrema ? (siftExtrema.isLocalMax ? 'LOCAL MAX ✓' : 'LOCAL MIN ✓') : 'NOT EXTREMA'}`,
          showTop: false,
        };
      case 'jpeg':
        return {
          builder: buildLec7Scene,
          sceneKey: 'solver-lec7',
          params: { mode: jpegSub === 'dct' ? 'dct' : 'double-jpeg', stepB: djB, stepA: djA, qScale, zzStep, dctShowZigZag },
          statusPill:
            jpegSub === 'dct'
              ? `JPEG • انقر على عمود DCT • DC=${zzRes.dc}`
              : `Double JPEG (${djB}→${djA}) • ${djRes.artifactType === 'empty-bins' ? `${djRes.emptyInteriorBins} empty bins` : djRes.artifactType === 'double-peaks' ? `Peak ${djRes.peakRatio.toFixed(2)}×` : 'Identical'}`,
          showTop: true,
        };
    }
  }, [
    activeSolver, lsbPixels, lsbBits, lsbEmbed, lsbRes, dwtImg, dwtWm, dwtAlpha, dwtStep, dwtRes,
    ssSignal, ssPN, ssW, ssAlpha, ssRes, glcmImg, glcmAngle, glcmPairIdx, glcmShowNorm, glcmRes,
    lbpImg, lbpCenterR, lbpCenterC, lbpRes, sobelImg, sobelWinIdx, sobelLayer, sobelRes,
    siftCube, siftExtrema, jpegSub, djB, djA, qScale, zzStep, dctShowZigZag, djRes, zzRes,
  ]);

  const updateCell = (
    setter: React.Dispatch<React.SetStateAction<Matrix2D>>,
    r: number,
    c: number,
    val: string,
    min: number,
    max: number
  ) => {
    const n = Number(val);
    if (Number.isNaN(n)) return;
    setter((prev) => {
      const next = cloneMat(prev);
      next[r][c] = Math.max(min, Math.min(max, Math.round(n)));
      return next;
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 sm:gap-3.5 px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4 overflow-hidden">
      {/* Desktop Floating Circular Solver Rail */}
      <aside className="hidden lg:flex w-[50px] shrink-0 flex-col items-center gap-2 pt-1">
        {SOLVERS.map((s) => {
          const active = s.id === activeSolver;
          return (
            <div key={s.id} className="group relative flex items-center">
              <button
                type="button"
                onClick={() => onSelectSolver(s.id)}
                style={active ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                className={`h-10 w-10 rounded-full text-[10px] font-mono-num font-bold transition-all cursor-pointer flex items-center justify-center ${
                  active
                    ? 'shadow-md scale-105'
                    : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)] hover:bg-[var(--admin-circle-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {s.short}
              </button>
              <span
                style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
                className="pointer-events-none invisible absolute start-[50px] z-50 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100"
              >
                {s.label} ({s.lec})
              </span>
            </div>
          );
        })}
      </aside>

      {/* Mobile Pill Bar */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 pb-0.5">
        {SOLVERS.map((s) => {
          const active = s.id === activeSolver;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSolver(s.id)}
              style={active ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
              className={`shrink-0 h-8 px-3 rounded-full text-[11.5px] font-mono-num font-bold cursor-pointer ${
                active ? 'shadow-xs' : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)]'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* LOCKED BENTO SPLIT-SCREEN */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row-reverse gap-2.5 sm:gap-3.5 overflow-hidden">
        <div
          className={`relative w-full lg:w-[56%] lg:h-full shrink-0 rounded-[22px] sm:rounded-[26px] overflow-hidden border border-[var(--border)] transition-[height] duration-200 ${
            hide3dMobile ? 'hidden lg:block' : mobileExpanded ? 'h-[60%]' : 'h-[40%]'
          }`}
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <ThreeViewport
            sceneKey={sceneKey}
            builder={builder}
            params={params}
            statusPill={statusPill}
            expanded={mobileExpanded}
            onToggleExpand={() => setMobileExpanded((v) => !v)}
            onPick={handlePick}
            showTopViewToggle={showTop}
          />
        </div>

        <div className="flex-1 min-h-0 lg:w-[44%] flex flex-col overflow-hidden bento-card rounded-[22px] sm:rounded-[26px]">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--border-subtle)] shrink-0">
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-[var(--text-primary)] truncate">
                معمل <span className="font-mono-num">{activeSolver.toUpperCase()}</span>
              </h2>
              <p className="text-[11px] text-[var(--text-subtle)]">انقر على الخلايا في الـ 3D أو عدّل الأرقام مباشرةً</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setHide3dMobile((v) => !v)}
                className="lg:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] cursor-pointer"
              >
                {hide3dMobile ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                {hide3dMobile ? 'إظهار 3D' : 'إخفاء 3D'}
              </button>
              {canAutoScan && (
                <button
                  type="button"
                  onClick={() => setAutoScan((v) => !v)}
                  style={
                    autoScan
                      ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                      : { backgroundColor: 'var(--pastel-mint)', color: 'var(--pastel-mint-accent)', borderColor: 'var(--pastel-mint-border)' }
                  }
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer"
                >
                  {autoScan ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {autoScan ? 'إيقاف' : 'تشغيل'}
                </button>
              )}
              <button
                type="button"
                onClick={resetActive}
                title="إعادة لأرقام مثال المحاضرة"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">المثال</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3">
            {/* LSB */}
            {activeSolver === 'lsb' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">مصفوفة البكسلات (2×2)</span>
                    <button
                      type="button"
                      onClick={() => setLsbEmbed((v) => !v)}
                      style={{
                        backgroundColor: lsbEmbed ? 'var(--pastel-mint)' : 'var(--pastel-peach)',
                        color: lsbEmbed ? 'var(--pastel-mint-accent)' : 'var(--pastel-peach-accent)',
                        borderColor: lsbEmbed ? 'var(--pastel-mint-border)' : 'var(--pastel-peach-border)',
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer"
                    >
                      {lsbEmbed ? 'بعد التضمين' : 'قبل التضمين'}
                    </button>
                  </div>
                  <EditableMatrix matrix={lsbPixels} onChange={(r, c, v) => updateCell(setLsbPixels, r, c, v, 0, 255)} />
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--text-muted)] shrink-0">بتات العلامة:</span>
                    <input
                      type="text"
                      value={lsbBits}
                      maxLength={8}
                      onChange={(e) => setLsbBits(e.target.value.replace(/[^01]/g, ''))}
                      className="flex-1 bg-[var(--surface-card)] border border-[var(--border)] rounded-xl px-2.5 py-1.5 text-xs font-mono-num text-[var(--text-primary)]"
                    />
                  </div>
                </div>
                <div className="bento-subcard rounded-[18px] p-3.5 overflow-x-auto">
                  <table className="w-full text-[11.5px] font-mono-num text-center border-collapse">
                    <thead>
                      <tr className="text-[var(--text-subtle)] border-b border-[var(--border)]">
                        <th className="py-1.5">Orig</th>
                        <th>Binary</th>
                        <th>Bit</th>
                        <th>New Bin</th>
                        <th>New</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lsbRes.steps.map((s, i) => (
                        <tr key={i} className="border-b border-[var(--border-subtle)] last:border-0">
                          <td className="py-1.5">{s.original}</td>
                          <td className="text-[var(--text-subtle)]">{s.originalBin.slice(0, 7)}<strong style={{ color: 'var(--pastel-peach-accent)' }}>{s.originalBin[7]}</strong></td>
                          <td style={{ color: 'var(--pastel-mint-accent)' }} className="font-bold">{s.bit}</td>
                          <td>{s.watermarkedBin.slice(0, 7)}<strong style={{ color: 'var(--pastel-mint-accent)' }}>{s.watermarkedBin[7]}</strong></td>
                          <td style={{ color: 'var(--pastel-sky-accent)' }} className="font-bold">{s.watermarked}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <StepsCard
                  title="خطوات الحل بالتفصيل (م2 — LSB)"
                  steps={[
                    {
                      head: 'تحويل كل بكسل إلى ثنائي (8-bit Binary)',
                      body: lsbRes.steps.map((s) => `(${s.row},${s.col}): ${s.original}₁₀ = ${s.originalBin}₂`).join('  •  '),
                    },
                    {
                      head: 'استبدال آخر بت (Bit 0 / LSB) فقط ببت العلامة',
                      body: lsbRes.steps.map((s) => `${s.originalBin.slice(0, 7)}[${s.originalBin[7]}→${s.bit}] = ${s.watermarkedBin}₂`).join('  •  '),
                    },
                    {
                      head: 'التحويل مرة أخرى لعشري وحساب الفرق Δ',
                      body: lsbRes.steps.map((s) => `${s.watermarkedBin}₂ = ${s.watermarked}₁₀ (Δ = ${s.delta >= 0 ? `+${s.delta}` : s.delta})`).join('  •  '),
                    },
                    {
                      head: 'حساب جودة الصورة (MSE & PSNR)',
                      body: `MSE = (${lsbRes.steps.map((s) => `(${s.delta})²`).join(' + ')}) / ${lsbRes.steps.length} = ${lsbRes.mse.toFixed(3)}  |  PSNR = ${lsbRes.psnr === null ? '∞ (بلا فرق)' : `10·log10(255² / ${lsbRes.mse.toFixed(3)}) = ${lsbRes.psnr.toFixed(2)} dB`}`,
                    },
                  ]}
                />
              </>
            )}

            {/* DWT */}
            {activeSolver === 'dwt' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">معامل القوة (α = {dwtAlpha})</span>
                    <button
                      type="button"
                      onClick={() => setDwtStep((s) => (s === 1 ? 2 : 1))}
                      style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer"
                    >
                      {dwtStep === 1 ? 'LL قبل الدمج' : "LL' بعد الدمج"}
                    </button>
                  </div>
                  <input type="range" min={1} max={15} value={dwtAlpha} onChange={(e) => setDwtAlpha(Number(e.target.value))} className="w-full forensic-slider" />
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-[var(--surface-card)] rounded-xl p-2 border border-[var(--border)]">
                      <p className="text-[var(--text-subtle)] mb-1 text-center font-mono-num">Watermark (W)</p>
                      <EditableMatrix matrix={dwtWm} onChange={(r, c, v) => updateCell(setDwtWm, r, c, v, -3, 3)} />
                    </div>
                    <div style={{ backgroundColor: 'var(--pastel-mint)', borderColor: 'var(--pastel-mint-border)' }} className="rounded-xl p-2 border">
                      <p style={{ color: 'var(--pastel-mint-accent)' }} className="mb-1 text-center font-mono-num font-bold">LL&apos; = LL+{dwtAlpha}·W</p>
                      <DisplayMatrix matrix={dwtRes.LLWatermarked} tone="mint" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="LL" matrix={dwtRes.LLRound} tone="mint" />
                  <MiniMatCard title="HL" matrix={dwtRes.HLRound} tone="sky" />
                  <MiniMatCard title="LH" matrix={dwtRes.LHRound} tone="peach" />
                  <MiniMatCard title="HH" matrix={dwtRes.HHRound} tone="rose" />
                </div>
                <StepsCard
                  title="خطوات الحل بالتفصيل (م2 — DWT Haar)"
                  steps={[
                    {
                      head: 'الخطوة 1: معالجة الصفوف — متوسط (a+b)/2 وفرق (a-b)/2',
                      body: dwtImg.map((row, r) => `صف ${r}: LP=[${(row[0]+row[1])/2}, ${(row[2]+row[3])/2}] , HP=[${(row[0]-row[1])/2}, ${(row[2]-row[3])/2}]`).join(' | '),
                    },
                    {
                      head: 'المصفوفتان الوسيطتان بعد الصفوف (4×2)',
                      body: `rowLP = ${JSON.stringify(dwtRes.rowLP)}   |   rowHP = ${JSON.stringify(dwtRes.rowHP)}`,
                    },
                    {
                      head: 'الخطوة 2: معالجة الأعمدة لإخراج الحزم الأربع (LL, HL, LH, HH)',
                      body: `LL[0,0]=(${dwtRes.rowLP[0][0]}+${dwtRes.rowLP[1][0]})/2 = ${dwtRes.LL[0][0]} ≈ ${dwtRes.LLRound[0][0]} • HL[0,0]=(${dwtRes.rowLP[0][0]}-${dwtRes.rowLP[1][0]})/2 = ${dwtRes.HL[0][0]} ≈ ${dwtRes.HLRound[0][0]} • LH[0,0]=(${dwtRes.rowHP[0][0]}+${dwtRes.rowHP[1][0]})/2 = ${dwtRes.LH[0][0]} ≈ ${dwtRes.LHRound[0][0]} • HH[0,0]=(${dwtRes.rowHP[0][0]}-${dwtRes.rowHP[1][0]})/2 = ${dwtRes.HH[0][0]} ≈ ${dwtRes.HHRound[0][0]}`,
                    },
                    {
                      head: `الخطوة 3: التضمين في حزمة التقريب LL' = LL + ${dwtAlpha}·W`,
                      body: [0, 1].flatMap((r) => [0, 1].map((c) => `LL'(${r},${c}) = ${dwtRes.LLRound[r][c]} + ${dwtAlpha}×(${dwtWm[r][c]}) = ${dwtRes.LLWatermarked[r][c]}`)).join('  •  '),
                    },
                  ]}
                />
              </>
            )}

            {/* SPREAD-SPECTRUM */}
            {activeSolver === 'spread' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' }} className="text-xs font-mono-num font-bold text-center py-2 rounded-xl border">
                    X&apos; = X + α · W · PN
                  </div>
                  <div className="flex gap-2">
                    {[1, -1].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setSsW(w)}
                        style={ssW === w ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold font-mono-num border cursor-pointer ${
                          ssW === w ? 'border-transparent' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                        }`}
                      >
                        W = {w > 0 ? '+1' : '-1'}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">معامل القوة (α)</span><span className="font-mono-num font-bold">{ssAlpha}</span></div>
                  <input type="range" min={1} max={6} step={0.5} value={ssAlpha} onChange={(e) => setSsAlpha(Number(e.target.value))} className="w-full forensic-slider" />
                </div>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2">
                  <div className="grid grid-cols-8 gap-1 text-center text-[11px] font-mono-num">
                    {ssRes.signal.map((x, i) => (
                      <div key={i} className="space-y-1">
                        <div className="text-[9.5px] text-[var(--text-subtle)]">X</div>
                        <div className="bg-[var(--surface-card)] border border-[var(--border)] py-1 rounded-lg">{x}</div>
                        <div className="text-[9.5px] text-[var(--text-subtle)]">PN</div>
                        <div style={{ backgroundColor: 'var(--pastel-peach)', color: 'var(--pastel-peach-accent)' }} className="py-1 rounded-lg font-bold">{ssRes.pn[i] > 0 ? '+1' : '-1'}</div>
                        <div className="text-[9.5px] text-[var(--text-subtle)]">X&apos;</div>
                        <div style={{ backgroundColor: 'var(--pastel-mint)', color: 'var(--pastel-mint-accent)' }} className="py-1 rounded-lg font-bold">{ssRes.watermarked[i]}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11.5px] text-center text-[var(--text-muted)] pt-1">
                    Correlation = <span className="font-mono-num font-bold text-[var(--text-primary)]">{ssRes.correlation.toFixed(2)}</span> ← Detected W = <span className="font-mono-num font-bold" style={{ color: 'var(--pastel-mint-accent)' }}>{ssRes.detectedW > 0 ? '+1' : '-1'}</span>
                  </p>
                </div>
                <StepsCard
                  title="خطوات الحل بالتفصيل (م2 — Spread-Spectrum)"
                  steps={[
                    {
                      head: 'الخطوة 1: تطبيق المعادلة لكل عنصر X\'(i) = X(i) + α·W·PN(i)',
                      body: ssRes.signal.map((x, i) => `X'[${i}] = ${x} + ${ssAlpha}×(${ssW})×(${ssRes.pn[i]}) = ${ssRes.watermarked[i]}`).join('  •  '),
                    },
                    {
                      head: 'الخطوة 2: استخراج العلامة بالارتباط (Correlation)',
                      body: `Corr = (1/${ssRes.signal.length}) × Σ[(X'[i] − X[i]) × PN[i]] = (${ssRes.watermarked.map((xp, i) => `(${xp - ssRes.signal[i]})×(${ssRes.pn[i]})`).join(' + ')}) / ${ssRes.signal.length} = ${ssRes.correlation.toFixed(2)}`,
                    },
                    {
                      head: 'الخطوة 3: قرار الاستخراج (Sign Rule)',
                      body: `بما أن Corr = ${ssRes.correlation.toFixed(2)} ${ssRes.correlation >= 0 ? '≥ 0 إذن W = +1' : '< 0 إذن W = -1'}`,
                    },
                  ]}
                />
              </>
            )}

            {/* GLCM */}
            {activeSolver === 'glcm' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">الزاوية (d=1):</span>
                    <div className="flex gap-1">
                      {([0, 45, 90, 135] as const).map((ang) => (
                        <button
                          key={ang}
                          type="button"
                          onClick={() => { setGlcmAngle(ang); setGlcmPairIdx(0); }}
                          style={glcmAngle === ang ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono-num border cursor-pointer ${
                            glcmAngle === ang ? 'border-transparent' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                          }`}
                        >
                          {ang}°
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-[var(--surface-card)] rounded-xl px-2 py-1.5 border border-[var(--border)]">
                    <button type="button" onClick={() => setGlcmPairIdx((i) => Math.max(0, i - 1))} className="p-1 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
                    <span className="text-xs font-mono-num font-bold" style={{ color: 'var(--pastel-peach-accent)' }}>
                      Pair {glcmPairIdx + 1}/{glcmRes.totalPairs}: ({glcmRes.pairs[glcmPairIdx]?.i ?? 0} → {glcmRes.pairs[glcmPairIdx]?.j ?? 0})
                    </span>
                    <button type="button" onClick={() => setGlcmPairIdx((i) => Math.min(glcmRes.totalPairs - 1, i + 1))} className="p-1 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                  </div>
                  <EditableMatrix matrix={glcmImg} onChange={(r, c, v) => updateCell(setGlcmImg, r, c, v, 0, 2)} />
                </div>

                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{glcmShowNorm ? `Nd (÷${glcmRes.totalPairs})` : 'Pd (خام)'}</span>
                    <button
                      type="button"
                      onClick={() => setGlcmShowNorm((v) => !v)}
                      style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' }}
                      className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border cursor-pointer"
                    >
                      {glcmShowNorm ? 'عرض Pd' : 'عرض Nd'}
                    </button>
                  </div>
                  <DisplayMatrix matrix={glcmShowNorm ? glcmRes.normalized.map((r) => r.map((v) => Number(v.toFixed(4)))) : glcmRes.raw} tone="sky" />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <StatBadge label="Energy" value={glcmRes.energy.toFixed(4)} tone="mint" />
                  <StatBadge label="Entropy" value={glcmRes.entropy.toFixed(4)} tone="peach" />
                  <StatBadge label="Contrast" value={glcmRes.contrast.toFixed(4)} tone="rose" />
                  <StatBadge label="Homogeneity" value={glcmRes.homogeneity.toFixed(4)} tone="sky" />
                  <div className="col-span-2"><StatBadge label="Correlation" value={glcmRes.correlation.toFixed(4)} tone="neutral" /></div>
                </div>
                <StepsCard
                  title="خطوات الحل بالتفصيل (م4 — GLCM)"
                  steps={[
                    {
                      head: `الخطوة 1: الإزاحة والعدد الكلي للأزواج (θ = ${glcmAngle}°)`,
                      body: `عدد الأزواج N = ${glcmRes.totalPairs} زوجًا (${glcmAngle === 135 ? 'd=(+1,+1) ← 4×4=16' : glcmAngle === 45 ? 'd=(-1,+1) ← 4×4=16' : glcmAngle === 0 ? 'd=(0,+1) ← 5×4=20' : 'd=(-1,0) ← 4×5=20'}).`,
                    },
                    {
                      head: 'الخطوة 2: التطبيع Nd(i,j) = Pd(i,j) / N',
                      body: [0, 1, 2].flatMap((i) => [0, 1, 2].filter((j) => glcmRes.raw[i][j] > 0).map((j) => `N(${i},${j})=${glcmRes.raw[i][j]}/${glcmRes.totalPairs}=${glcmRes.normalized[i][j].toFixed(4)}`)).join(' • '),
                    },
                    {
                      head: 'الخطوة 3: Energy & Contrast & Homogeneity (المقام خطي |i-j|)',
                      body: `Energy = Σ N² = ${glcmRes.energy.toFixed(4)}  |  Contrast = Σ (i-j)²·N = ${glcmRes.contrast.toFixed(4)}  |  Homogeneity = Σ N/(1+|i-j|) = ${glcmRes.homogeneity.toFixed(4)}`,
                    },
                    {
                      head: 'الخطوة 4: Entropy & المتوسطات والانحراف المعياري لـ Correlation',
                      body: `Entropy = −Σ N·log₂(N) = ${glcmRes.entropy.toFixed(4)} bits  |  μx=${glcmRes.muX.toFixed(4)}, μy=${glcmRes.muY.toFixed(4)}, σx=${glcmRes.sigmaX.toFixed(4)}, σy=${glcmRes.sigmaY.toFixed(4)} ⇒ Corr = ${glcmRes.correlation.toFixed(4)}`,
                    },
                  ]}
                />
              </>
            )}

            {/* LBP */}
            {activeSolver === 'lbp' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">اضغط على أي خلية (أو في الـ 3D):</span>
                    <span className="font-mono-num font-bold" style={{ color: 'var(--pastel-peach-accent)' }}>({lbpCenterR},{lbpCenterC}) = {lbpRes.centerVal}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 font-mono-num text-xs">
                    {lbpImg.map((row, r) =>
                      row.map((val, c) => {
                        const isCtr = r === lbpCenterR && c === lbpCenterC;
                        return (
                          <button
                            key={`${r}-${c}`}
                            type="button"
                            onClick={() => { setLbpCenterR(r); setLbpCenterC(c); }}
                            style={isCtr ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                            className={`py-1.5 rounded-xl border font-bold cursor-pointer ${
                              isCtr ? 'border-transparent' : 'bg-[var(--surface-card)] border-[var(--border)]'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">الكود مع عقارب الساعة:</span>
                    <span className="font-mono-num font-extrabold text-sm" style={{ color: 'var(--pastel-mint-accent)' }}>{lbpRes.decimal}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-1 text-center font-mono-num">
                    {lbpRes.neighbors.map((nb) => (
                      <div
                        key={nb.order}
                        style={
                          nb.bit === 1
                            ? { backgroundColor: 'var(--pastel-mint)', color: 'var(--pastel-mint-accent)', borderColor: 'var(--pastel-mint-border)' }
                            : undefined
                        }
                        className={`p-1 rounded-lg border text-[10px] ${nb.bit === 1 ? '' : 'bg-[var(--surface-card)] border-[var(--border)] text-[var(--text-subtle)]'}`}
                      >
                        <div className="font-bold text-xs">{nb.bit}</div>
                        <div>{nb.weight}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] font-mono-num text-[var(--text-muted)] text-center">
                    {lbpRes.neighbors.filter((n) => n.bit === 1).map((n) => n.weight).join(' + ') || '0'} = <strong style={{ color: 'var(--pastel-mint-accent)' }}>{lbpRes.decimal}</strong>
                  </p>
                </div>

                <MiniMatCard title="تعديل قيم الصورة 5×5" matrix={lbpImg} editable onEdit={(r, c, v) => updateCell(setLbpImg, r, c, v, 0, 9)} />
                <StepsCard
                  title="خطوات الحل بالتفصيل (م4 — LBP)"
                  steps={[
                    {
                      head: `الخطوة 1: المركز (${lbpCenterR},${lbpCenterC}) = ${lbpRes.centerVal} ومقارنة 8 جيران مع عقارب الساعة`,
                      body: lbpRes.neighbors.map((n) => `${n.bitLabel}: ${n.value}${n.isPad ? '(pad)' : ''} ${n.bit === 1 ? '≥' : '<'} ${lbpRes.centerVal} → ${n.bit}`).join('  •  '),
                    },
                    {
                      head: 'الخطوة 2: تجميع البتات الثنائية وضربها في الأوزان',
                      body: `Binary = ${lbpRes.binary}₂  |  Decimal = ${lbpRes.neighbors.filter((n) => n.bit === 1).map((n) => n.weight).join(' + ') || '0'} = ${lbpRes.decimal}`,
                    },
                  ]}
                />
              </>
            )}

            {/* SOBEL */}
            {activeSolver === 'sobel' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between bg-[var(--surface-card)] rounded-xl px-2 py-1.5 border border-[var(--border)]">
                    <button type="button" onClick={() => setSobelWinIdx((i) => Math.max(0, i - 1))} className="p-1 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
                    <span className="text-xs font-mono-num font-bold" style={{ color: 'var(--pastel-rose-accent)' }}>
                      ({Math.floor(sobelWinIdx / 3)},{sobelWinIdx % 3}) • Gx={sobelRes.details[sobelWinIdx].gx}, Gy={sobelRes.details[sobelWinIdx].gy}
                    </span>
                    <button type="button" onClick={() => setSobelWinIdx((i) => Math.min(8, i + 1))} className="p-1 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['Gx', 'Gy', 'G', 'Edges'] as const).map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => setSobelLayer(ly)}
                        style={sobelLayer === ly ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                        className={`py-1.5 rounded-xl text-xs font-bold font-mono-num border cursor-pointer ${
                          sobelLayer === ly ? 'border-transparent' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                        }`}
                      >
                        {ly}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono-num bg-[var(--surface-card)] rounded-xl p-2.5 border border-[var(--border)] space-y-1 text-[var(--text-muted)]">
                    <div>Gx = {sobelRes.details[sobelWinIdx].gxTerms} = <strong className="text-[var(--text-primary)]">{sobelRes.details[sobelWinIdx].gx}</strong></div>
                    <div>Gy = {sobelRes.details[sobelWinIdx].gyTerms} = <strong className="text-[var(--text-primary)]">{sobelRes.details[sobelWinIdx].gy}</strong></div>
                    <div>|G| = {sobelRes.details[sobelWinIdx].gExact.toFixed(1)} → <strong style={{ color: 'var(--pastel-mint-accent)' }}>{sobelRes.details[sobelWinIdx].gRound}</strong></div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="Gx" matrix={sobelRes.gx} tone="sky" />
                  <MiniMatCard title="Gy" matrix={sobelRes.gy} tone="peach" />
                  <MiniMatCard title="|G|" matrix={sobelRes.gRound} tone="neutral" />
                  <MiniMatCard title={`Edges (>${sobelRes.thresholdT})`} matrix={sobelRes.edges} tone="mint" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="Kernel Kx" matrix={SOBEL_KX} tone="neutral" />
                  <MiniMatCard title="Kernel Ky" matrix={SOBEL_KY} tone="neutral" />
                </div>
                <p style={{ backgroundColor: 'var(--pastel-peach)', color: 'var(--pastel-peach-accent)', borderColor: 'var(--pastel-peach-border)' }} className="text-[11px] rounded-xl p-2.5 border leading-relaxed">
                  ملاحظة دقيقة: في سلايد م4 ص31 سقطت إشارة السالب سهواً من <span className="font-mono-num font-bold">Gy(2,0)</span> فكُتبت 5 بدلاً من <span className="font-mono-num font-bold">-5</span>، لكن <span className="font-mono-num">|G| ≈ 5</span> صحيحة ومطابقة.
                </p>
                <MiniMatCard title="مصفوفة الدخل 5×5" matrix={sobelImg} editable onEdit={(r, c, v) => updateCell(setSobelImg, r, c, v, 0, 20)} />
                <StepsCard
                  title="خطوات الحل بالتفصيل (م4 — Sobel)"
                  steps={[
                    {
                      head: 'الخطوة 1: أبعاد الخرج بدون Padding',
                      body: `new_size = n − f + 1 = ${sobelImg.length} − 3 + 1 = ${sobelRes.outputSize}×${sobelRes.outputSize}`,
                    },
                    {
                      head: `الخطوة 2: حاصل الضرب النقطي عند النافذة (${Math.floor(sobelWinIdx / 3)},${sobelWinIdx % 3})`,
                      body: `Gx = ${sobelRes.details[sobelWinIdx].gxTerms} = ${sobelRes.details[sobelWinIdx].gx}  |  Gy = ${sobelRes.details[sobelWinIdx].gyTerms} = ${sobelRes.details[sobelWinIdx].gy}`,
                    },
                    {
                      head: 'الخطوة 3: شدة التدرج |G|',
                      body: `|G| = √((${sobelRes.details[sobelWinIdx].gx})² + (${sobelRes.details[sobelWinIdx].gy})²) = ${sobelRes.details[sobelWinIdx].gExact.toFixed(2)} ≈ ${sobelRes.details[sobelWinIdx].gRound}  (Manhattan = ${sobelRes.details[sobelWinIdx].gAbs})`,
                    },
                    {
                      head: 'الخطوة 4: العتبة T والقرار (شرط صارم > T)',
                      body: `T = round(${sobelRes.sumRound} / 9) = round(${sobelRes.meanExact.toFixed(2)}) = ${sobelRes.thresholdT}  ⇒  ${sobelRes.details[sobelWinIdx].gRound} ${sobelRes.details[sobelWinIdx].gRound > sobelRes.thresholdT ? `> ${sobelRes.thresholdT} → حافة (1)` : `≤ ${sobelRes.thresholdT} → ليست حافة (0)`}`,
                    },
                  ]}
                />
              </>
            )}

            {/* SIFT */}
            {activeSolver === 'sift' && (
              <>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">فحص 26 جار (DoG Extrema)</span>
                    <span style={{ color: siftExtrema.isExtrema ? 'var(--pastel-mint-accent)' : 'var(--pastel-rose-accent)' }} className="font-bold text-[11px]">
                      {siftExtrema.isLocalMax ? 'Local Max ✓' : siftExtrema.isLocalMin ? 'Local Min ✓' : 'Not Extrema ✗'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">القيمة المركزية</span><span className="font-mono-num font-bold">{siftCenterVal}</span></div>
                  <input type="range" min={0} max={60} value={siftCenterVal} onChange={(e) => setSiftCenterVal(Number(e.target.value))} className="w-full forensic-slider" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <StatBadge label="Max Neighbor" value={String(siftExtrema.maxNeighbor)} tone="rose" />
                    <StatBadge label="Min Neighbor" value={String(siftExtrema.minNeighbor)} tone="sky" />
                  </div>
                </div>
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-2">
                  <p className="text-xs font-bold">حساب Gradient و Bin</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <NumInput label="L(x+1,y)" value={siftDxPos} onChange={setSiftDxPos} />
                    <NumInput label="L(x-1,y)" value={siftDxNeg} onChange={setSiftDxNeg} />
                    <NumInput label="L(x,y+1)" value={siftDyPos} onChange={setSiftDyPos} />
                    <NumInput label="L(x,y-1)" value={siftDyNeg} onChange={setSiftDyNeg} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <StatBadge label="m(x,y)" value={siftGrad.magnitude.toFixed(2)} tone="mint" />
                    <StatBadge label="θ" value={`${siftGrad.thetaDeg.toFixed(1)}°`} tone="peach" />
                    <StatBadge label="Bin (36)" value={`#${siftGrad.bin36 + 1}`} tone="sky" />
                    <StatBadge label="Bin (8)" value={`#${siftGrad.bin8 + 1}`} tone="neutral" />
                  </div>
                </div>
                <StepsCard
                  title="خطوات الحل بالتفصيل (م6 — SIFT)"
                  steps={[
                    {
                      head: 'الخطوة 1: فحص النقطة القصوى مع 26 جارًا (8 + 9 + 9)',
                      body: `المركز = ${siftExtrema.centerValue} • أكبر جار = ${siftExtrema.maxNeighbor} • أصغر جار = ${siftExtrema.minNeighbor} ⇒ ${siftExtrema.isLocalMax ? 'أكبر من الكل (Local Max ✓)' : siftExtrema.isLocalMin ? 'أصغر من الكل (Local Min ✓)' : 'ليست نقطة قصوى (Not Extrema)'}`,
                    },
                    {
                      head: 'الخطوة 2: حساب المشتقات dx و dy والشدة m(x,y)',
                      body: `dx = ${siftDxPos} − ${siftDxNeg} = ${siftGrad.dx}  |  dy = ${siftDyPos} − ${siftDyNeg} = ${siftGrad.dy}  ⇒  m = √((${siftGrad.dx})² + (${siftGrad.dy})²) = ${siftGrad.magnitude.toFixed(2)}`,
                    },
                    {
                      head: 'الخطوة 3: الزاوية θ وتحديد الخانة (36 للتوجيه / 8 للواصف)',
                      body: `θ = atan2(${siftGrad.dy}, ${siftGrad.dx}) = ${siftGrad.thetaDeg.toFixed(1)}°  |  Bin(36, 10°) = floor(${siftGrad.thetaDeg.toFixed(1)}/10)+1 = #${siftGrad.bin36 + 1}  |  Bin(8, 45°) = #${siftGrad.bin8 + 1} (متجه 4×4×8 = 128 بُعدًا)`,
                    },
                  ]}
                />
              </>
            )}

            {/* JPEG */}
            {activeSolver === 'jpeg' && (
              <>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[var(--surface-muted)]">
                  {([
                    { id: 'double', label: 'Double JPEG' },
                    { id: 'dct', label: 'Zig-Zag' },
                    { id: 'yuv', label: 'RGB → YUV' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setJpegSub(tab.id)}
                      style={jpegSub === tab.id ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                      className={`py-1.5 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                        jpegSub === tab.id ? 'shadow-xs' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {jpegSub === 'double' && (
                  <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                    <div style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' }} className="text-xs font-mono-num font-bold text-center py-2 rounded-xl border">
                      q_ab(c) = ⌊ ⌊c / {djB}⌋ · {djB} / {djA} ⌋
                    </div>
                    <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">الخطوة الأولى (b)</span><span className="font-mono-num font-bold">{djB}</span></div>
                    <input type="range" min={1} max={6} value={djB} onChange={(e) => setDjB(Number(e.target.value))} className="w-full forensic-slider" />
                    <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">الخطوة الثانية (a)</span><span className="font-mono-num font-bold">{djA}</span></div>
                    <input type="range" min={1} max={6} value={djA} onChange={(e) => setDjA(Number(e.target.value))} className="w-full forensic-slider" />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" onClick={() => { setDjB(3); setDjA(2); }} style={{ backgroundColor: 'var(--pastel-rose)', color: 'var(--pastel-rose-accent)', borderColor: 'var(--pastel-rose-border)' }} className="py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer">3 → 2 (Empty)</button>
                      <button type="button" onClick={() => { setDjB(2); setDjA(3); }} style={{ backgroundColor: 'var(--pastel-peach)', color: 'var(--pastel-peach-accent)', borderColor: 'var(--pastel-peach-border)' }} className="py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer">2 → 3 (Peaks)</button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <StatBadge label="Empty Bins" value={String(djRes.emptyInteriorBins)} tone="rose" />
                      <StatBadge label="Peak Ratio" value={`${djRes.peakRatio.toFixed(2)}×`} tone="peach" />
                    </div>
                    <StepsCard
                      title={`خطوات تتبّع Double JPEG (b=${djB} → a=${djA})`}
                      steps={[
                        {
                          head: 'تتبّع القيم c = 0..9 لمعرفة سبب ظهور الفجوات أو القمم المزدوجة',
                          body: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
                            .map((c) => {
                              const q1 = Math.floor(c / djB);
                              const deq = q1 * djB;
                              const q2 = Math.floor(deq / djA);
                              return `${c}→⌊${c}/${djB}⌋=${q1}→×${djB}=${deq}→⌊${deq}/${djA}⌋=${q2}`;
                            })
                            .join('  •  '),
                        },
                        {
                          head: 'التشخيص',
                          body:
                            djRes.artifactType === 'empty-bins'
                              ? `تصغير الخطوة (${djB}→${djA}) يترك خانات فارغة منتظمة (Empty Bins = ${djRes.emptyInteriorBins}).`
                              : djRes.artifactType === 'double-peaks'
                              ? `تكبير الخطوة (${djB}→${djA}) يكدّس عدة قيم في خانة واحدة (Peak Ratio = ${djRes.peakRatio.toFixed(2)}×).`
                              : 'الخطوتان متساويتان لذا لا يظهر تشويه دوري.',
                        },
                      ]}
                    />
                  </div>
                )}

                {jpegSub === 'dct' && (
                  <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setDctShowZigZag((v) => !v)}
                      style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' }}
                      className="w-full py-2 rounded-xl text-xs font-bold border cursor-pointer"
                    >
                      {dctShowZigZag ? 'الوضع: مسار Zig-Zag (DC=85)' : "الوضع: تكميم Lena F'(u,v)"}
                    </button>
                    {dctShowZigZag ? (
                      <>
                        <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">خطوة المسار</span><span className="font-mono-num font-bold">{zzStep + 1} / 64</span></div>
                        <input type="range" min={1} max={63} value={zzStep} onChange={(e) => setZzStep(Number(e.target.value))} className="w-full forensic-slider" />
                        <div className="bg-[var(--surface-card)] rounded-xl p-2.5 border border-[var(--border)] text-[11px] font-mono-num text-[var(--text-muted)] leading-relaxed">
                          <strong style={{ color: 'var(--pastel-mint-accent)' }}>DC={zzRes.dc}</strong> | AC: {zzRes.acStream.slice(0, 18).join(', ')} ... ({zzRes.trailingZeros} zeros)
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between text-xs"><span className="text-[var(--text-muted)]">مضاعف جدول التكميم</span><span className="font-mono-num font-bold">{qScale.toFixed(2)}×</span></div>
                        <input type="range" min={0.5} max={3} step={0.25} value={qScale} onChange={(e) => setQScale(Number(e.target.value))} className="w-full forensic-slider" />
                        <div className="grid grid-cols-2 gap-1.5">
                          <StatBadge label="Zeros" value={`${jqRes.zeroCount}/64`} tone="rose" />
                          <StatBadge label="Avg Error" value={jqRes.avgAbsError.toFixed(1)} tone="peach" />
                        </div>
                        <StepsCard
                          title="أمثلة تكميم DCT خطوة بخطوة (Lena 8×8)"
                          steps={[[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, c]) => {
                            const f = LENA_DCT_F[r][c];
                            const q = Math.round(LUMINANCE_Q_TABLE[r][c] * qScale);
                            const qv = jqRes.fHat[r][c];
                            const deq = jqRes.fTilde[r][c];
                            return {
                              head: `الخلية (${r},${c})${r === 0 && c === 0 ? ' — DC' : ' — AC'}`,
                              body: `F' = round(${f} / ${q}) = ${qv}  |  F̃ = ${qv} × ${q} = ${deq}  |  Error = ${f - deq}`,
                            };
                          })}
                        />
                      </>
                    )}
                  </div>
                )}

                {jpegSub === 'yuv' && (
                  <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <NumInput label="R" value={yuvR} onChange={(v) => setYuvR(Math.max(0, Math.min(255, v)))} />
                      <NumInput label="G" value={yuvG} onChange={(v) => setYuvG(Math.max(0, Math.min(255, v)))} />
                      <NumInput label="B" value={yuvB} onChange={(v) => setYuvB(Math.max(0, Math.min(255, v)))} />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <StatBadge label="Y" value={yuvRes.y.toFixed(1)} tone="mint" />
                      <StatBadge label="U" value={yuvRes.u.toFixed(1)} tone="sky" />
                      <StatBadge label="V" value={yuvRes.v.toFixed(1)} tone="rose" />
                    </div>
                    <div className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-2 text-[11px] font-mono-num text-center text-[var(--text-muted)]">
                      4:2:0 • 640×480 → U,V: {yuvRes.uvWidth}×{yuvRes.uvHeight} (Saving {yuvRes.savingPercent}%)
                    </div>
                    <StepsCard
                      title="خطوات تحويل RGB → YUV و 4:2:0"
                      steps={[
                        {
                          head: 'حساب السطوع Y',
                          body: `Y = 0.299(${yuvR}) + 0.587(${yuvG}) + 0.114(${yuvB}) = ${yuvRes.y.toFixed(2)}`,
                        },
                        {
                          head: 'حساب مركبات اللون U و V',
                          body: `U = B − Y = ${yuvB} − ${yuvRes.y.toFixed(2)} = ${yuvRes.u.toFixed(2)}  |  V = R − Y = ${yuvR} − ${yuvRes.y.toFixed(2)} = ${yuvRes.v.toFixed(2)}`,
                        },
                        {
                          head: 'توفير الذاكرة في 4:2:0 (640×480)',
                          body: `4:4:4 = ${yuvRes.total444.toLocaleString()}  |  4:2:0 = ${yuvRes.yPixels.toLocaleString()} + 2×${yuvRes.uvPixels.toLocaleString()} = ${yuvRes.total420.toLocaleString()}  ⇒  توفير ${yuvRes.savingPercent.toFixed(0)}%`,
                        },
                      ]}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

type Tone = 'mint' | 'sky' | 'peach' | 'rose' | 'neutral';

function toneStyle(tone: Tone) {
  if (tone === 'mint') return { backgroundColor: 'var(--pastel-mint)', color: 'var(--pastel-mint-accent)', borderColor: 'var(--pastel-mint-border)' };
  if (tone === 'sky') return { backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' };
  if (tone === 'peach') return { backgroundColor: 'var(--pastel-peach)', color: 'var(--pastel-peach-accent)', borderColor: 'var(--pastel-peach-border)' };
  if (tone === 'rose') return { backgroundColor: 'var(--pastel-rose)', color: 'var(--pastel-rose-accent)', borderColor: 'var(--pastel-rose-border)' };
  return undefined;
}

function EditableMatrix({ matrix, onChange }: { matrix: Matrix2D; onChange: (r: number, c: number, val: string) => void }) {
  const cols = matrix[0]?.length ?? 2;
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {matrix.map((row, r) =>
        row.map((val, c) => (
          <input
            key={`${r}-${c}`}
            type="number"
            value={val}
            onChange={(e) => onChange(r, c, e.target.value)}
            className="w-full text-center py-1 rounded-lg bg-[var(--surface-card)] border border-[var(--border)] text-xs font-mono-num text-[var(--text-primary)] outline-none focus:border-[var(--text-primary)]"
          />
        ))
      )}
    </div>
  );
}

function DisplayMatrix({ matrix, tone }: { matrix: Matrix2D; tone: Tone }) {
  const cols = matrix[0]?.length ?? 2;
  return (
    <div className="grid gap-1 font-mono-num text-[11px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {matrix.map((row, r) =>
        row.map((val, c) => (
          <div
            key={`${r}-${c}`}
            style={toneStyle(tone)}
            className={`py-1 rounded-lg text-center border font-bold ${tone === 'neutral' ? 'bg-[var(--surface-card)] border-[var(--border)] text-[var(--text-primary)]' : ''}`}
          >
            {val}
          </div>
        ))
      )}
    </div>
  );
}

function MiniMatCard({ title, matrix, tone = 'neutral', editable, onEdit }: { title: string; matrix: Matrix2D; tone?: Tone; editable?: boolean; onEdit?: (r: number, c: number, val: string) => void }) {
  return (
    <div className="bento-subcard rounded-[16px] p-2.5 space-y-1.5">
      <p className="text-[11px] font-bold text-[var(--text-muted)] text-center">{title}</p>
      {editable && onEdit ? <EditableMatrix matrix={matrix} onChange={onEdit} /> : <DisplayMatrix matrix={matrix} tone={tone} />}
    </div>
  );
}

function StatBadge({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div style={toneStyle(tone)} className={`rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 ${tone === 'neutral' ? 'bg-[var(--surface-card)] border-[var(--border)]' : ''}`}>
      <span className="text-[11px] opacity-80 font-mono-num">{label}</span>
      <span className="text-xs font-mono-num font-bold">{value}</span>
    </div>
  );
}

function NumInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-[10px] text-[var(--text-subtle)] font-mono-num">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full text-center py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border)] text-xs font-mono-num text-[var(--text-primary)]"
      />
    </label>
  );
}

function StepsCard({ title, steps }: { title: string; steps: { head: string; body: string }[] }) {
  return (
    <div className="bento-subcard rounded-[18px] p-3.5 space-y-2.5">
      <h3 className="text-[12px] font-bold text-[var(--text-primary)]">{title}</h3>
      <ol className="space-y-2">
        {steps.map((st, idx) => (
          <li key={idx} className="bg-[var(--surface-card)] border border-[var(--border)] rounded-xl p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-primary)]">
              <span
                style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)' }}
                className="w-5 h-5 rounded-full flex items-center justify-center font-mono-num text-[10px] shrink-0"
              >
                {idx + 1}
              </span>
              <span>{st.head}</span>
            </div>
            <p className="text-[11px] font-mono-num text-[var(--text-muted)] leading-relaxed break-words">
              {st.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
