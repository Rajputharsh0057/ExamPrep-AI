"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, BookOpen, Bot, CheckCircle2 } from "lucide-react";
import { Badge, Card, ErrorBanner, LoadingState, PageHeader, Select } from "@/components/ui";

interface ConceptNode {
  id: number;
  name: string;
  summary: string;
  formula_notes: string;
  subject_name: string;
  topic_name: string;
  question_count: number;
  mastery_score: number;
  attempts_count: number;
  depth: number;
  readiness: "ready" | "foundation_gap";
  weakPrerequisites: Array<{ id: number; name: string; mastery: number; distance: number }>;
  prerequisites: Array<{ id: number; name: string; rationale: string }>;
  dependents: Array<{ id: number; name: string }>;
}

interface EdgeRow {
  id: number;
  prerequisite_id: number;
  concept_id: number;
  weight: number;
  rationale: string;
}

interface MapPayload {
  exam: { id: number; name: string; short_name: string };
  hasCycle: boolean;
  nodes: ConceptNode[];
  edges: EdgeRow[];
}

function ConceptMapInner() {
  const sp = useSearchParams();
  const [exams, setExams] = useState<Array<{ id: number; name: string }>>([]);
  const [examId, setExamId] = useState(sp.get("examId") || "");
  const [data, setData] = useState<MapPayload | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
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
    fetch(`/api/concept-map?examId=${examId}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load Concept Map");
        return d;
      })
      .then((d: MapPayload) => {
        setData(d);
        setSelectedId(d.nodes[0]?.id ?? null);
      })
      .catch((e) => setError(e.message));
  }, [examId]);

  const layout = useMemo(() => {
    if (!data) return { width: 800, height: 420, pos: new Map<number, { x: number; y: number }>() };
    const layers = new Map<number, ConceptNode[]>();
    for (const n of data.nodes) {
      const arr = layers.get(n.depth) ?? [];
      arr.push(n);
      layers.set(n.depth, arr);
    }
    const maxDepth = Math.max(0, ...Array.from(layers.keys()));
    const maxPerCol = Math.max(1, ...Array.from(layers.values()).map((a) => a.length));

    const colW = 240;
    const rowH = 88;
    const padX = 36;
    const padY = 44;
    const width = Math.max(760, (maxDepth + 1) * colW + padX * 2);
    const height = Math.max(360, maxPerCol * rowH + padY * 2);

    const pos = new Map<number, { x: number; y: number }>();
    for (const [depth, list] of layers.entries()) {
      const totalH = (list.length - 1) * rowH;
      const startY = height / 2 - totalH / 2;
      list.forEach((n, idx) => {
        pos.set(n.id, { x: padX + depth * colW, y: startY + idx * rowH });
      });
    }
    return { width, height, pos };
  }, [data]);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Computing Kahn's topological DAG layers..." />;

  const selected = data.nodes.find((n) => n.id === selectedId) ?? null;
  const connectedIds = new Set<number>();
  if (selected) {
    connectedIds.add(selected.id);
    selected.prerequisites.forEach((p) => connectedIds.add(p.id));
    selected.dependents.forEach((d) => connectedIds.add(d.id));
  }

  function nodeColors(n: ConceptNode) {
    if (n.attempts_count === 0) return { fill: "#f8fafc", stroke: "#cbd5e1", text: "#0f172a" };
    if (n.mastery_score >= 0.7) return { fill: "#ecfdf5", stroke: "#059669", text: "#064e3b" };
    if (n.mastery_score >= 0.45) return { fill: "#fffbeb", stroke: "#d97706", text: "#78350f" };
    return { fill: "#fff1f2", stroke: "#e11d48", text: "#881337" };
  }

  return (
    <div>
      <PageHeader
        title="Concept Dependency Map"
        description="Interactive Directed Acyclic Graph (DAG) laid out by Kahn's topological sort. Colored live by your mastery."
        actions={
          <Select className="w-56" value={examId} onChange={(e) => setExamId(e.target.value)}>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </Select>
        }
      />

      {data.hasCycle && <ErrorBanner message="Warning: cycle detected in concept_edges. Check Admin Studio to remove circular dependencies." />}

      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-50" />Mastered (≥70%)</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-amber-600 bg-amber-50" />Developing (45–69%)</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-rose-600 bg-rose-50" />Weak (&lt;45%)</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-slate-300 bg-slate-50" />Unseen</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="overflow-x-auto p-4 lg:col-span-2">
          <p className="mb-2 text-[11px] text-slate-500 lg:hidden">Scroll horizontally to explore all prerequisite layers →</p>
          <svg width={layout.width} height={layout.height} className="block" role="img" aria-label="Concept prerequisite graph">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
              </marker>
              <marker id="arrowActive" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#4f46e5" />
              </marker>
            </defs>

            {data.edges.map((e) => {
              const from = layout.pos.get(e.prerequisite_id);
              const to = layout.pos.get(e.concept_id);
              if (!from || !to) return null;
              const isActive = selectedId !== null && (e.prerequisite_id === selectedId || e.concept_id === selectedId);
              const x1 = from.x + 178;
              const y1 = from.y;
              const x2 = to.x - 4;
              const y2 = to.y;
              const midX = (x1 + x2) / 2;
              return (
                <path
                  key={e.id}
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={isActive ? "#4f46e5" : "#cbd5e1"}
                  strokeWidth={isActive ? 2.4 : 1.5}
                  opacity={selectedId && !isActive ? 0.35 : 1}
                  markerEnd={isActive ? "url(#arrowActive)" : "url(#arrow)"}
                />
              );
            })}

            {data.nodes.map((n) => {
              const p = layout.pos.get(n.id);
              if (!p) return null;
              const c = nodeColors(n);
              const isSelected = n.id === selectedId;
              const dimmed = selectedId !== null && !connectedIds.has(n.id);
              return (
                <g
                  key={n.id}
                  transform={`translate(${p.x}, ${p.y - 24})`}
                  onClick={() => setSelectedId(n.id)}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.45 : 1}
                >
                  <rect
                    width={176}
                    height={48}
                    rx={10}
                    fill={c.fill}
                    stroke={isSelected ? "#4f46e5" : c.stroke}
                    strokeWidth={isSelected ? 2.6 : 1.4}
                  />
                  <text x={10} y={20} fontSize={11.5} fontWeight={600} fill={c.text}>
                    {n.name.length > 22 ? n.name.slice(0, 21) + "…" : n.name}
                  </text>
                  <text x={10} y={37} fontSize={10} fill="#475569">
                    {n.attempts_count === 0 ? "Unseen" : `${Math.round(n.mastery_score * 100)}% mastery`} · {n.question_count} Qs
                  </text>
                </g>
              );
            })}
          </svg>
        </Card>

        <Card className="p-5">
          {!selected ? (
            <p className="text-sm text-slate-500">Click any concept node in the graph to inspect prerequisites and weak roots.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">{selected.subject_name}</Badge>
                  <Badge tone={selected.readiness === "ready" ? "emerald" : "rose"}>
                    {selected.readiness === "ready" ? (
                      <><CheckCircle2 className="h-3 w-3" />Ready</>
                    ) : (
                      <><AlertTriangle className="h-3 w-3" />Foundation Gap</>
                    )}
                  </Badge>
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-900">{selected.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{selected.summary}</p>
              </div>

              {selected.formula_notes && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Key Formulas</p>
                  <p className="font-mono text-xs text-slate-800">{selected.formula_notes}</p>
                </div>
              )}

              {selected.weakPrerequisites.length > 0 && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                  <p className="text-xs font-semibold text-rose-800">Weak Root Diagnosis</p>
                  <ul className="mt-1.5 space-y-1 text-xs text-rose-700">
                    {selected.weakPrerequisites.map((wp) => (
                      <li key={wp.id}>
                        Fix <strong>{wp.name}</strong> ({Math.round(wp.mastery * 100)}% mastery, {wp.distance} step{wp.distance > 1 ? "s" : ""} upstream)
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-700">Prerequisites ({selected.prerequisites.length})</p>
                {selected.prerequisites.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">Foundational node (no prerequisites).</p>
                ) : (
                  <div className="mt-1.5 space-y-1.5">
                    {selected.prerequisites.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-indigo-300"
                      >
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        {p.rationale && <p className="mt-0.5 text-slate-500">{p.rationale}</p>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Unlocks ({selected.dependents.length})</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selected.dependents.length === 0 ? (
                    <span className="text-xs text-slate-500">Terminal concept.</span>
                  ) : (
                    selected.dependents.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedId(d.id)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-400"
                      >
                        {d.name}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <Link href={`/pyq?examId=${data.exam.id}&conceptId=${selected.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
                  <BookOpen className="h-3.5 w-3.5" /> Practice Questions
                </Link>
                <Link href={`/tutor?conceptId=${selected.id}`} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                  <Bot className="h-3.5 w-3.5 text-indigo-600" /> Ask Tutor
                </Link>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function ConceptMapPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ConceptMapInner />
    </Suspense>
  );
}
