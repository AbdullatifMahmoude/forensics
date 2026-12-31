import { useMemo, useState } from 'react';
import { BookOpen, Calculator, ChevronLeft, HelpCircle, Sliders } from 'lucide-react';
import { LECTURES, type SolverId } from '../data/lectures';
import { ThreeViewport, type SceneBuilder } from './ThreeViewport';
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

  // Per-lecture interactive parameters
  const [modeByLec, setModeByLec] = useState<Record<number, string>>({
    1: 'pipeline',
    2: 'lsb',
    3: 'chromatic',
    4: 'glcm',
    5: 'block',
    6: 'pyramid',
    7: 'vanishing',
  });

  // Scene control states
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
  const setMode = (m: string) => setModeByLec((prev) => ({ ...prev, [lecture.id]: m }));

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
    return `${lecture.shortLabel} • ${modeObj?.labelAr ?? ''} (${modeObj?.labelEn ?? ''})`;
  }, [lecture, activeMode]);

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Compact 7-lecture horizontal selector strip */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-800/80 bg-[#090f1d] overflow-x-auto no-scrollbar shrink-0">
        {LECTURES.map((l) => {
          const active = l.id === lecture.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectLecture(l.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                active
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.18)]'
                  : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span>{l.shortLabel}</span>
              <span className="hidden sm:inline font-normal text-[11px] mr-1.5 opacity-80">
                {l.titleAr.split(' ').slice(0, 2).join(' ')}
              </span>
            </button>
          );
        })}
      </div>

      {/* LOCKED SPLIT-SCREEN: Desktop side-by-side / Mobile 3D pinned top + scrollable controls below */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row-reverse overflow-hidden">
        {/* 3D Viewport (permanently pinned) */}
        <div
          className={`relative w-full lg:w-[58%] lg:h-full shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 transition-[height] duration-200 ${
            mobileExpanded ? 'h-[62%]' : 'h-[43%]'
          }`}
        >
          <ThreeViewport
            sceneKey={`lec-${lecture.id}`}
            builder={BUILDERS[lecture.id]}
            params={sceneParams}
            statusPill={statusPill}
            expanded={mobileExpanded}
            onToggleExpand={() => setMobileExpanded((v) => !v)}
          />
        </div>

        {/* Scrollable interactive controls + concise bilingual summary */}
        <div className="flex-1 min-h-0 lg:w-[42%] flex flex-col overflow-hidden bg-[#0a1020]">
          {/* Panel sub-header */}
          <div className="px-3.5 py-2.5 border-b border-slate-800/80 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-100 truncate">
                  {lecture.titleAr}
                </h2>
                <p className="text-[11px] text-cyan-400/90 font-mono-num">
                  {lecture.titleEn} • {lecture.pages}p
                </p>
              </div>
              <button
                type="button"
                onClick={() => onJumpToQuiz(lecture.id)}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                اختبر نفسك
              </button>
            </div>

            {/* Segmented tab toggle: Controls vs Summary */}
            <div className="mt-2.5 flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setPanelTab('controls')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  panelTab === 'controls'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                التحكم 3D
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('notes')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  panelTab === 'notes'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                الشرح والملخص
              </button>
            </div>
          </div>

          {/* Scrollable content body */}
          <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-3">
            {panelTab === 'controls' ? (
              <>
                {/* Scene Mode Selector */}
                <div className="flex flex-wrap gap-1.5">
                  {lecture.modes.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                        activeMode === m.id
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/45'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {m.labelAr}
                    </button>
                  ))}
                </div>

                {/* Contextual Controls */}
                <div className="glass-panel rounded-xl p-3 space-y-3">
                  {lecture.id === 1 && activeMode === 'pipeline' && (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-300 font-semibold">اختر مرحلة التحقيق:</p>
                      <div className="grid grid-cols-5 gap-1.5">
                        {['1.تحديد', '2.حفظ', '3.تحليل', '4.توثيق', '5.عرض'].map((lbl, i) => (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => setLec1Stage(i)}
                            className={`py-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              lec1Stage === i
                                ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                                : 'bg-slate-900 text-slate-400 border-slate-800'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {lecture.id === 1 && activeMode === 'forgery' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'cg', label: 'CG / AI' },
                        { id: 'content', label: 'Content' },
                        { id: 'context', label: 'Context' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLec1Forgery(item.id as 'cg' | 'content' | 'context')}
                          className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                            lec1Forgery === item.id
                              ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'lsb' && (
                    <div className="space-y-2.5">
                      <ToggleBtn
                        active={lsbEmbed}
                        onClick={() => setLsbEmbed((v) => !v)}
                        label="تضمين العلامة المائية (1010) في طبقة LSB"
                      />
                      <ToggleBtn
                        active={lsbJpegAttack}
                        onClick={() => setLsbJpegAttack((v) => !v)}
                        label="محاكاة ضغط JPEG (يدمّر طبقة LSB)"
                        danger
                      />
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'dwt' && (
                    <SliderRow
                      label="معامل القوة (α)"
                      value={dwtAlpha}
                      min={1}
                      max={15}
                      step={1}
                      onChange={setDwtAlpha}
                      display={`α = ${dwtAlpha}`}
                    />
                  )}

                  {lecture.id === 2 && activeMode === 'spread' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="معامل القوة (α)"
                        value={ssAlpha}
                        min={1}
                        max={6}
                        step={0.5}
                        onChange={setSsAlpha}
                        display={`α = ${ssAlpha}`}
                      />
                      <div className="flex gap-2">
                        {[1, -1].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setSsW(w)}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer font-mono-num ${
                              ssW === w
                                ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                                : 'bg-slate-900 text-slate-400 border-slate-800'
                            }`}
                          >
                            W = {w > 0 ? '+1' : '-1'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {lecture.id === 2 && activeMode === 'signature' && (
                    <ToggleBtn
                      active={sigTamper}
                      onClick={() => setSigTamper((v) => !v)}
                      label="تعديل بكسل واحد بالصورة (كسر تطابق Hash)"
                      danger
                    />
                  )}

                  {lecture.id === 3 && activeMode === 'chromatic' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="زاوية سقوط الضوء (θ)"
                        value={theta}
                        min={8}
                        max={40}
                        step={1}
                        onChange={setTheta}
                        display={`${theta}°`}
                      />
                      <ToggleBtn
                        active={caTamper}
                        onClick={() => setCaTamper((v) => !v)}
                        label="إضافة كائن مدمج (مثال السمكة — انحراف محلي)"
                        danger
                      />
                    </div>
                  )}

                  {lecture.id === 3 && activeMode === 'bayer' && (
                    <div className="space-y-2.5">
                      <ToggleBtn
                        active={bayerInterp}
                        onClick={() => setBayerInterp((v) => !v)}
                        label="إظهار حلقات الـ 2/3 المُستنتَجة (Interpolated)"
                      />
                      <ToggleBtn
                        active={bayerTamper}
                        onClick={() => setBayerTamper((v) => !v)}
                        label="تزوير منطقة (كسر دورية RGGB)"
                        danger
                      />
                    </div>
                  )}

                  {lecture.id === 3 && activeMode === 'eye3d' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="الاتجاه الأفقي للضوء"
                        value={lightAz}
                        min={-70}
                        max={70}
                        step={1}
                        onChange={setLightAz}
                        display={`${lightAz}°`}
                      />
                      <SliderRow
                        label="ارتفاع مصدر الضوء"
                        value={lightEl}
                        min={-20}
                        max={70}
                        step={1}
                        onChange={setLightEl}
                        display={`${lightEl}°`}
                      />
                      <ToggleBtn
                        active={compositeFake}
                        onClick={() => setCompositeFake((v) => !v)}
                        label="مقارنة عينين بإضاءتين مختلفتين (صورة مركبة)"
                        danger
                      />
                    </div>
                  )}

                  {lecture.id === 4 && activeMode === 'glcm' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-4 gap-1.5">
                        {([0, 45, 90, 135] as const).map((ang) => (
                          <button
                            key={ang}
                            type="button"
                            onClick={() => {
                              setGlcmAngle(ang);
                              setGlcmPairIdx(0);
                            }}
                            className={`py-1.5 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                              glcmAngle === ang
                                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                                : 'bg-slate-900 text-slate-400 border-slate-800'
                            }`}
                          >
                            {ang}°
                          </button>
                        ))}
                      </div>
                      <SliderRow
                        label="الزوج النشط (i → j)"
                        value={glcmPairIdx}
                        min={0}
                        max={15}
                        step={1}
                        onChange={setGlcmPairIdx}
                        display={`#${glcmPairIdx + 1}`}
                      />
                    </div>
                  )}

                  {lecture.id === 4 && activeMode === 'lbp' && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      الحلقة الذهبية تتحرك <strong className="text-amber-300">مع عقارب الساعة</strong> بدءاً من أعلى اليسار (2⁷ = 128). الجيران الأخضر ≥ 4 (قيمتهم 1) يعطون الناتج <span className="font-mono-num text-emerald-300 font-bold">197</span>.
                    </p>
                  )}

                  {lecture.id === 4 && activeMode === 'sobel' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="تحريك نافذة 3×3"
                        value={sobelWinIdx}
                        min={0}
                        max={8}
                        step={1}
                        onChange={setSobelWinIdx}
                        display={`(${Math.floor(sobelWinIdx / 3)},${sobelWinIdx % 3})`}
                      />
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
                    </div>
                  )}

                  {lecture.id === 5 && activeMode === 'block' && (
                    <ToggleBtn
                      active={cmfRotated}
                      onClick={() => setCmfRotated((v) => !v)}
                      label="تدوير المنطقة المنسوخة (يُفشل Block-based)"
                      danger
                    />
                  )}

                  {lecture.id === 5 && activeMode === 'keypoint' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="دوران المنطقة المنسوخة"
                        value={kpRotation}
                        min={0}
                        max={60}
                        step={2}
                        onChange={setKpRotation}
                        display={`${kpRotation}°`}
                      />
                      <SliderRow
                        label="نسبة التكبير (Scale)"
                        value={kpScale}
                        min={0.7}
                        max={1.3}
                        step={0.05}
                        onChange={setKpScale}
                        display={`${kpScale.toFixed(2)}×`}
                      />
                    </div>
                  )}

                  {lecture.id === 6 && activeMode === 'pyramid' && (
                    <SliderRow
                      label="فصل طبقات الهرم (Explode)"
                      value={siftExplode}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={setSiftExplode}
                      display={`${Math.round(siftExplode * 100)}%`}
                    />
                  )}

                  {lecture.id === 6 && activeMode === 'extrema26' && (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      البكسل المركزي باللون الأخضر (42) يُقارن بـ <strong className="text-cyan-300">26 جاراً</strong> (8 بنفس الطبقة + 9 فوق + 9 تحت). بما أنه أكبر من الجميع، فهو Local Maximum.
                    </p>
                  )}

                  {lecture.id === 6 && activeMode === 'descriptor128' && (
                    <SliderRow
                      label="البلوك الفرعي (4×4)"
                      value={siftSubBlock}
                      min={0}
                      max={15}
                      step={1}
                      onChange={setSiftSubBlock}
                      display={`#${siftSubBlock + 1} / 16`}
                    />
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
                          className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            cmfAttack === a.id
                              ? 'bg-violet-500/20 text-violet-200 border-violet-400/50'
                              : 'bg-slate-900 text-slate-400 border-slate-800'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'vanishing' && (
                    <ToggleBtn
                      active={vpTampered}
                      onClick={() => setVpTampered((v) => !v)}
                      label="تحريك نقطة التلاشي (انحراف Orthocenter عن المنتصف)"
                      danger
                    />
                  )}

                  {lecture.id === 7 && activeMode === 'reflection' && (
                    <ToggleBtn
                      active={refTampered}
                      onClick={() => setRefTampered((v) => !v)}
                      label="تزوير موقع الانعكاس (كسر نقطة التلاقي)"
                      danger
                    />
                  )}

                  {lecture.id === 7 && activeMode === 'shadow' && (
                    <div className="space-y-2.5">
                      <SliderRow
                        label="موقع الشمس"
                        value={sunAzimuth}
                        min={-55}
                        max={55}
                        step={5}
                        onChange={setSunAzimuth}
                        display={`${sunAzimuth}°`}
                      />
                      <ToggleBtn
                        active={shadowTampered}
                        onClick={() => setShadowTampered((v) => !v)}
                        label="إضافة جسم مدمج بظل متعارض"
                        danger
                      />
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'dct' && (
                    <div className="space-y-2.5">
                      <ToggleBtn
                        active={dctShowZigZag}
                        onClick={() => setDctShowZigZag((v) => !v)}
                        label="إظهار مسار Zig-Zag (مثال DC=85)"
                      />
                      {dctShowZigZag ? (
                        <SliderRow
                          label="خطوة Zig-Zag"
                          value={zzStep}
                          min={1}
                          max={63}
                          step={1}
                          onChange={setZzStep}
                          display={`${zzStep + 1} / 64`}
                        />
                      ) : (
                        <SliderRow
                          label="شدة التكميم (Quant Scale)"
                          value={qScale}
                          min={0.5}
                          max={3.0}
                          step={0.25}
                          onChange={setQScale}
                          display={`${qScale.toFixed(2)}×`}
                        />
                      )}
                    </div>
                  )}

                  {lecture.id === 7 && activeMode === 'double-jpeg' && (
                    <div className="space-y-2.5">
                      <SliderRow label="الخطوة الأولى (b)" value={djB} min={1} max={6} step={1} onChange={setDjB} display={`b = ${djB}`} />
                      <SliderRow label="الخطوة الثانية (a)" value={djA} min={1} max={6} step={1} onChange={setDjA} display={`a = ${djA}`} />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => { setDjB(3); setDjA(2); }}
                          className="flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-200 border border-rose-500/35 cursor-pointer"
                        >
                          3 → 2 (خانات فارغة)
                        </button>
                        <button
                          type="button"
                          onClick={() => { setDjB(2); setDjA(3); }}
                          className="flex-1 py-1.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-200 border border-amber-500/35 cursor-pointer"
                        >
                          2 → 3 (قمم مزدوجة)
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Exam Trap Callout */}
                <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/25">
                  <p className="text-[11px] font-bold text-amber-300 mb-1">مصيدة امتحان (Exam Trap)</p>
                  <p className="text-xs text-slate-200 leading-relaxed">{lecture.examTrap}</p>
                </div>

                {/* Cross-link buttons to Problem Solver Lab */}
                {lecture.linkedSolvers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-400">حل المسائل العملية بالـ 3D:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {lecture.linkedSolvers.map((sid) => (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => onJumpToSolver(sid)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-200 border border-cyan-400/35 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          <span>مسألة {sid.toUpperCase()}</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Concise Bilingual Notes */
              <div className="space-y-2.5">
                <p className="text-xs text-slate-300 leading-relaxed">{lecture.summary}</p>
                {lecture.concepts.map((c, idx) => (
                  <div key={idx} className="glass-panel rounded-xl p-3 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-100">{c.titleAr}</h3>
                      <span className="text-[10px] font-mono-num text-cyan-400 shrink-0">{c.termEn}</span>
                    </div>
                    <ul className="space-y-1 text-xs text-slate-300 leading-relaxed list-disc pr-4">
                      {c.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                    {c.formula && (
                      <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-slate-800 text-[11px] font-mono-num text-emerald-300 text-center">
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
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-semibold">{label}</span>
        <span className="font-mono-num text-cyan-300 font-bold">{display}</span>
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
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
        active
          ? danger
            ? 'bg-rose-500/20 text-rose-200 border-rose-400/50'
            : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
      }`}
    >
      <span className="text-right">{label}</span>
      <span
        className={`w-2.5 h-2.5 rounded-full shrink-0 mr-2 ${
          active ? (danger ? 'bg-rose-400' : 'bg-emerald-400') : 'bg-slate-600'
        }`}
      />
    </button>
  );
}
