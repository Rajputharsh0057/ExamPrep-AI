"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Bot, Plus, Send, Trash2 } from "lucide-react";
import { Badge, Button, Card, ErrorBanner, Input, LoadingState, PageHeader } from "@/components/ui";
import { MarkdownMath } from "@/components/MarkdownMath";
import { cn } from "@/lib/format";

interface TutorStatus {
  configured: boolean;
  provider: string;
  model: string;
  requiredEnv: string;
  setupHint: string;
}

interface ThreadRow {
  id: number;
  title: string;
  message_count: number;
  exam_name: string | null;
  concept_name: string | null;
  question_id: number | null;
}

interface MsgRow {
  id: number;
  role: "user" | "assistant";
  content: string;
  model: string;
  created_at: string;
}

function TutorInner() {
  const sp = useSearchParams();
  const initialQ = sp.get("questionId");
  const initialC = sp.get("conceptId");

  const [status, setStatus] = useState<TutorStatus | null>(null);
  const [threads, setThreads] = useState<ThreadRow[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<MsgRow[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    const r = await fetch("/api/tutor/threads");
    if (r.ok) {
      const d = await r.json();
      setThreads(d.threads ?? []);
      return d.threads as ThreadRow[];
    }
    return [];
  }, []);

  const loadMessages = useCallback(async (tid: number) => {
    const r = await fetch(`/api/tutor/threads/${tid}`);
    if (r.ok) {
      const d = await r.json();
      setMessages(d.messages ?? []);
    }
  }, []);

  const createThread = useCallback(async (opts?: { questionId?: number; conceptId?: number }) => {
    const r = await fetch("/api/tutor/threads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts ?? {}),
    });
    if (r.ok) {
      const d = await r.json();
      await loadThreads();
      setActiveId(d.thread.id);
      setMessages([]);
      return d.thread.id as number;
    }
    return null;
  }, [loadThreads]);

  useEffect(() => {
    Promise.all([
      fetch("/api/tutor/status").then((r) => r.json()),
      loadThreads(),
    ]).then(async ([st, list]) => {
      setStatus(st);
      if (initialQ || initialC) {
        await createThread({
          questionId: initialQ ? Number(initialQ) : undefined,
          conceptId: initialC ? Number(initialC) : undefined,
        });
      } else if (list[0]) {
        setActiveId(list[0].id);
        await loadMessages(list[0].id);
      }
    });
  }, [initialQ, initialC, loadThreads, loadMessages, createThread]);

  async function handleSelectThread(tid: number) {
    setActiveId(tid);
    setError(null);
    await loadMessages(tid);
  }

  async function handleDelete(tid: number) {
    await fetch(`/api/tutor/threads/${tid}`, { method: "DELETE" });
    const next = await loadThreads();
    if (activeId === tid) {
      setActiveId(next[0]?.id ?? null);
      if (next[0]) await loadMessages(next[0].id);
      else setMessages([]);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setError(null);
    setSending(true);
    try {
      let tid = activeId;
      if (!tid) tid = await createThread();
      if (!tid) throw new Error("Could not create thread");

      const res = await fetch(`/api/tutor/threads/${tid}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft.trim() }),
      });
      const d = await res.json();
      if (!res.ok) {
        throw new Error(d.error || "AI Tutor request failed");
      }
      setDraft("");
      setMessages((prev) => [...prev, d.userMessage, d.assistantMessage]);
      await loadThreads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  }

  if (!status) return <LoadingState label="Checking Gemini AI Tutor status..." />;

  return (
    <div>
      <PageHeader
        title="AI Tutor (Live Gemini RAG)"
        description={`Model: ${status.model} · Pulls your real weak concepts, θ ability, and active question from the database into every prompt.`}
        actions={
          <Button size="sm" onClick={() => createThread()}>
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        }
      />

      {!status.configured && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">External Credential Required: <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">{status.requiredEnv}</code></p>
              <p className="mt-1 text-xs leading-relaxed">
                This app never fakes AI replies. {status.setupHint} Until then, sending a message honestly returns HTTP <code className="font-mono">503 AI_NOT_CONFIGURED</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      <div className="grid gap-5 lg:grid-cols-4">
        <Card className="p-3 lg:col-span-1">
          <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Conversations</p>
          <div className="space-y-1">
            {threads.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">No threads yet. Start a chat!</p>
            ) : (
              threads.map((t) => (
                <div
                  key={t.id}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition",
                    activeId === t.id ? "bg-indigo-50 text-indigo-800 font-semibold" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <button type="button" onClick={() => handleSelectThread(t.id)} className="min-w-0 flex-1 truncate text-left">
                    {t.title}
                  </button>
                  <button type="button" onClick={() => handleDelete(t.id)} className="text-slate-400 opacity-0 hover:text-rose-600 group-hover:opacity-100" aria-label="Delete thread">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="flex h-[540px] flex-col lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Bot className="h-4 w-4 text-indigo-600" />
              {threads.find((t) => t.id === activeId)?.title ?? "New Study Session"}
            </div>
            <Badge tone={status.configured ? "emerald" : "amber"}>
              {status.configured ? "Gemini Connected" : "API Key Missing"}
            </Badge>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Ask for a step-by-step derivation, common exam traps, or a study plan based on your weakest concepts in the database.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "min-w-0 max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%]",
                      m.role === "user"
                        ? "whitespace-pre-wrap bg-indigo-600 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-900"
                    )}
                  >
                    {m.role === "assistant" ? (
                      <MarkdownMath content={m.content} />
                    ) : (
                      m.content
                    )}
                    {m.role === "assistant" && m.model && (
                      <p className="mt-3 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-400">
                        Generated live by {m.model}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-slate-200 p-4">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={status.configured ? "Ask your mentor a question..." : "Add GEMINI_API_KEY in .env.local to chat live..."}
            />
            <Button type="submit" disabled={sending || !draft.trim()}>
              <Send className="h-4 w-4" />
              {sending ? "Thinking..." : "Send"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function TutorPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <TutorInner />
    </Suspense>
  );
}
