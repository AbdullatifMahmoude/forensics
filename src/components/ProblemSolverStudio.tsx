import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { SolverId } from '../data/lectures';
import { ThreeViewport, type SceneBuilder } from './ThreeViewport';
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

const SOLVERS: { id: SolverId; label: string; lec: string }[] = [
  { id: 'lsb', label: 'LSB', lec: 'م2' },
  { id: 'dwt', label: 'DWT', lec: 'م2' },
  { id: 'spread', label: 'Spread', lec: 'م2' },
  { id: 'glcm', label: 'GLCM', lec: 'م4' },
  { id: 'lbp', label: 'LBP', lec: 'م4' },
  { id: 'sobel', label: 'Sobel', lec: 'م4' },
  { id: 'sift', label: 'SIFT', lec: 'م6' },
  { id: 'jpeg', label: 'JPEG', lec: 'م7' },
];

const cloneMat = (m: Matrix2D): Matrix2D => m.map((r) => [...r]);

interface ProblemSolverStudioProps {
  activeSolver: SolverId;
  onSelectSolver: (id: SolverId) => void;
}

export function ProblemSolverStudio({ activeSolver, onSelectSolver }: ProblemSolverStudioProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  // Editable states initialized to Dr. Mai's exact slide presets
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

  // Memoized solver results
  const lsbRes = useMemo(() => solveLSB(lsbPixels, lsbBits), [lsbPixels, lsbBits]);
  const dwtRes = useMemo(() => solveDWT(dwtImg, dwtWm, dwtAlpha), [dwtImg, dwtWm, dwtAlpha]);
  const ssRes = useMemo(() => solveSpreadSpectrum(ssSignal, ssPN, ssW, ssAlpha), [ssSignal, ssPN, ssW, ssAlpha]);
  const glcmRes = useMemo(() => solveGLCM(glcmImg, glcmAngle, 3), [glcmImg, glcmAngle]);
  const lbpRes = useMemo(() => solveLBP(lbpImg, lbpCenterR, lbpCenterC), [lbpImg, lbpCenterR, lbpCenterC]);
  const sobelRes = useMemo(() => solveSobel(sobelImg), [sobelImg]);
  const siftExtrema = useMemo(() => solveSIFTExtrema(siftCube), [siftCube]);
  const siftGrad = useMemo(
    () => solveSIFTGradient(siftDxPos, siftDxNeg, siftDyPos, siftDyNeg),
    [siftDxPos, siftDxNeg, siftDyPos, siftDyNeg]
  );
  const djRes = useMemo(() => solveDoubleJPEG(djB, djA), [djB, djA]);
  const jqRes = useMemo(() => solveJPEGQuant(LENA_DCT_F, LUMINANCE_Q_TABLE, qScale), [qScale]);
  const zzRes = useMemo(() => solveZigZag(LEC7_ZIGZAG_MATRIX), []);
  const yuvRes = useMemo(() => solveRGBtoYUV(yuvR, yuvG, yuvB, 640, 480), [yuvR, yuvG, yuvB]);

  const resetActive = () => {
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

  // Pick 3D scene builder & live params synced to solver
  const { builder, sceneKey, params, statusPill } = useMemo<{
    builder: SceneBuilder;
    sceneKey: string;
    params: Record<string, unknown>;
    statusPill: string;
  }>(() => {
    switch (activeSolver) {
      case 'lsb':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'lsb', lsbPixels, lsbBits, embed: lsbEmbed, jpegAttack: false },
          statusPill: `LSB • Bits: ${lsbRes.bitsUsed} • PSNR: ${lsbRes.psnr ? `${lsbRes.psnr.toFixed(1)} dB` : '∞'}`,
        };
      case 'dwt':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'dwt', dwtImage: dwtImg, dwtWatermark: dwtWm, dwtAlpha, dwtShowWatermarked: dwtStep >= 2 },
          statusPill: `DWT • α=${dwtAlpha} • LL'=[[${dwtRes.LLWatermarked[0]}],[${dwtRes.LLWatermarked[1]}]]`,
        };
      case 'spread':
        return {
          builder: buildLec2Scene,
          sceneKey: 'solver-lec2',
          params: { mode: 'spread', ssSignal, ssPN, ssW, ssAlpha },
          statusPill: `Spread-Spectrum • W=${ssW > 0 ? '+1' : '-1'} • Detected=${ssRes.detectedW > 0 ? '+1' : '-1'}`,
        };
      case 'glcm':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: {
            mode: 'glcm',
            glcmImage: glcmImg,
            glcmAngle,
            glcmPairIdx,
            glcmShowNorm,
          },
          statusPill: `GLCM ${glcmAngle}° • Pair ${glcmPairIdx + 1}/${glcmRes.totalPairs} • Hom=${glcmRes.homogeneity.toFixed(4)}`,
        };
      case 'lbp':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: { mode: 'lbp', lbpImage: lbpImg, lbpCenterR, lbpCenterC },
          statusPill: `LBP (${lbpCenterR},${lbpCenterC}) • ${lbpRes.binary}₂ = ${lbpRes.decimal}`,
        };
      case 'sobel':
        return {
          builder: buildLec4Scene,
          sceneKey: 'solver-lec4',
          params: { mode: 'sobel', sobelImage: sobelImg, sobelWinIdx, sobelLayer },
          statusPill: `Sobel (${Math.floor(sobelWinIdx / 3)},${sobelWinIdx % 3}) • T=${sobelRes.thresholdT} • Layer=${sobelLayer}`,
        };
      case 'sift':
        return {
          builder: buildLec6Scene,
          sceneKey: 'solver-lec6',
          params: { mode: 'extrema26', siftCube },
          statusPill: `SIFT 26-Neighbors • ${siftExtrema.isExtrema ? (siftExtrema.isLocalMax ? 'LOCAL MAX ✓' : 'LOCAL MIN ✓') : 'NOT EXTREMA'}`,
        };
      case 'jpeg':
        return {
          builder: buildLec7Scene,
          sceneKey: 'solver-lec7',
          params: {
            mode: jpegSub === 'dct' ? 'dct' : 'double-jpeg',
            stepB: djB,
            stepA: djA,
            qScale,
            zzStep,
            dctShowZigZag,
          },
          statusPill:
            jpegSub === 'dct'
              ? `JPEG • DC=${zzRes.dc} • Sparsity=${jqRes.sparsityPercent.toFixed(0)}%`
              : `Double JPEG (${djB}→${djA}) • ${
                  djRes.artifactType === 'empty-bins'
                    ? `${djRes.emptyInteriorBins} empty bins`
                    : djRes.artifactType === 'double-peaks'
                    ? `Peak ratio ${djRes.peakRatio.toFixed(2)}×`
                    : 'Single/Identical'
                }`,
        };
    }
  }, [
    activeSolver,
    lsbPixels,
    lsbBits,
    lsbEmbed,
    lsbRes,
    dwtImg,
    dwtWm,
    dwtAlpha,
    dwtStep,
    dwtRes,
    ssSignal,
    ssPN,
    ssW,
    ssAlpha,
    ssRes,
    glcmImg,
    glcmAngle,
    glcmPairIdx,
    glcmShowNorm,
    glcmRes,
    lbpImg,
    lbpCenterR,
    lbpCenterC,
    lbpRes,
    sobelImg,
    sobelWinIdx,
    sobelLayer,
    sobelRes,
    siftCube,
    siftExtrema,
    jpegSub,
    djB,
    djA,
    qScale,
    zzStep,
    dctShowZigZag,
    djRes,
    jqRes,
    zzRes,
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
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Solver selector pill strip */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-800/80 bg-[#090f1d] overflow-x-auto no-scrollbar shrink-0">
        {SOLVERS.map((s) => {
          const active = s.id === activeSolver;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSolver(s.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-all ${
                active
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              <span className="font-mono-num">{s.label}</span>
              <span className="text-[10px] mr-1 opacity-75">({s.lec})</span>
            </button>
          );
        })}
      </div>

      {/* LOCKED SPLIT-SCREEN */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row-reverse overflow-hidden">
        <div
          className={`relative w-full lg:w-[56%] lg:h-full shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 transition-[height] duration-200 ${
            mobileExpanded ? 'h-[60%]' : 'h-[40%]'
          }`}
        >
          <ThreeViewport
            sceneKey={sceneKey}
            builder={builder}
            params={params}
            statusPill={statusPill}
            expanded={mobileExpanded}
            onToggleExpand={() => setMobileExpanded((v) => !v)}
          />
        </div>

        {/* Scrollable Step-by-Step Workbench */}
        <div className="flex-1 min-h-0 lg:w-[44%] flex flex-col overflow-hidden bg-[#0a1020]">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800/80 shrink-0">
            <div>
              <h2 className="text-sm font-extrabold text-slate-100">
                معمل حل المسائل 3D — <span className="font-mono-num text-emerald-300">{activeSolver.toUpperCase()}</span>
              </h2>
              <p className="text-[11px] text-slate-400">عدّل الأرقام وشاهد الحل والمشهد يتحدثان فوراً</p>
            </div>
            <button
              type="button"
              onClick={resetActive}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 text-cyan-200 border border-slate-700 hover:border-cyan-400/40 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              مثال المحاضرة
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3">
            {/* ---------------- LSB SOLVER ---------------- */}
            {activeSolver === 'lsb' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">مصفوفة البكسلات (2×2)</span>
                    <button
                      type="button"
                      onClick={() => setLsbEmbed((v) => !v)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                        lsbEmbed
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                      }`}
                    >
                      {lsbEmbed ? 'بعد التضمين' : 'قبل التضمين'}
                    </button>
                  </div>
                  <EditableMatrix matrix={lsbPixels} onChange={(r, c, v) => updateCell(setLsbPixels, r, c, v, 0, 255)} />
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-300 shrink-0">بتات العلامة:</span>
                    <input
                      type="text"
                      value={lsbBits}
                      maxLength={8}
                      onChange={(e) => setLsbBits(e.target.value.replace(/[^01]/g, ''))}
                      className="flex-1 bg-[#070b14] border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-mono-num text-emerald-300"
                    />
                  </div>
                </div>

                <div className="glass-panel rounded-xl p-3 overflow-x-auto">
                  <p className="text-[11px] font-bold text-cyan-300 mb-2">خطوات التضمين (Lec 2 p.27)</p>
                  <table className="w-full text-[11px] font-mono-num text-center border-collapse">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-800">
                        <th className="py-1">Orig</th>
                        <th>Binary</th>
                        <th>Bit</th>
                        <th>New Bin</th>
                        <th>New</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lsbRes.steps.map((s, i) => (
                        <tr key={i} className="border-b border-slate-800/50">
                          <td className="py-1.5 text-slate-200">{s.original}</td>
                          <td className="text-slate-400">
                            {s.originalBin.slice(0, 7)}
                            <span className="text-amber-300 font-bold">{s.originalBin[7]}</span>
                          </td>
                          <td className="text-emerald-300 font-bold">{s.bit}</td>
                          <td className="text-slate-200">
                            {s.watermarkedBin.slice(0, 7)}
                            <span className="text-emerald-300 font-bold">{s.watermarkedBin[7]}</span>
                          </td>
                          <td className="text-cyan-300 font-bold">{s.watermarked}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* ---------------- DWT SOLVER ---------------- */}
            {activeSolver === 'dwt' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">معامل القوة (α = {dwtAlpha})</span>
                    <button
                      type="button"
                      onClick={() => setDwtStep((s) => (s === 1 ? 2 : 1))}
                      className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 cursor-pointer"
                    >
                      {dwtStep === 1 ? 'عرض LL قبل الدمج' : "عرض LL' بعد الدمج"}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={15}
                    value={dwtAlpha}
                    onChange={(e) => setDwtAlpha(Number(e.target.value))}
                    className="w-full forensic-slider"
                  />
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-[#070b14] rounded-lg p-2 border border-slate-800">
                      <p className="text-slate-400 mb-1 text-center font-mono-num">Watermark (W)</p>
                      <EditableMatrix matrix={dwtWm} onChange={(r, c, v) => updateCell(setDwtWm, r, c, v, -3, 3)} />
                    </div>
                    <div className="bg-[#070b14] rounded-lg p-2 border border-emerald-500/30">
                      <p className="text-emerald-300 mb-1 text-center font-mono-num font-bold">LL&apos; = LL + {dwtAlpha}·W</p>
                      <DisplayMatrix matrix={dwtRes.LLWatermarked} accent="emerald" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="LL (تقريب)" matrix={dwtRes.LLRound} accent="emerald" />
                  <MiniMatCard title="HL" matrix={dwtRes.HLRound} accent="cyan" />
                  <MiniMatCard title="LH" matrix={dwtRes.LHRound} accent="amber" />
                  <MiniMatCard title="HH" matrix={dwtRes.HHRound} accent="rose" />
                </div>
              </>
            )}

            {/* ---------------- SPREAD-SPECTRUM SOLVER ---------------- */}
            {activeSolver === 'spread' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="text-xs font-mono-num text-center text-emerald-300 bg-[#070b14] py-1.5 rounded-lg border border-slate-800">
                    X&apos; = X + α · W · PN
                  </div>
                  <div className="flex gap-2">
                    {[1, -1].map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setSsW(w)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                          ssW === w
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        W = {w > 0 ? '+1' : '-1'}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">معامل القوة (α)</span>
                      <span className="font-mono-num text-cyan-300 font-bold">{ssAlpha}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      step={0.5}
                      value={ssAlpha}
                      onChange={(e) => setSsAlpha(Number(e.target.value))}
                      className="w-full forensic-slider"
                    />
                  </div>
                </div>

                <div className="glass-panel rounded-xl p-3 space-y-2 overflow-x-auto">
                  <div className="grid grid-cols-8 gap-1 text-center text-[11px] font-mono-num">
                    {ssRes.signal.map((x, i) => (
                      <div key={i} className="space-y-1">
                        <div className="text-[10px] text-slate-500">X</div>
                        <div className="bg-slate-900 py-1 rounded text-cyan-300">{x}</div>
                        <div className="text-[10px] text-slate-500">PN</div>
                        <div className="bg-slate-900 py-1 rounded text-amber-300">{ssRes.pn[i] > 0 ? '+1' : '-1'}</div>
                        <div className="text-[10px] text-slate-500">X&apos;</div>
                        <div className="bg-emerald-500/20 border border-emerald-500/40 py-1 rounded text-emerald-200 font-bold">
                          {ssRes.watermarked[i]}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-center text-slate-300 pt-1">
                    Correlation = <span className="font-mono-num text-cyan-300 font-bold">{ssRes.correlation.toFixed(2)}</span> ← Detected W ={' '}
                    <span className="font-mono-num text-emerald-300 font-bold">{ssRes.detectedW > 0 ? '+1' : '-1'}</span>
                  </div>
                </div>
              </>
            )}

            {/* ---------------- GLCM SOLVER ---------------- */}
            {activeSolver === 'glcm' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-200">الزاوية (d=1):</span>
                    <div className="flex gap-1">
                      {([0, 45, 90, 135] as const).map((ang) => (
                        <button
                          key={ang}
                          type="button"
                          onClick={() => {
                            setGlcmAngle(ang);
                            setGlcmPairIdx(0);
                          }}
                          className={`px-2 py-1 rounded text-[11px] font-bold font-mono-num border cursor-pointer ${
                            glcmAngle === ang
                              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          {ang}°
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Active Pair Stepper */}
                  <div className="flex items-center justify-between bg-[#070b14] rounded-lg px-2 py-1.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setGlcmPairIdx((i) => Math.max(0, i - 1))}
                      className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono-num text-amber-300 font-bold">
                      Pair {glcmPairIdx + 1}/{glcmRes.totalPairs}: ({glcmRes.pairs[glcmPairIdx]?.i ?? 0} → {glcmRes.pairs[glcmPairIdx]?.j ?? 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlcmPairIdx((i) => Math.min(glcmRes.totalPairs - 1, i + 1))}
                      className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400">مصفوفة الصورة 5×5 (مستويات 0, 1, 2):</p>
                  <EditableMatrix matrix={glcmImg} onChange={(r, c, v) => updateCell(setGlcmImg, r, c, v, 0, 2)} />
                </div>

                {/* Raw & Normalized Matrix */}
                <div className="glass-panel rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">
                      {glcmShowNorm ? `مصفوفة الاحتمالات Nd (÷${glcmRes.totalPairs})` : 'مصفوفة التكرار الخام Pd'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlcmShowNorm((v) => !v)}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 cursor-pointer"
                    >
                      {glcmShowNorm ? 'عرض Pd' : 'عرض Nd'}
                    </button>
                  </div>
                  <DisplayMatrix
                    matrix={
                      glcmShowNorm
                        ? glcmRes.normalized.map((r) => r.map((v) => Number(v.toFixed(4))))
                        : glcmRes.raw
                    }
                    accent="cyan"
                  />
                </div>

                {/* 5 Verified Features */}
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <StatBadge label="Energy" value={glcmRes.energy.toFixed(4)} accent="emerald" />
                  <StatBadge label="Entropy (bits)" value={glcmRes.entropy.toFixed(4)} accent="amber" />
                  <StatBadge label="Contrast" value={glcmRes.contrast.toFixed(4)} accent="rose" />
                  <StatBadge label="Homogeneity" value={glcmRes.homogeneity.toFixed(4)} accent="cyan" />
                  <div className="col-span-2">
                    <StatBadge label="Correlation" value={glcmRes.correlation.toFixed(4)} accent="slate" />
                  </div>
                </div>
              </>
            )}

            {/* ---------------- LBP SOLVER ---------------- */}
            {activeSolver === 'lbp' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">اختر البكسل المركزي:</span>
                    <span className="font-mono-num text-amber-300 font-bold">
                      ({lbpCenterR},{lbpCenterC}) = {lbpRes.centerVal}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 font-mono-num text-xs">
                    {lbpImg.map((row, r) =>
                      row.map((val, c) => {
                        const isCtr = r === lbpCenterR && c === lbpCenterC;
                        return (
                          <button
                            key={`${r}-${c}`}
                            type="button"
                            onClick={() => {
                              setLbpCenterR(r);
                              setLbpCenterC(c);
                            }}
                            className={`py-1.5 rounded border font-bold cursor-pointer ${
                              isCtr
                                ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                                : 'bg-[#070b14] text-slate-300 border-slate-800 hover:border-cyan-400/50'
                            }`}
                          >
                            {val}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="glass-panel rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-bold">النتيجة مع عقارب الساعة (2⁷ → 2⁰):</span>
                    <span className="font-mono-num text-emerald-300 font-extrabold text-sm">{lbpRes.decimal}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-1 text-center font-mono-num">
                    {lbpRes.neighbors.map((nb) => (
                      <div
                        key={nb.order}
                        className={`p-1 rounded border text-[10px] ${
                          nb.bit === 1
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                        }`}
                      >
                        <div className="font-bold text-xs">{nb.bit}</div>
                        <div>{nb.weight}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] font-mono-num text-slate-300 text-center">
                    {lbpRes.neighbors.filter((n) => n.bit === 1).map((n) => n.weight).join(' + ') || '0'} ={' '}
                    <strong className="text-emerald-300">{lbpRes.decimal}</strong>
                  </p>
                </div>

                <MiniMatCard title="تعديل قيم الصورة 5×5" matrix={lbpImg} editable onEdit={(r, c, v) => updateCell(setLbpImg, r, c, v, 0, 9)} />
              </>
            )}

            {/* ---------------- SOBEL SOLVER ---------------- */}
            {activeSolver === 'sobel' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between bg-[#070b14] rounded-lg px-2 py-1.5 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setSobelWinIdx((i) => Math.max(0, i - 1))}
                      className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono-num text-rose-300 font-bold">
                      Window ({Math.floor(sobelWinIdx / 3)},{sobelWinIdx % 3}) • Gx={sobelRes.details[sobelWinIdx].gx}, Gy={sobelRes.details[sobelWinIdx].gy}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSobelWinIdx((i) => Math.min(8, i + 1))}
                      className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['Gx', 'Gy', 'G', 'Edges'] as const).map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => setSobelLayer(ly)}
                        className={`py-1.5 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                          sobelLayer === ly
                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        {ly}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono-num bg-[#070b14] rounded-lg p-2 border border-slate-800 space-y-1 text-slate-300">
                    <div>Gx = {sobelRes.details[sobelWinIdx].gxTerms} = <strong className="text-cyan-300">{sobelRes.details[sobelWinIdx].gx}</strong></div>
                    <div>Gy = {sobelRes.details[sobelWinIdx].gyTerms} = <strong className="text-amber-300">{sobelRes.details[sobelWinIdx].gy}</strong></div>
                    <div>|G| = √({sobelRes.details[sobelWinIdx].gx}²+{sobelRes.details[sobelWinIdx].gy}²) ≈ <strong className="text-emerald-300">{sobelRes.details[sobelWinIdx].gExact.toFixed(1)} → {sobelRes.details[sobelWinIdx].gRound}</strong></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="Gx" matrix={sobelRes.gx} accent="cyan" />
                  <MiniMatCard title="Gy" matrix={sobelRes.gy} accent="amber" />
                  <MiniMatCard title="|G| (rounded)" matrix={sobelRes.gRound} accent="slate" />
                  <MiniMatCard title={`Edges (>${sobelRes.thresholdT})`} matrix={sobelRes.edges} accent="emerald" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MiniMatCard title="Kernel Kx" matrix={SOBEL_KX} accent="slate" />
                  <MiniMatCard title="Kernel Ky" matrix={SOBEL_KY} accent="slate" />
                </div>

                <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2 leading-relaxed">
                  ملاحظة دقيقة: في سلايد المحاضرة 4 ص31 سقطت إشارة السالب سهواً من <span className="font-mono-num">Gy(2,0)</span> فكُتبت 5 بدلاً من <span className="font-mono-num">-5</span>، لكن قيمة <span className="font-mono-num">|G| = √((-1)²+(-5)²) = 5.1 ≈ 5</span> صحيحة ومطابقة تماماً.
                </p>

                <MiniMatCard title="مصفوفة الدخل 5×5 (قابلة للتعديل)" matrix={sobelImg} editable onEdit={(r, c, v) => updateCell(setSobelImg, r, c, v, 0, 20)} />
              </>
            )}

            {/* ---------------- SIFT SOLVER ---------------- */}
            {activeSolver === 'sift' && (
              <>
                <div className="glass-panel rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">فحص 26 جار (DoG Local Extrema)</span>
                    <span className={`font-bold text-[11px] ${siftExtrema.isExtrema ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {siftExtrema.isLocalMax ? 'Local Max ✓' : siftExtrema.isLocalMin ? 'Local Min ✓' : 'Not Extrema ✗'}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">قيمة البكسل المركزي</span>
                    <span className="font-mono-num text-amber-300 font-bold">{siftCenterVal}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={siftCenterVal}
                    onChange={(e) => setSiftCenterVal(Number(e.target.value))}
                    className="w-full forensic-slider"
                  />
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <StatBadge label="Max Neighbor" value={String(siftExtrema.maxNeighbor)} accent="rose" />
                    <StatBadge label="Min Neighbor" value={String(siftExtrema.minNeighbor)} accent="cyan" />
                  </div>
                </div>

                <div className="glass-panel rounded-xl p-3 space-y-2">
                  <p className="text-xs font-bold text-cyan-300">حساب Gradient و Bin (Lec 6 p.26-29)</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <NumInput label="L(x+1,y)" value={siftDxPos} onChange={setSiftDxPos} />
                    <NumInput label="L(x-1,y)" value={siftDxNeg} onChange={setSiftDxNeg} />
                    <NumInput label="L(x,y+1)" value={siftDyPos} onChange={setSiftDyPos} />
                    <NumInput label="L(x,y-1)" value={siftDyNeg} onChange={setSiftDyNeg} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    <StatBadge label="m(x,y)" value={siftGrad.magnitude.toFixed(2)} accent="emerald" />
                    <StatBadge label="θ (deg)" value={`${siftGrad.thetaDeg.toFixed(1)}°`} accent="amber" />
                    <StatBadge label="Orientation Bin (36)" value={`#${siftGrad.bin36 + 1}`} accent="cyan" />
                    <StatBadge label="Descriptor Bin (8)" value={`#${siftGrad.bin8 + 1}`} accent="slate" />
                  </div>
                </div>
              </>
            )}

            {/* ---------------- JPEG & DOUBLE-JPEG SOLVER ---------------- */}
            {activeSolver === 'jpeg' && (
              <>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'double', label: 'Double JPEG' },
                    { id: 'dct', label: 'DCT/Zig-Zag' },
                    { id: 'yuv', label: 'RGB → YUV' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setJpegSub(tab.id as 'double' | 'dct' | 'yuv')}
                      className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        jpegSub === tab.id
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                          : 'bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {jpegSub === 'double' && (
                  <div className="glass-panel rounded-xl p-3 space-y-2.5">
                    <div className="text-xs font-mono-num text-center text-cyan-300 bg-[#070b14] py-1.5 rounded-lg border border-slate-800">
                      q_ab(c) = ⌊ ⌊c / {djB}⌋ · {djB} / {djA} ⌋
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">الخطوة الأولى (b)</span>
                        <span className="font-mono-num text-cyan-300 font-bold">{djB}</span>
                      </div>
                      <input type="range" min={1} max={6} value={djB} onChange={(e) => setDjB(Number(e.target.value))} className="w-full forensic-slider" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">الخطوة الثانية (a)</span>
                        <span className="font-mono-num text-amber-300 font-bold">{djA}</span>
                      </div>
                      <input type="range" min={1} max={6} value={djA} onChange={(e) => setDjA(Number(e.target.value))} className="w-full forensic-slider" />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" onClick={() => { setDjB(3); setDjA(2); }} className="py-1.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-200 border border-rose-500/35 cursor-pointer">
                        3 → 2 (Empty Bins)
                      </button>
                      <button type="button" onClick={() => { setDjB(2); setDjA(3); }} className="py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-200 border border-amber-500/35 cursor-pointer">
                        2 → 3 (Double Peaks)
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      <StatBadge label="Empty Bins" value={String(djRes.emptyInteriorBins)} accent="rose" />
                      <StatBadge label="Peak Ratio" value={`${djRes.peakRatio.toFixed(2)}×`} accent="amber" />
                    </div>
                  </div>
                )}

                {jpegSub === 'dct' && (
                  <div className="glass-panel rounded-xl p-3 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setDctShowZigZag((v) => !v)}
                      className="w-full py-1.5 rounded-lg text-xs font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 cursor-pointer"
                    >
                      {dctShowZigZag ? 'الوضع: مسار Zig-Zag (مثال DC=85)' : "الوضع: تكميم Lena F'(u,v)"}
                    </button>
                    {dctShowZigZag ? (
                      <>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">خطوة المسار</span>
                          <span className="font-mono-num text-amber-300 font-bold">{zzStep + 1} / 64</span>
                        </div>
                        <input type="range" min={1} max={63} value={zzStep} onChange={(e) => setZzStep(Number(e.target.value))} className="w-full forensic-slider" />
                        <div className="bg-[#070b14] rounded-lg p-2 border border-slate-800 text-[10px] font-mono-num text-slate-300 leading-relaxed">
                          <strong className="text-emerald-300">DC={zzRes.dc}</strong> | AC:{' '}
                          {zzRes.acStream.slice(0, 20).join(', ')} ... ({zzRes.trailingZeros} trailing zeros)
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">مضاعف جدول التكميم</span>
                          <span className="font-mono-num text-cyan-300 font-bold">{qScale.toFixed(2)}×</span>
                        </div>
                        <input type="range" min={0.5} max={3} step={0.25} value={qScale} onChange={(e) => setQScale(Number(e.target.value))} className="w-full forensic-slider" />
                        <div className="grid grid-cols-2 gap-1.5">
                          <StatBadge label="Zero Coeffs" value={`${jqRes.zeroCount}/64`} accent="rose" />
                          <StatBadge label="Avg Error" value={jqRes.avgAbsError.toFixed(1)} accent="amber" />
                        </div>
                      </>
                    )}
                  </div>
                )}

                {jpegSub === 'yuv' && (
                  <div className="glass-panel rounded-xl p-3 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      <NumInput label="R" value={yuvR} onChange={(v) => setYuvR(Math.max(0, Math.min(255, v)))} />
                      <NumInput label="G" value={yuvG} onChange={(v) => setYuvG(Math.max(0, Math.min(255, v)))} />
                      <NumInput label="B" value={yuvB} onChange={(v) => setYuvB(Math.max(0, Math.min(255, v)))} />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-xs">
                      <StatBadge label="Y" value={yuvRes.y.toFixed(1)} accent="emerald" />
                      <StatBadge label="U (B-Y)" value={yuvRes.u.toFixed(1)} accent="cyan" />
                      <StatBadge label="V (R-Y)" value={yuvRes.v.toFixed(1)} accent="rose" />
                    </div>
                    <div className="text-[11px] text-slate-300 bg-[#070b14] p-2 rounded-lg border border-slate-800 font-mono-num text-center">
                      4:2:0 • 640×480 → U,V: {yuvRes.uvWidth}×{yuvRes.uvHeight} (Saving {yuvRes.savingPercent}%)
                    </div>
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

function EditableMatrix({
  matrix,
  onChange,
}: {
  matrix: Matrix2D;
  onChange: (r: number, c: number, val: string) => void;
}) {
  const cols = matrix[0]?.length ?? 2;
  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {matrix.map((row, r) =>
        row.map((val, c) => (
          <input
            key={`${r}-${c}`}
            type="number"
            value={val}
            onChange={(e) => onChange(r, c, e.target.value)}
            className="w-full text-center py-1 rounded bg-[#070b14] border border-slate-700 text-xs font-mono-num text-slate-100 focus:border-cyan-400 outline-none"
          />
        ))
      )}
    </div>
  );
}

function DisplayMatrix({
  matrix,
  accent,
}: {
  matrix: Matrix2D;
  accent: 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate';
}) {
  const cols = matrix[0]?.length ?? 2;
  const cls =
    accent === 'emerald'
      ? 'text-emerald-200 border-emerald-500/30 bg-emerald-500/10'
      : accent === 'cyan'
      ? 'text-cyan-200 border-cyan-500/30 bg-cyan-500/10'
      : accent === 'amber'
      ? 'text-amber-200 border-amber-500/30 bg-amber-500/10'
      : accent === 'rose'
      ? 'text-rose-200 border-rose-500/30 bg-rose-500/10'
      : 'text-slate-200 border-slate-700 bg-slate-900/80';

  return (
    <div
      className="grid gap-1 font-mono-num text-[11px]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {matrix.map((row, r) =>
        row.map((val, c) => (
          <div key={`${r}-${c}`} className={`py-1 rounded text-center border font-bold ${cls}`}>
            {val}
          </div>
        ))
      )}
    </div>
  );
}

function MiniMatCard({
  title,
  matrix,
  accent = 'slate',
  editable,
  onEdit,
}: {
  title: string;
  matrix: Matrix2D;
  accent?: 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate';
  editable?: boolean;
  onEdit?: (r: number, c: number, val: string) => void;
}) {
  return (
    <div className="glass-panel rounded-xl p-2.5 space-y-1.5">
      <p className="text-[11px] font-bold text-slate-300 text-center">{title}</p>
      {editable && onEdit ? (
        <EditableMatrix matrix={matrix} onChange={onEdit} />
      ) : (
        <DisplayMatrix matrix={matrix} accent={accent} />
      )}
    </div>
  );
}

function StatBadge({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: 'emerald' | 'cyan' | 'amber' | 'rose' | 'slate';
}) {
  const txt =
    accent === 'emerald'
      ? 'text-emerald-300'
      : accent === 'cyan'
      ? 'text-cyan-300'
      : accent === 'amber'
      ? 'text-amber-300'
      : accent === 'rose'
      ? 'text-rose-300'
      : 'text-slate-200';
  return (
    <div className="bg-[#070b14] border border-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
      <span className="text-[11px] text-slate-400 font-mono-num">{label}</span>
      <span className={`text-xs font-mono-num font-bold ${txt}`}>{value}</span>
    </div>
  );
}

function NumInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[10px] text-slate-400 font-mono-num">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full text-center py-1 rounded bg-[#070b14] border border-slate-700 text-xs font-mono-num text-slate-100"
      />
    </label>
  );
}
