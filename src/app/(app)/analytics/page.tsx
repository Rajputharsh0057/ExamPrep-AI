"use client";

import React, { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Clock, Flame, Target, Trophy } from "lucide-react";
import { Card, ErrorBanner, LoadingState, PageHeader, StatCard } from "@/components/ui";
import { formatPercent } from "@/lib/format";

interface AnalyticsData {
  summary: {
    totalAttempts: number;
    totalCorrect: number;
    accuracy: number | null;
    totalTimeMinutes: number;
    avgTimeSeconds: number;
    completedTests: number;
    avgMockPct: number | null;
    dueRevisionCards: number;
    theta: number;
    streakDays: number;
  };
  dailyTrend: Array<{ date: string; attempts: number; accuracy_pct: number; avg_time: number }>;
  subjectMastery: Array<{ subject: string; exam: string; attempts: number; accuracy_pct: number; avg_time: number }>;
  mockTrend: Array<{ id: number; title: string; score: number; max_score: number; accuracy_pct: number; date: string }>;
  heatmap: Array<{ date: string; events: number; minutes: number }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/analytics")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load analytics");
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Aggregating live SQL analytics..." />;

  const { summary, dailyTrend, subjectMastery, mockTrend, heatmap } = data;

  return (
    <div>
      <PageHeader
        title="Performance Analytics"
        description="Zero dummy data. Every chart reflects live SQL aggregations across your attempts, mock tests, and study events."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Accuracy" value={summary.totalAttempts > 0 ? formatPercent(summary.accuracy, 1) : "—"} sub={`${summary.totalCorrect} / ${summary.totalAttempts}`} icon={<Target className="h-5 w-5" />} tone="indigo" />
        <StatCard label="Avg Mock Score" value={summary.avgMockPct !== null ? `${summary.avgMockPct}%` : "—"} sub={`${summary.completedTests} tests completed`} icon={<Trophy className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Avg Time / Q" value={summary.avgTimeSeconds > 0 ? `${summary.avgTimeSeconds}s` : "—"} sub={`${summary.totalTimeMinutes} min total`} icon={<Clock className="h-5 w-5" />} tone="amber" />
        <StatCard label="Current Streak" value={`${summary.streakDays} days`} sub={`θ = ${summary.theta.toFixed(2)}`} icon={<Flame className="h-5 w-5" />} tone="rose" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Daily Accuracy Trend (%)</h2>
          {dailyTrend.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">Attempt questions to populate your daily accuracy trend.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="accuracy_pct" name="Accuracy %" stroke="#4f46e5" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Subject Accuracy Breakdown</h2>
          {subjectMastery.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">No subject attempts yet.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectMastery}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="accuracy_pct" name="Accuracy %" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Activity className="h-4 w-4 text-indigo-600" />
          56-Day Consistency Heatmap
        </div>
        <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(28,minmax(0,1fr))]">
          {heatmap.map((d) => {
            const bg =
              d.events === 0
                ? "bg-slate-100"
                : d.events >= 10
                  ? "bg-indigo-700"
                  : d.events >= 5
                    ? "bg-indigo-500"
                    : d.events >= 2
                      ? "bg-indigo-300"
                      : "bg-indigo-100";
            return (
              <div
                key={d.date}
                title={`${d.date}: ${d.events} actions (${d.minutes} min)`}
                className={`h-5 w-full rounded-sm ${bg}`}
              />
            );
          })}
        </div>
      </Card>

      {mockTrend.length > 0 && (
        <Card className="mt-6 p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Mock Test Accuracy Progression</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy_pct" name="Accuracy %" stroke="#059669" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}
