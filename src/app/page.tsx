import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  ClipboardCheck,
  Dna,
  LogIn,
  Network,
  Repeat,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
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
    verified: (db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'verified_official'").get() as { c: number }).c,
    sample: (db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'sample_unverified'").get() as { c: number }).c,
  };

  const examCards = db
    .prepare(
      `SELECT e.id, e.slug, e.name, e.short_name, e.category,
              COUNT(q.id) AS total,
              SUM(CASE WHEN q.verification_status = 'verified_official' THEN 1 ELSE 0 END) AS verified,
              SUM(CASE WHEN q.verification_status = 'sample_unverified' THEN 1 ELSE 0 END) AS sample
       FROM exams e
       LEFT JOIN questions q ON q.exam_id = e.id
       GROUP BY e.id
       ORDER BY total DESC, e.id ASC`
    )
    .all() as Array<{
      id: number;
      slug: string;
      name: string;
      short_name: string;
      category: string;
      total: number;
      verified: number;
      sample: number;
    }>;

  const features = [
    { icon: Sparkles, title: "FTS5 Question Bank", desc: "Real SQLite full-text search, multi-facet filtering, sorting, URL-synced filters, clear Verified PYQ vs Sample labels, and PDF viewer." },
    { icon: ClipboardCheck, title: "CBT Mock Test Engine", desc: "Server-synced timer, question palette, auto-save, MCQ/MSQ/NAT scoring, negative marking, and live DB percentiles." },
    { icon: Dna, title: "Exam DNA Analytics", desc: "Year × topic frequency heatmap, recurring patterns, and ROI priority blueprint computed purely in SQL." },
    { icon: Network, title: "Concept Dependency Map", desc: "Interactive DAG using Kahn's topological sort and DFS cycle detection to diagnose weak prerequisite roots." },
    { icon: Activity, title: "IRT Adaptive Engine", desc: "1PL Rasch ability θ estimation and Fisher information item selection with prerequisite readiness gating." },
    { icon: Repeat, title: "SM-2 Smart Revision", desc: "Real spaced repetition scheduling, forgetting-curve retention estimates, and structured mistake notebook." },
    { icon: Bot, title: "Gemini AI Tutor (RAG)", desc: "Real @google/genai integration grounded in your weak concepts & active question. Transparent 503 if unconfigured." },
    { icon: BarChart3, title: "Live SQL Analytics", desc: "Accuracy trends, mock score progression, 56-day consistency heatmap, and coverage-aware score forecast." },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Brain className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">ExamPrep AI</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex" aria-label="Primary">
            <a href="#exams" className="hover:text-slate-900">Exams</a>
            <a href="#features" className="hover:text-slate-900">Features</a>
            <a href="#authenticity" className="hover:text-slate-900">Data Integrity</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              <LogIn className="h-4 w-4" />
              Login
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <UserPlus className="h-4 w-4" />
              Register
            </Link>
          </div>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Real backend · SQLite (WAL + FTS5) · scrypt auth · Zero mock analytics
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Master competitive exams with a real adaptive engineering stack.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            ExamPrep AI combines a searchable question bank ({stats.verified} verified official PYQs + {stats.sample} clearly labeled sample questions), server-authoritative CBT mock tests, Exam DNA heatmaps, a Concept DAG, 1PL Rasch adaptive practice, SM-2 spaced revision, and a live Gemini AI Tutor.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Register free account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              <LogIn className="h-4 w-4" />
              Login to Dashboard
            </Link>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "Total questions", value: stats.questions },
              { label: "Verified official PYQs", value: stats.verified },
              { label: "Sample practice", value: stats.sample },
              { label: "Exams supported", value: stats.exams },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-4">
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{s.label}</dt>
                <dd className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="exams" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Supported Exams &amp; Live Question Counts</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Counts queried live from SQLite. Official PYQs and Sample Practice questions are strictly separated.
            </p>
          </div>
          <Link href="/register" className="text-sm font-semibold text-indigo-600 hover:underline">
            Register to start practicing →
          </Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {examCards.map((ex) => (
            <div key={ex.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    <BookOpen className="h-3.5 w-3.5" />
                    {ex.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800 tabular-nums">
                    {ex.total} Qs
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900">{ex.short_name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{ex.name}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 tabular-nums">
                  {ex.verified} Verified PYQ
                </span>
                <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-700 tabular-nums">
                  {ex.sample} Sample
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Every module runs end-to-end on real data</h2>
          <p className="mt-2 text-sm text-slate-600">
            No placeholder dashboards. Every chart, score, prerequisite edge, and revision card persists in SQLite ({stats.concepts} concepts, {stats.edges} dependency edges).
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="authenticity" className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Strict Question Authenticity Policy
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
              Only questions verified line-by-line against official IIT GATE, UPSC NDA, and NTA JEE Main question papers and official final answer keys are labeled{" "}
              <strong>Verified Official PYQ</strong> (currently {stats.verified} verified questions across GATE CSE 2021–2025, NDA &amp; NA (I) 2026, and JEE Main 2026 Session 2). All starter and expanded practice questions ({stats.sample}) are honestly labeled{" "}
              <strong>Sample Question</strong> so students are never misled by fabricated PYQs.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-indigo-600" />
            <span className="font-semibold text-slate-800">ExamPrep AI</span>
            <span>· Next.js, TypeScript, SQLite (WAL + FTS5), Gemini API</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/login" className="hover:text-slate-900">Login</Link>
            <Link href="/register" className="hover:text-slate-900">Register</Link>
            <a href="https://github.com/Rajputharsh0057/ExamPrep-AI" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">
              GitHub
            </a>
            <a href="https://examprep-ai-7pgh.onrender.com" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">
              Live Demo
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
