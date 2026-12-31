import { useEffect, useState } from 'react';
import { Box, FlaskConical, GraduationCap, Moon, ShieldAlert, Sun } from 'lucide-react';
import { CyberLectureStudio } from './components/CyberLectureStudio';
import { CyberLabStudio } from './components/CyberLabStudio';
import { CyberQuestionBank } from './components/CyberQuestionBank';
import type { CyberLabId } from './data/cyberLectures';

type CyberTab = 'lectures' | 'labs' | 'quiz';
type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  try {
    return localStorage.getItem('forensics_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function CyberApp() {
  const [tab, setTab] = useState<CyberTab>('lectures');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [activeLectureId, setActiveLectureId] = useState<number>(1);
  const [activeLab, setActiveLab] = useState<CyberLabId>('dh');
  const [quizLecFilter, setQuizLecFilter] = useState<number | 'all'>('all');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('forensics_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleJumpToLab = (labId: CyberLabId) => {
    setActiveLab(labId);
    setTab('labs');
  };

  const handleJumpToQuiz = (lectureId: number) => {
    setQuizLecFilter(lectureId);
    setTab('quiz');
  };

  return (
    <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col overflow-hidden bg-[var(--surface)] text-[var(--text-primary)]">
      {/* Calm Frameless Top Bar */}
      <header className="h-[60px] shrink-0 px-3 sm:px-5 flex items-center justify-between gap-2 bg-[var(--surface)] border-b border-[var(--border-subtle)] lg:border-b-0 z-20">
        <button
          type="button"
          onClick={() => setTab('lectures')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer text-start"
        >
          <span
            style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
          >
            <ShieldAlert className="w-[18px] h-[18px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <h1 className="text-[14px] sm:text-[15.5px] font-bold tracking-tight truncate">
              Cybersecurity
            </h1>
            <p className="text-[10.5px] text-[var(--text-subtle)] font-mono-num hidden sm:block">
              3D Simulation Lab • 10 Lectures
            </p>
          </div>
        </button>

        <nav className="flex items-center gap-1.5 shrink-0" aria-label="التنقل الرئيسي">
          <NavPill
            active={tab === 'lectures'}
            onClick={() => setTab('lectures')}
            icon={<Box className="w-3.5 h-3.5" />}
            label="المحاضرات 3D"
          />
          <NavPill
            active={tab === 'labs'}
            onClick={() => setTab('labs')}
            icon={<FlaskConical className="w-3.5 h-3.5" />}
            label="المعامل والمحاكاة"
          />
          <NavPill
            active={tab === 'quiz'}
            onClick={() => {
              setQuizLecFilter('all');
              setTab('quiz');
            }}
            icon={<GraduationCap className="w-3.5 h-3.5" />}
            label="بنك الأسئلة"
          />
        </nav>

        <button
          type="button"
          onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          aria-label={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-full border border-[var(--border)] bg-[var(--admin-circle-bg)] hover:bg-[var(--admin-circle-hover)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--text-primary)]" />
          )}
        </button>
      </header>

      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {tab === 'lectures' && (
          <CyberLectureStudio
            activeLectureId={activeLectureId}
            onSelectLecture={setActiveLectureId}
            onJumpToLab={handleJumpToLab}
            onJumpToQuiz={handleJumpToQuiz}
          />
        )}
        {tab === 'labs' && (
          <CyberLabStudio activeLab={activeLab} onSelectLab={setActiveLab} />
        )}
        {tab === 'quiz' && <CyberQuestionBank initialLectureFilter={quizLecFilter} />}
      </main>
    </div>
  );
}

function NavPill({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={
        active
          ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }
          : undefined
      }
      className={`h-9 sm:h-10 px-2.5 sm:px-4 rounded-full flex items-center gap-1.5 text-[11.5px] sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
        active
          ? 'shadow-xs'
          : 'border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)] hover:bg-[var(--admin-circle-hover)] hover:text-[var(--text-primary)]'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default CyberApp;
