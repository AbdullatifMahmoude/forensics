import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, RotateCcw, Target, TrendingUp, XCircle, AlertTriangle } from 'lucide-react';
import { CYBER_QUESTION_BANK, type CyberExamQuestion, type CyberQuestionType } from '../data/cyberQuestionBank';

const STORAGE_KEY = 'cyber-course-progress-v1';

interface ProgressMap {
  [questionId: string]: { selected: number; correct: boolean };
}

interface CyberQuestionBankProps {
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

export function CyberQuestionBank({ initialLectureFilter = 'all' }: CyberQuestionBankProps) {
  const [progress, setProgress] = useState<ProgressMap>(loadProgress);
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [lecFilter, setLecFilter] = useState<number | 'all'>(initialLectureFilter);
  const [typeFilter, setTypeFilter] = useState<CyberQuestionType | 'all'>('all');
  const [mistakesOnly, setMistakesOnly] = useState(false);

  const [examQuestions, setExamQuestions] = useState<CyberExamQuestion[]>([]);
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
      // ignore quota errors
    }
  }, [progress]);

  useEffect(() => {
    if (mode !== 'exam' || examSubmitted || examQuestions.length === 0) return;
    const t = setInterval(() => setExamSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [mode, examSubmitted, examQuestions.length]);

  const startMockExam = () => {
    const shuffled = [...CYBER_QUESTION_BANK].sort(() => Math.random() - 0.5).slice(0, 25);
    setExamQuestions(shuffled);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamSeconds(0);
    setMode('exam');
  };

  const filteredQuestions = useMemo(() => {
    return CYBER_QUESTION_BANK.filter((q) => {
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
    for (let lec = 1; lec <= 10; lec++) {
      const qs = CYBER_QUESTION_BANK.filter((q) => q.lecture === lec);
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

  const answerPractice = (q: CyberExamQuestion, optIdx: number) => {
    setProgress((prev) => ({
      ...prev,
      [q.id]: { selected: optIdx, correct: optIdx === q.correctIndex },
    }));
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
        {/* Stat Bento Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard icon={<Target className="w-4 h-4 text-[var(--pastel-sky-accent)]" />} label="المُجاب" value={`${stats.answered} / ${CYBER_QUESTION_BANK.length}`} />
          <StatCard icon={<TrendingUp className="w-4 h-4 text-[var(--pastel-mint-accent)]" />} label="الدقة" value={`${stats.accuracy}%`} />
          <StatCard icon={<Award className="w-4 h-4 text-[var(--pastel-peach-accent)]" />} label="الصحيحة" value={`${stats.correct}`} />
          <StatCard
            icon={<AlertTriangle className="w-4 h-4 text-[var(--pastel-rose-accent)]" />}
            label="أضعف محاضرة"
            value={stats.weakestLec ? `م${stats.weakestLec} (${stats.lowestPct}%)` : '—'}
          />
        </div>

        {/* Controls Bar */}
        <div className="bento-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('practice')}
              style={mode === 'practice' ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
              className={`h-9 px-4 rounded-full text-[12px] font-semibold cursor-pointer border border-[var(--border)] ${mode === 'practice' ? 'border-transparent' : 'bg-[var(--surface)]'}`}
            >
              تدريب (100 سؤال)
            </button>
            <button
              type="button"
              onClick={startMockExam}
              style={mode === 'exam' ? { backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' } : undefined}
              className={`h-9 px-4 rounded-full text-[12px] font-semibold cursor-pointer border border-[var(--border)] ${mode === 'exam' ? 'border-transparent' : 'bg-[var(--surface)]'}`}
            >
              امتحان تجريبي (25 سؤال)
            </button>
          </div>

          {mode === 'practice' ? (
            <button
              type="button"
              onClick={() => { setProgress({}); setMistakesOnly(false); }}
              className="h-9 px-3 rounded-full text-[11.5px] font-semibold border border-[var(--border)] bg-[var(--surface)] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> إعادة التقدم
            </button>
          ) : (
            <div className="flex items-center gap-2 font-mono-num text-[13px] font-bold">
              <Clock className="w-4 h-4 text-[var(--pastel-sky-accent)]" />
              {formatTime(examSeconds)}
            </div>
          )}
        </div>

        {/* Practice Filters */}
        {mode === 'practice' && (
          <div className="bento-card rounded-3xl p-4 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLecFilter('all')}
                className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer border ${lecFilter === 'all' ? 'bg-[var(--admin-ink)] text-[var(--admin-ink-fg)] border-transparent' : 'bg-[var(--surface)] border-[var(--border)]'}`}
              >
                الكل
              </button>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setLecFilter(n)}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-mono-num font-semibold cursor-pointer border ${lecFilter === n ? 'bg-[var(--admin-ink)] text-[var(--admin-ink-fg)] border-transparent' : 'bg-[var(--surface)] border-[var(--border)]'}`}
                >
                  م{n}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', lbl: 'كل الأنواع' },
                { id: 'mcq', lbl: 'اختياري MCQ' },
                { id: 'tf', lbl: 'صح / خطأ' },
                { id: 'numerical', lbl: 'مسائل وأرقام' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTypeFilter(t.id as CyberQuestionType | 'all')}
                  className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer border ${typeFilter === t.id ? 'bg-[var(--pastel-sky)] text-[var(--pastel-sky-accent)] border-[var(--pastel-sky-border)]' : 'bg-[var(--surface)] border-[var(--border)]'}`}
                >
                  {t.lbl}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setMistakesOnly((m) => !m)}
                className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer border ${mistakesOnly ? 'bg-[var(--pastel-rose)] text-[var(--pastel-rose-accent)] border-[var(--pastel-rose-border)]' : 'bg-[var(--surface)] border-[var(--border)]'}`}
              >
                أخطائي فقط
              </button>
            </div>
          </div>
        )}

        {/* Exam Summary Banner */}
        {mode === 'exam' && examSubmitted && (
          <div className="bento-card rounded-3xl p-5 flex items-center justify-between gap-3 bg-[var(--pastel-mint)] border-[var(--pastel-mint-border)]">
            <div>
              <h3 className="text-[17px] font-bold">نتيجة الامتحان التجريبي: {examScore} / {examQuestions.length}</h3>
              <p className="text-[12.5px] text-[var(--text-muted)]">الزمن: {formatTime(examSeconds)} • راجع الشرح أسفل كل سؤال.</p>
            </div>
            <button type="button" onClick={startMockExam} style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }} className="h-9 px-4 rounded-full text-[12px] font-semibold cursor-pointer">
              امتحان جديد
            </button>
          </div>
        )}

        {/* Question Cards */}
        <div className="space-y-3">
          {(mode === 'practice' ? filteredQuestions : examQuestions).map((q, idx) => {
            const pEntry = mode === 'practice' ? progress[q.id] : undefined;
            const chosen = mode === 'practice' ? pEntry?.selected : examAnswers[q.id];
            const showReveal = mode === 'practice' ? Boolean(pEntry) : examSubmitted;

            return (
              <div key={q.id} className="bento-card rounded-3xl p-4 sm:p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[13.5px] font-semibold leading-relaxed">
                    <span className="font-mono-num text-[var(--text-subtle)] me-2">#{idx + 1}</span>
                    {q.prompt}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono-num font-bold bg-[var(--surface)] border border-[var(--border)] shrink-0">
                    L{q.lecture}
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = chosen === oIdx;
                    const isRight = oIdx === q.correctIndex;
                    let cls = 'bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--admin-circle-hover)]';
                    if (showReveal) {
                      if (isRight) cls = 'bg-[var(--pastel-mint)] border-[var(--pastel-mint-border)] text-[var(--pastel-mint-accent)] font-bold';
                      else if (isPicked) cls = 'bg-[var(--pastel-rose)] border-[var(--pastel-rose-border)] text-[var(--pastel-rose-accent)] font-bold';
                    } else if (isPicked) {
                      cls = 'bg-[var(--pastel-sky)] border-[var(--pastel-sky-border)] font-semibold';
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={mode === 'exam' && examSubmitted}
                        onClick={() =>
                          mode === 'practice'
                            ? answerPractice(q, oIdx)
                            : setExamAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`min-h-[42px] px-3.5 py-2 rounded-2xl border text-[12.5px] text-start flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span>{opt}</span>
                        {showReveal && isRight && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                        {showReveal && isPicked && !isRight && <XCircle className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {showReveal && (
                  <div className="bento-subcard rounded-2xl p-3 text-[12px] text-[var(--text-muted)] leading-relaxed">
                    <b className="text-[var(--text-primary)]">الشرح: </b>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {mode === 'exam' && !examSubmitted && examQuestions.length > 0 && (
          <div className="flex justify-center pb-4">
            <button
              type="button"
              onClick={() => setExamSubmitted(true)}
              style={{ backgroundColor: 'var(--admin-ink)', color: 'var(--admin-ink-fg)' }}
              className="h-11 px-8 rounded-full text-[13.5px] font-bold cursor-pointer shadow-sm"
            >
              تسليم الامتحان التجريبي ({Object.keys(examAnswers).length}/{examQuestions.length})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bento-card rounded-2xl p-3.5 flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] text-[var(--text-subtle)]">{label}</div>
        <div className="text-[14.5px] font-bold font-mono-num truncate">{value}</div>
      </div>
    </div>
  );
}
