"use client";

import React, { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "./ui";
import { MarkdownMath } from "./MarkdownMath";

export function ExplainMistakeButton({
  questionId,
  selectedAnswer,
}: {
  questionId: number;
  selectedAnswer: number | number[] | string;
}) {
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function explain() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/explain-mistake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, selectedAnswer }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "AI Mistake Explainer unavailable.");
        return;
      }
      setExplanation(d.explanation);
      setModel(d.model);
    } catch {
      setError("Network error contacting AI Mistake Explainer.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-2">
      {!explanation && (
        <Button type="button" variant="secondary" size="sm" onClick={explain} disabled={loading}>
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-indigo-600" />}
          {loading ? "Analyzing mistake..." : "AI Mistake Explainer"}
        </Button>
      )}
      {error && (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {error}
        </p>
      )}
      {explanation && (
        <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-slate-800">
          <p className="mb-1.5 font-semibold text-indigo-800">AI Mistake Breakdown {model ? `(${model})` : ""}</p>
          <MarkdownMath content={explanation} compact />
        </div>
      )}
    </div>
  );
}
