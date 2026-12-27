"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Play, Trophy } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, Select } from "@/components/ui";
import { formatDateShort, formatPercent } from "@/lib/format";

interface ExamOpt {
  id: number;
  name: string;
  short_name: string;
  question_count: number;
  default_positive_marks: number;
  default_negative_marks: number;
}

interface TestSessionRow {
  id: number;
  title: string;
  exam_name: string;
  mode: string;
  status: "in_progress" | "submitted" | "expired";
  total_questions: number;
  score: number | null;
  max_score: number | null;
  accuracy: number | null;
  correct_count: number;
  wrong_count: number;
  started_at: string;
}

export default function MockTestsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<ExamOpt[]>([]);
  const [tests, setTests] = useState<TestSessionRow[] | null>(null);
  const [examId, setExamId] = useState<string>("");
  const [questionCount, setQuestionCount] = useState("8");
  const [durationMinutes, setDurationMinutes] = useState("15");
  const [title, setTitle] = useState("");
  const [difficulties, setDifficulties] = useState<string[]>(["easy", "medium", "hard"]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/exams").then((r) => r.json()),
      fetch("/api/tests").then((r) => r.json()),
    ])
      .then(([ex, ts]) => {
        const list = ex.exams ?? [];
        setExams(list);
        if (list[0]) setExamId(String(list[0].id));
        setTests(ts.tests ?? []);
      })
      .catch(() => setError("Failed to load mock tests"));
  }, []);

  function toggleDiff(d: string) {
    setDifficulties((prev) => (prev.includes(d) ? (prev.length > 1 ? prev.filter((x) => x !== d) : prev) : [...prev, d]));
  }

  async function createTest(e: React.FormEvent) {
    e.preventDefault();
    if (!examId) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: Number(examId),
          title: title.trim() || undefined,
          mode: "custom",
          questionCount: Number(questionCount),
          durationMinutes: Number(durationMinutes),
          difficulties,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to create test");
      router.push(`/mock-tests/${d.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create test");
    } finally {
      setCreating(false);
    }
  }

  if (!tests) return <LoadingState label="Loading mock tests..." />;

  return (
    <div>
      <PageHeader
        title="Mock Test Engine"
        description="Launch real server-timed CBT exams with auto-save, negative marking, tab-switch tracking, and server-side grading."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-1">
          <h2 className="text-base font-bold text-slate-900">Build Custom Test</h2>
          <form onSubmit={createTest} className="mt-4 space-y-4">
            {error && <ErrorBanner message={error} />}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Exam</label>
              <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.question_count} Qs)
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Test title (optional)</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekend Sprint #1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Questions</label>
                <Input type="number" min={1} max={100} value={questionCount} onChange={(e) => setQuestionCount(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Duration (min)</label>
                <Input type="number" min={5} max={300} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700">Difficulties</p>
              <div className="flex flex-wrap gap-2">
                {["easy", "medium", "hard"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDiff(d)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                      difficulties.includes(d)
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 bg-white text-slate-500"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" disabled={creating} className="w-full">
              <Play className="h-4 w-4" />
              {creating ? "Generating snapshot..." : "Start Mock Test"}
            </Button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 text-base font-bold text-slate-900">Your Test History</h2>
          {tests.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="No tests taken yet"
              description="Generate a custom mock test on the left to experience the full CBT runner and server-side score analytics."
            />
          ) : (
            <div className="space-y-3">
              {tests.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                      <Badge tone={t.status === "in_progress" ? "amber" : t.status === "expired" ? "rose" : "emerald"}>
                        {t.status === "in_progress" ? "In Progress" : t.status === "expired" ? "Auto-Submitted" : "Submitted"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {t.exam_name} · {t.total_questions} Qs · {formatDateShort(t.started_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {t.status !== "in_progress" && (
                      <div className="text-right tabular-nums">
                        <p className="text-sm font-bold text-slate-900">
                          {t.score} / {t.max_score}
                        </p>
                        <p className="text-xs text-slate-500">{formatPercent(t.accuracy)} acc</p>
                      </div>
                    )}
                    {t.status === "in_progress" ? (
                      <Link href={`/mock-tests/${t.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600">
                        Resume
                      </Link>
                    ) : (
                      <Link href={`/mock-tests/${t.id}/results`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                        <Trophy className="h-3.5 w-3.5 text-indigo-600" />
                        Results
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
