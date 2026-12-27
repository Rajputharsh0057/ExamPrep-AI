"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Bot, CheckCircle2, MinusCircle, Trophy, XCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, DifficultyBadge, ErrorBanner, LoadingState, PageHeader, StatCard } from "@/components/ui";
import { ExplainMistakeButton } from "@/components/ExplainMistakeButton";
import { SourceBadge } from "@/components/SourceBadge";
import { formatAnswerSummary, type AnswerValue, type QuestionType } from "@/components/QuestionAnswerInput";
import { cn, formatDuration, formatPercent } from "@/lib/format";

interface ResultsPayload {
  session: {
    id: number;
    title: string;
    exam_name: string;
    status: string;
    score: number;
    max_score: number;
    accuracy: number;
    correct_count: number;
    wrong_count: number;
    unattempted_count: number;
    tab_switches: number;
  };
  percentile: number | null;
  percentileStatus?: "ready" | "insufficient_data";
  minSampleRequired?: number;
  peerSampleSize: number;
  subjectBreakdown: Array<{ subject: string; total: number; correct: number; wrong: number; unattempted: number; score: number; time: number }>;
  items: Array<{
    position: number;
    question_id: number;
    stem: string;
    options: string[];
    question_type?: QuestionType;
    selectedAnswer: AnswerValue;
    correctAnswer: AnswerValue;
    explanation: string;
    is_correct: number | null;
    marks_awarded: number;
    time_spent_seconds: number;
    subject_name: string;
    concept_name: string;
    difficulty: string;
    source_type?: string;
    source_note?: string;
  }>;
}

export default function MockTestResultsPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/tests/${params.id}/results`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load results");
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Loading server-computed results..." />;

  const { session, percentile, percentileStatus, minSampleRequired = 5, peerSampleSize, subjectBreakdown, items } = data;
  const totalTime = items.reduce((a, b) => a + (b.time_spent_seconds || 0), 0);

  return (
    <div>
      <Link href="/mock-tests" className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Mock Tests
      </Link>

      <PageHeader title={session.title} description={`${session.exam_name} · Status: ${session.status} · Tab switches logged: ${session.tab_switches}`} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Final Score" value={`${session.score} / ${session.max_score}`} sub={`${session.correct_count} right · ${session.wrong_count} wrong`} icon={<Trophy className="h-5 w-5" />} tone="indigo" />
        <StatCard label="Accuracy" value={formatPercent(session.accuracy, 1)} sub={`${session.unattempted_count} unattempted`} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
        <StatCard
          label="Cohort Percentile"
          value={percentileStatus === "ready" && percentile !== null ? `${percentile}%ile` : <span className="text-sm font-semibold text-slate-600">Insufficient comparison data</span>}
          sub={
            percentileStatus === "ready"
              ? `Mid-rank over N = ${peerSampleSize} submitted tests`
              : `${peerSampleSize} / ${minSampleRequired} tests submitted in this exam`
          }
          tone="amber"
        />
        <StatCard label="Total Time" value={formatDuration(totalTime)} sub={`${items.length > 0 ? Math.round(totalTime / items.length) : 0}s avg / Q`} tone="slate" />
      </div>

      {subjectBreakdown.length > 0 && (
        <Card className="mt-6 p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Subject Breakdown (Score &amp; Counts)</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="correct" name="Correct" fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="wrong" name="Wrong" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="unattempted" name="Unattempted" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Subject</th>
                    <th className="py-2 pr-3 font-medium">Score</th>
                    <th className="py-2 pr-3 font-medium">R/W/U</th>
                    <th className="py-2 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {subjectBreakdown.map((sb) => (
                    <tr key={sb.subject}>
                      <td className="py-2 pr-3 font-medium text-slate-900">{sb.subject}</td>
                      <td className="py-2 pr-3 font-semibold">{sb.score.toFixed(1)}</td>
                      <td className="py-2 pr-3 text-xs">{sb.correct} / {sb.wrong} / {sb.unattempted}</td>
                      <td className="py-2 text-xs text-slate-500">{formatDuration(sb.time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Complete Solution Review</h2>
        {items.map((it) => (
          <Card key={it.question_id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-slate-900">Q{it.position}</span>
                <SourceBadge sourceType={it.source_type} />
                <Badge tone="slate">{it.subject_name}</Badge>
                <Badge tone="sky">{it.concept_name}</Badge>
                <DifficultyBadge difficulty={it.difficulty} />
                {it.is_correct === 1 && <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" />+{it.marks_awarded}</Badge>}
                {it.is_correct === 0 && <Badge tone="rose"><XCircle className="h-3 w-3" />{it.marks_awarded}</Badge>}
                {it.is_correct === null && <Badge tone="slate"><MinusCircle className="h-3 w-3" />Skipped (0)</Badge>}
              </div>
              <span className="text-xs text-slate-500 tabular-nums">{it.time_spent_seconds}s spent</span>
            </div>

            <p className="mt-3 text-sm font-medium text-slate-900">{it.stem}</p>
            {(it.question_type ?? "mcq") === "numerical" ? (
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  Your Answer: <strong className="font-mono">{formatAnswerSummary("numerical", it.selectedAnswer)}</strong>
                </span>
                <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-emerald-900">
                  Correct Answer: <strong className="font-mono">{formatAnswerSummary("numerical", it.correctAnswer)}</strong>
                </span>
              </div>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {it.options.map((opt, idx) => {
                  const isRight = Array.isArray(it.correctAnswer)
                    ? it.correctAnswer.includes(idx)
                    : idx === it.correctAnswer;
                  const isPicked = Array.isArray(it.selectedAnswer)
                    ? it.selectedAnswer.includes(idx)
                    : idx === it.selectedAnswer;
                  return (
                    <div
                      key={idx}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs",
                        isRight
                          ? "border-emerald-400 bg-emerald-50 text-emerald-900 font-medium"
                          : isPicked
                            ? "border-rose-400 bg-rose-50 text-rose-900"
                            : "border-slate-200 text-slate-700"
                      )}
                    >
                      <span className="mr-1.5 font-bold">{String.fromCharCode(65 + idx)}.</span>
                      {opt}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">Explanation: </span>
              {it.explanation}
              {it.source_note && <p className="mt-1.5 text-[11px] text-slate-500">Source: {it.source_note}</p>}
            </div>
            {it.is_correct === 0 && it.selectedAnswer !== null && (
              <ExplainMistakeButton questionId={it.question_id} selectedAnswer={it.selectedAnswer} />
            )}
            <div className="mt-3 flex justify-end">
              <Link href={`/tutor?questionId=${it.question_id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline">
                <Bot className="h-3.5 w-3.5" /> Explain with AI Tutor
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
