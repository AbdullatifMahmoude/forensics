import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, FlaskConical, HelpCircle, Pause, Play, Sliders } from 'lucide-react';
import { CYBER_LECTURES, type CyberLabId } from '../data/cyberLectures';
import { ThreeViewport, type PickEvent, type SceneBuilder } from '../../components/ThreeViewport';
import {
  buildChmodString,
  evaluateZpfPacket,
  solveDiffieHellman,
  type CloudModel,
  type FirewallZone,
  type ZpfAction,
} from '../math/cyberSim';
import { buildCyberLec1Scene } from '../scenes/cyberLec1Scene';
import { buildCyberLec2Scene } from '../scenes/cyberLec2Scene';
import { buildCyberLec3Scene } from '../scenes/cyberLec3Scene';
import { buildCyberLec4Scene } from '../scenes/cyberLec4Scene';
import { buildCyberLec5Scene } from '../scenes/cyberLec5Scene';
import { buildCyberLec6Scene } from '../scenes/cyberLec6Scene';
import { buildCyberLec7Scene } from '../scenes/cyberLec7Scene';
import { buildCyberLec8Scene } from '../scenes/cyberLec8Scene';
import { buildCyberLec9Scene } from '../scenes/cyberLec9Scene';
import { buildCyberLec10Scene } from '../scenes/cyberLec10Scene';

const BUILDERS: Record<number, SceneBuilder> = {
  1: buildCyberLec1Scene,
  2: buildCyberLec2Scene,
  3: buildCyberLec3Scene,
  4: buildCyberLec4Scene,
  5: buildCyberLec5Scene,
  6: buildCyberLec6Scene,
  7: buildCyberLec7Scene,
  8: buildCyberLec8Scene,
  9: buildCyberLec9Scene,
  10: buildCyberLec10Scene,
};

interface CyberLectureStudioProps {
  activeLectureId: number;
  onSelectLecture: (id: number) => void;
  onJumpToLab: (labId: CyberLabId) => void;
  onJumpToQuiz: (lectureId: number) => void;
}

export function CyberLectureStudio({
  activeLectureId,
  onSelectLecture,
  onJumpToLab,
  onJumpToQuiz,
}: CyberLectureStudioProps) {
  const lecture = useMemo(
    () => CYBER_LECTURES.find((l) => l.id === activeLectureId) ?? CYBER_LECTURES[0],
    [activeLectureId]
  );

  const [panelTab, setPanelTab] = useState<'controls' | 'notes'>('controls');
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);

  const [modeByLec, setModeByLec] = useState<Record<number, string>>({
    1: 'hierarchy',
    2: 'malware',
    3: 'ddos',
    4: 'dh',
    5: 'onion',
    6: 'arch',
    7: 'perms',
    8: 'shared',
    9: 'aaa_zt',
    10: 'chm',
  });

  // Lec 1 state
  const [selectedRing, setSelectedRing] = useState(0);
  const [ciaAttack, setCiaAttack] = useState<'none' | 'confidentiality' | 'integrity' | 'availability'>('none');

  // Lec 2 state
  const [malwareType, setMalwareType] = useState<'worm' | 'virus' | 'trojan' | 'rootkit' | 'ransomware'>('worm');
  const [mitmEnabled, setMitmEnabled] = useState(true);

  // Lec 3 state
  const [floodType, setFloodType] = useState<'syn' | 'http' | 'udp' | 'icmp'>('syn');
  const [mitigated, setMitigated] = useState(false);
  const [vulnType, setVulnType] = useState<'buffer' | 'rowhammer' | 'meltdown' | 'spectre'>('buffer');

  // Lec 4 state
  const [dhStep, setDhStep] = useState(3);
  const [dhA, setDhA] = useState(6);
  const [dhB, setDhB] = useState(15);
  const [asymScenario, setAsymScenario] = useState<'conf' | 'auth' | 'both'>('conf');
  const [salted, setSalted] = useState(true);

  // Lec 5 state
  const [depthStyle, setDepthStyle] = useState<'onion' | 'artichoke'>('onion');
  const [peelCount, setPeelCount] = useState(0);
  const [srcZone, setSrcZone] = useState<FirewallZone>('private');
  const [dstZone, setDstZone] = useState<FirewallZone>('public');
  const [zpfAction, setZpfAction] = useState<ZpfAction>('inspect');
  const [zpfPort, setZpfPort] = useState(443);

  // Lec 6 state
  const [adminMode, setAdminMode] = useState(false);
  const [showAds, setShowAds] = useState(true);
  const [showMalwarePid, setShowMalwarePid] = useState(true);
  const [lec6Idx, setLec6Idx] = useState(0);

  // Lec 7 state
  const [chmodDigits, setChmodDigits] = useState<[number, number, number]>([7, 6, 4]);
  const [originalDeleted, setOriginalDeleted] = useState(false);
  const [hardened, setHardened] = useState(false);

  // Lec 8 state
  const [cloudModel, setCloudModel] = useState<CloudModel>('iaas');
  const [microseg, setMicroseg] = useState(true);

  // Lec 9 state
  const [mfaCount, setMfaCount] = useState(2);
  const [zeroTrust, setZeroTrust] = useState(true);
  const [activeModel, setActiveModel] = useState<'dac' | 'mac' | 'rbac' | 'abac' | 'rule' | 'tac'>('rbac');

  // Lec 10 state
  const [chmStage, setChmStage] = useState(0);
  const [authorized, setAuthorized] = useState(true);

  const activeMode = modeByLec[lecture.id] ?? lecture.modes[0].id;
  const setMode = (m: string) => {
    setAutoPlay(false);
    setModeByLec((prev) => ({ ...prev, [lecture.id]: m }));
  };

  useEffect(() => {
    setAutoPlay(false);
  }, [lecture.id]);

  // Auto-step timer for Play/Pause modes
  useEffect(() => {
    if (!autoPlay) return;
    const t = setInterval(() => {
      if (lecture.id === 4 && activeMode === 'dh') {
        setDhStep((s) => (s + 1) % 4);
      } else if (lecture.id === 10) {
        setChmStage((s) => (s + 1) % 5);
      } else if (lecture.id === 5 && activeMode === 'onion') {
        setPeelCount((p) => (p + 1) % 5);
      }
    }, 1500);
    return () => clearInterval(t);
  }, [autoPlay, lecture.id, activeMode]);

  const chmodRes = useMemo(
    () => buildChmodString(chmodDigits[0], chmodDigits[1], chmodDigits[2]),
    [chmodDigits]
  );
  const dhRes = useMemo(() => solveDiffieHellman(23, 5, dhA, dhB), [dhA, dhB]);
  const zpfRes = useMemo(
    () => evaluateZpfPacket(srcZone, dstZone, zpfAction, zpfPort),
    [srcZone, dstZone, zpfAction, zpfPort]
  );

  const sceneParams = useMemo<Record<string, unknown>>(() => {
    switch (lecture.id) {
      case 1:
        return { mode: activeMode, selectedRing, ciaAttack };
      case 2:
        return { mode: activeMode, malwareType, mitmEnabled };
      case 3:
        return { mode: activeMode, floodType, mitigated, vulnType };
      case 4:
        return { mode: activeMode, dhStep, dhP: 23, dhG: 5, dhA, dhB, asymScenario, salted };
      case 5:
        return { mode: activeMode, depthStyle, peelCount, srcZone, dstZone, zpfAction, port: zpfPort };
      case 6:
        return { mode: activeMode, adminMode, showAds, showMalwarePid, selectedIdx: lec6Idx };
      case 7:
        return { mode: activeMode, chmodOctal: chmodRes.octal, originalDeleted, hardened };
      case 8:
        return { mode: activeMode, cloudModel, microseg };
      case 9:
        return { mode: activeMode, mfaCount, zeroTrust, activeModel };
      case 10:
        return { mode: activeMode, chmStage, authorized };
      default:
        return { mode: activeMode };
    }
  }, [
    lecture.id, activeMode, selectedRing, ciaAttack, malwareType, mitmEnabled,
    floodType, mitigated, vulnType, dhStep, dhA, dhB, asymScenario, salted,
    depthStyle, peelCount, srcZone, dstZone, zpfAction, zpfPort,
    adminMode, showAds, showMalwarePid, lec6Idx, chmodRes.octal, originalDeleted, hardened,
    cloudModel, microseg, mfaCount, zeroTrust, activeModel, chmStage, authorized,
  ]);

  const handlePick = useCallback((ev: PickEvent) => {
    if (ev.kind === 'ring' && ev.index !== undefined) setSelectedRing(ev.index);
    if (ev.kind === 'cia' && ev.index !== undefined) {
      const map = ['confidentiality', 'integrity', 'availability'] as const;
      setCiaAttack((cur) => (cur === map[ev.index!] ? 'none' : map[ev.index!]));
    }
    if ((ev.kind === 'layer' || ev.kind === 'sector') && ev.index !== undefined) setLec6Idx(ev.index);
    if (ev.kind === 'zone' && ev.index !== undefined) {
      const z: FirewallZone[] = ['private', 'dmz', 'public'];
      setDstZone(z[ev.index]);
    }
    if (ev.kind === 'chmodBit' && ev.r !== undefined && ev.c !== undefined) {
      const mask = ev.c === 0 ? 4 : ev.c === 1 ? 2 : 1;
      setChmodDigits((prev) => {
        const next: [number, number, number] = [...prev];
        next[ev.r!] = next[ev.r!] ^ mask;
        return next;
      });
    }
    if (ev.kind === 'model' && ev.index !== undefined) {
      const list = ['dac', 'mac', 'rbac', 'abac', 'rule', 'tac'] as const;
      setActiveModel(list[ev.index]);
    }
    if (ev.kind === 'stage' && ev.stage !== undefined) setChmStage(ev.stage);
  }, []);

  const statusPill = useMemo(() => {
    if (lecture.id === 1 && activeMode === 'hierarchy') return 'اضغط على أي حلقة لتحديدها';
    if (lecture.id === 4 && activeMode === 'dh') return `p=23, g=5, a=${dhA}, b=${dhB} ⇒ A=${dhRes.A}, B=${dhRes.B}, S=${dhRes.sharedAlice}`;
    if (lecture.id === 5 && activeMode === 'zpf') return zpfRes.badge;
    if (lecture.id === 7 && activeMode === 'perms') return `chmod ${chmodRes.octal} (${chmodRes.symbolic}) • اضغط المكعبات للتبديل`;
    if (lecture.id === 10) return `CHM Stage ${chmStage + 1}/5 • اضغط أي عمود للانتقال`;
    return `${lecture.shortTitle} • اسحب للتدوير`;
  }, [lecture.id, lecture.shortTitle, activeMode, dhA, dhB, dhRes, zpfRes, chmodRes, chmStage]);

  const canAutoPlay = (lecture.id === 4 && activeMode === 'dh') || (lecture.id === 5 && activeMode === 'onion') || lecture.id === 10;

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 p-2.5 sm:p-4 overflow-hidden">
      {/* Desktop Circular Floating Rail (1..10) */}
      <aside className="hidden lg:flex flex-col gap-1.5 w-[56px] shrink-0 overflow-y-auto no-scrollbar py-1 items-center">
        {CYBER_LECTURES.map((l) => {
          const active = l.id === lecture.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelectLecture(l.id)}
              title={`محاضرة ${l.id}: ${l.titleAr}`}
              style={
                active
                  ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                  : undefined
              }
              className={`w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold font-mono-num transition-all shrink-0 cursor-pointer ${
                active
                  ? 'shadow-sm scale-105'
                  : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)] hover:bg-[var(--admin-circle-hover)]'
              }`}
            >
              {l.id}
            </button>
          );
        })}
      </aside>

      {/* Mobile Horizontal Lecture Pills */}
      <div className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar shrink-0 pb-0.5">
        {CYBER_LECTURES.map((l) => {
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
              className={`h-8 px-3 rounded-full text-[11.5px] font-semibold shrink-0 whitespace-nowrap cursor-pointer ${
                active
                  ? 'shadow-xs'
                  : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)]'
              }`}
            >
              م{l.id} • {l.shortTitle}
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden">
        {/* 3D Viewport Bento Card */}
        <section
          className={`bento-card rounded-3xl overflow-hidden flex flex-col transition-all ${
            mobileExpanded ? 'h-[66dvh] lg:h-full' : 'h-[42dvh] sm:h-[46dvh] lg:h-full'
          } lg:flex-1 shrink-0 lg:shrink`}
        >
          <ThreeViewport
            sceneKey={`cyber-lec-${lecture.id}`}
            builder={BUILDERS[lecture.id]}
            params={sceneParams}
            statusPill={statusPill}
            expanded={mobileExpanded}
            onToggleExpand={() => setMobileExpanded((e) => !e)}
            onPick={handlePick}
            showTopViewToggle
          />
        </section>

        {/* Controls / Notes Side Bento Card */}
        <aside className="bento-card rounded-3xl flex-1 lg:flex-none lg:w-[360px] xl:w-[390px] min-h-0 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-[var(--border-subtle)] shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10.5px] font-mono-num font-semibold text-[var(--text-subtle)] uppercase">
                  Lecture {String(lecture.id).padStart(2, '0')} • {lecture.slides} Slides
                </span>
                <h2 className="text-[15.5px] font-bold leading-snug mt-0.5">{lecture.titleAr}</h2>
                <p className="text-[11px] text-[var(--text-muted)] ltr-inline truncate">{lecture.titleEn}</p>
              </div>
              {canAutoPlay && (
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  title={autoPlay ? 'إيقاف التشغيل التلقائي' : 'تشغيل المحاكاة خطوة بخطوة'}
                  style={
                    autoPlay
                      ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
                      : undefined
                  }
                  className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer border border-[var(--border)] ${
                    autoPlay ? '' : 'bg-[var(--surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
              )}
            </div>

            {/* Mode Pills */}
            {lecture.modes.length > 1 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {lecture.modes.map((m) => {
                  const active = m.id === activeMode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--admin-ink)] text-[var(--admin-ink-fg)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Sub-tab: Controls vs Notes */}
            <div className="grid grid-cols-2 gap-1.5 mt-3 bg-[var(--surface)] p-1 rounded-xl border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setPanelTab('controls')}
                className={`h-8 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                  panelTab === 'controls' ? 'bg-[var(--surface-card)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> تحكم تفاعلي
              </button>
              <button
                type="button"
                onClick={() => setPanelTab('notes')}
                className={`h-8 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                  panelTab === 'notes' ? 'bg-[var(--surface-card)] shadow-xs text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> ملخص الامتحان
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 space-y-3">
            {panelTab === 'controls' ? (
              <>
                <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
                  {lecture.modes.find((m) => m.id === activeMode)?.shortDesc}
                </p>

                {/* LEC 1 */}
                {lecture.id === 1 && activeMode === 'hierarchy' && (
                  <ChipRow
                    label="اختر الطبقة"
                    items={[
                      { id: 0, label: 'InfoSec' },
                      { id: 1, label: 'Cyber' },
                      { id: 2, label: 'SoftSec' },
                      { id: 3, label: 'Ethical Hack' },
                    ]}
                    value={selectedRing}
                    onChange={setSelectedRing}
                  />
                )}
                {lecture.id === 1 && activeMode === 'cia' && (
                  <ChipRow
                    label="حاكِ هجومًا على"
                    items={[
                      { id: 'none', label: 'آمن' },
                      { id: 'confidentiality', label: 'السرية C' },
                      { id: 'integrity', label: 'السلامة I' },
                      { id: 'availability', label: 'التوافر A' },
                    ]}
                    value={ciaAttack}
                    onChange={setCiaAttack}
                  />
                )}

                {/* LEC 2 */}
                {lecture.id === 2 && activeMode === 'malware' && (
                  <ChipRow
                    label="نوع البرمجية الخبيثة"
                    items={[
                      { id: 'worm', label: 'Worm' },
                      { id: 'virus', label: 'Virus' },
                      { id: 'trojan', label: 'Trojan' },
                      { id: 'rootkit', label: 'Rootkit' },
                      { id: 'ransomware', label: 'Ransomware' },
                    ]}
                    value={malwareType}
                    onChange={setMalwareType}
                  />
                )}
                {lecture.id === 2 && activeMode === 'mitm' && (
                  <ToggleCard
                    label="تفعيل هجوم Man-in-the-Middle"
                    desc="اعتراض وتعديل الحزم بين Alice وBob"
                    checked={mitmEnabled}
                    onChange={setMitmEnabled}
                  />
                )}

                {/* LEC 3 */}
                {lecture.id === 3 && activeMode === 'ddos' && (
                  <div className="space-y-3">
                    <ChipRow
                      label="نوع الفيضان (Flood)"
                      items={[
                        { id: 'syn', label: 'SYN Flood' },
                        { id: 'http', label: 'HTTP' },
                        { id: 'udp', label: 'UDP' },
                        { id: 'icmp', label: 'ICMP' },
                      ]}
                      value={floodType}
                      onChange={setFloodType}
                    />
                    <ToggleCard
                      label="تفعيل درع الحماية (Mitigation / Firewall)"
                      desc="يوقف الفيضانات ويحافظ على طابور SYN منخفضًا"
                      checked={mitigated}
                      onChange={setMitigated}
                    />
                  </div>
                )}
                {lecture.id === 3 && activeMode === 'hardware_sw' && (
                  <ChipRow
                    label="اختر الثغرة"
                    items={[
                      { id: 'buffer', label: 'Buffer Overflow' },
                      { id: 'rowhammer', label: 'Rowhammer' },
                      { id: 'meltdown', label: 'Meltdown' },
                      { id: 'spectre', label: 'Spectre' },
                    ]}
                    value={vulnType}
                    onChange={setVulnType}
                  />
                )}

                {/* LEC 4 */}
                {lecture.id === 4 && activeMode === 'dh' && (
                  <div className="space-y-3">
                    <ChipRow
                      label="خطوة التبادل"
                      items={[
                        { id: 0, label: '0. عام' },
                        { id: 1, label: '1. أسرار' },
                        { id: 2, label: '2. تبادل A/B' },
                        { id: 3, label: '3. السر S' },
                      ]}
                      value={dhStep}
                      onChange={setDhStep}
                    />
                    <SliderRow label="مفتاح Alice الخاص (a)" value={dhA} min={2} max={21} onChange={setDhA} />
                    <SliderRow label="مفتاح Bob الخاص (b)" value={dhB} min={2} max={21} onChange={setDhB} />
                    <div className="bento-subcard rounded-2xl p-3 text-[11.5px] font-mono-num space-y-1">
                      <div>p = 23, g = 5</div>
                      <div>A = 5^{dhA} mod 23 = <b>{dhRes.A}</b></div>
                      <div>B = 5^{dhB} mod 23 = <b>{dhRes.B}</b></div>
                      <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                        Shared Secret S = {dhRes.sharedAlice} (Alice == Bob ✓)
                      </div>
                    </div>
                  </div>
                )}
                {lecture.id === 4 && activeMode === 'asym' && (
                  <ChipRow
                    label="السيناريو"
                    items={[
                      { id: 'conf', label: 'السرية' },
                      { id: 'auth', label: 'المصادقة' },
                      { id: 'both', label: 'الاثنان معًا' },
                    ]}
                    value={asymScenario}
                    onChange={setAsymScenario}
                  />
                )}
                {lecture.id === 4 && activeMode === 'hash_salt' && (
                  <ToggleCard
                    label="إضافة CSPRNG Salt عشوائي"
                    desc="يمنع تطابق الهاشات ويهزم Rainbow Tables"
                    checked={salted}
                    onChange={setSalted}
                  />
                )}

                {/* LEC 5 */}
                {lecture.id === 5 && activeMode === 'onion' && (
                  <div className="space-y-3">
                    <ChipRow
                      label="النموذج"
                      items={[
                        { id: 'onion', label: 'Security Onion' },
                        { id: 'artichoke', label: 'Artichoke' },
                      ]}
                      value={depthStyle}
                      onChange={setDepthStyle}
                    />
                    <SliderRow label="عدد الطبقات المنزوعة" value={peelCount} min={0} max={4} onChange={setPeelCount} />
                  </div>
                )}
                {lecture.id === 5 && activeMode === 'zpf' && (
                  <div className="space-y-3">
                    <ChipRow label="المصدر (SRC)" items={[{ id: 'private', label: 'Private' }, { id: 'dmz', label: 'DMZ' }, { id: 'public', label: 'Public' }]} value={srcZone} onChange={setSrcZone} />
                    <ChipRow label="الوجهة (DST)" items={[{ id: 'private', label: 'Private' }, { id: 'dmz', label: 'DMZ' }, { id: 'public', label: 'Public' }]} value={dstZone} onChange={setDstZone} />
                    <ChipRow label="إجراء ZPF" items={[{ id: 'inspect', label: 'Inspect' }, { id: 'pass', label: 'Pass' }, { id: 'drop', label: 'Drop' }]} value={zpfAction} onChange={setZpfAction} />
                    <ChipRow label="المنفذ" items={[{ id: 443, label: '443 HTTPS' }, { id: 80, label: '80 HTTP' }, { id: 22, label: '22 SSH' }]} value={zpfPort} onChange={setZpfPort} />
                    <div className="bento-subcard rounded-2xl p-3 text-[12px] leading-relaxed">
                      <b className="block mb-1">{zpfRes.badge}</b>
                      <span className="text-[var(--text-muted)]">{zpfRes.explainAr}</span>
                    </div>
                  </div>
                )}

                {/* LEC 6 */}
                {lecture.id === 6 && activeMode === 'arch' && (
                  <ToggleCard
                    label="تشغيل التطبيق كـ Administrator"
                    desc="يزيل حاجز الحماية بين User Mode والنظام"
                    checked={adminMode}
                    onChange={setAdminMode}
                  />
                )}
                {lecture.id === 6 && activeMode === 'ntfs' && (
                  <ToggleCard
                    label="إظهار التيار المخفي test.txt:ADS"
                    desc="NTFS Alternate Data Stream المخفي داخل الملف"
                    checked={showAds}
                    onChange={setShowAds}
                  />
                )}
                {lecture.id === 6 && activeMode === 'netstat' && (
                  <ToggleCard
                    label="إظهار عملية خبيثة (:4444)"
                    desc="اربط الاتصال بـ PID باستخدام netstat -abno"
                    checked={showMalwarePid}
                    onChange={setShowMalwarePid}
                  />
                )}

                {/* LEC 7 */}
                {lecture.id === 7 && activeMode === 'perms' && (
                  <div className="space-y-3">
                    <div className="bento-subcard rounded-2xl p-3 font-mono-num text-[12px] space-y-1">
                      <div>chmod <b>{chmodRes.octal}</b> → <b>{chmodRes.symbolic}</b></div>
                      <div className="text-[var(--text-subtle)]">{chmodRes.binary}</div>
                    </div>
                    <ChipRow
                      label="قوالب سريعة"
                      items={[
                        { id: '764', label: '764' },
                        { id: '755', label: '755' },
                        { id: '644', label: '644' },
                        { id: '600', label: '600' },
                      ]}
                      value={chmodRes.octal}
                      onChange={(s) => setChmodDigits([Number(s[0]), Number(s[1]), Number(s[2])])}
                    />
                    <ToggleCard
                      label="حذف الملف الأصلي (rm orig.txt)"
                      desc="شاهد بقاء Hard Link وانكسار Symlink"
                      checked={originalDeleted}
                      onChange={setOriginalDeleted}
                    />
                  </div>
                )}
                {lecture.id === 7 && activeMode === 'ports_soc' && (
                  <ToggleCard
                    label="تفعيل تقسية الجهاز (UFW + TPM + BitLocker)"
                    desc="يغلق Telnet 23 وFTP 21 وHTTP 80 غير الآمنة"
                    checked={hardened}
                    onChange={setHardened}
                  />
                )}

                {/* LEC 8 */}
                {lecture.id === 8 && activeMode === 'shared' && (
                  <div className="space-y-3">
                    <ChipRow
                      label="نموذج السحابة"
                      items={[
                        { id: 'onprem', label: 'On-Prem' },
                        { id: 'iaas', label: 'IaaS' },
                        { id: 'paas', label: 'PaaS' },
                        { id: 'saas', label: 'SaaS' },
                      ]}
                      value={cloudModel}
                      onChange={setCloudModel}
                    />
                    <ToggleCard
                      label="تفعيل Microsegmentation"
                      desc="يعزل أحمال العمل لمنع الحركة الجانبية"
                      checked={microseg}
                      onChange={setMicroseg}
                    />
                  </div>
                )}

                {/* LEC 9 */}
                {lecture.id === 9 && activeMode === 'aaa_zt' && (
                  <div className="space-y-3">
                    <ChipRow
                      label="عوامل المصادقة"
                      items={[
                        { id: 1, label: '1 عامل' },
                        { id: 2, label: '2FA' },
                        { id: 3, label: 'MFA (3)' },
                      ]}
                      value={mfaCount}
                      onChange={setMfaCount}
                    />
                    <ToggleCard
                      label="تفعيل جدران Zero Trust"
                      desc="منع الحركة الجانبية بين Workforce/Workloads/Workplace"
                      checked={zeroTrust}
                      onChange={setZeroTrust}
                    />
                  </div>
                )}
                {lecture.id === 9 && activeMode === 'models' && (
                  <ChipRow
                    label="اختر نموذج التحكم"
                    items={[
                      { id: 'dac', label: 'DAC' },
                      { id: 'mac', label: 'MAC' },
                      { id: 'rbac', label: 'RBAC' },
                      { id: 'abac', label: 'ABAC' },
                      { id: 'rule', label: 'Rule' },
                      { id: 'tac', label: 'TAC' },
                    ]}
                    value={activeModel}
                    onChange={setActiveModel}
                  />
                )}

                {/* LEC 10 */}
                {lecture.id === 10 && (
                  <div className="space-y-3">
                    <ChipRow
                      label="مراحل CHM"
                      items={[
                        { id: 0, label: '1. Footprint' },
                        { id: 1, label: '2. Scan' },
                        { id: 2, label: '3. Enum' },
                        { id: 3, label: '4. Vuln' },
                        { id: 4, label: '5. Hack' },
                      ]}
                      value={chmStage}
                      onChange={setChmStage}
                    />
                    <ToggleCard
                      label="تفويض مكتوب + اتفاقية NDA"
                      desc="الفارق القانوني بين White Hat والـCracker"
                      checked={authorized}
                      onChange={setAuthorized}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[12.5px] leading-relaxed text-[var(--text-muted)]">{lecture.summary}</p>
                {lecture.keyTakeaways.map((pt, i) => (
                  <div key={i} className="bento-subcard rounded-2xl p-3 text-[12px] leading-relaxed flex gap-2">
                    <span className="font-mono-num font-bold text-[var(--pastel-sky-accent)] shrink-0">
                      0{i + 1}
                    </span>
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Action Footer */}
          <div className="p-3 border-t border-[var(--border-subtle)] flex items-center gap-2 shrink-0">
            {lecture.recommendedLab && (
              <button
                type="button"
                onClick={() => onJumpToLab(lecture.recommendedLab!)}
                className="flex-1 h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--admin-circle-hover)] text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" /> افتح المعمل
              </button>
            )}
            <button
              type="button"
              onClick={() => onJumpToQuiz(lecture.id)}
              style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
              className="flex-1 h-9 rounded-full text-[11.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" /> أسئلة م{lecture.id}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ChipRow<T extends string | number>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-semibold text-[var(--text-subtle)]">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const active = it.id === value;
          return (
            <button
              key={String(it.id)}
              type="button"
              onClick={() => onChange(it.id)}
              className={`h-8 px-3 rounded-xl text-[11.5px] font-semibold transition-all cursor-pointer border ${
                active
                  ? 'bg-[var(--admin-ink)] text-[var(--admin-ink-fg)] border-transparent'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              {it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleCard({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full bento-subcard rounded-2xl p-3 flex items-center justify-between gap-3 text-start cursor-pointer hover:border-[var(--border)] transition-colors"
    >
      <div className="min-w-0">
        <div className="text-[12.5px] font-semibold">{label}</div>
        <div className="text-[11px] text-[var(--text-subtle)] mt-0.5">{desc}</div>
      </div>
      <span
        className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
          checked ? 'bg-emerald-600 justify-end' : 'bg-[var(--surface-alt)] justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
      </span>
    </button>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11.5px]">
        <span className="text-[var(--text-muted)] font-medium">{label}</span>
        <span className="font-mono-num font-bold">{value}</span>
      </div>
      <input
        type="range"
        className="forensic-slider w-full"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
