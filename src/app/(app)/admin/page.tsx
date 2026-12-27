"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileUp, LayoutDashboard, ShieldAlert, Trash2, Users } from "lucide-react";
import { Badge, Button, Card, ErrorBanner, Input, PageHeader, Select, StatCard } from "@/components/ui";
import { cn, formatDateShort } from "@/lib/format";

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
  target_exam: string | null;
  attempts_count: number;
  tests_count: number;
  created_at: string;
}

interface OverviewData {
  counts: {
    users: number;
    admins: number;
    students: number;
    exams: number;
    subjects: number;
    topics: number;
    concepts: number;
    edges: number;
    questions: number;
    sampleQuestions: number;
    officialPyqs: number;
    papers: number;
    attempts: number;
    submittedTests: number;
  };
  aiTutor: { configured: boolean; model: string };
}

interface PaperRow {
  id: number;
  exam_name: string;
  title: string;
  year: number | null;
  source_type: string;
  size_bytes: number;
}

export default function AdminPage() {
  const [role, setRole] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "questions" | "exams" | "edges" | "users">("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [exams, setExams] = useState<Array<{ id: number; name: string; short_name: string; question_count?: number }>>([]);
  const [concepts, setConcepts] = useState<Array<{ id: number; name: string; exam_name: string; subject_name: string }>>([]);
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);

  const [prereqId, setPrereqId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [rationale, setRationale] = useState("");
  const [importJson, setImportJson] = useState("");

  // New exam form
  const [exSlug, setExSlug] = useState("");
  const [exName, setExName] = useState("");
  const [exShort, setExShort] = useState("");
  const [exCat, setExCat] = useState("Government");

  // PDF upload form
  const [pdfExamId, setPdfExamId] = useState("");
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfYear, setPdfYear] = useState("2025");
  const [pdfSource, setPdfSource] = useState("official_pyq");
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const [ovRes, ex, co, pa] = await Promise.all([
      fetch("/api/admin/overview").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/exams").then((r) => r.json()),
      fetch("/api/concepts").then((r) => r.json()),
      fetch("/api/papers").then((r) => r.json()),
    ]);
    if (ovRes) setOverview(ovRes);
    const exList = ex.exams ?? [];
    setExams(exList);
    if (exList[0]) setPdfExamId((p) => p || String(exList[0].id));
    const cList = co.concepts ?? [];
    setConcepts(cList);
    if (cList[0]) setPrereqId((p) => p || String(cList[0].id));
    if (cList[1]) setTargetId((p) => p || String(cList[1].id));
    setPapers(pa.papers ?? []);

    const ur = await fetch("/api/admin/users");
    if (ur.ok) {
      const ud = await ur.json();
      setUsers(ud.users ?? []);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        const r = d.user?.role ?? "student";
        setRole(r);
        if (r === "admin") void loadAdminData();
      });
  }, [loadAdminData]);

  async function addEdge(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/concepts/edges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prerequisiteId: Number(prereqId), conceptId: Number(targetId), weight: 0.85, rationale }),
    });
    const d = await res.json();
    if (!res.ok) setErr(d.error || "Failed to add edge");
    else {
      setMsg(`Added dependency edge #${d.id} (cycle check passed).`);
      await loadAdminData();
    }
  }

  async function bulkImport(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    try {
      const parsed = JSON.parse(importJson);
      const payload = Array.isArray(parsed) ? { questions: parsed } : parsed;
      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) setErr(d.error || "Import failed");
      else {
        setMsg(`Imported ${d.inserted} new questions (skipped ${d.skipped} duplicates).`);
        await loadAdminData();
      }
    } catch {
      setErr("Invalid JSON payload.");
    }
  }

  async function createExam(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: exSlug, name: exName, shortName: exShort, category: exCat }),
    });
    const d = await res.json();
    if (!res.ok) setErr(d.error || "Failed to create exam");
    else {
      setMsg(`Created exam "${d.exam.name}".`);
      setExSlug(""); setExName(""); setExShort("");
      await loadAdminData();
    }
  }

  async function uploadPdf(e: React.FormEvent) {
    e.preventDefault();
    if (!pdfFile) { setErr("Choose a PDF file first."); return; }
    setMsg(null);
    setErr(null);
    const fd = new FormData();
    fd.append("examId", pdfExamId);
    fd.append("title", pdfTitle);
    fd.append("year", pdfYear);
    fd.append("sourceType", pdfSource);
    fd.append("file", pdfFile);

    const res = await fetch("/api/papers", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) setErr(d.error || "PDF upload failed");
    else {
      setMsg(`Uploaded PDF "${d.paper.title}". It is now viewable inline on the exam page.`);
      setPdfTitle(""); setPdfFile(null);
      await loadAdminData();
    }
  }

  async function deletePaper(id: number) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/papers/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json();
      setErr(d.error || "Failed to delete PDF");
    } else {
      setMsg("Deleted PDF paper.");
      await loadAdminData();
    }
  }

  async function toggleRole(u: UserRow) {
    setErr(null);
    setMsg(null);
    const nextRole = u.role === "admin" ? "student" : "admin";
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const d = await res.json();
    if (!res.ok) setErr(d.error || "Failed to update role");
    else {
      setMsg(`Updated ${u.email} to role="${nextRole}".`);
      await loadAdminData();
    }
  }

  if (role === null) return null;
  if (role !== "admin") {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Admin Role Required</h1>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
          Promote an account via terminal: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">node scripts/promote-admin.mjs your@email.com</code>
        </p>
      </Card>
    );
  }

  return (
    <div>
      <PageHeader
        title="Admin Studio"
        description="Overview, exams, official PDF papers, questions (with sample/official labeling), DAG dependencies, and user roles."
        actions={
          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-1">
            {([
              ["overview", "Overview"],
              ["questions", "Questions"],
              ["exams", "Exams & PDFs"],
              ["edges", "Content DAG"],
              ["users", "Users"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", tab === key ? "bg-indigo-600 text-white" : "text-slate-600")}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {err && <div className="mb-4"><ErrorBanner message={err} /></div>}
      {msg && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {msg}
        </div>
      )}

      {tab === "overview" && overview && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Registered Users" value={overview.counts.users} sub={`${overview.counts.admins} admin · ${overview.counts.students} student`} icon={<Users className="h-5 w-5" />} tone="indigo" />
            <StatCard label="Exams & Syllabus" value={overview.counts.exams} sub={`${overview.counts.subjects} subjects · ${overview.counts.concepts} concepts`} icon={<LayoutDashboard className="h-5 w-5" />} tone="emerald" />
            <StatCard label="Question Bank" value={overview.counts.questions} sub={`${overview.counts.sampleQuestions} sample · ${overview.counts.officialPyqs} official PYQ`} tone="amber" />
            <StatCard label="Platform Activity" value={overview.counts.attempts} sub={`${overview.counts.submittedTests} mock tests · ${overview.counts.papers} PDFs`} tone="slate" />
          </div>
          <Card className="p-5 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">AI Tutor Configuration</p>
            <p className="mt-1">
              Status: <Badge tone={overview.aiTutor.configured ? "emerald" : "amber"}>{overview.aiTutor.configured ? "Configured" : "Missing GEMINI_API_KEY"}</Badge>{" "}
              · Model: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">{overview.aiTutor.model}</code>
            </p>
          </Card>
        </div>
      )}

      {tab === "questions" && (
        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900">Bulk Import Questions (JSON)</h2>
          <p className="mt-1 text-xs text-slate-500">
            Use <code className="font-mono">sourceType: &quot;pyq&quot;</code> <strong>only</strong> for verified official past papers.
            The server validates every field with Zod and skips duplicates via <code className="font-mono">externalKey</code>.
          </p>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <p className="font-semibold text-slate-900">Required JSON Fields</p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              <li><code className="font-mono font-semibold">examId, subjectId, topicId, conceptId</code> — valid DB IDs</li>
              <li><code className="font-mono font-semibold">sourceType</code> — <code className="font-mono">&quot;pyq&quot;</code> | <code className="font-mono">&quot;sample&quot;</code> | <code className="font-mono">&quot;practice&quot;</code></li>
              <li><code className="font-mono font-semibold">sourceUrl</code> — <strong>required</strong> <code className="font-mono">https://</code> URL when <code className="font-mono">sourceType=&quot;pyq&quot;</code></li>
              <li><code className="font-mono font-semibold">year</code> — <strong>required</strong> (1990–2030) when <code className="font-mono">sourceType=&quot;pyq&quot;</code></li>
              <li><code className="font-mono font-semibold">questionType</code> — <code className="font-mono">&quot;mcq&quot;</code> | <code className="font-mono">&quot;msq&quot;</code> | <code className="font-mono">&quot;numerical&quot;</code></li>
              <li><code className="font-mono font-semibold">correctAnswer</code> — <code className="font-mono">0–3</code> (MCQ), <code className="font-mono">[0, 2]</code> (MSQ), or number/text (Numerical)</li>
              <li><code className="font-mono font-semibold">options</code> — array of choices (MCQ/MSQ) or <code className="font-mono">[]</code> (Numerical)</li>
              <li><code className="font-mono font-semibold">stem, explanation, marks, negativeMarks, difficulty</code></li>
            </ul>
            <p className="mt-2 text-[11px] text-slate-500">
              Recommended: <code className="font-mono">externalKey</code> (dedup), <code className="font-mono">shift</code>, <code className="font-mono">sourceNote</code>, <code className="font-mono">patternTag</code>, <code className="font-mono">tags</code>.
              See <code className="font-mono">PYQ_IMPORT_GUIDE.md</code> for exact GATE CSE &amp; JEE Main IDs.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setImportJson(
                    JSON.stringify(
                      [
                        {
                          examId: 2,
                          subjectId: 6,
                          topicId: 10,
                          conceptId: 27,
                          sourceType: "pyq",
                          sourceNote: "REPLACE_WITH_OFFICIAL_CITATION",
                          sourceUrl: "https://gate2026.iitg.ac.in/download.html",
                          year: 2026,
                          shift: "CS-1 (Forenoon)",
                          questionType: "mcq",
                          difficulty: "medium",
                          marks: 2,
                          negativeMarks: 0.67,
                          stem: "REPLACE_WITH_EXACT_OFFICIAL_MCQ_TEXT",
                          options: ["Option A", "Option B", "Option C", "Option D"],
                          correctAnswer: 0,
                          explanation: "REPLACE_WITH_OFFICIAL_KEY_REFERENCE",
                          externalKey: "gate-cs-2026-cs1-q01",
                        },
                      ],
                      null,
                      2
                    )
                  )
                }
              >
                Load MCQ Template
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setImportJson(
                    JSON.stringify(
                      [
                        {
                          examId: 2,
                          subjectId: 5,
                          topicId: 9,
                          conceptId: 23,
                          sourceType: "pyq",
                          sourceNote: "REPLACE_WITH_OFFICIAL_CITATION",
                          sourceUrl: "https://gate2026.iitg.ac.in/download.html",
                          year: 2026,
                          shift: "CS-1 (Forenoon)",
                          questionType: "msq",
                          difficulty: "medium",
                          marks: 2,
                          negativeMarks: 0,
                          stem: "REPLACE_WITH_EXACT_OFFICIAL_MSQ_TEXT",
                          options: ["Option A", "Option B", "Option C", "Option D"],
                          correctAnswer: [0, 2],
                          explanation: "REPLACE_WITH_OFFICIAL_KEY_REFERENCE",
                          externalKey: "gate-cs-2026-cs1-msq01",
                        },
                      ],
                      null,
                      2
                    )
                  )
                }
              >
                Load MSQ Template
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setImportJson(
                    JSON.stringify(
                      [
                        {
                          examId: 2,
                          subjectId: 4,
                          topicId: 8,
                          conceptId: 18,
                          sourceType: "pyq",
                          sourceNote: "REPLACE_WITH_OFFICIAL_CITATION",
                          sourceUrl: "https://gate2026.iitg.ac.in/download.html",
                          year: 2026,
                          shift: "CS-2 (Afternoon)",
                          questionType: "numerical",
                          difficulty: "medium",
                          marks: 1,
                          negativeMarks: 0,
                          stem: "REPLACE_WITH_EXACT_OFFICIAL_NUMERICAL_TEXT",
                          options: [],
                          correctAnswer: 0,
                          explanation: "REPLACE_WITH_OFFICIAL_KEY_REFERENCE",
                          externalKey: "gate-cs-2026-cs2-nat01",
                        },
                      ],
                      null,
                      2
                    )
                  )
                }
              >
                Load Numerical Template
              </Button>
            </div>
          </div>

          <form onSubmit={bulkImport} className="mt-4 space-y-3">
            <textarea
              rows={12}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder={`Paste a JSON array [...] or { "questions": [...] } — click a template button above to preview all required fields.`}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900"
            />
            <Button type="submit">Run Transactional Bulk Import</Button>
          </form>
        </Card>
      )}

      {tab === "exams" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="text-base font-bold text-slate-900">Create New Exam</h2>
              <form onSubmit={createExam} className="mt-4 space-y-3">
                <Input placeholder="Slug (e.g. cat-mba)" value={exSlug} onChange={(e) => setExSlug(e.target.value)} required />
                <Input placeholder="Full Name (e.g. CAT MBA Entrance)" value={exName} onChange={(e) => setExName(e.target.value)} required />
                <Input placeholder="Short Name (e.g. CAT)" value={exShort} onChange={(e) => setExShort(e.target.value)} required />
                <Input placeholder="Category (e.g. Management)" value={exCat} onChange={(e) => setExCat(e.target.value)} required />
                <Button type="submit">Create Exam</Button>
              </form>
            </Card>

            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <FileUp className="h-4 w-4 text-indigo-600" />
                Upload Official PYQ PDF
              </h2>
              <p className="mt-1 text-xs text-slate-500">Validates %PDF- header (max 15 MB) and serves inline inside the exam PDF viewer.</p>
              <form onSubmit={uploadPdf} className="mt-4 space-y-3">
                <Select value={pdfExamId} onChange={(e) => setPdfExamId(e.target.value)}>
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.name}</option>
                  ))}
                </Select>
                <Input placeholder="Paper Title (e.g. NDA I 2024 Maths Official Paper)" value={pdfTitle} onChange={(e) => setPdfTitle(e.target.value)} required />
                <div className="grid grid-cols-2 gap-3">
                  <Input type="number" min={1990} max={2030} value={pdfYear} onChange={(e) => setPdfYear(e.target.value)} placeholder="Year" />
                  <Select value={pdfSource} onChange={(e) => setPdfSource(e.target.value)}>
                    <option value="official_pyq">Official PYQ</option>
                    <option value="sample_guide">Sample Guide</option>
                  </Select>
                </div>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <Button type="submit">Upload PDF Paper</Button>
              </form>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="mb-3 text-base font-bold text-slate-900">Uploaded PDF Papers ({papers.length})</h2>
            {papers.length === 0 ? (
              <p className="text-xs text-slate-500">No PDF papers uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {papers.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{p.title}</p>
                      <p className="text-slate-500">{p.exam_name} · {p.year ?? "—"} · {p.source_type === "official_pyq" ? "Official PYQ" : "Sample Guide"}</p>
                    </div>
                    <button onClick={() => deletePaper(p.id)} className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete PDF">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "edges" && (
        <Card className="max-w-xl p-6">
          <h2 className="text-base font-bold text-slate-900">Add Concept Dependency Edge</h2>
          <p className="mt-1 text-xs text-slate-500">Cycles are automatically rejected with HTTP 409 via DFS reachability check.</p>
          <form onSubmit={addEdge} className="mt-4 space-y-3">
            <Select value={prereqId} onChange={(e) => setPrereqId(e.target.value)}>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.exam_name} · {c.subject_name} · {c.name}</option>
              ))}
            </Select>
            <Select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              {concepts.map((c) => (
                <option key={c.id} value={c.id}>{c.exam_name} · {c.subject_name} · {c.name}</option>
              ))}
            </Select>
            <Input value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Why is this prerequisite needed?" />
            <Button type="submit">Add Dependency Edge</Button>
          </form>
        </Card>
      )}

      {tab === "users" && (
        <Card className="p-6">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
            <Users className="h-4 w-4 text-indigo-600" />
            Registered Users ({users.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Exam</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Activity</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{u.name}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">{u.email}</td>
                    <td className="py-2.5 pr-3 text-xs">{u.target_exam ?? "—"}</td>
                    <td className="py-2.5 pr-3"><Badge tone={u.role === "admin" ? "indigo" : "slate"}>{u.role}</Badge></td>
                    <td className="py-2.5 pr-3 text-xs text-slate-500 tabular-nums">{u.attempts_count} Qs · {u.tests_count} mocks · {formatDateShort(u.created_at)}</td>
                    <td className="py-2.5">
                      <Button variant="secondary" size="sm" onClick={() => toggleRole(u)}>
                        {u.role === "admin" ? "Set Student" : "Make Admin"}
                      </Button>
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
