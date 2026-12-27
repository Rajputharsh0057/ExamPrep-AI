"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, Bot, CheckCircle2, ChevronLeft, ChevronRight, Search, X, XCircle } from "lucide-react";
import { Badge, Button, Card, DifficultyBadge, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, Select } from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { ExplainMistakeButton } from "@/components/ExplainMistakeButton";
import { cn } from "@/lib/format";

interface ExamOpt {
  id: number;
  short_name: string;
}

interface QuestionRow {
  id: number;
  exam_name: string;
  subject_name: string;
  topic_name: string;
  concept_name: string;
  year: number | null;
  shift: string;
  difficulty: string;
  source_type?: string;
  source_note?: string;
  marks: number;
  negative_marks: number;
  stem: string;
  options: string[];
  pattern_tag: string;
  tags: string[];
  is_bookmarked: boolean;
  last_is_correct: number | null;
  my_attempts: number;
}

interface AttemptFeedback {
  isCorrect: boolean;
  marksAwarded: number;
  correctAnswer: number;
  explanation: string;
  thetaAfter: number;
  masteryAfter: number;
  scheduledRevision: boolean;
}

function PyqBankInner() {
  const sp = useSearchParams();
  const [exams, setExams] = useState<ExamOpt[]>([]);
  const [q, setQ] = useState("");
  const [examId, setExamId] = useState(sp.get("examId") || "");
  const [conceptId] = useState(sp.get("conceptId") || "");
  const [year, setYear] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [sourceType, setSourceType] = useState("");
  const [status, setStatus] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active practice modal
  const [activeQ, setActiveQ] = useState<QuestionRow | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number>(2);
  const [openedAt, setOpenedAt] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => setExams(d.exams ?? []))
      .catch(() => {});
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (examId) params.set("examId", examId);
    if (conceptId) params.set("conceptId", conceptId);
    if (year) params.set("year", year);
    if (difficulty) params.set("difficulty", difficulty);
    if (sourceType) params.set("sourceType", sourceType);
    if (status) params.set("status", status);
    if (bookmarked) params.set("bookmarked", "1");
    params.set("page", String(page));
    params.set("pageSize", "12");

    try {
      const res = await fetch(`/api/questions?${params.toString()}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load questions");
      setRows(d.questions ?? []);
      setYears(d.years ?? []);
      setTotal(d.total ?? 0);
      setTotalPages(d.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load questions");
    } finally {
      setLoading(false);
    }
  }, [q, examId, conceptId, year, difficulty, sourceType, status, bookmarked, page]);

  useEffect(() => {
    const t = setTimeout(loadQuestions, 180);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  async function toggleBookmark(id: number) {
    const res = await fetch(`/api/questions/${id}/bookmark`, { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, is_bookmarked: d.bookmarked } : r)));
      if (activeQ?.id === id) setActiveQ({ ...activeQ, is_bookmarked: d.bookmarked });
    }
  }

  function openQuestion(row: QuestionRow) {
    setActiveQ(row);
    setSelected(null);
    setConfidence(2);
    setFeedback(null);
    setOpenedAt(Date.now());
  }

  async function submitAttempt() {
    if (!activeQ || selected === null) return;
    setSubmitting(true);
    try {
      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - openedAt) / 1000));
      const res = await fetch(`/api/questions/${activeQ.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAnswer: selected, timeSpentSeconds, confidence }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to check answer");
      setFeedback(d);
      setRows((prev) =>
        prev.map((r) =>
          r.id === activeQ.id ? { ...r, last_is_correct: d.isCorrect ? 1 : 0, my_attempts: r.my_attempts + 1 } : r
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit attempt");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Question Bank"
        description={`Full-text database search across ${total} matching questions. Starter items are explicitly labeled Sample Question — NOT verified official PYQs.`}
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="FTS5 search (e.g. friction, master theorem, chargaff)..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select value={examId} onChange={(e) => { setExamId(e.target.value); setPage(1); }}>
            <option value="">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.short_name}</option>
            ))}
          </Select>
          <Select value={sourceType} onChange={(e) => { setSourceType(e.target.value); setPage(1); }}>
            <option value="">All Sources</option>
            <option value="sample">Sample Questions</option>
            <option value="pyq">Official PYQs</option>
            <option value="practice">Practice</option>
          </Select>
          <Select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </Select>
          <Select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}>
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <Select className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="unattempted">Unattempted</option>
              <option value="correct">Solved Correct</option>
              <option value="wrong">Solved Wrong</option>
            </Select>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" checked={bookmarked} onChange={(e) => { setBookmarked(e.target.checked); setPage(1); }} className="rounded border-slate-300 text-indigo-600" />
              Bookmarked only
            </label>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">{total} results</span>
        </div>
      </Card>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      {loading ? (
        <LoadingState label="Querying FTS5 index..." />
      ) : rows.length === 0 ? (
        <EmptyState title="No questions match those filters" description="Try clearing your search terms or selecting a broader exam/year filter." />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id} className="p-5 transition hover:border-indigo-300">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceBadge sourceType={row.source_type} />
                  <Badge tone="indigo">{row.exam_name}</Badge>
                  <Badge tone="slate">{row.subject_name}</Badge>
                  <Badge tone="sky">{row.concept_name}</Badge>
                  {row.year && <Badge tone="slate">{row.year} {row.shift}</Badge>}
                  <DifficultyBadge difficulty={row.difficulty} />
                  {row.last_is_correct === 1 && <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" />Correct</Badge>}
                  {row.last_is_correct === 0 && <Badge tone="rose"><XCircle className="h-3 w-3" />Missed</Badge>}
                </div>
                <button
                  onClick={() => toggleBookmark(row.id)}
                  className={cn("rounded-lg p-1.5 transition", row.is_bookmarked ? "bg-amber-50 text-amber-600" : "text-slate-400 hover:bg-slate-100 hover:text-slate-700")}
                  aria-label="Toggle bookmark"
                >
                  <Bookmark className={cn("h-4 w-4", row.is_bookmarked && "fill-current")} />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-900">{row.stem}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  Pattern: {row.pattern_tag} · +{row.marks}/-{row.negative_marks}
                  {row.source_note ? ` · ${row.source_note}` : ""}
                </span>
                <div className="flex items-center gap-2">
                  <Link href={`/tutor?questionId=${row.id}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Bot className="h-3.5 w-3.5 text-indigo-600" />
                    Ask AI Tutor
                  </Link>
                  <Button size="sm" onClick={() => openQuestion(row)}>
                    {row.my_attempts > 0 ? "Practice Again" : "Solve Now"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            Page {page} of {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Practice Modal */}
      {activeQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="indigo">{activeQ.exam_name}</Badge>
                <Badge tone="sky">{activeQ.concept_name}</Badge>
                <DifficultyBadge difficulty={activeQ.difficulty} />
              </div>
              <button onClick={() => setActiveQ(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-base font-medium leading-relaxed text-slate-900">{activeQ.stem}</p>

            <div className="mt-5 space-y-2.5">
              {activeQ.options.map((opt, idx) => {
                const isPicked = selected === idx;
                const isCorrectOpt = feedback && feedback.correctAnswer === idx;
                const isWrongPick = feedback && isPicked && !feedback.isCorrect;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelected(idx)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                      isCorrectOpt
                        ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                        : isWrongPick
                          ? "border-rose-500 bg-rose-50 text-rose-900"
                          : isPicked
                            ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-semibold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {!feedback && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-medium">Confidence:</span>
                  {[
                    { v: 1, label: "Guess" },
                    { v: 2, label: "Medium" },
                    { v: 3, label: "Sure" },
                  ].map((c) => (
                    <button
                      key={c.v}
                      type="button"
                      onClick={() => setConfidence(c.v)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs font-medium",
                        confidence === c.v ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <Button disabled={selected === null || submitting} onClick={submitAttempt}>
                  {submitting ? "Checking..." : "Check Answer"}
                </Button>
              </div>
            )}

            {feedback && (
              <div className={cn("mt-5 rounded-xl border p-4", feedback.isCorrect ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn("text-sm font-bold", feedback.isCorrect ? "text-emerald-800" : "text-rose-800")}>
                    {feedback.isCorrect ? `Correct! (+${feedback.marksAwarded} marks)` : `Incorrect (${feedback.marksAwarded} marks)`}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-slate-700 tabular-nums">
                    <span>θ → {feedback.thetaAfter.toFixed(2)}</span>
                    <span>Mastery → {Math.round(feedback.masteryAfter * 100)}%</span>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">{feedback.explanation}</p>
                {!feedback.isCorrect && selected !== null && (
                  <ExplainMistakeButton questionId={activeQ.id} selectedAnswer={selected} />
                )}
                {feedback.scheduledRevision && (
                  <p className="mt-2 text-xs font-medium text-amber-800">Added to your SM-2 Smart Revision queue automatically.</p>
                )}
                <div className="mt-4 flex justify-end gap-2">
                  <Link href={`/tutor?questionId=${activeQ.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800">
                    <Bot className="h-3.5 w-3.5 text-indigo-600" />
                    Deep-dive with AI Tutor
                  </Link>
                  <Button size="sm" onClick={() => setActiveQ(null)}>Done</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PyqPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PyqBankInner />
    </Suspense>
  );
}
