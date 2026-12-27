"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Dna, Download, FileText, Network, X } from "lucide-react";
import { Badge, Button, Card, ErrorBanner, LoadingState, PageHeader } from "@/components/ui";

interface Concept {
  id: number;
  name: string;
  summary: string;
  formula_notes: string;
  difficulty_level: number;
  question_count: number;
  mastery_score: number;
  attempts_count: number;
}

interface Topic {
  id: number;
  name: string;
  weightage_hint: number;
  question_count: number;
  concepts: Concept[];
}

interface Subject {
  id: number;
  name: string;
  description: string;
  topics: Topic[];
}

interface ExamDetail {
  exam: { id: number; slug: string; name: string; short_name: string; description: string; total_marks: number; duration_minutes: number };
  subjects: Subject[];
  years: number[];
}

interface PaperRow {
  id: number;
  title: string;
  year: number | null;
  shift: string;
  source_type: string;
  file_name: string;
  size_bytes: number;
}

export default function ExamDetailPage() {
  const params = useParams<{ slug: string }>();
  const [data, setData] = useState<ExamDetail | null>(null);
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const [viewingPaper, setViewingPaper] = useState<PaperRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/exams/${params.slug}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Exam not found");
        return r.json();
      })
      .then((d: ExamDetail) => {
        setData(d);
        fetch(`/api/papers?examId=${d.exam.id}`)
          .then((r) => r.json())
          .then((p) => setPapers(p.papers ?? []))
          .catch(() => {});
      })
      .catch((e) => setError(e.message));
  }, [params.slug]);

  if (error) return <ErrorBanner message={error} />;
  if (!data) return <LoadingState label="Loading syllabus tree..." />;

  return (
    <div>
      <Link href="/exams" className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Exam Library
      </Link>

      <PageHeader
        title={data.exam.name}
        description={data.exam.description}
        actions={
          <>
            <Link href={`/exam-dna?examId=${data.exam.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
              <Dna className="h-3.5 w-3.5 text-indigo-600" />
              Exam DNA
            </Link>
            <Link href={`/concept-map?examId=${data.exam.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
              <Network className="h-3.5 w-3.5 text-indigo-600" />
              Concept Map
            </Link>
          </>
        }
      />

      <Card className="mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-indigo-600" />
              PDF Question Papers &amp; Viewer
            </h2>
            <p className="text-xs text-slate-500">
              Real uploaded PDFs open inline in your browser. Starter questions in the database are clearly labeled as Sample Questions — never fabricated official PYQs.
            </p>
          </div>
          <Badge tone="slate">{papers.length} PDF{papers.length === 1 ? "" : "s"}</Badge>
        </div>

        {papers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs text-slate-600">
            No official PDF papers uploaded for {data.exam.short_name} yet. An Admin can upload official PYQ PDFs in <strong>Admin Studio → Exams &amp; PDFs</strong>.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {papers.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{p.title}</p>
                  <p className="text-xs text-slate-500">
                    {p.year ?? "—"} {p.shift} · {p.source_type === "official_pyq" ? "Official PYQ" : "Sample Guide"} · {Math.max(1, Math.round(p.size_bytes / 1024))} KB
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button size="sm" onClick={() => setViewingPaper(p)}>View PDF</Button>
                  <a href={`/api/papers/${p.id}?download=1`} className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-50" aria-label="Download PDF">
                    <Download className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {viewingPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4" role="dialog" aria-modal="true">
          <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div>
                <p className="text-sm font-bold text-slate-900">{viewingPaper.title}</p>
                <p className="text-xs text-slate-500">{viewingPaper.file_name}</p>
              </div>
              <div className="flex items-center gap-2">
                <a href={`/api/papers/${viewingPaper.id}?download=1`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  Download
                </a>
                <button onClick={() => setViewingPaper(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close PDF viewer">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <iframe src={`/api/papers/${viewingPaper.id}`} title={viewingPaper.title} className="h-full w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}

      <div className="space-y-6">
        {data.subjects.map((subj) => (
          <Card key={subj.id} className="overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">{subj.name}</h2>
              <p className="text-xs text-slate-600">{subj.description}</p>
            </div>
            <div className="divide-y divide-slate-100">
              {subj.topics.map((topic) => (
                <div key={topic.id} className="p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{topic.name}</h3>
                    <div className="flex items-center gap-2">
                      <Badge tone="sky">Weightage ×{topic.weightage_hint}</Badge>
                      <Badge tone="slate">{topic.question_count} Qs</Badge>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {topic.concepts.map((c) => {
                      const pct = Math.round(c.mastery_score * 100);
                      return (
                        <div key={c.id} className="rounded-lg border border-slate-200 bg-white p-4">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900">{c.name}</p>
                            <Badge tone={c.attempts_count === 0 ? "slate" : pct >= 70 ? "emerald" : pct >= 45 ? "amber" : "rose"}>
                              {c.attempts_count === 0 ? "Unseen" : `${pct}%`}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{c.summary}</p>
                          {c.formula_notes && (
                            <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">{c.formula_notes}</p>
                          )}
                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="text-slate-500">Level {c.difficulty_level}/5 · {c.question_count} Qs</span>
                            <Link href={`/pyq?examId=${data.exam.id}&conceptId=${c.id}`} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
                              <BookOpen className="h-3 w-3" />
                              Practice
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
