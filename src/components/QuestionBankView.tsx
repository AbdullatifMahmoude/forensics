import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, RotateCcw, Target, TrendingUp, XCircle, AlertTriangle } from 'lucide-react';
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
    <div className="flex-1 min-h-0 overflow-y-auto custom-scroll bg-[var(--surface)]">
      <div className="max-w-4xl mx-auto p-3.5 sm:p-5 space-y-4">
        {/* Top Chef Admin-Style Bento Stat Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
          <KpiCard
            label="تم حلها"
            value={`${stats.answered}/${QUESTION_BANK.length}`}
            icon={<Target className="w-[18px] h-[18px]" />}
            bg="var(--pastel-sky)"
            fg="var(--pastel-sky-accent)"
          />
          <KpiCard
            label="الدقة"
            value={`${stats.accuracy}%`}
            icon={<TrendingUp className="w-[18px] h-[18px]" />}
            bg="var(--pastel-mint)"
            fg="var(--pastel-mint-accent)"
          />
          <KpiCard
            label="أضعف محاضرة"
            value={stats.weakestLec ? `م${stats.weakestLec}` : '—'}
            icon={<AlertTriangle className="w-[18px] h-[18px]" />}
            bg="var(--pastel-peach)"
            fg="var(--pastel-peach-accent)"
          />
        </div>

        {/* Actions Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={startMockExam}
            style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-[13px] font-bold shadow-xs cursor-pointer hover:opacity-92 transition-opacity"
          >
            <Award className="w-4 h-4" />
            امتحان فاينال تجريبي (25 سؤال)
          </button>
          <button
            type="button"
            onClick={resetProgress}
            title="مسح التقدم"
            className="h-10 w-10 rounded-full border border-[var(--border)] bg-[var(--admin-circle-bg)] text-[var(--text-muted)] hover:bg-[var(--admin-circle-hover)] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {mode === 'exam' ? (
          <div className="space-y-3">
            <div className="bento-card rounded-[20px] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <Clock className="w-4 h-4" style={{ color: 'var(--pastel-peach-accent)' }} />
                <span className="font-mono-num">{formatTime(examSeconds)}</span>
                <span className="text-[var(--text-subtle)] font-normal">
                  • تم حل {Object.keys(examAnswers).length}/{examQuestions.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMode('practice')}
                className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                العودة لبنك الأسئلة
              </button>
            </div>

            {examSubmitted && (
              <div
                style={{
                  backgroundColor: 'var(--pastel-mint)',
                  borderColor: 'var(--pastel-mint-border)',
                  color: 'var(--pastel-mint-accent)',
                }}
                className="rounded-[22px] p-4 border text-center space-y-1"
              >
                <p className="text-base font-extrabold">
                  نتيجتك: <span className="font-mono-num">{examScore}/{examQuestions.length}</span> ({Math.round((examScore / examQuestions.length) * 100)}%)
                </p>
                <p className="text-xs opacity-85">الزمن: {formatTime(examSeconds)} — راجع الإجابات والتفسير بالأسفل.</p>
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
                style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
                className="w-full py-3.5 rounded-full text-sm font-bold shadow-sm cursor-pointer"
              >
                تسليم الامتحان وإظهار النتيجة
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Calm Pill Filters */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(['all', 1, 2, 3, 4, 5, 6, 7] as const).map((lec) => {
                  const active = lecFilter === lec;
                  return (
                    <button
                      key={String(lec)}
                      type="button"
                      onClick={() => setLecFilter(lec)}
                      style={active ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
                      className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-all ${
                        active ? 'border-transparent shadow-xs' : 'bg-[var(--admin-circle-bg)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--admin-circle-hover)]'
                      }`}
                    >
                      {lec === 'all' ? 'الكل (70)' : `م${lec} (10)`}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'كل الأنواع' },
                  { id: 'mcq', label: 'اختياري' },
                  { id: 'numerical', label: 'مسائل' },
                  { id: 'tf', label: 'صح / خطأ' },
                ].map((t) => {
                  const active = typeFilter === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTypeFilter(t.id as QuestionType | 'all')}
                      style={active ? { backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)', borderColor: 'var(--pastel-sky-border)' } : undefined}
                      className={`px-3 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                        active ? '' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMistakesOnly((v) => !v)}
                  style={mistakesOnly ? { backgroundColor: 'var(--pastel-rose)', color: 'var(--pastel-rose-accent)', borderColor: 'var(--pastel-rose-border)' } : undefined}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer mr-auto ${
                    mistakesOnly ? '' : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border)]'
                  }`}
                >
                  أخطائي فقط
                </button>
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="bento-card rounded-[24px] p-10 text-center text-sm text-[var(--text-subtle)]">
                لا توجد أسئلة مطابقة لهذا الفلتر حالياً.
              </div>
            ) : (
              <div className="space-y-3 pb-8">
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

function KpiCard({
  label,
  value,
  icon,
  bg,
  fg,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  bg: string;
  fg: string;
}) {
  return (
    <div className="bento-card rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] sm:text-[12px] font-semibold text-[var(--text-subtle)] pt-1">{label}</p>
        <span
          style={{ backgroundColor: bg, color: fg }}
          className="h-8 w-8 sm:h-10 sm:w-10 rounded-full flex items-center justify-center shrink-0"
        >
          {icon}
        </span>
      </div>
      <p className="mt-2.5 text-[18px] sm:text-[23px] font-extrabold font-mono-num text-[var(--text-primary)] leading-tight">
        {value}
      </p>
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
    <article className="bento-card rounded-[22px] p-4 sm:p-5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span
            style={{ backgroundColor: 'var(--pastel-sky)', color: 'var(--pastel-sky-accent)' }}
            className="px-2.5 py-0.5 rounded-full font-bold"
          >
            م{question.lecture}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] font-semibold">
            {question.type === 'numerical' ? 'مسألة' : question.type === 'tf' ? 'صح/خطأ' : 'اختياري'}
          </span>
        </div>
        <span className="font-mono-num text-[var(--text-subtle)]">#{index}</span>
      </div>

      <p className="text-[14px] font-bold text-[var(--text-primary)] leading-relaxed">{question.promptAr}</p>
      <p className="text-[12px] text-[var(--text-subtle)] font-mono-num text-left" dir="ltr">
        {question.promptEn}
      </p>

      <div className="space-y-1.5 pt-1">
        {question.options.map((opt, idx) => {
          const isPicked = selected === idx;
          const isRight = idx === question.correctIndex;
          let style: React.CSSProperties | undefined;
          let cls = 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]';

          if (revealed) {
            if (isRight) {
              style = { backgroundColor: 'var(--pastel-mint)', borderColor: 'var(--pastel-mint-border)', color: 'var(--pastel-mint-accent)' };
              cls = '';
            } else if (isPicked && !isRight) {
              style = { backgroundColor: 'var(--pastel-rose)', borderColor: 'var(--pastel-rose-border)', color: 'var(--pastel-rose-accent)' };
              cls = '';
            } else {
              cls = 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-subtle)] opacity-70';
            }
          } else if (isPicked) {
            style = { backgroundColor: 'var(--pastel-sky)', borderColor: 'var(--pastel-sky-border)', color: 'var(--pastel-sky-accent)' };
            cls = '';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              style={style}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-[12.5px] font-semibold transition-all cursor-pointer text-right ${cls}`}
            >
              <span className="ltr-inline text-left flex-1">{opt}</span>
              {revealed && isRight && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {revealed && isPicked && !isRight && <XCircle className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {revealed && (
        <div
          style={{ backgroundColor: 'var(--surface-muted)' }}
          className="mt-2 px-3.5 py-2.5 rounded-xl text-[12px] text-[var(--text-primary)] leading-relaxed"
        >
          <strong className="font-bold">التفسير: </strong>
          {question.explanationAr}
        </div>
      )}
    </article>
  );
}
