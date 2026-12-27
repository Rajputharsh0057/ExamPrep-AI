"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Bot, CheckCircle2, Play, RotateCcw, Target, XCircle } from "lucide-react";
import { Badge, Button, Card, DifficultyBadge, EmptyState, ErrorBanner, LoadingState, PageHeader, Select } from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { ExplainMistakeButton } from "@/components/ExplainMistakeButton";
import { cn } from "@/lib/format";

interface ExamOpt { id: number; name: string; short_name: string; slug: string; }
interface SubjectTree { id: number; name: string; topics: Array<{ id: number; name: string; question_count: number }>; }
interface PracticeQuestion {
  id: number;
  exam_name: string;
  subject_name: string;
  topic_name: string;
  concept_name: string;
  source_type: string;
  difficulty: string;
  year: number | null;
  stem: string;
  options: string[];
  marks: number;
  negative_marks: number;
  is_bookmarked: boolean;
}

export default function PracticeZonePage() {
  const [exams, setExams] = useState<ExamOpt[]>([]);
  const [examId, setExamId] = useState("");
  const [subjects, setSubjects] = useState<SubjectTree[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [difficulty, setDifficulty] = useState("");

  const [queue, setQueue] = useState<PracticeQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; correctAnswer: number; explanation: string; marksAwarded: number } | null>(null);
  const [openedAt, setOpenedAt] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => {
        const list: ExamOpt[] = d.exams ?? [];
        setExams(list);
        if (list[0]) setExamId(String(list[0].id));
      });
  }, []);

  useEffect(() => {
    const ex = exams.find((e) => String(e.id) === examId);
    if (!ex) return;
    fetch(`/api/exams/${ex.slug}`)
      .then((r) => r.json())
      .then((d) => {
        setSubjects(d.subjects ?? []);
        setSubjectId("");
        setTopicId("");
      });
  }, [examId, exams]);

  async function startSession() {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (examId) params.set("examId", examId);
    if (subjectId) params.set("subjectId", subjectId);
    if (topicId) params.set("topicId", topicId);
    if (difficulty) params.set("difficulty", difficulty);
    params.set("pageSize", "30");

    try {
      const r = await fetch(`/api/questions?${params.toString()}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to load practice set");
      setQueue(d.questions ?? []);
      setIdx(0);
      setSelected(null);
      setFeedback(null);
      setScore({ right: 0, wrong: 0 });
      setStarted(true);
      setOpenedAt(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function checkAnswer() {
    const current = queue[idx];
    if (!current || selected === null) return;
    setLoading(true);
    setError(null);
    try {
      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - openedAt) / 1000));
      const r = await fetch(`/api/questions/${current.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAnswer: selected, timeSpentSeconds, confidence: 2 }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to submit answer");
      setFeedback(d);
      setScore((s) => ({ right: s.right + (d.isCorrect ? 1 : 0), wrong: s.wrong + (d.isCorrect ? 0 : 1) }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function toggleBookmark(qid: number) {
    const r = await fetch(`/api/questions/${qid}/bookmark`, { method: "POST" });
    if (r.ok) {
      const d = await r.json();
      setQueue((prev) => prev.map((q) => (q.id === qid ? { ...q, is_bookmarked: d.bookmarked } : q)));
    }
  }

  const activeSubject = subjects.find((s) => String(s.id) === subjectId);
  const current = queue[idx];

  return (
    <div>
      <PageHeader
        title="Practice Zone"
        description="Pick an exam, subject, topic, and difficulty for focused drills with instant explanations and AI Mistake Explainer."
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.short_name}</option>
            ))}
          </Select>
          <Select value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setTopicId(""); }}>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="">All Topics</option>
            {(activeSubject ? activeSubject.topics : subjects.flatMap((s) => s.topics)).map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.question_count})</option>
            ))}
          </Select>
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
          <Button onClick={startSession} disabled={loading}>
            <Play className="h-4 w-4" /> Load Practice Set
          </Button>
        </div>
      </Card>

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      {!started ? (
        <EmptyState
          icon={<Target className="h-6 w-6 text-indigo-600" />}
          title="Ready to practice"
          description="Select your exam, subject, topic, and difficulty above, then click Load Practice Set to start drilling."
        />
      ) : loading && !current ? (
        <LoadingState />
      ) : queue.length === 0 ? (
        <EmptyState title="No questions for this filter" description="Choose a different topic or difficulty level." />
      ) : idx >= queue.length ? (
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Practice Set Complete!</h2>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Score: <strong>{score.right}</strong> right · <strong>{score.wrong}</strong> wrong out of {queue.length}
          </p>
          <Button className="mt-5" onClick={startSession}>
            <RotateCcw className="h-4 w-4" /> Practice Again
          </Button>
        </Card>
      ) : (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700 tabular-nums">Q{idx + 1} / {queue.length}</span>
              <SourceBadge sourceType={current.source_type} />
              <Badge tone="indigo">{current.subject_name}</Badge>
              <Badge tone="sky">{current.topic_name}</Badge>
              <DifficultyBadge difficulty={current.difficulty} />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                ✓ {score.right} · ✗ {score.wrong}
              </span>
              <button
                onClick={() => toggleBookmark(current.id)}
                className={cn("rounded-lg p-1.5 transition", current.is_bookmarked ? "bg-amber-50 text-amber-600" : "text-slate-400 hover:bg-slate-100")}
                aria-label="Bookmark"
              >
                <Bookmark className={cn("h-4 w-4", current.is_bookmarked && "fill-current")} />
              </button>
            </div>
          </div>

          <p className="mt-5 text-base font-medium leading-relaxed text-slate-900">{current.stem}</p>

          <div className="mt-5 space-y-2.5">
            {current.options.map((opt, i) => {
              const isPicked = selected === i;
              const isRight = feedback && feedback.correctAnswer === i;
              const isWrong = feedback && isPicked && !feedback.isCorrect;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => setSelected(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                    isRight
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                      : isWrong
                        ? "border-rose-500 bg-rose-50 text-rose-900"
                        : isPicked
                          ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                          : "border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-semibold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {!feedback ? (
            <div className="mt-6 flex justify-end">
              <Button disabled={selected === null || loading} onClick={checkAnswer}>Check Answer</Button>
            </div>
          ) : (
            <div className={cn("mt-5 rounded-xl border p-4", feedback.isCorrect ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
              <p className={cn("flex items-center gap-1.5 text-sm font-bold", feedback.isCorrect ? "text-emerald-800" : "text-rose-800")}>
                {feedback.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                {feedback.isCorrect ? `Correct! (+${feedback.marksAwarded})` : `Wrong (${feedback.marksAwarded}) — added to Smart Revision`}
              </p>
              <p className="mt-2 text-sm text-slate-800">{feedback.explanation}</p>
              {!feedback.isCorrect && selected !== null && (
                <ExplainMistakeButton questionId={current.id} selectedAnswer={selected} />
              )}
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                <Link href={`/tutor?questionId=${current.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800">
                  <Bot className="h-3.5 w-3.5 text-indigo-600" /> Ask AI Tutor
                </Link>
                <Button size="sm" onClick={() => { setIdx((n) => n + 1); setSelected(null); setFeedback(null); setOpenedAt(Date.now()); }}>
                  Next Question <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
