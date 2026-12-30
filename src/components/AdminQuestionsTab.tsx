"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { Badge, Button, Card, DifficultyBadge, ErrorBanner, Input, Select } from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { SAMPLE_CSV_TEMPLATE } from "@/lib/csv";

interface ExamOpt { id: number; slug: string; name: string; short_name: string; }
interface ConceptOpt { id: number; name: string; topic_id?: number; topic_name?: string; subject_id?: number; subject_name?: string; exam_id?: number; exam_name?: string; }
interface TopicTree { id: number; name: string; concepts: Array<{ id: number; name: string }>; }
interface SubjectTree { id: number; name: string; topics: TopicTree[]; }

interface AuditData {
  perExam: Array<{ id: number; short_name: string; name: string; total: number; verified_official: number; sample_unverified: number; ai_practice: number }>;
  duplicateStems: Array<{ norm_stem: string; count: number; ids: string }>;
  incompleteExplanations: Array<{ id: number; exam_name: string; preview: string; exp_len: number }>;
  missingPyqSource: Array<{ id: number; exam_name: string; year: number | null; preview: string }>;
}

interface AdminQRow {
  id: number;
  exam_id: number;
  subject_id: number;
  topic_id: number;
  concept_id: number;
  exam_name: string;
  subject_name: string;
  topic_name: string;
  question_type: "mcq" | "msq" | "numerical";
  difficulty: "easy" | "medium" | "hard";
  source_type: "pyq" | "sample" | "practice";
  verification_status: string;
  year: number | null;
  stem: string;
}

interface FormState {
  id: number | null;
  examId: string;
  subjectId: string;
  topicId: string;
  conceptId: string;
  sourceType: "sample" | "pyq" | "practice";
  sourceNote: string;
  sourceUrl: string;
  year: string;
  shift: string;
  questionType: "mcq" | "msq" | "numerical";
  difficulty: "easy" | "medium" | "hard";
  marks: string;
  negativeMarks: string;
  stem: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanation: string;
  patternTag: string;
  tags: string;
  externalKey: string;
}

const EMPTY_FORM: FormState = {
  id: null,
  examId: "",
  subjectId: "",
  topicId: "",
  conceptId: "",
  sourceType: "sample",
  sourceNote: "ExamPrep AI sample practice question — NOT an official past exam paper.",
  sourceUrl: "",
  year: "",
  shift: "Sample Practice",
  questionType: "mcq",
  difficulty: "medium",
  marks: "2",
  negativeMarks: "0.5",
  stem: "",
  options: ["", "", "", ""],
  correctAnswer: "0",
  explanation: "",
  patternTag: "Conceptual",
  tags: "sample",
  externalKey: "",
};

export function AdminQuestionsTab({
  exams,
  onChanged,
}: {
  exams: ExamOpt[];
  concepts?: ConceptOpt[];
  onChanged: () => Promise<void>;
}) {
  const [audit, setAudit] = useState<AuditData | null>(null);
  const [rows, setRows] = useState<AdminQRow[]>([]);
  const [total, setTotal] = useState(0);
  const [searchQ, setSearchQ] = useState("");
  const [filterExam, setFilterExam] = useState("");
  const [page, setPage] = useState(1);

  const [importMode, setImportMode] = useState<"json" | "csv">("json");
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [tree, setTree] = useState<SubjectTree[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminQRow | null>(null);

  const loadAuditAndList = useCallback(async () => {
    const [auditRes, qRes] = await Promise.all([
      fetch("/api/admin/questions/audit").then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/questions?pageSize=10&page=${page}${searchQ.trim() ? `&q=${encodeURIComponent(searchQ.trim())}` : ""}${filterExam ? `&examId=${filterExam}` : ""}`).then((r) => r.json()),
    ]);
    if (auditRes) setAudit(auditRes);
    setRows(qRes.questions ?? []);
    setTotal(qRes.total ?? 0);
  }, [page, searchQ, filterExam]);

  useEffect(() => {
    const t = setTimeout(loadAuditAndList, 150);
    return () => clearTimeout(t);
  }, [loadAuditAndList]);

  useEffect(() => {
    if (!modalOpen || !form.examId) {
      setTree([]);
      return;
    }
    const ex = exams.find((e) => String(e.id) === String(form.examId));
    if (!ex?.slug) return;
    fetch(`/api/exams/${ex.slug}`)
      .then((r) => r.json())
      .then((d) => setTree(d.subjects ?? []))
      .catch(() => setTree([]));
  }, [modalOpen, form.examId, exams]);

  const activeSubj = tree.find((s) => String(s.id) === form.subjectId);
  const activeTopic = activeSubj?.topics.find((t) => String(t.id) === form.topicId);

  function openCreate() {
    setErr(null);
    setMsg(null);
    setForm({ ...EMPTY_FORM, examId: exams[0] ? String(exams[0].id) : "" });
    setModalOpen(true);
  }

  async function openEdit(row: AdminQRow) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/admin/questions/${row.id}`);
    const d = await res.json();
    if (!res.ok || !d.question) {
      setErr(d.error || "Failed to load question details");
      return;
    }
    const q = d.question;
    const opts = Array.isArray(q.options) ? q.options : [];
    setForm({
      id: q.id,
      examId: String(q.exam_id),
      subjectId: String(q.subject_id),
      topicId: String(q.topic_id),
      conceptId: String(q.concept_id),
      sourceType: q.source_type,
      sourceNote: q.source_note || "",
      sourceUrl: q.source_url || "",
      year: q.year ? String(q.year) : "",
      shift: q.shift || "",
      questionType: q.question_type,
      difficulty: q.difficulty,
      marks: String(q.marks),
      negativeMarks: String(q.negative_marks),
      stem: q.stem,
      options: [opts[0] || "", opts[1] || "", opts[2] || "", opts[3] || ""],
      correctAnswer: Array.isArray(q.correctAnswer) ? q.correctAnswer.join(",") : String(q.correctAnswer ?? ""),
      explanation: q.explanation,
      patternTag: q.pattern_tag || "Conceptual",
      tags: Array.isArray(q.tags) ? q.tags.join(", ") : "",
      externalKey: q.external_key || "",
    });
    setModalOpen(true);
  }

  async function saveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const options = form.questionType === "numerical" ? [] : form.options.map((o) => o.trim()).filter(Boolean);
      const correctAnswer =
        form.questionType === "msq"
          ? form.correctAnswer.split(/[,;\s]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 0)
          : form.questionType === "mcq"
            ? Number(form.correctAnswer)
            : Number.isFinite(Number(form.correctAnswer))
              ? Number(form.correctAnswer)
              : form.correctAnswer.trim();

      const payload = {
        examId: Number(form.examId),
        subjectId: Number(form.subjectId),
        topicId: Number(form.topicId),
        conceptId: Number(form.conceptId),
        sourceType: form.sourceType,
        sourceNote: form.sourceNote.trim(),
        sourceUrl: form.sourceUrl.trim(),
        year: form.year ? Number(form.year) : null,
        shift: form.shift.trim(),
        questionType: form.questionType,
        difficulty: form.difficulty,
        marks: Number(form.marks),
        negativeMarks: Number(form.negativeMarks),
        stem: form.stem.trim(),
        options,
        correctAnswer,
        explanation: form.explanation.trim(),
        patternTag: form.patternTag.trim() || "Conceptual",
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        externalKey: form.externalKey.trim() || undefined,
      };

      const url = form.id ? `/api/admin/questions/${form.id}` : "/api/admin/questions";
      const method = form.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save question");
      setMsg(form.id ? `Updated question #${form.id}.` : `Created question #${d.id}.`);
      setModalOpen(false);
      await Promise.all([loadAuditAndList(), onChanged()]);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed to save question");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/admin/questions/${deleteTarget.id}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) setErr(d.error || "Delete failed");
    else {
      setMsg(`Deleted question #${deleteTarget.id}.`);
      setDeleteTarget(null);
      await Promise.all([loadAuditAndList(), onChanged()]);
    }
  }

  async function runBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setErr(null);
    setMsg(null);
    try {
      const payload =
        importMode === "csv"
          ? { format: "csv", csv: importText }
          : (() => {
              const p = JSON.parse(importText);
              return Array.isArray(p) ? { questions: p } : p;
            })();

      const res = await fetch("/api/admin/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Import failed");
      setMsg(`Imported ${d.inserted} new question(s) (skipped ${d.skipped} duplicate(s)).`);
      await Promise.all([loadAuditAndList(), onChanged()]);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Invalid import payload.");
    } finally {
      setImporting(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".csv")) setImportMode("csv");
    else setImportMode("json");
    const reader = new FileReader();
    reader.onload = () => setImportText(String(reader.result || ""));
    reader.readAsText(file);
  }

  function downloadCsvTemplate() {
    const blob = new Blob([SAMPLE_CSV_TEMPLATE], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "examprep-questions-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {err && <ErrorBanner message={err} />}
      {msg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msg}
        </div>
      )}

      {/* Data Quality Audit Summary */}
      {audit && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Data Quality Audit &amp; Per-Exam Breakdown</h2>
              <p className="text-xs text-slate-500">Live SQL audit of duplicates, incomplete explanations, and PYQ source URLs.</p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge tone={audit.duplicateStems.length > 0 ? "amber" : "emerald"}>
                Duplicates: {audit.duplicateStems.length}
              </Badge>
              <Badge tone={audit.incompleteExplanations.length > 0 ? "amber" : "emerald"}>
                Short/Missing Explanations: {audit.incompleteExplanations.length}
              </Badge>
              <Badge tone={audit.missingPyqSource.length > 0 ? "rose" : "emerald"}>
                PYQs Missing Source URL: {audit.missingPyqSource.length}
              </Badge>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Exam</th>
                  <th className="py-2 pr-3 text-right font-semibold">Total</th>
                  <th className="py-2 pr-3 text-right font-semibold">Verified Official PYQ</th>
                  <th className="py-2 pr-3 text-right font-semibold">Sample Practice</th>
                  <th className="py-2 text-right font-semibold">AI Practice</th>
                </tr>
              </thead>
              <tbody>
                {audit.perExam.map((ex) => (
                  <tr key={ex.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2 pr-3 font-medium text-slate-900">{ex.short_name}</td>
                    <td className="py-2 pr-3 text-right font-bold tabular-nums">{ex.total}</td>
                    <td className="py-2 pr-3 text-right text-emerald-700 tabular-nums">{ex.verified_official}</td>
                    <td className="py-2 pr-3 text-right text-amber-700 tabular-nums">{ex.sample_unverified}</td>
                    <td className="py-2 text-right text-sky-700 tabular-nums">{ex.ai_practice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Manage Existing Questions */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Manage Questions ({total})</h2>
            <p className="text-xs text-slate-500">Add, edit, or safely delete questions with confirmation. Edits automatically update FTS5 search.</p>
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Question
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-52">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search stem, topic, or exam..."
              value={searchQ}
              onChange={(e) => { setSearchQ(e.target.value); setPage(1); }}
            />
          </div>
          <Select className="w-44" value={filterExam} onChange={(e) => { setFilterExam(e.target.value); setPage(1); }}>
            <option value="">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.short_name}</option>
            ))}
          </Select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-2 font-semibold">ID</th>
                <th className="py-2 pr-3 font-semibold">Question</th>
                <th className="py-2 pr-2 font-semibold">Exam / Type</th>
                <th className="py-2 pr-2 font-semibold">Status</th>
                <th className="py-2 pr-2 font-semibold">Diff</th>
                <th className="py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5 pr-2 font-mono text-slate-500">#{r.id}</td>
                  <td className="max-w-xs truncate py-2.5 pr-3 font-medium text-slate-900" title={r.stem}>
                    {r.stem}
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className="font-medium text-slate-700">{r.exam_name}</span> · <span className="uppercase text-slate-500">{r.question_type}</span>
                  </td>
                  <td className="py-2.5 pr-2">
                    <SourceBadge sourceType={r.source_type} verificationStatus={r.verification_status} />
                  </td>
                  <td className="py-2.5 pr-2">
                    <DifficultyBadge difficulty={r.difficulty} />
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="mr-1 rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                      aria-label={`Edit question ${r.id}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:border-rose-300 hover:text-rose-600"
                      aria-label={`Delete question ${r.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Page {page} · {total} total</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="sm" variant="secondary" disabled={page * 10 >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </Card>

      {/* Bulk JSON / CSV Import */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Bulk Import (JSON or CSV)</h2>
            <p className="text-xs text-slate-500">Validates every row with Zod and skips duplicate <code className="font-mono">externalKey</code> values automatically.</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button type="button" onClick={() => setImportMode("json")} className={`rounded-md px-3 py-1 font-semibold ${importMode === "json" ? "bg-indigo-600 text-white" : "text-slate-600"}`}>JSON</button>
              <button type="button" onClick={() => setImportMode("csv")} className={`rounded-md px-3 py-1 font-semibold ${importMode === "csv" ? "bg-indigo-600 text-white" : "text-slate-600"}`}>CSV</button>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={downloadCsvTemplate}>
              <Download className="h-3.5 w-3.5" /> CSV Template
            </Button>
          </div>
        </div>

        <form onSubmit={runBulkImport} className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" /> Load .json / .csv file
              <input type="file" accept=".json,.csv,text/csv,application/json" onChange={handleFileUpload} className="sr-only" />
            </label>
            <span>
              {importMode === "csv"
                ? "Pipe-separate MCQ/MSQ options (A|B|C|D) and comma-separate MSQ answers (0,2)."
                : "Paste a JSON array of questions or { \"questions\": [...] }."}
            </span>
          </div>

          <textarea
            className="h-44 w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            placeholder={importMode === "csv" ? SAMPLE_CSV_TEMPLATE : '[{ "examId": 1, "subjectId": 1, ... }]'}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            required
          />
          <Button type="submit" disabled={importing || !importText.trim()}>
            {importing ? "Importing..." : `Import ${importMode.toUpperCase()}`}
          </Button>
        </form>
      </Card>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">{form.id ? `Edit Question #${form.id}` : "Add New Question"}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Close modal">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveQuestion} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Exam</label>
                  <Select required value={form.examId} onChange={(e) => setForm({ ...form, examId: e.target.value, subjectId: "", topicId: "", conceptId: "" })}>
                    <option value="">Select Exam</option>
                    {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.short_name}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Subject</label>
                  <Select required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value, topicId: "", conceptId: "" })}>
                    <option value="">Select Subject</option>
                    {tree.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Topic</label>
                  <Select required value={form.topicId} onChange={(e) => setForm({ ...form, topicId: e.target.value, conceptId: "" })}>
                    <option value="">Select Topic</option>
                    {(activeSubj?.topics ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Concept</label>
                  <Select required value={form.conceptId} onChange={(e) => setForm({ ...form, conceptId: e.target.value })}>
                    <option value="">Select Concept</option>
                    {(activeTopic?.concepts ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Source Type</label>
                  <Select value={form.sourceType} onChange={(e) => setForm({ ...form, sourceType: e.target.value as FormState["sourceType"] })}>
                    <option value="sample">Sample</option>
                    <option value="practice">AI Practice</option>
                    <option value="pyq">Official PYQ</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Type</label>
                  <Select value={form.questionType} onChange={(e) => setForm({ ...form, questionType: e.target.value as FormState["questionType"] })}>
                    <option value="mcq">MCQ</option>
                    <option value="msq">MSQ</option>
                    <option value="numerical">Numerical</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Difficulty</label>
                  <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as FormState["difficulty"] })}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Year {form.sourceType === "pyq" ? "*" : ""}</label>
                  <Input type="number" min={1990} max={2030} required={form.sourceType === "pyq"} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="2025" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-700">Official Source URL {form.sourceType === "pyq" ? "(https:// required)" : "(optional)"}</label>
                  <Input type="url" required={form.sourceType === "pyq"} value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://gate2026.iitg.ac.in/..." />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">External Key</label>
                  <Input value={form.externalKey} onChange={(e) => setForm({ ...form, externalKey: e.target.value })} placeholder="unique-dedup-key" />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Marks</label>
                  <Input type="number" step="0.5" min={0} required value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Negative Marks</label>
                  <Input type="number" step="0.01" min={0} required value={form.negativeMarks} onChange={(e) => setForm({ ...form, negativeMarks: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Correct Answer {form.questionType === "msq" ? "(e.g. 0,2)" : form.questionType === "mcq" ? "(0-3)" : ""}</label>
                  <Input required value={form.correctAnswer} onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Question Stem</label>
                <textarea required rows={3} className="w-full rounded-lg border border-slate-300 p-2.5 text-xs" value={form.stem} onChange={(e) => setForm({ ...form, stem: e.target.value })} />
              </div>

              {form.questionType !== "numerical" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx}>
                      <label className="mb-0.5 block font-medium text-slate-600">Option {String.fromCharCode(65 + idx)} (index {idx})</label>
                      <Input
                        required={idx < 2}
                        value={form.options[idx]}
                        onChange={(e) => {
                          const next = [...form.options] as [string, string, string, string];
                          next[idx] = e.target.value;
                          setForm({ ...form, options: next });
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1 block font-medium text-slate-700">Explanation / Solution</label>
                <textarea required rows={2} className="w-full rounded-lg border border-slate-300 p-2.5 text-xs" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-700">Source Citation / Note</label>
                <Input value={form.sourceNote} onChange={(e) => setForm({ ...form, sourceNote: e.target.value })} />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : form.id ? "Save Changes" : "Create Question"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Delete Question #{deleteTarget.id}?</h3>
                <p className="mt-1 text-xs text-slate-600">
                  This permanently removes the question and its FTS5 search entry: <span className="font-medium text-slate-800">&ldquo;{deleteTarget.stem.slice(0, 80)}&rdquo;</span>
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button size="sm" className="bg-rose-600 text-white hover:bg-rose-700" onClick={confirmDelete}>Delete Permanently</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
