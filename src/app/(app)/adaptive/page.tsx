"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Bot, Brain, CheckCircle2, Play, RotateCcw, XCircle } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Button, Card, DifficultyBadge, ErrorBanner, LoadingState, PageHeader, Select } from "@/components/ui";
import { cn, formatPercent } from "@/lib/format";

interface AbilityState {
  overall: { theta: number; samples: number };
  exam: { theta: number; samples: number };
  subjects: Array<{ id: number; name: string; theta: number; samples: number }>;
  trajectory: Array<{ id: number; theta_after: number; is_correct: number; mode: string }>;
}

interface NextQuestion {
  id: number;
  concept_name: string;
  topic_name: string;
  subject_name: string;
  difficulty: string;
  difficulty_b: number;
  year: number | null;
  pattern_tag: string;
  stem: string;
  options: string[];
}

interface SelectionMeta {
  score: number;
  probability: number;
  information: number;
  reasons: string[];
}

export default function AdaptivePage() {
  const [exams, setExams] = useState<Array<{ id: number; name: string }>>([]);
  const [examId, setExamId] = useState("");
  const [respectPrereqs, setRespectPrereqs] = useState(true);
  const [state, setState] = useState<AbilityState | null>(null);
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [question, setQuestion] = useState<NextQuestion | null>(null);
  const [selection, setSelection] = useState<SelectionMeta | null>(null);
  const [done, setDone] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [confidence, setConfidence] = useState(2);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; correctAnswer: number; explanation: string; thetaAfter: number; masteryAfter: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async (eid: string) => {
    const r = await fetch(`/api/adaptive/state?examId=${eid}`);
    if (r.ok) setState(await r.json());
  }, []);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => {
        const list = d.exams ?? [];
        setExams(list);
        if (list[0]) {
          const eid = String(list[0].id);
          setExamId(eid);
          void loadState(eid);
        }
      });
  }, [loadState]);

  async function fetchNext(customSeen?: number[]) {
    if (!examId) return;
    setLoading(true);
    setError(null);
    setFeedback(null);
    setSelectedOpt(null);
    try {
      const res = await fetch("/api/adaptive/next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: Number(examId),
          respectPrereqs,
          excludeQuestionIds: customSeen ?? seenIds,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to select next question");
      setDone(Boolean(d.done));
      setQuestion(d.question);
      setSelection(d.selection ?? null);
      setStartedAt(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswer() {
    if (!question || selectedOpt === null) return;
    setLoading(true);
    setError(null);
    try {
      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const res = await fetch("/api/adaptive/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedAnswer: selectedOpt,
          timeSpentSeconds,
          confidence,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to submit answer");
      setFeedback(d);
      setSeenIds((prev) => [...prev, question.id]);
      await loadState(examId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (!state && exams.length === 0) return <LoadingState label="Loading IRT adaptive profile..." />;

  const chartData = (state?.trajectory ?? []).map((t, i) => ({
    step: i + 1,
    theta: Number(t.theta_after.toFixed(2)),
  }));

  return (
    <div>
      <PageHeader
        title="Adaptive Engine (1PL Rasch IRT)"
        description="Picks the next highest-information-gain question using your live ability θ, item difficulty b, Exam DNA weightage, and Concept DAG readiness."
        actions={
          <>
            <Select
              className="w-52"
              value={examId}
              onChange={(e) => {
                setExamId(e.target.value);
                setSeenIds([]);
                setQuestion(null);
                setFeedback(null);
                setDone(false);
                void loadState(e.target.value);
              }}
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </Select>
            <Button onClick={() => fetchNext()} disabled={loading}>
              <Play className="h-4 w-4" />
              {question ? "Skip / Next" : "Start Adaptive Practice"}
            </Button>
          </>
        }
      />

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={respectPrereqs} onChange={(e) => setRespectPrereqs(e.target.checked)} className="rounded text-indigo-600" />
              Enforce Concept DAG prerequisite readiness gate
            </label>
            <span className="text-slate-500 tabular-nums">Session questions seen: {seenIds.length}</span>
          </div>

          {!question && !done && (
            <Card className="p-10 text-center">
              <Brain className="mx-auto h-10 w-10 text-indigo-500" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">Ready for calibrated practice</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                Each question is selected by maximizing Fisher Information I(θ, b) = P(1−P) so you stay right in your optimal growth zone.
              </p>
              <Button className="mt-5" onClick={() => fetchNext()}>
                <Play className="h-4 w-4" /> Serve First Optimal Question
              </Button>
            </Card>
          )}

          {done && (
            <Card className="p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">All questions in this exam completed in session!</h2>
              <Button className="mt-4" variant="secondary" onClick={() => { setSeenIds([]); setDone(false); void fetchNext([]); }}>
                <RotateCcw className="h-4 w-4" /> Start Fresh Adaptive Round
              </Button>
            </Card>
          )}

          {question && (
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">{question.subject_name}</Badge>
                  <Badge tone="sky">{question.concept_name}</Badge>
                  <DifficultyBadge difficulty={question.difficulty} />
                  <Badge tone="slate">b = {question.difficulty_b.toFixed(2)}</Badge>
                </div>
                {selection && (
                  <Badge tone="emerald">P(correct) = {formatPercent(selection.probability)}</Badge>
                )}
              </div>

              {selection && (
                <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-800">
                  <span className="font-semibold">Why selected: </span>
                  {selection.reasons.join(" · ")} (Info I = {selection.information})
                </div>
              )}

              <p className="mt-4 text-base font-medium leading-relaxed text-slate-900">{question.stem}</p>

              <div className="mt-5 space-y-2.5">
                {question.options.map((opt, idx) => {
                  const isPicked = selectedOpt === idx;
                  const isRight = feedback && feedback.correctAnswer === idx;
                  const isWrong = feedback && isPicked && !feedback.isCorrect;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedOpt(idx)}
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
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {!feedback ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span>Confidence:</span>
                    {[{ v: 1, l: "Guess" }, { v: 2, l: "Medium" }, { v: 3, l: "Sure" }].map((c) => (
                      <button
                        key={c.v}
                        type="button"
                        onClick={() => setConfidence(c.v)}
                        className={cn("rounded-full border px-2.5 py-1 text-xs", confidence === c.v ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold" : "border-slate-200")}
                      >
                        {c.l}
                      </button>
                    ))}
                  </div>
                  <Button disabled={selectedOpt === null || loading} onClick={submitAnswer}>Submit &amp; Recalibrate θ</Button>
                </div>
              ) : (
                <div className={cn("mt-5 rounded-xl border p-4", feedback.isCorrect ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={cn("flex items-center gap-1.5 text-sm font-bold", feedback.isCorrect ? "text-emerald-800" : "text-rose-800")}>
                      {feedback.isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {feedback.isCorrect ? "Correct — θ raised!" : "Missed — θ recalibrated & queued for SM-2"}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 tabular-nums">
                      New θ = {feedback.thetaAfter.toFixed(2)} · Mastery = {Math.round(feedback.masteryAfter * 100)}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-800">{feedback.explanation}</p>
                  <div className="mt-4 flex justify-end gap-2">
                    <Link href={`/tutor?questionId=${question.id}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800">
                      <Bot className="h-3.5 w-3.5 text-indigo-600" /> Ask Tutor
                    </Link>
                    <Button size="sm" onClick={() => fetchNext([...seenIds, question.id])}>Next Adaptive Question →</Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" />
              Live Ability Estimate (θ)
            </div>
            <p className="mt-2 text-3xl font-bold text-indigo-700 tabular-nums">
              {(state?.exam.theta ?? 0) >= 0 ? "+" : ""}
              {(state?.exam.theta ?? 0).toFixed(2)}
            </p>
            <p className="text-xs text-slate-500">Based on {state?.exam.samples ?? 0} attempts in this exam</p>

            <div className="mt-4 space-y-2">
              {(state?.subjects ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{s.name}</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {s.theta >= 0 ? "+" : ""}{s.theta.toFixed(2)} ({s.samples})
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">θ Trajectory (Last 30 Attempts)</h3>
            {chartData.length < 2 ? (
              <p className="text-xs text-slate-500">Answer at least 2 questions to plot your live IRT ability trajectory.</p>
            ) : (
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="step" tick={{ fontSize: 10 }} />
                    <YAxis domain={[-3, 3]} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="theta" stroke="#4f46e5" strokeWidth={2} dot={{ r: 2.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
