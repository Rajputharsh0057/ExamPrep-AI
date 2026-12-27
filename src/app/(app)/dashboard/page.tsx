"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Bot, ClipboardCheck, Flame, Repeat, Sparkles, Target, TrendingUp } from "lucide-react";
import { Badge, Card, EmptyState, ErrorBanner, LoadingState, PageHeader, StatCard } from "@/components/ui";
import { formatPercent } from "@/lib/format";

interface AnalyticsPayload {
  summary: {
    totalAttempts: number;
    totalCorrect: number;
    accuracy: number | null;
    totalTimeMinutes: number;
    completedTests: number;
    avgMockPct: number | null;
    dueRevisionCards: number;
    theta: number;
    streakDays: number;
    readinessScore: number;
    readinessBreakdown: { mastery: number | null; mockAccuracy: number | null; coverage: number | null; revisionHealth: number | null };
  };
  weakConcepts: Array<{ id: number; name: string; subject: string; exam: string; mastery_score: number; attempts_count: number }>;
  predictedScore: { examName: string; low: number; high: number; maxMarks: number; coveragePct: number; practicedConcepts?: number; totalConcepts?: number; confidence?: "low" | "moderate" | "good" } | null;
  mockTrend: Array<{ id: number; title: string; score: number; max_score: number; accuracy_pct: number; date: string }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/analytics").then(async (r) => {
        if (!r.ok) throw new Error("Failed to load analytics");
        return r.json();
      }),
      fetch("/api/tutor/status").then((r) => r.json()).catch(() => ({ configured: false })),
    ])
      .then(([analytics, tutor]) => {
        setData(analytics);
        setAiConfigured(Boolean(tutor.configured));
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Computing live study dashboard..." />;

  const { summary, weakConcepts, predictedScore, mockTrend } = data;

  return (
    <div>
      <PageHeader
        title="Command Center"
        description="Every metric below is calculated live from your real database attempts, tests, and revision logs."
        actions={
          <>
            <Link
              href="/adaptive"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              <Activity className="h-4 w-4" />
              Start Adaptive Session
            </Link>
            <Link
              href="/mock-tests"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
            >
              <ClipboardCheck className="h-4 w-4" />
              New Mock Test
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Overall Accuracy"
          value={summary.totalAttempts > 0 ? formatPercent(summary.accuracy, 1) : "—"}
          sub={`${summary.totalCorrect} / ${summary.totalAttempts} attempts`}
          icon={<Target className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="IRT Ability (θ)"
          value={summary.theta >= 0 ? `+${summary.theta.toFixed(2)}` : summary.theta.toFixed(2)}
          sub="Range: -3.00 to +3.00"
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Due SM-2 Revisions"
          value={summary.dueRevisionCards}
          sub={<Link href="/revision" className="font-medium text-indigo-600 hover:underline">Open review queue →</Link>}
          icon={<Repeat className="h-5 w-5" />}
          tone={summary.dueRevisionCards > 0 ? "amber" : "slate"}
        />
        <StatCard
          label="Active Streak"
          value={`${summary.streakDays}d`}
          sub={`${summary.totalTimeMinutes} min practiced · ${summary.completedTests} mocks`}
          icon={<Flame className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Weak Concepts to Fix First</h2>
            <Link href="/concept-map" className="text-xs font-medium text-indigo-600 hover:underline">
              Inspect Dependency Map →
            </Link>
          </div>

          {weakConcepts.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="No concept attempts yet"
                description="Solve a few PYQs or start an Adaptive Session and your live mastery bars and weak-root diagnostics will appear here."
                action={
                  <Link href="/pyq" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700">
                    Open Question Bank
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {weakConcepts.map((wc) => {
                const pct = Math.round(wc.mastery_score * 100);
                return (
                  <div key={wc.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-medium text-slate-900">{wc.name}</span>
                        <span className="ml-2 text-xs text-slate-500">
                          {wc.exam} · {wc.subject}
                        </span>
                      </div>
                      <Badge tone={pct < 45 ? "rose" : pct < 70 ? "amber" : "emerald"}>{pct}% mastery</Badge>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={pct < 45 ? "h-full bg-rose-500" : pct < 70 ? "h-full bg-amber-500" : "h-full bg-emerald-500"}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Exam Readiness Score</h2>
              <Badge tone={summary.readinessScore >= 70 ? "emerald" : summary.readinessScore >= 40 ? "amber" : "rose"}>
                {summary.readinessScore}/100
              </Badge>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={summary.readinessScore >= 70 ? "h-full bg-emerald-500" : summary.readinessScore >= 40 ? "h-full bg-amber-500" : "h-full bg-indigo-600"}
                style={{ width: `${Math.max(2, summary.readinessScore)}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600 tabular-nums">
              <div>Mastery (40%): <strong>{summary.readinessBreakdown.mastery !== null ? `${summary.readinessBreakdown.mastery}%` : "—"}</strong></div>
              <div>Mocks (25%): <strong>{summary.readinessBreakdown.mockAccuracy !== null ? `${summary.readinessBreakdown.mockAccuracy}%` : "—"}</strong></div>
              <div>Coverage (20%): <strong>{summary.readinessBreakdown.coverage !== null ? `${summary.readinessBreakdown.coverage}%` : "—"}</strong></div>
              <div>Revision (15%): <strong>{summary.readinessBreakdown.revisionHealth !== null ? `${summary.readinessBreakdown.revisionHealth}%` : "—"}</strong></div>
            </div>
            <p className="mt-2 text-[10px] text-slate-500">Reweighted dynamically across metrics with real DB activity.</p>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Predicted Score Range</h2>
            {predictedScore ? (
              <div className="mt-3">
                <p className="text-xs text-slate-500">
                  {predictedScore.examName} (estimate · {predictedScore.confidence ?? "low"} confidence)
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-indigo-700 tabular-nums">
                  {predictedScore.low}–{predictedScore.high}
                  <span className="ml-1 text-sm font-normal text-slate-500">/ {predictedScore.maxMarks}</span>
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  Coverage: <span className="font-semibold">{predictedScore.coveragePct}%</span>
                  {predictedScore.practicedConcepts !== undefined ? ` (${predictedScore.practicedConcepts}/${predictedScore.totalConcepts} concepts)` : ""}. Practice more concepts to improve accuracy.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-600">
                Attempt at least one question in your target exam to unlock your live coverage-aware score projection.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Gemini AI Tutor</h2>
              <Badge tone={aiConfigured ? "emerald" : "amber"}>{aiConfigured ? "Connected" : "Key Needed"}</Badge>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {aiConfigured
                ? "Connected to Gemini API with live RAG context from your SQL mastery profile."
                : "Set GEMINI_API_KEY in .env.local to activate live AI tutoring. No simulated responses are returned."}
            </p>
            <Link href="/tutor" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline">
              <Bot className="h-3.5 w-3.5" />
              Open AI Tutor →
            </Link>
          </Card>
        </div>
      </div>

      {mockTrend.length > 0 && (
        <Card className="mt-6 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Mock Tests</h2>
            <Link href="/mock-tests" className="text-xs font-medium text-indigo-600 hover:underline">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Test</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 pr-4 font-medium">Accuracy</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mockTrend.slice(-5).reverse().map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{m.title}</td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {m.score} / {m.max_score}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">{m.accuracy_pct}%</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{m.date}</td>
                    <td className="py-2.5 text-right">
                      <Link href={`/mock-tests/${m.id}/results`} className="text-xs font-semibold text-indigo-600 hover:underline">
                        Review →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
