"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Search,
  ShieldCheck,
  Timer,
  X,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  ErrorBanner,
  Input,
  LoadingState,
  PageHeader,
  Select,
} from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { ExplainMistakeButton } from "@/components/ExplainMistakeButton";
import { hasValidAnswer, QuestionAnswerInput, type AnswerValue, type QuestionType } from "@/components/QuestionAnswerInput";
import { cn } from "@/lib/format";

interface ExamOpt {
  id: number;
  slug: string;
  short_name: string;
  question_count?: number;
}

interface TopicOpt {
  id: number;
  name: string;
}

interface SubjectOpt {
  id: number;
  name: string;
  topics: TopicOpt[];
}

interface OfficialSource {
  id: number;
  exam_id: number;
  exam_slug: string;
  exam_name: string;
  year: number | null;
  session_label: string;
  title: string;
  authority: string;
  resource_type: string;
  official_url: string;
  verification_status: string;
  notes: string;
}

interface SourceBreakdown {
  exam_id: number;
  exam_slug: string;
  exam_name: string;
  verified_official: number;
  sample_unverified: number;
  ai_practice: number;
  total: number;
}

interface QuestionRow {
  id: number;
  exam_name: string;
  subject_name: string;
  topic_name: string;
  concept_name: string;
  year: number | null;
  shift: string;
  question_type?: QuestionType;
  difficulty: string;
  source_type?: string;
  source_note?: string;
  source_url?: string;
  verification_status?: string;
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
  correctAnswer: AnswerValue;
  explanation: string;
  thetaAfter: number;
  masteryAfter: number;
  scheduledRevision: boolean;
}

function isSafeHttpsUrl(url?: string): boolean {
  return Boolean(url && /^https:\/\/[^\s]+$/i.test(url));
}

function verificationLabel(status?: string, sourceType?: string): string {
  if (sourceType === "pyq" && status === "verified_official") return "Verified against official source";
  if (sourceType === "practice" || status === "ai_practice") return "AI-generated practice question";
  return "Starter sample — NOT an official past exam paper";
}

function PyqBankInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [exams, setExams] = useState<ExamOpt[]>([]);
  const [subjects, setSubjects] = useState<SubjectOpt[]>([]);
  const [officialSources, setOfficialSources] = useState<OfficialSource[]>([]);
  const [breakdown, setBreakdown] = useState<SourceBreakdown[]>([]);

  const [q, setQ] = useState(sp.get("q") || "");
  const [examId, setExamId] = useState(sp.get("examId") || "");
  const [subjectId, setSubjectId] = useState(sp.get("subjectId") || "");
  const [topicId, setTopicId] = useState(sp.get("topicId") || "");
  const [conceptId] = useState(sp.get("conceptId") || "");
  const [year, setYear] = useState(sp.get("year") || "");
  const [shift, setShift] = useState(sp.get("shift") || "");
  const [questionType, setQuestionType] = useState(sp.get("questionType") || "");
  const [difficulty, setDifficulty] = useState(sp.get("difficulty") || "");
  const [sourceType, setSourceType] = useState(sp.get("sourceType") || "");
  const [verificationStatus, setVerificationStatus] = useState(sp.get("verificationStatus") || "verified_official");
  const [status, setStatus] = useState(sp.get("status") || "");
  const [sort, setSort] = useState(sp.get("sort") || "latest");
  const [bookmarked, setBookmarked] = useState(sp.get("bookmarked") === "1");
  const [page, setPage] = useState(Math.max(1, Number(sp.get("page") || "1")));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [shifts, setShifts] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active practice modal
  const [activeQ, setActiveQ] = useState<QuestionRow | null>(null);
  const [selected, setSelected] = useState<AnswerValue>(null);
  const [confidence, setConfidence] = useState<number>(2);
  const [openedAt, setOpenedAt] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null);

  // Timed PYQ test launcher modal
  const [showTestModal, setShowTestModal] = useState(false);
  const [testCount, setTestCount] = useState(10);
  const [testMinutes, setTestMinutes] = useState(20);
  const [creatingTest, setCreatingTest] = useState(false);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => setExams(d.exams ?? []))
      .catch(() => {});
  }, []);

  // Load official PYQ portal sources & verification counts whenever exam changes
  useEffect(() => {
    const qs = examId ? `?examId=${encodeURIComponent(examId)}` : "";
    fetch(`/api/pyq-sources${qs}`)
      .then((r) => r.json())
      .then((d) => {
        setOfficialSources(d.sources ?? []);
        setBreakdown(d.breakdown ?? []);
      })
      .catch(() => {});
  }, [examId]);

  // Load Subject -> Topic taxonomy when a specific exam is selected
  useEffect(() => {
    if (!examId) {
      setSubjects([]);
      setSubjectId("");
      setTopicId("");
      return;
    }
    const exam = exams.find((e) => String(e.id) === String(examId));
    if (!exam?.slug) return;
    fetch(`/api/exams/${exam.slug}`)
      .then((r) => r.json())
      .then((d) => {
        setSubjects(d.subjects ?? []);
      })
      .catch(() => setSubjects([]));
  }, [examId, exams]);

  const activeSubject = subjects.find((s) => String(s.id) === String(subjectId));
  const topics = activeSubject?.topics ?? [];

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (examId) params.set("examId", examId);
    if (subjectId) params.set("subjectId", subjectId);
    if (topicId) params.set("topicId", topicId);
    if (conceptId) params.set("conceptId", conceptId);
    if (year) params.set("year", year);
    if (shift) params.set("shift", shift);
    if (questionType) params.set("questionType", questionType);
    if (difficulty) params.set("difficulty", difficulty);
    if (sourceType) params.set("sourceType", sourceType);
    if (verificationStatus) params.set("verificationStatus", verificationStatus);
    if (status) params.set("status", status);
    if (sort && sort !== "latest") params.set("sort", sort);
    if (bookmarked) params.set("bookmarked", "1");
    if (page > 1) params.set("page", String(page));

    // Keep URL query parameters synchronized without full-page reload
    const nextUrl = params.toString() ? `/pyq?${params.toString()}` : "/pyq";
    window.history.replaceState(null, "", nextUrl);

    const apiParams = new URLSearchParams(params);
    apiParams.set("page", String(page));
    apiParams.set("pageSize", "12");

    try {
      const res = await fetch(`/api/questions?${apiParams.toString()}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load questions");
      setRows(d.questions ?? []);
      setYears(d.years ?? []);
      setShifts(d.shifts ?? []);
      setTotal(d.total ?? 0);
      setTotalPages(d.totalPages ?? 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load questions");
    } finally {
      setLoading(false);
    }
  }, [q, examId, subjectId, topicId, conceptId, year, shift, questionType, difficulty, sourceType, verificationStatus, status, sort, bookmarked, page]);

  useEffect(() => {
    const t = setTimeout(loadQuestions, 180);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  function clearFilters() {
    setQ("");
    setExamId("");
    setSubjectId("");
    setTopicId("");
    setYear("");
    setShift("");
    setQuestionType("");
    setDifficulty("");
    setSourceType("");
    setVerificationStatus("verified_official");
    setStatus("");
    setSort("latest");
    setBookmarked(false);
    setPage(1);
  }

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
    if (!activeQ || !hasValidAnswer(activeQ.question_type ?? "mcq", selected)) return;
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

  async function launchTimedTest() {
    const targetExam = examId ? Number(examId) : exams.find((e) => e.slug === "gate-cs")?.id || exams[0]?.id;
    if (!targetExam) return;
    setCreatingTest(true);
    setError(null);
    try {
      const examLabel = exams.find((e) => e.id === targetExam)?.short_name || "PYQ";
      const payload: Record<string, unknown> = {
        examId: targetExam,
        title: `${examLabel} Timed Practice (${testCount} Qs)`,
        mode: subjectId ? "subject" : "custom",
        questionCount: testCount,
        durationMinutes: testMinutes,
      };
      if (subjectId) payload.subjectIds = [Number(subjectId)];
      if (topicId) payload.topicIds = [Number(topicId)];
      if (difficulty) payload.difficulties = [difficulty];
      if (sourceType) payload.sourceTypes = [sourceType];
      if (year) payload.year = Number(year);

      const res = await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not create timed test");
      setShowTestModal(false);
      router.push(`/mock-tests/${d.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to launch timed test");
    } finally {
      setCreatingTest(false);
    }
  }

  const totalVerified = breakdown.reduce((acc, b) => acc + (b.verified_official || 0), 0);
  const totalSample = breakdown.reduce((acc, b) => acc + (b.sample_unverified || 0), 0);
  const totalAiPractice = breakdown.reduce((acc, b) => acc + (b.ai_practice || 0), 0);
  const totalAllExams = exams.reduce((acc, ex) => acc + (ex.question_count ?? 0), 0) || totalVerified + totalSample + totalAiPractice;

  return (
    <div>
      <PageHeader
        title="Authentic PYQ & Question Bank"
        description={`Full-text database search across ${total} matching questions. Official exam portals are linked directly below; unverified starter items are always labeled Sample Question.`}
        actions={
          <Button size="sm" onClick={() => setShowTestModal(true)}>
            <Timer className="h-4 w-4" /> Start Timed Test
          </Button>
        }
      />

      {/* Official PYQ Verification Summary & Official Portal Links */}
      <Card className="mb-5 border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 to-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Official Exam Paper Archives (GATE CSE &amp; JEE Main)
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Zero fabricated PYQs: when official PDFs have not yet been verified line-by-line for extraction, we link directly to the official exam authority portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge tone="emerald">Verified PYQs: {totalVerified}</Badge>
            <Badge tone="amber">Sample Questions: {totalSample}</Badge>
            <Badge tone="sky">AI Practice: {totalAiPractice}</Badge>
          </div>
        </div>

        {officialSources.length > 0 && (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {officialSources.map((src) => (
              <div key={src.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="indigo">{src.exam_name}</Badge>
                    {src.year && <Badge tone="slate">{src.year}</Badge>}
                    {src.session_label && <Badge tone="slate">{src.session_label}</Badge>}
                    <Badge tone={src.verification_status === "extracted_verified" ? "emerald" : "amber"}>
                      {src.verification_status === "pdf_only_not_extracted"
                        ? "Official PDFs — Not Extracted"
                        : src.verification_status === "extracted_verified"
                          ? "Extracted & Verified"
                          : "Official Portal Link"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{src.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{src.authority}</p>
                  {src.notes && <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{src.notes}</p>}
                </div>
                <div className="mt-3 flex justify-end">
                  <a
                    href={isSafeHttpsUrl(src.official_url) ? src.official_url : "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    ORIGINAL SOURCE
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Focus Exam Chips (Live DB Counts for Every Exam) */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setExamId(""); setSubjectId(""); setTopicId(""); setPage(1); }}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition tabular-nums",
            !examId ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          )}
        >
          All Exams ({totalAllExams})
        </button>
        {exams.map((ex) => {
          const count = ex.question_count ?? breakdown.find((b) => b.exam_id === ex.id)?.total ?? 0;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => { setExamId(String(ex.id)); setSubjectId(""); setTopicId(""); setPage(1); }}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition tabular-nums",
                examId === String(ex.id) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {ex.short_name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search topic, concept, stem (e.g. Normalization, Calculus)..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select value={examId} onChange={(e) => { setExamId(e.target.value); setSubjectId(""); setTopicId(""); setPage(1); }}>
            <option value="">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.short_name}</option>
            ))}
          </Select>
          <Select
            value={subjectId}
            disabled={!examId || subjects.length === 0}
            onChange={(e) => { setSubjectId(e.target.value); setTopicId(""); setPage(1); }}
          >
            <option value="">{examId ? "All Subjects" : "Select exam for Subject"}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Select
            value={topicId}
            disabled={!subjectId || topics.length === 0}
            onChange={(e) => { setTopicId(e.target.value); setPage(1); }}
          >
            <option value="">{subjectId ? "All Topics" : "Select subject for Topic"}</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </Select>
          <Select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} aria-label="Sort questions">
            <option value="latest">Sort: Latest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="year_desc">Year: Newest</option>
            <option value="year_asc">Year: Oldest</option>
            <option value="difficulty_asc">Difficulty: Easy → Hard</option>
            <option value="difficulty_desc">Difficulty: Hard → Easy</option>
          </Select>
        </div>

        <div className="mt-3 flex items-center justify-between md:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            {mobileFiltersOpen ? "Hide extra filters" : "More filters (Year, Type, Difficulty, Status)"}
          </button>
          <span className="text-xs font-medium text-slate-500 tabular-nums">{total} match{total === 1 ? "" : "es"}</span>
        </div>

        <div className={cn("mt-3 flex-wrap items-center justify-between gap-2", mobileFiltersOpen ? "flex" : "hidden md:flex")}>
          <div className="flex flex-wrap items-center gap-2">
            <Select className="w-32" value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }}>
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </Select>
            <Select className="w-36" value={shift} onChange={(e) => { setShift(e.target.value); setPage(1); }}>
              <option value="">All Shifts</option>
              {shifts.map((sh) => (
                <option key={sh} value={sh}>{sh}</option>
              ))}
            </Select>
            <Select className="w-36" value={questionType} onChange={(e) => { setQuestionType(e.target.value); setPage(1); }}>
              <option value="">All Types</option>
              <option value="mcq">MCQ</option>
              <option value="msq">MSQ</option>
              <option value="numerical">Numerical (NAT)</option>
            </Select>
            <Select className="w-36" value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}>
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
            <Select className="w-40" value={sourceType} onChange={(e) => { setSourceType(e.target.value); setPage(1); }}>
              <option value="">All Sources</option>
              <option value="pyq">Official PYQs</option>
              <option value="sample">Sample Questions</option>
              <option value="practice">AI Practice</option>
            </Select>
            <Select className="w-44" value={verificationStatus} onChange={(e) => { setVerificationStatus(e.target.value); setPage(1); }}>
              <option value="">All Verification</option>
              <option value="verified_official">Verified Official</option>
              <option value="sample_unverified">Sample (Unverified)</option>
              <option value="ai_practice">AI Practice</option>
            </Select>
            <Select className="w-36" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All Status</option>
              <option value="attempted">Attempted</option>
              <option value="unattempted">Unattempted</option>
              <option value="correct">Solved Correct</option>
              <option value="wrong">Solved Wrong</option>
            </Select>
            <label className="inline-flex cursor-pointer items-center gap-2 px-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={bookmarked}
                onChange={(e) => { setBookmarked(e.target.checked); setPage(1); }}
                className="rounded border-slate-300 text-indigo-600"
              />
              Bookmarked only
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={clearFilters} className="text-xs font-medium text-indigo-600 hover:underline">
              Clear filters
            </button>
            <span className="text-xs text-slate-500 tabular-nums">{total} results</span>
          </div>
        </div>
      </Card>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      {loading ? (
        <LoadingState label="Searching question bank..." />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No questions match those filters"
          description={
            sourceType === "pyq" || verificationStatus === "verified_official"
              ? "No verified official PYQs have been extracted into the database yet. Use the official GATE 2026 / NTA JEE Main portal links above, or switch Source to Sample Questions."
              : "Try clearing your search terms or selecting a broader exam, subject, or year filter."
          }
        />
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <Card key={row.id} className="p-5 transition hover:border-indigo-300">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceBadge sourceType={row.source_type} verificationStatus={row.verification_status} />
                  <Badge tone="indigo">{row.exam_name}</Badge>
                  <Badge tone="slate">{row.subject_name}</Badge>
                  <Badge tone="sky">{row.concept_name}</Badge>
                  {row.question_type === "msq" && <Badge tone="indigo">MSQ</Badge>}
                  {row.question_type === "numerical" && <Badge tone="indigo">NAT</Badge>}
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
                  Pattern: {row.pattern_tag} · +{row.marks}/-{row.negative_marks} · {verificationLabel(row.verification_status, row.source_type)}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {isSafeHttpsUrl(row.source_url) && (
                    <a
                      href={row.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      ORIGINAL SOURCE
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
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

      {/* Timed PYQ Test Modal */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Start Timed PYQ / Practice Test</h2>
                <p className="mt-1 text-xs text-slate-600">
                  Uses your active exam, subject, topic, difficulty, year, and source filters.
                </p>
              </div>
              <button onClick={() => setShowTestModal(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Exam</label>
                <Select value={examId || String(exams.find((ex) => ex.slug === "gate-cs")?.id || exams[0]?.id || "")} onChange={(e) => { setExamId(e.target.value); setSubjectId(""); setTopicId(""); }}>
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.short_name}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Questions</label>
                  <Select value={String(testCount)} onChange={(e) => setTestCount(Number(e.target.value))}>
                    <option value="5">5 Questions</option>
                    <option value="10">10 Questions</option>
                    <option value="15">15 Questions</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Duration</label>
                  <Select value={String(testMinutes)} onChange={(e) => setTestMinutes(Number(e.target.value))}>
                    <option value="10">10 Minutes</option>
                    <option value="20">20 Minutes</option>
                    <option value="30">30 Minutes</option>
                  </Select>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowTestModal(false)}>Cancel</Button>
              <Button size="sm" disabled={creatingTest} onClick={launchTimedTest}>
                {creatingTest ? "Starting..." : "Launch Test"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Practice Modal */}
      {activeQ && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <SourceBadge sourceType={activeQ.source_type} verificationStatus={activeQ.verification_status} />
                <Badge tone="indigo">{activeQ.exam_name}</Badge>
                <Badge tone="sky">{activeQ.concept_name}</Badge>
                <DifficultyBadge difficulty={activeQ.difficulty} />
              </div>
              <button onClick={() => setActiveQ(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {verificationLabel(activeQ.verification_status, activeQ.source_type)}
              {isSafeHttpsUrl(activeQ.source_url) && (
                <>
                  {" · "}
                  <a href={activeQ.source_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-700 hover:underline">
                    ORIGINAL SOURCE ↗
                  </a>
                </>
              )}
            </p>

            <p className="mt-4 text-base font-medium leading-relaxed text-slate-900">{activeQ.stem}</p>

            <div className="mt-5">
              <QuestionAnswerInput
                questionType={activeQ.question_type ?? "mcq"}
                options={activeQ.options}
                value={selected}
                onChange={setSelected}
                disabled={Boolean(feedback)}
                correctAnswer={feedback ? feedback.correctAnswer : null}
              />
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
                <Button disabled={!hasValidAnswer(activeQ.question_type ?? "mcq", selected) || submitting} onClick={submitAttempt}>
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
