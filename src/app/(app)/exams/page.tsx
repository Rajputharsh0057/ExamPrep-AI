"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Layers, Target } from "lucide-react";
import { Badge, Card, ErrorBanner, LoadingState, PageHeader } from "@/components/ui";
import { formatPercent } from "@/lib/format";

interface ExamRow {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  category: string;
  description: string;
  total_marks: number;
  duration_minutes: number;
  default_positive_marks: number;
  default_negative_marks: number;
  subject_count: number;
  topic_count: number;
  concept_count: number;
  question_count: number;
  attempted_count: number;
  avg_mastery: number;
}

export default function ExamsPage() {
  const [exams, setExams] = useState<ExamRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/exams")
      .then((r) => r.json())
      .then((d) => setExams(d.exams ?? []))
      .catch(() => setError("Failed to load exams"));
  }, []);

  if (error) return <ErrorBanner message={error} />;
  if (!exams) return <LoadingState label="Loading Exam Library..." />;

  return (
    <div>
      <PageHeader
        title="Exam Library"
        description="Structured syllabus trees backed by real relational tables: Exams → Subjects → Topics → Concepts → Questions."
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {exams.map((ex) => (
          <Card key={ex.id} className="flex flex-col p-6">
            <div className="flex items-start justify-between gap-3">
              <Badge tone="indigo">{ex.category}</Badge>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                +{ex.default_positive_marks} / -{ex.default_negative_marks}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-slate-900">{ex.name}</h2>
            <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600">{ex.description}</p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-slate-400" />
                {ex.subject_count} subjects · {ex.concept_count} concepts
              </div>
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                {ex.question_count} questions
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {ex.duration_minutes} min · {ex.total_marks} marks
              </div>
              <div className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-slate-400" />
                {ex.attempted_count} solved ({formatPercent(ex.avg_mastery)})
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
              <Link
                href={`/exams/${ex.slug}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                Explore syllabus
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={`/pyq?examId=${ex.id}`}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Questions
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
