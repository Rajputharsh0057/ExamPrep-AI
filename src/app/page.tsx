import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowRight, BarChart3, Bot, Brain, ClipboardCheck, Dna, Network, Repeat, ShieldCheck, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  const db = getDb();
  const stats = {
    exams: (db.prepare("SELECT COUNT(*) AS c FROM exams").get() as { c: number }).c,
    concepts: (db.prepare("SELECT COUNT(*) AS c FROM concepts").get() as { c: number }).c,
    edges: (db.prepare("SELECT COUNT(*) AS c FROM concept_edges").get() as { c: number }).c,
    questions: (db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number }).c,
  };

  const features = [
    { icon: Sparkles, title: "FTS5 Question Bank", desc: "Real SQLite full-text search, multi-facet filtering, clear Sample vs Official PYQ labels, bookmarking, and PDF viewer." },
    { icon: ClipboardCheck, title: "CBT Mock Test Engine", desc: "Server-synced timer, question palette, auto-save, negative marking, tab-switch log, and live DB percentiles." },
    { icon: Dna, title: "Exam DNA Analytics", desc: "Year × topic frequency heatmap, recurring patterns, and ROI priority blueprint computed purely in SQL." },
    { icon: Network, title: "Concept Dependency Map", desc: "Interactive DAG using Kahn's topological sort and DFS cycle detection to diagnose weak prerequisite roots." },
    { icon: Activity, title: "IRT Adaptive Engine", desc: "1PL Rasch ability θ estimation and Fisher information item selection with prerequisite readiness gating." },
    { icon: Repeat, title: "SM-2 Smart Revision", desc: "Real spaced repetition scheduling, forgetting-curve retention estimates, and structured mistake notebook." },
    { icon: Bot, title: "Gemini AI Tutor (RAG)", desc: "Real @google/genai integration grounded in your weak concepts & active question. Transparent 503 if unconfigured." },
    { icon: BarChart3, title: "Live SQL Analytics", desc: "Accuracy trends, mock score progression, 56-day consistency heatmap, and coverage-aware score forecast." },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Brain className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">ExamPrep AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-700 hover:text-slate-900">
              Sign in
            </Link>
            <Link href="/register" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Real backend · ACID SQLite/Postgres · scrypt auth · Zero mock analytics
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Master competitive exams with a real adaptive engineering stack.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            ExamPrep AI combines a searchable question bank (sample questions clearly labeled), server-authoritative CBT mock tests, Exam DNA trend heatmaps, a prerequisite Concept DAG, 1PL Rasch adaptive practice, SM-2 spaced revision, and a live Gemini AI Tutor.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Sign in
            </Link>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Exams seeded", value: stats.exams },
              { label: "Syllabus concepts", value: stats.concepts },
              { label: "Dependency edges", value: stats.edges },
              { label: "Verified questions", value: stats.questions },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Every module runs end-to-end on real data</h2>
        <p className="mt-2 text-sm text-slate-600">No placeholder dashboards. Every chart, score, prerequisite edge, and revision card persists in SQLite (and ships with a PostgreSQL production schema).</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
