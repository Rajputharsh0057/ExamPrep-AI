"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, Flag, ShieldAlert } from "lucide-react";
import { Badge, Button, Card, DifficultyBadge, ErrorBanner, LoadingState } from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { cn, formatDuration } from "@/lib/format";

interface TestItem {
  id: number;
  question_id: number;
  position: number;
  status: "not_visited" | "not_answered" | "answered" | "marked_review" | "answered_marked";
  selectedAnswer: number | null;
  time_spent_seconds: number;
  stem: string;
  options: string[];
  difficulty: string;
  subject_name: string;
  topic_name: string;
  concept_name: string;
  year: number | null;
  source_type?: string;
  source_note?: string;
}

interface TestSession {
  id: number;
  title: string;
  exam_name: string;
  status: string;
  positive_marks: number;
  negative_marks: number;
  remainingSeconds: number;
  tab_switches: number;
}

export default function MockTestRunnerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [session, setSession] = useState<TestSession | null>(null);
  const [items, setItems] = useState<TestItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remaining, setRemaining] = useState<number>(0);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const lastTickRef = useRef<number>(Date.now());
  const submittedRef = useRef(false);
  const endsAtLocalMsRef = useRef<number>(0);
  const pendingSaveRef = useRef<Promise<void> | null>(null);
  const itemsRef = useRef<TestItem[]>([]);
  const currentIdxRef = useRef<number>(0);
  const tabSwitchesRef = useRef<number>(0);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => {
    currentIdxRef.current = currentIdx;
    if (typeof window !== "undefined" && items.length > 0) {
      sessionStorage.setItem(`examprep_test_idx_${params.id}`, String(currentIdx));
    }
  }, [currentIdx, items.length, params.id]);
  useEffect(() => {
    tabSwitchesRef.current = tabSwitches;
  }, [tabSwitches]);

  useEffect(() => {
    fetch(`/api/tests/${params.id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load test");
        return d;
      })
      .then((d) => {
        if (d.session.status !== "in_progress") {
          router.replace(`/mock-tests/${params.id}/results`);
          return;
        }
        setSession(d.session);
        setItems(d.items);
        itemsRef.current = d.items;
        setRemaining(d.session.remainingSeconds);
        endsAtLocalMsRef.current = Date.now() + d.session.remainingSeconds * 1000;
        setTabSwitches(d.session.tab_switches ?? 0);
        tabSwitchesRef.current = d.session.tab_switches ?? 0;
        // Restore active question index on refresh
        const savedIdx = typeof window !== "undefined" ? Number(sessionStorage.getItem(`examprep_test_idx_${params.id}`) ?? "0") : 0;
        if (Number.isInteger(savedIdx) && savedIdx >= 0 && savedIdx < d.items.length) {
          setCurrentIdx(savedIdx);
          currentIdxRef.current = savedIdx;
        }
        lastTickRef.current = Date.now();
      })
      .catch((e) => setError(e.message));
  }, [params.id, router]);

  const persistItem = useCallback(
    async (item: TestItem, nextSelected: number | null, nextStatus: TestItem["status"], extraTab?: number) => {
      const elapsed = Math.max(0, Math.round((Date.now() - lastTickRef.current) / 1000));
      lastTickRef.current = Date.now();
      const nextTime = (item.time_spent_seconds || 0) + elapsed;

      setItems((prev) =>
        prev.map((it) =>
          it.question_id === item.question_id
            ? { ...it, selectedAnswer: nextSelected, status: nextStatus, time_spent_seconds: nextTime }
            : it
        )
      );

      setSaving(true);
      const task = (async () => {
        try {
          const res = await fetch(`/api/tests/${params.id}/answer`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId: item.question_id,
              selectedAnswer: nextSelected,
              status: nextStatus,
              timeSpentSeconds: nextTime,
              tabSwitches: extraTab ?? tabSwitchesRef.current,
            }),
          });
          if (res.ok) {
            const d = await res.json();
            if (typeof d.remainingSeconds === "number") {
              endsAtLocalMsRef.current = Date.now() + d.remainingSeconds * 1000;
            }
          } else if (res.status === 409) {
            router.replace(`/mock-tests/${params.id}/results`);
          }
        } finally {
          setSaving(false);
        }
      })();
      pendingSaveRef.current = task;
      await task;
    },
    [params.id, router]
  );

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      // Wait for any in-flight save and flush elapsed time on the currently active question
      if (pendingSaveRef.current) await pendingSaveRef.current;
      const curItem = itemsRef.current[currentIdxRef.current];
      if (curItem) {
        await persistItem(curItem, curItem.selectedAnswer, curItem.status, tabSwitchesRef.current);
      }
      const res = await fetch(`/api/tests/${params.id}/submit`, { method: "POST" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Submit failed");
      }
      if (typeof window !== "undefined") sessionStorage.removeItem(`examprep_test_idx_${params.id}`);
      router.push(`/mock-tests/${params.id}/results`);
    } catch (e) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(e instanceof Error ? e.message : "Submit failed");
    }
  }, [params.id, router, persistItem]);

  // Server-anchored countdown timer (prevents browser throttling drift)
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      const secs = Math.max(0, Math.ceil((endsAtLocalMsRef.current - Date.now()) / 1000));
      setRemaining(secs);
      if (secs <= 0) {
        clearInterval(timer);
        void handleSubmit();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [session, handleSubmit]);

  // Tab-switch integrity counter (persists immediately to DB)
  useEffect(() => {
    function onVis() {
      if (document.hidden && !submittedRef.current) {
        const nextCount = tabSwitchesRef.current + 1;
        tabSwitchesRef.current = nextCount;
        setTabSwitches(nextCount);
        const curItem = itemsRef.current[currentIdxRef.current];
        if (curItem) {
          void fetch(`/api/tests/${params.id}/answer`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId: curItem.question_id,
              selectedAnswer: curItem.selectedAnswer,
              status: curItem.status,
              timeSpentSeconds: curItem.time_spent_seconds,
              tabSwitches: nextCount,
            }),
          }).catch(() => {});
        }
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [params.id]);

  // Keyboard navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!items.length) return;
      if (e.key === "ArrowRight") setCurrentIdx((i) => Math.min(items.length - 1, i + 1));
      if (e.key === "ArrowLeft") setCurrentIdx((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items.length]);

  if (error) return <ErrorBanner message={error} />;
  if (!session || items.length === 0) return <LoadingState label="Initializing CBT test environment..." />;

  const current = items[currentIdx];

  const counts = items.reduce(
    (acc, it) => {
      if (it.status === "answered") acc.answered++;
      else if (it.status === "answered_marked") acc.answeredMarked++;
      else if (it.status === "marked_review") acc.marked++;
      else if (it.status === "not_answered") acc.unanswered++;
      else acc.notVisited++;
      return acc;
    },
    { answered: 0, answeredMarked: 0, marked: 0, unanswered: 0, notVisited: 0 }
  );

  function goTo(idx: number) {
    const target = items[idx];
    if (target && target.status === "not_visited") {
      void persistItem(target, target.selectedAnswer, "not_answered");
    }
    lastTickRef.current = Date.now();
    setCurrentIdx(idx);
  }

  function selectOption(optIdx: number) {
    const nextStatus = current.status === "marked_review" || current.status === "answered_marked" ? "answered_marked" : "answered";
    void persistItem(current, optIdx, nextStatus);
  }

  function clearResponse() {
    void persistItem(current, null, "not_answered");
  }

  function toggleMarkReview() {
    const isMarked = current.status === "marked_review" || current.status === "answered_marked";
    const hasAns = current.selectedAnswer !== null;
    const nextStatus: TestItem["status"] = isMarked
      ? hasAns
        ? "answered"
        : "not_answered"
      : hasAns
        ? "answered_marked"
        : "marked_review";
    void persistItem(current, current.selectedAnswer, nextStatus);
  }

  return (
    <div className="space-y-4">
      {/* Top CBT bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-xs">
        <div>
          <h1 className="text-base font-bold text-slate-900">{session.title}</h1>
          <p className="text-xs text-slate-500">
            {session.exam_name} · +{session.positive_marks} / -{session.negative_marks} {saving ? "· Saving..." : "· Auto-saved"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {tabSwitches > 0 && (
            <Badge tone="amber">
              <ShieldAlert className="h-3 w-3" /> {tabSwitches} tab switch{tabSwitches > 1 ? "es" : ""}
            </Badge>
          )}
          <div className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums", remaining < 120 ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50 text-slate-900")}>
            <Clock className="h-4 w-4" />
            {formatDuration(remaining)}
          </div>
          <Button variant="emerald" size="sm" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Grading..." : "Submit Test"}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        {/* Question Area */}
        <Card className="p-6 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">Question {current.position} of {items.length}</span>
              <SourceBadge sourceType={current.source_type} />
              <Badge tone="slate">{current.subject_name}</Badge>
              <Badge tone="sky">{current.concept_name}</Badge>
              <DifficultyBadge difficulty={current.difficulty} />
            </div>
            {current.year && <span className="text-xs text-slate-500">{current.source_type === "pyq" ? `PYQ ${current.year}` : `Tag: ${current.year}`}</span>}
          </div>

          <p className="mt-5 text-base font-medium leading-relaxed text-slate-900">{current.stem}</p>

          <div className="mt-6 space-y-2.5">
            {current.options.map((opt, idx) => {
              const active = current.selectedAnswer === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectOption(idx)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                    active ? "border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500/30" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold", active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-400 text-slate-700")}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={toggleMarkReview}>
                <Flag className="h-3.5 w-3.5" />
                {current.status === "marked_review" || current.status === "answered_marked" ? "Unmark Review" : "Mark for Review"}
              </Button>
              <Button variant="ghost" size="sm" onClick={clearResponse} disabled={current.selectedAnswer === null}>
                Clear Response
              </Button>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={currentIdx === 0} onClick={() => goTo(currentIdx - 1)}>
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <Button size="sm" disabled={currentIdx === items.length - 1} onClick={() => goTo(currentIdx + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>

        {/* Palette */}
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Question Palette</h2>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {items.map((it, idx) => {
              const color =
                it.status === "answered"
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : it.status === "answered_marked"
                    ? "bg-purple-600 text-white border-purple-600"
                    : it.status === "marked_review"
                      ? "bg-amber-500 text-white border-amber-500"
                      : it.status === "not_answered"
                        ? "bg-rose-100 text-rose-800 border-rose-300"
                        : "bg-slate-100 text-slate-700 border-slate-200";
              return (
                <button
                  key={it.question_id}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition",
                    color,
                    idx === currentIdx && "ring-2 ring-indigo-600 ring-offset-1"
                  )}
                >
                  {it.position}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />Answered</span><span className="font-semibold tabular-nums">{counts.answered}</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-purple-600" />Answered &amp; Marked</span><span className="font-semibold tabular-nums">{counts.answeredMarked}</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />Marked for Review</span><span className="font-semibold tabular-nums">{counts.marked}</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-rose-300" />Not Answered</span><span className="font-semibold tabular-nums">{counts.unanswered}</span></div>
            <div className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />Not Visited</span><span className="font-semibold tabular-nums">{counts.notVisited}</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
