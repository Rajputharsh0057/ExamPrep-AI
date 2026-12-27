"use client";

import React, { useCallback, useEffect, useState } from "react";
import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorBanner, Input, LoadingState, PageHeader, Select } from "@/components/ui";
import { formatDateShort } from "@/lib/format";

interface NoteRow {
  id: number;
  title: string;
  content: string;
  exam_name: string | null;
  concept_name: string | null;
  updated_at: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteRow[] | null>(null);
  const [exams, setExams] = useState<Array<{ id: number; short_name: string }>>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [examId, setExamId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/notes");
    if (r.ok) {
      const d = await r.json();
      setNotes(d.notes ?? []);
    }
  }, []);

  useEffect(() => {
    void load();
    fetch("/api/exams").then((r) => r.json()).then((d) => setExams(d.exams ?? []));
  }, [load]);

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const r = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, examId: examId ? Number(examId) : null }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to save note");
      setTitle("");
      setContent("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(id: number) {
    const r = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    if (r.ok) await load();
  }

  if (!notes) return <LoadingState label="Loading personal notes..." />;

  return (
    <div>
      <PageHeader title="Personal Notes" description="Save formulas, shortcuts, and revision summaries directly to the database." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <h2 className="text-sm font-bold text-slate-900">Create Note</h2>
          <form onSubmit={addNote} className="mt-4 space-y-3">
            {error && <ErrorBanner message={error} />}
            <Input placeholder="Note title (e.g. Bayes Formula Trap)" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Select value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">General (all exams)</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.short_name}</option>
              ))}
            </Select>
            <textarea
              rows={6}
              required
              placeholder="Write your notes, key formulas, or mistakes to avoid..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <Button type="submit" disabled={saving} className="w-full">
              <Plus className="h-4 w-4" /> {saving ? "Saving..." : "Save Note"}
            </Button>
          </form>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {notes.length === 0 ? (
            <EmptyState
              icon={<NotebookPen className="h-5 w-5" />}
              title="No notes saved yet"
              description="Use the form on the left to jot down important formulas, short tricks, and exam takeaways."
            />
          ) : (
            notes.map((n) => (
              <Card key={n.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      {n.exam_name && <Badge tone="indigo">{n.exam_name}</Badge>}
                      <span>Updated {formatDateShort(n.updated_at)}</span>
                    </div>
                  </div>
                  <button onClick={() => deleteNote(n.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label="Delete note">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{n.content}</p>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
