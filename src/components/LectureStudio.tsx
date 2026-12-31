import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Calculator, ChevronLeft, HelpCircle, Pause, Play, Sliders } from 'lucide-react';
import { LECTURES, type SolverId } from '../data/lectures';
import { ZIGZAG_ORDER, solveGLCM, DEFAULT_GLCM_IMAGE } from '../math/forensicsMath';
import { ThreeViewport, type PickEvent, type SceneBuilder } from './ThreeViewport';
import { buildLec1Scene } from '../three/scenes/lec1Scene';
import { buildLec2Scene } from '../three/scenes/lec2Scene';
import { buildLec3Scene } from '../three/scenes/lec3Scene';
import { buildLec4Scene } from '../three/scenes/lec4Scene';
import { buildLec5Scene } from '../three/scenes/lec5Scene';
import { buildLec6Scene } from '../three/scenes/lec6Scene';
import { buildLec7Scene } from '../three/scenes/lec7Scene';

const BUILDERS: Record<number, SceneBuilder> = {
  1: buildLec1Scene,
  2: buildLec2Scene,
  3: buildLec3Scene,
  4: buildLec4Scene,
  5: buildLec5Scene,
  6: buildLec6Scene,
  7: buildLec7Scene,
};

interface LectureStudioProps {
  activeLectureId: number;
  onSelectLecture: (id: number) => void;
  onJumpToSolver: (solverId: SolverId) => void;
  onJumpToQuiz: (lectureId: number) => void;
}

export function LectureStudio({
  activeLectureId,
  onSelectLecture,
  onJumpToSolver,
  onJumpToQuiz,
}: LectureStudioProps) {
  const lecture = useMemo(
    () => LECTURES.find((l) => l.id === activeLectureId) ?? LECTURES[0],
    [activeLectureId]
  );

  const [panelTab, setPanelTab] = useState<'controls' | 'notes'>('controls');
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);

  const [modeByLec, setModeByLec] = useState<Record<number, string>>({
    1: 'pipeline',
    2: 'lsb',
    3: 'chromatic',
    4: 'glcm',
    5: 'block',
    6: 'pyramid',
    7: 'vanishing',
  });

  // Scene states
  const [lec1Stage, setLec1Stage] = useState(0);
  const [lec1Forgery, setLec1Forgery] = useState<'cg' | 'content' | 'context'>('cg');

  const [lsbEmbed, setLsbEmbed] = useState(true);
  const [lsbJpegAttack, setLsbJpegAttack] = useState(false);
  const [dwtAlpha, setDwtAlpha] = useState(5);
  const [ssAlpha, setSsAlpha] = useState(2);
  const [ssW, setSsW] = useState(1);
  const [sigTamper, setSigTamper] = useState(false);

  const [theta, setTheta] = useState(26);
  const [caTamper, setCaTamper] = useState(false);
  const [bayerInterp, setBayerInterp] = useState(true);
  const [bayerTamper, setBayerTamper] = useState(false);
  const [lightAz, setLightAz] = useState(-38);
  const [lightEl, setLightEl] = useState(32);
  const [compositeFake, setCompositeFake] = useState(false);

  const [glcmAngle, setGlcmAngle] = useState<0 | 45 | 90 | 135>(135);
  const [glcmPairIdx, setGlcmPairIdx] = useState(0);
  const [lbpCenterR, setLbpCenterR] = useState(2);
  const [lbpCenterC, setLbpCenterC] = useState(2);
  const [sobelWinIdx, setSobelWinIdx] = useState(0);
  const [sobelLayer, setSobelLayer] = useState<'Gx' | 'Gy' | 'G' | 'Edges'>('G');

  const [cmfRotated, setCmfRotated] = useState(false);
  const [kpRotation, setKpRotation] = useState(28);
  const [kpScale, setKpScale] = useState(1.0);

  const [siftExplode, setSiftExplode] = useState(0.55);
  const [siftSubBlock, setSiftSubBlock] = useState(5);
  const [cmfAttack, setCmfAttack] = useState('geometric');

  const [vpTampered, setVpTampered] = useState(false);
  const [refTampered, setRefTampered] = useState(false);
  const [shadowTampered, setShadowTampered] = useState(false);
  const [sunAzimuth, setSunAzimuth] = useState(35);
  const [qScale, setQScale] = useState(1.0);
  const [zzStep, setZzStep] = useState(28);
  const [dctShowZigZag, setDctShowZigZag] = useState(true);
  const [djB, setDjB] = useState(3);
  const [djA, setDjA] = useState(2);

  const activeMode = modeByLec[lecture.id] ?? lecture.modes[0].id;
  const setMode = (m: string) => {
    setAutoPlay(false);
    setModeByLec((prev) => ({ ...prev, [lecture.id]: m }));
  };

  // Stop auto-play on lecture switch
  useEffect(() => {
    setAutoPlay(false);
  }, [lecture.id]);

  // Hands-on Play/Pause Auto-Step for Pipeline, GLCM, Sobel & Zig-Zag
  useEffect(() => {
    if (!autoPlay) return;
    const t = setInterval(() => {
      if (lecture.id === 1 && activeMode === 'pipeline') {
        setLec1Stage((s) => (s + 1) % 5);
      } else if (lecture.id === 4 && activeMode === 'glcm') {
        setGlcmPairIdx((i) => (i + 1) % 16);
      } else if (lecture.id === 4 && activeMode === 'sobel') {
        setSobelWinIdx((i) => (i + 1) % 9);
      } else if (lecture.id === 7 && activeMode === 'dct' && dctShowZigZag) {
        setZzStep((s) => (s >= 63 ? 1 : s + 1));
      }
    }, 950);
    return () => clearInterval(t);
  }, [autoPlay, lecture.id, activeMode, dctShowZigZag]);

  const canAutoPlay =
    (lecture.id === 1 && activeMode === 'pipeline') ||
    (lecture.id === 4 && (activeMode === 'glcm' || activeMode === 'sobel')) ||
    (lecture.id === 7 && activeMode === 'dct' && dctShowZigZag);

  // Direct 3D Click/Tap Raycasting Handler
  const handlePick = useCallback(
    (ev: PickEvent) => {
      if (ev.kind === 'lec1-stage' && typeof ev.stage === 'number') {
        setLec1Stage(ev.stage);
      } else if (ev.kind === 'lbp-cell' && typeof ev.r === 'number' && typeof ev.c === 'number') {
        setLbpCenterR(ev.r);
        setLbpCenterC(ev.c);
      } else if (ev.kind === 'sobel-win' && typeof ev.index === 'number') {
        setSobelWinIdx(ev.index);
      } else if (ev.kind === 'glcm-cell' && typeof ev.i === 'number' && typeof ev.j === 'number') {
        const res = solveGLCM(DEFAULT_GLCM_IMAGE, glcmAngle, 3);
        const matchIdx = res.pairs.findIndex((p) => p.i === ev.i && p.j === ev.j);
        if (matchIdx >= 0) setGlcmPairIdx(matchIdx);
      } else if (ev.kind === 'sift-subblock' && typeof ev.index === 'number') {
        setSiftSubBlock(ev.index);
      } else if (ev.kind === 'dct-cell' && typeof ev.instanceId === 'number') {
        const r = Math.floor(ev.instanceId / 8);
        const c = ev.instanceId % 8;
        const zzIdx = ZIGZAG_ORDER.findIndex(([zr, zc]) => zr === r && zc === c);
        if (zzIdx >= 0) setZzStep(Math.max(1, zzIdx));
      }
    },
    [glcmAngle]
  );

  const sceneParams = useMemo<Record<string, unknown>>(() => {
    switch (lecture.id) {
      case 1:
        return { mode: activeMode, stage: lec1Stage, forgeryType: lec1Forgery };
      case 2:
        return {
          mode: activeMode,
          embed: lsbEmbed,
          jpegAttack: lsbJpegAttack,
          dwtAlpha,
          dwtShowWatermarked: true,
          ssAlpha,
          ssW,
          sigTamper,
        };
      case 3:
        return {
          mode: activeMode,
          theta,
          tamperBlock: caTamper,
          showInterpolated: bayerInterp,
          bayerTamper,
          lightAzimuth: lightAz,
          lightElevation: lightEl,
          compositeFake,
        };
      case 4:
        return {
          mode: activeMode,
          glcmAngle,
          glcmPairIdx,
          lbpCenterR,
          lbpCenterC,
          sobelWinIdx,
          sobelLayer,
        };
      case 5:
        return { mode: activeMode, cmfRotated, kpRotation, kpScale };
      case 6:
        return { mode: activeMode, explode: siftExplode, siftSubBlock, cmfAttack };
      case 7:
        return {
          mode: activeMode,
          vpTampered,
          refTampered,
          shadowTampered,
          sunAzimuth,
          qScale,
          zzStep,
          dctShowZigZag,
          stepB: djB,
          stepA: djA,
        };
      default:
        return {};
    }
  }, [
    lecture.id,
    activeMode,
    lec1Stage,
    lec1Forgery,
    lsbEmbed,
    lsbJpegAttack,
    dwtAlpha,
    ssAlpha,
    ssW,
    sigTamper,
    theta,
    caTamper,
    bayerInterp,
    bayerTamper,
    lightAz,
    lightEl,
    compositeFake,
    glcmAngle,
    glcmPairIdx,
    lbpCenterR,
    lbpCenterC,
    sobelWinIdx,
    sobelLayer,
    cmfRotated,
    kpRotation,
    kpScale,
    siftExplode,
    siftSubBlock,
    cmfAttack,
    vpTampered,
    refTampered,
    shadowTampered,
    sunAzimuth,
    qScale,
    zzStep,
    dctShowZigZag,
    djB,
    djA,
  ]);

  const statusPill = useMemo(() => {
    const modeObj = lecture.modes.find((m) => m.id === activeMode);
    const clickHint =
      (lecture.id === 1 && activeMode === 'pipeline') ||
      lecture.id === 4 ||
      (lecture.id === 6 && activeMode === 'descriptor128') ||
      (lecture.id === 7 && activeMode === 'dct')
        ? ' • انقر للتفاعل'
        : '';
    return `${lecture.shortLabel} • ${modeObj?.labelAr ?? ''}${clickHint}`;
  }, [lecture, activeMode]);

  const showTopView = lecture.id === 4 || (lecture.id === 6 && activeMode === 'descriptor128') || (lecture.id === 7 && (activeMode === 'dct' || activeMode === 'vanishing' || activeMode === 'double-jpeg'));

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 sm:gap-3.5 px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-4 overflow-hidden">
      {/* Desktop Floating Circular Rail (Top Chef Admin style) */}
      <aside
        aria-label="المحاضرات"
        className="hidden lg:flex w-[50px] shrink-0 flex-col items-center gap-2 pt-1"
      >
        {LECTURES.map((l) => {
          const active = l.id === lecture.id;
          return (
            <div key={l.id} className="group relative flex items-center">
              <button
                type="button"
                onClick={() => onSelectLecture(l.id)}
                style={
                  active
                    ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                    : undefined
                }
                className={`h-10 w-10 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                  active
                    ? 'shadow-md scale-105'
                    : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)] hover:bg-[var(--admin-circle-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {l.id}
              </button>
              <span
                style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
                className="pointer-events-none invisible absolute start-[50px] z-50 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:opacity-100"
              >
                {l.shortLabel} — {l.titleAr}
              </span>
            </div>
          );
        })}
      </aside>

      {/* Mobile Horizontal Rounded Pill Selector */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 pb-0.5">
        {LECTURES.map((l) => {
          const active = l.id === lecture.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectLecture(l.id)}
              style={
                active
                  ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                  : undefined
              }
              className={`shrink-0 h-8 px-3 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer ${
                active
                  ? 'shadow-xs'
                  : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)]'
              }`}
            >
              {l.shortLabel}
            </button>
          );
        })}
      </div>

      {/* LOCKED BENTO SPLIT-SCREEN */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row-reverse gap-2.5 sm:gap-3.5 overflow-hidden">
        {/* 3D Gallery Stage inside Bento Card (Auto-collapses on mobile when reading Notes!) */}
        <div
          className={`relative w-full lg:w-[58%] lg:h-full shrink-0 rounded-[22px] sm:rounded-[26px] overflow-hidden border border-[var(--border)] transition-[height] duration-200 ${
            panelTab === 'notes'
              ? 'hidden lg:block'
              : mobileExpanded
              ? 'h-[62%]'
              : 'h-[43%]'
          }`}
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <ThreeViewport
            sceneKey={`lec-${lecture.id}`}
            builder={BUILDERS[lecture.id]}
            params={sceneParams}
            statusPill={statusPill}
            expanded={mobileExpanded}
            onToggleExpand={() => setMobileExpanded((v) => !v)}
            onPick={handlePick}
            showTopViewToggle={showTopView}
          />
        </div>

        {/* Calm Opaque Bento Control & Study Panel */}
        <div className="flex-1 min-h-0 lg:w-[42%] flex flex-col overflow-hidden bento-card rounded-[22px] sm:rounded-[26px]">
          {/* Panel Header */}
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] shrink-0 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-[15px] sm:text-[17px] font-bold text-[var(--text-primary)] truncate">
                  {lecture.titleAr}
                </h2>
                <p className="text-[11px] text-[var(--text-subtle)] font-mono-num">
                  {lecture.titleEn} • {lecture.pages} slides
                </p>
              </div>
              <button
                type="button"
                onClick={() => onJumpToQuiz(lecture.id)}
                style={{
                  backgroundColor: 'var(--pastel-peach)',
                  color: 'var(--pastel-peach-accent)',
                  borderColor: 'var(--pastel-peach-border)',
                }}
                className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer hover:opacity-90 transition-opacity"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                اختبرني
              </button>
            </div>

            {/* Calm Pill Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[var(--surface-muted)]">
              <button
                type="button"
                onClick={() => setPanelTab('controls')}
                style={
                  panelTab === 'controls'
                    ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                    : undefined
                }
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                  panelTab === 'controls' ? 'shadow-xs' : 'text-[var(--text-muted)]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                التحكم التفاعلي
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileExpanded(false);
                  setPanelTab('notes');
                }}
                style={
                  panelTab === 'notes'
                    ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                    : undefined
                }
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                  panelTab === 'notes' ? 'shadow-xs' : 'text-[var(--text-muted)]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                الملخص
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3">
            {panelTab === 'controls' ? (
              <>
                {/* Mode Pills + Play/Pause Auto-Step */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {lecture.modes.map((m) => {
                    const active = activeMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--pastel-sky)',
                                color: 'var(--pastel-sky-accent)',
                                borderColor: 'var(--pastel-sky-border)',
                              }
                            : undefined
                        }
                        className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border transition-all cursor-pointer ${
                          active
                            ? ''
                            : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {m.labelAr}
                      </button>
                    );
                  })}

                  {canAutoPlay && (
                    <button
                      type="button"
                      onClick={() => setAutoPlay((v) => !v)}
                      style={
                        autoPlay
                          ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                          : {
                              backgroundColor: 'var(--pastel-mint)',
                              color: 'var(--pastel-mint-accent)',
                              borderColor: 'var(--pastel-mint-border)',
                            }
                      }
                      className="mr-auto flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer"
                    >
                      {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {autoPlay ? 'إيقاف' : 'تشغيل'}
                    </button>
                  )}
                </div>

                {/* Contextual Controls Container */}
                <div className="bento-subcard rounded-[18px] p-3.5 space-y-3">
                  {lecture.id === 1 && activeMode === 'pipeline' && (
                    <div className="grid grid-cols-5 gap-1.5">
                      {['1.تحديد', '2.حفظ', '3.تحليل', '4.توثيق', '5.عرض'].map((lbl, i) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setLec1Stage(i)}
                          style={
                            lec1Stage === i
                              ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                              : undefined
                          }
                          className={`py-2 rounded-xl text-[11px] font-semibold border cursor-pointer transition-all ${
                            lec1Stage === i
                              ? 'border-transparent shadow-xs'
                              : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  )}

                  {lecture.id === 1 && activeMode === 'forgery' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {([
                        { id: 'cg', label: 'CG / AI' },
                        { id: 'content', label: 'Content' },
                        { id: 'context', label: 'Context' },
                      ] as const).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLec1Forgery(item.id)}
                          style={
                            lec1Forgery === item.id
                              ? {
                                  backgroundColor: 'var(--pastel-rose)',
                                  color: 'var(--pastel-rose-accent)',
                                  borderColor: 'var(--pastel-rose-border)',
                                }
                              : undefined
                          }
                          className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            lec1Forgery === item.id
                              ? ''
                              : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'lsb' && (
                    <div className="space-y-2">
                      <ToggleBtn active={lsbEmbed} onClick={() => setLsbEmbed((v) => !v)} label="تضمين العلامة المائية (1010) في LSB" />
                      <ToggleBtn active={lsbJpegAttack} onClick={() => setLsbJpegAttack((v) => !v)} label="محاكاة ضغط JPEG (تحطيم طبقة LSB)" danger />
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'dwt' && (
                    <SliderRow label="معامل القوة (α)" value={dwtAlpha} min={1} max={15} step={1} onChange={setDwtAlpha} display={`α = ${dwtAlpha}`} />
                  )}

                  {lecture.id === 2 && activeMode === 'spread' && (
                    <div className="space-y-2.5">
                      <SliderRow label="معامل القوة (α)" value={ssAlpha} min={1} max={6} step={0.5} onChange={setSsAlpha} display={`α = ${ssAlpha}`} />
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
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'signature' && (
                    <ToggleBtn active={sigTamper} onClick={() => setSigTamper((v) => !v)} label="تعديل بكسل واحد (كسر تطابق Hash)" danger />
                  )}

                  {lecture.id === 3 && activeMode === 'chromatic' && (
                    <div className="space-y-2.5">
                      <SliderRow label="زاوية سقوط الضوء (θ)" value={theta} min={8} max={40} step={1} onChange={setTheta} display={`${theta}°`} />
                      <ToggleBtn active={caTamper} onClick={() => setCaTamper((v) => !v)} label="إضافة جسم مدمج (انحراف محلي)" danger />
                    </div>
                  )}

                  {lecture.id === 3 && activeMode === 'bayer' && (
                    <div className="space-y-2">
                      <ToggleBtn active={bayerInterp} onClick={() => setBayerInterp((v) => !v)} label="إظهار حلقات الـ 2/3 المُستنتَجة" />
                      <ToggleBtn active={bayerTamper} onClick={() => setBayerTamper((v) => !v)} label="تزوير منطقة (كسر دورية RGGB)" danger />
                    </div>
                  )}

                  {lecture.id === 3 && activeMode === 'eye3d' && (
                    <div className="space-y-2.5">
                      <SliderRow label="الاتجاه الأفقي للضوء" value={lightAz} min={-70} max={70} step={1} onChange={setLightAz} display={`${lightAz}°`} />
                      <SliderRow label="ارتفاع مصدر الضوء" value={lightEl} min={-20} max={70} step={1} onChange={setLightEl} display={`${lightEl}°`} />
                      <ToggleBtn active={compositeFake} onClick={() => setCompositeFake((v) => !v)} label="مقارنة عينين بإضاءتين مختلفتين" danger />
                    </div>
                  )}

                  {lecture.id === 4 && activeMode === 'glcm' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-4 gap-1.5">
                        {([0, 45, 90, 135] as const).map((ang) => (
                          <button
                            key={ang}
                            type="button"
                            onClick={() => { setGlcmAngle(ang); setGlcmPairIdx(0); }}
                            style={glcmAngle === ang ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                            className={`py-1.5 rounded-xl text-xs font-bold font-mono-num border cursor-pointer ${
                              glcmAngle === ang ? 'border-transparent' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                            }`}
                          >
                            {ang}°
                          </button>
                        ))}
                      </div>
                      <SliderRow label="الزوج النشط (أو انقر على خلية 3×3)" value={glcmPairIdx} min={0} max={15} step={1} onChange={setGlcmPairIdx} display={`#${glcmPairIdx + 1}`} />
                    </div>
                  )}

                  {lecture.id === 4 && activeMode === 'lbp' && (
                    <p className="text-[12.5px] text-[var(--text-muted)] leading-relaxed">
                      انقر مباشرةً على أي بكسل داخل المشهد الـ 3D لنقل نافذة الـ <span className="font-mono-num font-bold text-[var(--text-primary)]">3×3</span> ومشاهدة الحلقة الذهبية مع عقارب الساعة (<span className="font-mono-num">2⁷ → 2⁰</span>).
                    </p>
                  )}

                  {lecture.id === 4 && activeMode === 'sobel' && (
                    <div className="space-y-2.5">
                      <SliderRow label="نافذة 3×3 (أو انقر على خلية الناتج)" value={sobelWinIdx} min={0} max={8} step={1} onChange={setSobelWinIdx} display={`(${Math.floor(sobelWinIdx / 3)},${sobelWinIdx % 3})`} />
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
                    </div>
                  )}

                  {lecture.id === 5 && activeMode === 'block' && (
                    <ToggleBtn active={cmfRotated} onClick={() => setCmfRotated((v) => !v)} label="تدوير المنطقة المنسوخة (يفشل Block-based)" danger />
                  )}

                  {lecture.id === 5 && activeMode === 'keypoint' && (
                    <div className="space-y-2.5">
                      <SliderRow label="دوران المنطقة" value={kpRotation} min={0} max={60} step={2} onChange={setKpRotation} display={`${kpRotation}°`} />
                      <SliderRow label="التكبير (Scale)" value={kpScale} min={0.7} max={1.3} step={0.05} onChange={setKpScale} display={`${kpScale.toFixed(2)}×`} />
                    </div>
                  )}

                  {lecture.id === 6 && activeMode === 'pyramid' && (
                    <SliderRow label="فصل طبقات الهرم" value={siftExplode} min={0} max={1} step={0.05} onChange={setSiftExplode} display={`${Math.round(siftExplode * 100)}%`} />
                  )}

                  {lecture.id === 6 && activeMode === 'extrema26' && (
                    <p className="text-[12.5px] text-[var(--text-muted)] leading-relaxed">
                      البكسل المركزي (42) يُقارَن بـ <strong className="text-[var(--text-primary)]">26 جاراً</strong> في الطبقات الثلاث. بما أنه أكبر من الجميع فهو Local Maximum.
                    </p>
                  )}

                  {lecture.id === 6 && activeMode === 'descriptor128' && (
                    <SliderRow label="البلوك الفرعي (أو انقر عليه 3D)" value={siftSubBlock} min={0} max={15} step={1} onChange={setSiftSubBlock} display={`#${siftSubBlock + 1} / 16`} />
                  )}

                  {lecture.id === 6 && activeMode === 'attacks' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'basic', label: 'Basic' },
                        { id: 'geometric', label: 'Geometric' },
                        { id: 'post', label: 'Blur/JPEG' },
                        { id: 'deform', label: 'Deform' },
                        { id: 'multi', label: 'Multi-Region' },
                        { id: 'hybrid', label: 'Hybrid' },
                      ].map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setCmfAttack(a.id)}
                          style={cmfAttack === a.id ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                          className={`py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer ${
                            cmfAttack === a.id ? 'border-transparent' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'vanishing' && (
                    <ToggleBtn active={vpTampered} onClick={() => setVpTampered((v) => !v)} label="انحراف نقطة التلاشي (Orthocenter)" danger />
                  )}

                  {lecture.id === 7 && activeMode === 'reflection' && (
                    <ToggleBtn active={refTampered} onClick={() => setRefTampered((v) => !v)} label="كسر تناسق الانعكاس الحقيقي" danger />
                  )}

                  {lecture.id === 7 && activeMode === 'shadow' && (
                    <div className="space-y-2.5">
                      <SliderRow label="موقع الشمس" value={sunAzimuth} min={-55} max={55} step={5} onChange={setSunAzimuth} display={`${sunAzimuth}°`} />
                      <ToggleBtn active={shadowTampered} onClick={() => setShadowTampered((v) => !v)} label="إضافة جسم بظل متعارض" danger />
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'dct' && (
                    <div className="space-y-2.5">
                      <ToggleBtn active={dctShowZigZag} onClick={() => setDctShowZigZag((v) => !v)} label="إظهار مسار Zig-Zag (DC=85)" />
                      {dctShowZigZag ? (
                        <SliderRow label="خطوة المسار (أو انقر على عمود 3D)" value={zzStep} min={1} max={63} step={1} onChange={setZzStep} display={`${zzStep + 1} / 64`} />
                      ) : (
                        <SliderRow label="شدة التكميم" value={qScale} min={0.5} max={3.0} step={0.25} onChange={setQScale} display={`${qScale.toFixed(2)}×`} />
                      )}
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'double-jpeg' && (
                    <div className="space-y-2.5">
                      <SliderRow label="الخطوة الأولى (b)" value={djB} min={1} max={6} step={1} onChange={setDjB} display={`b = ${djB}`} />
                      <SliderRow label="الخطوة الثانية (a)" value={djA} min={1} max={6} step={1} onChange={setDjA} display={`a = ${djA}`} />
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setDjB(3); setDjA(2); }}
                          style={{ backgroundColor: 'var(--pastel-rose)', color: 'var(--pastel-rose-accent)', borderColor: 'var(--pastel-rose-border)' }}
                          className="py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer"
                        >
                          3 → 2 (خانات فارغة)
                        </button>
                        <button
                          type="button"
                          onClick={() => { setDjB(2); setDjA(3); }}
                          style={{ backgroundColor: 'var(--pastel-peach)', color: 'var(--pastel-peach-accent)', borderColor: 'var(--pastel-peach-border)' }}
                          className="py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer"
                        >
                          2 → 3 (قمم مزدوجة)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Calm Pastel Exam Trap Card */}
                <div
                  style={{
                    backgroundColor: 'var(--pastel-peach)',
                    borderColor: 'var(--pastel-peach-border)',
                  }}
                  className="rounded-[18px] p-3.5 border"
                >
                  <p
                    style={{ color: 'var(--pastel-peach-accent)' }}
                    className="text-[11px] font-bold mb-1"
                  >
                    مصيدة امتحان (Exam Trap)
                  </p>
                  <p className="text-[12.5px] text-[var(--text-primary)] leading-relaxed">
                    {lecture.examTrap}
                  </p>
                </div>

                {/* Linked Numerical Solvers */}
                {lecture.linkedSolvers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {lecture.linkedSolvers.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onJumpToSolver(sid)}
                        style={{
                          backgroundColor: 'var(--pastel-mint)',
                          color: 'var(--pastel-mint-accent)',
                          borderColor: 'var(--pastel-mint-border)',
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12px] font-bold border cursor-pointer hover:opacity-90"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>حل مسألة {sid.toUpperCase()}</span>
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2.5 pb-4">
                <button
                  type="button"
                  onClick={() => setPanelTab('controls')}
                  className="lg:hidden w-full flex items-center justify-center gap-1.5 py-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  العودة لعرض الـ 3D والتحكم التفاعلي
                </button>
                <p className="text-[12.5px] text-[var(--text-muted)] leading-relaxed">
                  {lecture.summary}
                </p>
                <div
                  style={{
                    backgroundColor: 'var(--pastel-peach)',
                    color: 'var(--pastel-peach-accent)',
                    borderColor: 'var(--pastel-peach-border)',
                  }}
                  className="rounded-[18px] p-3.5 border text-[12px] leading-relaxed"
                >
                  <span className="font-bold block mb-1">تنبيه مهم للامتحان:</span>
                  {lecture.examTrap}
                </div>
                {lecture.concepts.map((c, idx) => (
                  <div key={idx} className="bento-subcard rounded-[18px] p-3.5 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[13px] font-bold text-[var(--text-primary)]">{c.titleAr}</h3>
                      <span
                        style={{ color: 'var(--pastel-sky-accent)' }}
                        className="text-[10.5px] font-mono-num shrink-0 font-semibold"
                      >
                        {c.termEn}
                      </span>
                    </div>
                    <ul className="space-y-1 text-[12px] text-[var(--text-muted)] leading-relaxed list-disc pr-4">
                      {c.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    {c.formula && (
                      <div
                        style={{
                          backgroundColor: 'var(--pastel-sky)',
                          color: 'var(--pastel-sky-accent)',
                          borderColor: 'var(--pastel-sky-border)',
                        }}
                        className="mt-2 px-3 py-1.5 rounded-xl border text-[11.5px] font-mono-num text-center font-semibold"
                      >
                        {c.formula}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[12px]">
        <span className="text-[var(--text-muted)] font-medium">{label}</span>
        <span className="font-mono-num font-bold text-[var(--text-primary)]">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full forensic-slider"
      />
    </div>
  );
}

function ToggleBtn({
  active,
  onClick,
  label,
  danger,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  danger?: boolean;
}) {
  const activeStyle = active
    ? danger
      ? {
          backgroundColor: 'var(--pastel-rose)',
          color: 'var(--pastel-rose-accent)',
          borderColor: 'var(--pastel-rose-border)',
        }
      : {
          backgroundColor: 'var(--pastel-mint)',
          color: 'var(--pastel-mint-accent)',
          borderColor: 'var(--pastel-mint-border)',
        }
    : undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      style={activeStyle}
      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[12px] font-semibold border transition-all cursor-pointer ${
        active ? '' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text-primary)]'
      }`}
    >
      <span className="text-right">{label}</span>
      <span
        style={{
          backgroundColor: active
            ? danger
              ? 'var(--pastel-rose-accent)'
              : 'var(--pastel-mint-accent)'
            : 'var(--surface-alt)',
        }}
        className="w-2.5 h-2.5 rounded-full shrink-0 mr-2"
      />
    </button>
  );
}
