"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertCircle, CheckCircle2, Eye, Repeat } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, Select } from "@/components/ui";
import { cn, formatDateShort, formatPercent } from "@/lib/format";

interface RevisionCard {
  id: number;
  card_type: "question" | "concept";
  stem: string | null;
  options: string[];
  correctAnswer: number | null;
  explanation: string | null;
  concept_name: string;
  concept_summary: string;
  concept_formulas: string;
  subject_name: string;
  exam_name: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  lapses: number;
  due_at: string;
  retention: number | null;
}

interface MistakeRow {
  id: number;
  stem: string;
  subject_name: string;
  concept_name: string;
  exam_name: string;
  error_category: string;
  reflection_note: string;
  created_at: string;
}

interface RevisionPayload {
  dueCards: RevisionCard[];
  upcomingCards: RevisionCard[];
  totalCards: number;
  forecast: Array<{ date: string; count: number }>;
  mistakes: MistakeRow[];
  mistakeSummary: Array<{ error_category: string; count: number }>;
}

export default function RevisionPage() {
  const [data, setData] = useState<RevisionPayload | null>(null);
  const [tab, setTab] = useState<"queue" | "mistakes">("queue");
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<number, { cat: string; note: string }>>({});

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/revision");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to load revision queue");
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function rateCard(cardId: number, quality: number) {
    setSaving(true);
    try {
      const r = await fetch(`/api/revision/${cardId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
      if (!r.ok) throw new Error("Review failed");
      setRevealed(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveMistake(m: MistakeRow) {
    const draft = notes[m.id] ?? { cat: m.error_category, note: m.reflection_note };
    const r = await fetch(`/api/revision/mistakes/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ errorCategory: draft.cat, reflectionNote: draft.note }),
    });
    if (r.ok) await load();
  }

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Computing SM-2 review queue..." />;

  const activeCard = data.dueCards[0] ?? null;

  return (
    <div>
      <PageHeader
        title="Smart Revision (SM-2 Spaced Repetition)"
        description={`${data.dueCards.length} cards due now · ${data.totalCards} total cards tracked with live exponential forgetting curves.`}
        actions={
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button onClick={() => setTab("queue")} className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", tab === "queue" ? "bg-indigo-600 text-white" : "text-slate-600")}>
              Active Recall ({data.dueCards.length})
            </button>
            <button onClick={() => setTab("mistakes")} className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", tab === "mistakes" ? "bg-indigo-600 text-white" : "text-slate-600")}>
              Mistake Notebook ({data.mistakes.length})
            </button>
          </div>
        }
      />

      {tab === "queue" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {!activeCard ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-600" />}
                title="All caught up!"
                description="Wrong answers and bookmarked questions automatically enter your SM-2 queue so you never forget a weak concept."
              />
            ) : (
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{activeCard.exam_name}</Badge>
                    <Badge tone="sky">{activeCard.concept_name}</Badge>
                    <Badge tone="slate">EF {activeCard.ease_factor.toFixed(2)} · {activeCard.interval_days}d interval</Badge>
                  </div>
                  {activeCard.retention !== null && (
                    <Badge tone={activeCard.retention < 0.6 ? "rose" : "amber"}>
                      Est. Retention {formatPercent(activeCard.retention)}
                    </Badge>
                  )}
                </div>

                <p className="mt-5 text-base font-medium leading-relaxed text-slate-900">
                  {activeCard.card_type === "question" ? activeCard.stem : `Explain key ideas & formulas for: ${activeCard.concept_name}`}
                </p>

                {!revealed ? (
                  <Button className="mt-6" onClick={() => setRevealed(true)}>
                    <Eye className="h-4 w-4" /> Show Answer &amp; Explanation
                  </Button>
                ) : (
                  <div className="mt-6 space-y-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                      {activeCard.card_type === "question" ? (
                        <>
                          {activeCard.correctAnswer !== null && activeCard.options[activeCard.correctAnswer] && (
                            <p className="font-bold">
                              Correct Answer: {String.fromCharCode(65 + activeCard.correctAnswer)}) {activeCard.options[activeCard.correctAnswer]}
                            </p>
                          )}
                          <p className="mt-2">{activeCard.explanation}</p>
                        </>
                      ) : (
                        <>
                          <p>{activeCard.concept_summary}</p>
                          {activeCard.concept_formulas && <p className="mt-2 font-mono text-xs">{activeCard.concept_formulas}</p>}
                        </>
                      )}
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-600">Rate your recall (updates your SM-2 schedule in the database):</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Button variant="danger" size="sm" disabled={saving} onClick={() => rateCard(activeCard.id, 1)}>Again (1d)</Button>
                        <Button variant="secondary" size="sm" disabled={saving} onClick={() => rateCard(activeCard.id, 3)}>Hard</Button>
                        <Button variant="primary" size="sm" disabled={saving} onClick={() => rateCard(activeCard.id, 4)}>Good</Button>
                        <Button variant="emerald" size="sm" disabled={saving} onClick={() => rateCard(activeCard.id, 5)}>Easy</Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>

          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Repeat className="h-4 w-4 text-indigo-600" />
              14-Day Review Load Forecast
            </h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Cards Due" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-xs text-slate-500">{data.upcomingCards.length} cards scheduled for future dates.</p>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          {data.mistakes.length === 0 ? (
            <EmptyState
              icon={<AlertCircle className="h-5 w-5" />}
              title="No mistakes recorded yet"
              description="Incorrect attempts from Question Bank, Practice Zone, Mock Tests, and Adaptive Engine automatically appear here for root-cause tagging."
            />
          ) : (
            data.mistakes.map((m) => {
              const draft = notes[m.id] ?? { cat: m.error_category, note: m.reflection_note };
              return (
                <Card key={m.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="indigo">{m.exam_name}</Badge>
                      <Badge tone="slate">{m.subject_name}</Badge>
                      <Badge tone="sky">{m.concept_name}</Badge>
                    </div>
                    <span className="text-xs text-slate-500">{formatDateShort(m.created_at)}</span>
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-900">{m.stem}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <Select
                      value={draft.cat}
                      onChange={(e) => setNotes((p) => ({ ...p, [m.id]: { ...draft, cat: e.target.value } }))}
                    >
                      <option value="concept_gap">Concept Gap</option>
                      <option value="silly_mistake">Silly Mistake</option>
                      <option value="time_pressure">Time Pressure</option>
                      <option value="guess">Blind Guess</option>
                    </Select>
                    <Input
                      className="sm:col-span-2"
                      placeholder="Write a concise takeaway so you don't repeat this mistake..."
                      value={draft.note}
                      onChange={(e) => setNotes((p) => ({ ...p, [m.id]: { ...draft, note: e.target.value } }))}
                    />
                    <Button variant="secondary" size="sm" onClick={() => saveMistake(m)}>Save Note</Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
