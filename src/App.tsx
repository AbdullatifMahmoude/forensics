import { useState } from 'react';
import { Box, Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import { LectureStudio } from './components/LectureStudio';
import { ProblemSolverStudio } from './components/ProblemSolverStudio';
import { QuestionBankView } from './components/QuestionBankView';
import type { SolverId } from './data/lectures';

type AppTab = 'lectures' | 'solvers' | 'quiz';

export function App() {
  const [tab, setTab] = useState<AppTab>('lectures');
  const [activeLectureId, setActiveLectureId] = useState<number>(1);
  const [activeSolver, setActiveSolver] = useState<SolverId>('glcm');
  const [quizLecFilter, setQuizLecFilter] = useState<number | 'all'>('all');

  const handleJumpToSolver = (solverId: SolverId) => {
    setActiveSolver(solverId);
    setTab('solvers');
  };

  const handleJumpToQuiz = (lectureId: number) => {
    setQuizLecFilter(lectureId);
    setTab('quiz');
  };

  return (
    <div className="h-screen supports-[height:100dvh]:h-[100dvh] w-full flex flex-col overflow-hidden bg-[#070B14] text-slate-100">
      {/* Compact Top Navigation Bar */}
      <header className="h-13 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-2 border-b border-slate-800/90 bg-[#070B14]/95 backdrop-blur-md z-20">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-extrabold text-slate-100 truncate leading-tight">
              Image Forensics 3D
            </h1>
            <p className="text-[10px] text-slate-400 font-mono-num leading-tight hidden sm:block">
              FCS482 • 7 Lectures • Dr. Mai Kamal 2026
            </p>
          </div>
        </div>

        {/* Main 3-tab navigation */}
        <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 shrink-0">
          <NavBtn
            active={tab === 'lectures'}
            onClick={() => setTab('lectures')}
            icon={<Box className="w-3.5 h-3.5" />}
            label="المحاضرات 3D"
          />
          <NavBtn
            active={tab === 'solvers'}
            onClick={() => setTab('solvers')}
            icon={<Calculator className="w-3.5 h-3.5" />}
            label="المسائل 3D"
          />
          <NavBtn
            active={tab === 'quiz'}
            onClick={() => {
              setQuizLecFilter('all');
              setTab('quiz');
            }}
            icon={<GraduationCap className="w-3.5 h-3.5" />}
            label="بنك الأسئلة"
          />
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {tab === 'lectures' && (
          <LectureStudio
            activeLectureId={activeLectureId}
            onSelectLecture={setActiveLectureId}
            onJumpToSolver={handleJumpToSolver}
            onJumpToQuiz={handleJumpToQuiz}
          />
        )}
        {tab === 'solvers' && (
          <ProblemSolverStudio
            activeSolver={activeSolver}
            onSelectSolver={setActiveSolver}
          />
        )}
        {tab === 'quiz' && <QuestionBankView initialLectureFilter={quizLecFilter} />}
      </main>
    </div>
  );
}

function NavBtn({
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
      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
          : 'text-slate-400 hover:text-slate-200 border border-transparent'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default App;
