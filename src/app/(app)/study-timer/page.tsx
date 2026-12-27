"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Badge, Button, Card, ErrorBanner, Input, LoadingState, PageHeader, StatCard } from "@/components/ui";
import { formatDateShort, formatDuration } from "@/lib/format";

interface SessionRow {
  id: number;
  label: string;
  duration_seconds: number;
  mode: string;
  exam_name: string | null;
  completed_at: string;
}

interface TimerData {
  todayMinutes: number;
  weekMinutes: number;
  dailyGoalMinutes: number;
  sessions: SessionRow[];
}

export default function StudyTimerPage() {
  const [data, setData] = useState<TimerData | null>(null);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState("Deep Study Session");
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/study-time");
    if (r.ok) setData(await r.json());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const logSession = useCallback(
    async (elapsedSeconds: number) => {
      if (elapsedSeconds < 10) return;
      setError(null);
      const r = await fetch("/api/study-time", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim() || "Study Session", durationSeconds: elapsedSeconds, mode }),
      });
      if (!r.ok) {
        const d = await r.json();
        setError(d.error || "Failed to log study session");
        return;
      }
      setSavedMsg(`Logged ${Math.round(elapsedSeconds / 60 * 10) / 10} min ${mode} session to database.`);
      await load();
    },
    [label, mode, load]
  );

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          void logSession(presetMinutes * 60);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, presetMinutes, logSession]);

  function applyPreset(mins: number, m: "focus" | "break") {
    setRunning(false);
    setMode(m);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
    setSavedMsg(null);
  }

  if (!data) return <LoadingState label="Loading study-time tracker..." />;

  const goalPct = Math.min(100, Math.round((data.todayMinutes / Math.max(1, data.dailyGoalMinutes)) * 100));
  const elapsed = presetMinutes * 60 - secondsLeft;

  return (
    <div>
      <PageHeader title="Study-Time Tracker" description="Track focused Pomodoro blocks and persist every completed session directly to the database." />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Today's Focus" value={`${data.todayMinutes} min`} sub={`${goalPct}% of ${data.dailyGoalMinutes} min goal`} icon={<Timer className="h-5 w-5" />} tone="indigo" />
        <StatCard label="Past 7 Days" value={`${data.weekMinutes} min`} sub="Persisted study_sessions" tone="emerald" />
        <StatCard label="Total Logged Blocks" value={data.sessions.length} sub="Latest 20 shown below" tone="slate" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center lg:col-span-2">
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { l: "25m Focus", m: 25, mode: "focus" as const },
              { l: "50m Deep", m: 50, mode: "focus" as const },
              { l: "5m Break", m: 5, mode: "break" as const },
            ].map((p) => (
              <button
                key={p.l}
                onClick={() => applyPreset(p.m, p.mode)}
                className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${presetMinutes === p.m && mode === p.mode ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600"}`}
              >
                {p.l}
              </button>
            ))}
          </div>

          <p className="mt-8 font-mono text-6xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-7xl">
            {formatDuration(secondsLeft)}
          </p>
          <p className="mt-2 text-xs uppercase tracking-widest text-slate-500">{mode === "focus" ? "Focus Mode" : "Short Break"}</p>

          <div className="mx-auto mt-5 max-w-xs">
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="What are you studying?" />
          </div>

          {error && <div className="mx-auto mt-4 max-w-md"><ErrorBanner message={error} /></div>}
          {savedMsg && (
            <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> {savedMsg}
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => setRunning((r) => !r)}>
              {running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}
            </Button>
            <Button variant="secondary" size="lg" onClick={() => { setRunning(false); setSecondsLeft(presetMinutes * 60); }}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            {elapsed >= 10 && (
              <Button variant="emerald" size="lg" onClick={() => { setRunning(false); void logSession(elapsed); setSecondsLeft(presetMinutes * 60); }}>
                Save {Math.max(1, Math.round(elapsed / 60))}m Now
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Recent Study Sessions</h2>
          {data.sessions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">Complete a timer block to see your history here.</p>
          ) : (
            <div className="space-y-2">
              {data.sessions.map((s) => (
                <div key={s.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{s.label}</span>
                    <Badge tone={s.mode === "focus" ? "indigo" : "emerald"}>{Math.round(s.duration_seconds / 60)}m</Badge>
                  </div>
                  <p className="mt-1 text-slate-500">{formatDateShort(s.completed_at)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
