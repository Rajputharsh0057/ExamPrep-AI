"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Bot, Eye, Trash2 } from "lucide-react";
import { Badge, Button, Card, DifficultyBadge, EmptyState, ErrorBanner, LoadingState, PageHeader } from "@/components/ui";
import { SourceBadge } from "@/components/SourceBadge";
import { formatDateShort } from "@/lib/format";

interface BookmarkRow {
  question_id: number;
  note: string;
  created_at: string;
  stem: string;
  options: string[];
  correctAnswer: number | null;
  explanation: string;
  difficulty: string;
  source_type: string;
  verification_status?: string;
  source_url?: string;
  year: number | null;
  exam_name: string;
  subject_name: string;
  concept_name: string;
}

export default function BookmarksPage() {
  const [rows, setRows] = useState<BookmarkRow[] | null>(null);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/bookmarks");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to load bookmarks");
      setRows(d.bookmarks ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function removeBookmark(qid: number) {
    const r = await fetch(`/api/questions/${qid}/bookmark`, { method: "POST" });
    if (r.ok) setRows((prev) => (prev ? prev.filter((b) => b.question_id !== qid) : []));
  }

  if (error) return <ErrorBanner message={error} />;
  if (!rows) return <LoadingState label="Loading saved bookmarks..." />;

  return (
    <div>
      <PageHeader
        title="Bookmarks"
        description={`${rows.length} saved question${rows.length === 1 ? "" : "s"} from your real database bookmarks table.`}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" />}
          title="No bookmarks yet"
          description="Tap the bookmark icon on any question in Practice Zone or Question Bank to save it here for quick revision."
          action={<Link href="/practice" className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">Go to Practice Zone</Link>}
        />
      ) : (
        <div className="space-y-4">
          {rows.map((b) => (
            <Card key={b.question_id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SourceBadge sourceType={b.source_type} verificationStatus={b.verification_status} />
                  <Badge tone="indigo">{b.exam_name}</Badge>
                  <Badge tone="sky">{b.concept_name}</Badge>
                  <DifficultyBadge difficulty={b.difficulty} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{formatDateShort(b.created_at)}</span>
                  <button
                    onClick={() => removeBookmark(b.question_id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm font-medium text-slate-900">{b.stem}</p>

              {revealed[b.question_id] ? (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                  {b.correctAnswer !== null && b.options[b.correctAnswer] && (
                    <p className="font-bold">Answer: {String.fromCharCode(65 + b.correctAnswer)}) {b.options[b.correctAnswer]}</p>
                  )}
                  <p className="mt-1">{b.explanation}</p>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setRevealed((p) => ({ ...p, [b.question_id]: true }))}>
                    <Eye className="h-3.5 w-3.5" /> Show Answer
                  </Button>
                  <Link href={`/tutor?questionId=${b.question_id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Bot className="h-3.5 w-3.5 text-indigo-600" /> Ask AI Tutor
                  </Link>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
