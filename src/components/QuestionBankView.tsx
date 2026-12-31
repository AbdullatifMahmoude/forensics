import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import { QUESTION_BANK, type ExamQuestion, type QuestionType } from '../data/questionBank';

const STORAGE_KEY = 'fcs482-forensics-progress-v1';

interface ProgressMap {
  [questionId: string]: { selected: number; correct: boolean };
}

interface QuestionBankViewProps {
  initialLectureFilter?: number | 'all';
}

function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function QuestionBankView({ initialLectureFilter = 'all' }: QuestionBankViewProps) {
  const [progress, setProgress] = useState<ProgressMap>(loadProgress);
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [lecFilter, setLecFilter] = useState<number | 'all'>(initialLectureFilter);
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'all'>('all');
  const [mistakesOnly, setMistakesOnly] = useState(false);

  // Mock Exam state (25 random balanced questions)
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examSeconds, setExamSeconds] = useState(0);

  useEffect(() => {
    setLecFilter(initialLectureFilter);
  }, [initialLectureFilter]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    if (mode !== 'exam' || examSubmitted || examQuestions.length === 0) return;
    const t = setInterval(() => setExamSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [mode, examSubmitted, examQuestions.length]);

  const startMockExam = () => {
    const shuffled = [...QUESTION_BANK].sort(() => Math.random() - 0.5).slice(0, 25);
    setExamQuestions(shuffled);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamSeconds(0);
    setMode('exam');
  };

  const filteredQuestions = useMemo(() => {
    return QUESTION_BANK.filter((q) => {
      if (lecFilter !== 'all' && q.lecture !== lecFilter) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (mistakesOnly && (!progress[q.id] || progress[q.id].correct)) return false;
      return true;
    });
  }, [lecFilter, typeFilter, mistakesOnly, progress]);

  const stats = useMemo(() => {
    const entries = Object.values(progress);
    const answered = entries.length;
    const correct = entries.filter((e) => e.correct).length;
    const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

    let weakestLec: number | null = null;
    let lowestPct = 101;
    for (let lec = 1; lec <= 7; lec++) {
      const qs = QUESTION_BANK.filter((q) => q.lecture === lec);
      const ans = qs.filter((q) => progress[q.id]);
      if (ans.length >= 2) {
        const pct = Math.round((ans.filter((q) => progress[q.id].correct).length / ans.length) * 100);
        if (pct < lowestPct) {
          lowestPct = pct;
          weakestLec = lec;
        }
      }
    }

    return { answered, correct, accuracy, weakestLec, lowestPct };
  }, [progress]);

  const answerPractice = (q: ExamQuestion, optIdx: number) => {
    setProgress((prev) => ({
      ...prev,
      [q.id]: { selected: optIdx, correct: optIdx === q.correctIndex },
    }));
  };

  const resetProgress = () => {
    setProgress({});
    setMistakesOnly(false);
  };

  const examScore = useMemo(() => {
    if (!examSubmitted) return 0;
    return examQuestions.filter((q) => examAnswers[q.id] === q.correctIndex).length;
  }, [examSubmitted, examQuestions, examAnswers]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto custom-scroll bg-[#070b14]">
      <div className="max-w-4xl mx-auto p-3.5 sm:p-5 space-y-4">
        {/* Mastery Header */}
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-3 text-center sm:text-right flex-1">
            <div>
              <div className="text-[11px] text-slate-400">تم حلها</div>
              <div className="text-lg font-extrabold font-mono-num text-cyan-300">
                {stats.answered}/{QUESTION_BANK.length}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">الدقة</div>
              <div className="text-lg font-extrabold font-mono-num text-emerald-300">{stats.accuracy}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">أضعف محاضرة</div>
              <div className="text-lg font-extrabold text-amber-300">
                {stats.weakestLec ? `م${stats.weakestLec} (${stats.lowestPct}%)` : '—'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startMockExam}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40 hover:bg-amber-500/30 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              امتحان تجريبي (25 سؤال)
            </button>
            <button
              type="button"
              onClick={resetProgress}
              title="مسح التقدم"
              className="p-2 rounded-xl bg-slate-900 text-slate-400 border border-slate-800 hover:text-rose-300 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Toggle */}
        {mode === 'exam' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between glass-panel rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Clock className="w-4 h-4" />
                <span className="font-mono-num">{formatTime(examSeconds)}</span>
                <span className="text-slate-400">
                  • تمت الإجابة على {Object.keys(examAnswers).length}/{examQuestions.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMode('practice')}
                className="text-xs font-bold text-slate-300 hover:text-cyan-300 cursor-pointer"
              >
                العودة لبنك الأسئلة
              </button>
            </div>

            {examSubmitted && (
              <div className="rounded-2xl p-4 bg-emerald-500/15 border border-emerald-400/40 text-center space-y-1">
                <p className="text-base font-extrabold text-emerald-200">
                  نتيجتك: <span className="font-mono-num">{examScore} / {examQuestions.length}</span> ({Math.round((examScore / examQuestions.length) * 100)}%)
                </p>
                <p className="text-xs text-slate-300">الزمن: {formatTime(examSeconds)} — راجع الإجابات والشروحات بالأسفل.</p>
              </div>
            )}

            <div className="space-y-3">
              {examQuestions.map((q, i) => (
                <QuestionCard
                  key={q.id}
                  index={i + 1}
                  question={q}
                  selected={examAnswers[q.id]}
                  revealed={examSubmitted}
                  onSelect={(optIdx) => {
                    if (!examSubmitted) setExamAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                  }}
                />
              ))}
            </div>

            {!examSubmitted && (
              <button
                type="button"
                onClick={() => setExamSubmitted(true)}
                className="w-full py-3 rounded-xl text-sm font-extrabold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                تسليم الامتحان وإظهار النتيجة
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Practice Filters */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {(['all', 1, 2, 3, 4, 5, 6, 7] as const).map((lec) => (
                  <button
                    key={String(lec)}
                    type="button"
                    onClick={() => setLecFilter(lec)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      lecFilter === lec
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {lec === 'all' ? 'الكل (70)' : `م${lec} (10)`}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'كل الأنواع' },
                  { id: 'mcq', label: 'اختياري' },
                  { id: 'numerical', label: 'مسائل' },
                  { id: 'tf', label: 'صح / خطأ' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTypeFilter(t.id as QuestionType | 'all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      typeFilter === t.id
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : 'bg-slate-900 text-slate-400 border-slate-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMistakesOnly((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer mr-auto ${
                    mistakesOnly
                      ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  أخطائي فقط
                </button>
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
                لا توجد أسئلة مطابقة لهذا الفلتر حالياً.
              </div>
            ) : (
              <div className="space-y-3 pb-6">
                {filteredQuestions.map((q, idx) => (
                  <QuestionCard
                    key={q.id}
                    index={idx + 1}
                    question={q}
                    selected={progress[q.id]?.selected}
                    revealed={progress[q.id] !== undefined}
                    onSelect={(optIdx) => answerPractice(q, optIdx)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function QuestionCard({
  index,
  question,
  selected,
  revealed,
  onSelect,
}: {
  index: number;
  question: ExamQuestion;
  selected?: number;
  revealed: boolean;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 font-bold">
            م{question.lecture}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
            {question.type === 'numerical' ? 'مسألة' : question.type === 'tf' ? 'صح/خطأ' : 'اختياري'}
          </span>
        </div>
        <span className="font-mono-num text-slate-500">#{index}</span>
      </div>

      <p className="text-sm font-bold text-slate-100 leading-relaxed">{question.promptAr}</p>
      <p className="text-xs text-slate-400 font-mono-num text-left" dir="ltr">
        {question.promptEn}
      </p>

      <div className="space-y-1.5 pt-1">
        {question.options.map((opt, idx) => {
          const isPicked = selected === idx;
          const isRight = idx === question.correctIndex;
          let cls = 'bg-[#070b14] border-slate-800 text-slate-200 hover:border-cyan-500/40';
          if (revealed) {
            if (isRight) cls = 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100';
            else if (isPicked && !isRight) cls = 'bg-rose-500/20 border-rose-400/60 text-rose-100';
            else cls = 'bg-[#070b14] border-slate-800/60 text-slate-500';
          } else if (isPicked) {
            cls = 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer text-right ${cls}`}
            >
              <span className="ltr-inline text-left flex-1">{opt}</span>
              {revealed && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {revealed && isPicked && !isRight && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="mt-2 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700/70 text-xs text-slate-200 leading-relaxed">
          <strong className="text-cyan-300">التفسير: </strong>
          {question.explanationAr}
        </div>
      )}
    </div>
  );
}
