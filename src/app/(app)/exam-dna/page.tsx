"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Card, ErrorBanner, LoadingState, PageHeader, Select } from "@/components/ui";
import { formatPercent } from "@/lib/format";

interface ExamDnaData {
  exam: { id: number; name: string; short_name: string };
  totalQuestions: number;
  sourceBreakdown?: Array<{ source_type: string; count: number }>;
  yearlyTrends?: Array<{ year: string; total: number; easy: number; medium: number; hard: number }>;
  years: number[];
  subjectMix: Array<{ id: number; name: string; total: number; easy: number; medium: number; hard: number }>;
  heatmap: Array<{
    topicId: number;
    topicName: string;
    subjectName: string;
    questionCount: number;
    weightagePct: number;
    userAttempts: number;
    userAccuracy: number | null;
    roiScore: number;
    byYear: Record<number, number>;
  }>;
  patterns: Array<{ pattern_tag: string; count: number; subject_name: string; avg_diff: number }>;
  blueprint: Array<{ priority: number; topicId: number; topicName: string; subjectName: string; weightagePct: number; roiScore: number; userAccuracy: number | null }>;
}

function ExamDnaInner() {
  const sp = useSearchParams();
  const [exams, setExams] = useState<Array<{ id: number; name: string }>>([]);
  const [examId, setExamId] = useState<string>(sp.get("examId") || "");
  const [data, setData] = useState<ExamDnaData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => {
        const list = d.exams ?? [];
        setExams(list);
        if (!examId && list[0]) setExamId(String(list[0].id));
      });
  }, [examId]);

  useEffect(() => {
    if (!examId) return;
    setError(null);
    fetch(`/api/exam-dna?examId=${examId}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load Exam DNA");
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [examId]);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Computing Exam DNA SQL aggregations..." />;

  const maxCell = Math.max(1, ...data.heatmap.flatMap((h) => Object.values(h.byYear)));

  return (
    <div>
      <PageHeader
        title="Exam DNA"
        description={`Empirical blueprint derived purely via SQL over ${data.totalQuestions} stored ${data.exam.short_name} questions and your live accuracy.`}
        actions={
          <Select className="w-56" value={examId} onChange={(e) => setExamId(e.target.value)}>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </Select>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 text-sm font-semibold text-slate-900">Question Bank Trend Intelligence (Year-over-Year)</h2>
          <p className="mb-3 text-xs text-slate-500">
            {data.sourceBreakdown?.map((s) => `${s.count} ${s.source_type === "sample" ? "Sample (not official PYQ)" : s.source_type === "pyq" ? "Official PYQ" : "Practice"}`).join(" · ")}
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.yearlyTrends ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={2.5} name="Total Qs" />
                <Line type="monotone" dataKey="hard" stroke="#e11d48" strokeWidth={2} name="Hard" />
                <Line type="monotone" dataKey="easy" stroke="#10b981" strokeWidth={2} name="Easy" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Difficulty Mix by Subject</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subjectMix}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="easy" stackId="a" fill="#10b981" name="Easy" />
                <Bar dataKey="medium" stackId="a" fill="#f59e0b" name="Medium" />
                <Bar dataKey="hard" stackId="a" fill="#e11d48" name="Hard" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Recurring Question Patterns</h2>
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {data.patterns.map((p) => (
              <div key={`${p.subject_name}-${p.pattern_tag}`} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{p.pattern_tag}</span>
                  <span className="ml-2 text-slate-500">{p.subject_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="indigo">{p.count} Qs</Badge>
                  <Badge tone={p.avg_diff >= 2.5 ? "rose" : p.avg_diff >= 1.7 ? "amber" : "emerald"}>
                    Diff {p.avg_diff}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Year × Topic Frequency Heatmap</h2>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-left text-xs">
            <thead>
              <tr className="text-slate-500">
                <th className="px-2 py-1 font-medium">Topic</th>
                <th className="px-2 py-1 font-medium">Weightage</th>
                {data.years.map((y) => (
                  <th key={y} className="px-2 py-1 text-center font-medium tabular-nums">{y}</th>
                ))}
                <th className="px-2 py-1 text-right font-medium">Your Acc</th>
                <th className="px-2 py-1 text-right font-medium">ROI Score</th>
              </tr>
            </thead>
            <tbody>
              {data.heatmap.map((h) => (
                <tr key={h.topicId}>
                  <td className="px-2 py-1.5 font-medium text-slate-900">
                    {h.topicName} <span className="text-[10px] font-normal text-slate-400">({h.subjectName})</span>
                  </td>
                  <td className="px-2 py-1.5 tabular-nums text-slate-700">{h.weightagePct}%</td>
                  {data.years.map((y) => {
                    const cnt = h.byYear[y] ?? 0;
                    const intensity = cnt / maxCell;
                    const bg = cnt === 0 ? "bg-slate-100 text-slate-400" : intensity > 0.66 ? "bg-indigo-600 text-white" : intensity > 0.33 ? "bg-indigo-300 text-indigo-950" : "bg-indigo-100 text-indigo-900";
                    return (
                      <td key={y} className={`rounded px-2 py-1.5 text-center font-bold tabular-nums ${bg}`}>
                        {cnt}
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-right tabular-nums">{h.userAccuracy !== null ? formatPercent(h.userAccuracy) : "—"}</td>
                  <td className="px-2 py-1.5 text-right font-bold text-indigo-700 tabular-nums">{h.roiScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">High-Yield Study Blueprint (Ranked by ROI)</h2>
        <p className="mb-4 text-xs text-slate-500">ROI = Weightage% × (1 − your clamped accuracy) × (1 + difficulty/10). Prioritize top rows first for maximum marks gain per hour.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.blueprint.slice(0, 6).map((b) => (
            <div key={b.topicId} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <Badge tone="indigo">Priority #{b.priority}</Badge>
                <span className="text-xs font-bold text-indigo-700 tabular-nums">ROI {b.roiScore}</span>
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">{b.topicName}</p>
              <p className="text-xs text-slate-500">{b.subjectName} · {b.weightagePct}% weightage</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function ExamDnaPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ExamDnaInner />
    </Suspense>
  );
}
