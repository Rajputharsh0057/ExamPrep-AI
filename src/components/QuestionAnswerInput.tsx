"use client";

import React from "react";
import { Check } from "lucide-react";
import { Badge, Input } from "./ui";
import { cn } from "@/lib/format";

export type QuestionType = "mcq" | "msq" | "numerical";
export type AnswerValue = number | number[] | string | null;

export function hasValidAnswer(questionType: QuestionType, value: AnswerValue): boolean {
  if (value === null || value === undefined) return false;
  if (questionType === "msq") return Array.isArray(value) && value.length > 0;
  if (questionType === "numerical") return String(value).trim().length > 0;
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function formatAnswerSummary(questionType: QuestionType, value: AnswerValue): string {
  if (value === null || value === undefined) return "Not answered";
  if (questionType === "msq" && Array.isArray(value)) {
    return value.length === 0
      ? "Not answered"
      : [...value].sort((a, b) => a - b).map((i) => String.fromCharCode(65 + i)).join(", ");
  }
  if (questionType === "mcq" && typeof value === "number") {
    return String.fromCharCode(65 + value);
  }
  return String(value);
}

export function QuestionAnswerInput({
  questionType = "mcq",
  options,
  value,
  onChange,
  disabled = false,
  correctAnswer = null,
}: {
  questionType?: QuestionType | string;
  options: string[];
  value: AnswerValue;
  onChange: (next: AnswerValue) => void;
  disabled?: boolean;
  correctAnswer?: AnswerValue;
}) {
  const qt: QuestionType =
    questionType === "msq" ? "msq" : questionType === "numerical" ? "numerical" : "mcq";

  if (qt === "numerical") {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Badge tone="indigo">Numerical (NAT)</Badge>
          <span className="text-xs text-slate-500">Enter exact numeric value (1% tolerance accepted).</span>
        </div>
        <Input
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={value === null || Array.isArray(value) ? "" : String(value)}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(raw.length === 0 ? null : raw);
          }}
          placeholder="Type your numerical answer (e.g. 42 or 3.14)"
          className="max-w-xs font-mono"
        />
        {correctAnswer !== null && correctAnswer !== undefined && (
          <p className="text-xs font-semibold text-emerald-800">
            Correct Answer: <span className="font-mono">{String(correctAnswer)}</span>
          </p>
        )}
      </div>
    );
  }

  if (qt === "msq") {
    const selectedSet = new Set(Array.isArray(value) ? value : []);
    const correctSet = new Set(Array.isArray(correctAnswer) ? correctAnswer : []);
    const showFeedback = correctAnswer !== null && correctAnswer !== undefined;

    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <Badge tone="sky">MSQ · Multiple Select</Badge>
          <span className="text-xs text-slate-500">
            Select <strong>ALL</strong> correct options — full exact match required.
          </span>
        </div>
        {options.map((opt, idx) => {
          const isPicked = selectedSet.has(idx);
          const isCorrectOpt = showFeedback && correctSet.has(idx);
          const isWrongPick = showFeedback && isPicked && !correctSet.has(idx);
          const isMissed = showFeedback && !isPicked && correctSet.has(idx);

          return (
            <button
              key={idx}
              type="button"
              role="checkbox"
              aria-checked={isPicked}
              disabled={disabled}
              onClick={() => {
                const next = new Set(selectedSet);
                if (next.has(idx)) next.delete(idx);
                else next.add(idx);
                const sorted = Array.from(next).sort((a, b) => a - b);
                onChange(sorted.length > 0 ? sorted : null);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
                isCorrectOpt
                  ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                  : isWrongPick
                    ? "border-rose-500 bg-rose-50 text-rose-900"
                    : isPicked
                      ? "border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500/30"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-semibold",
                  isCorrectOpt
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : isWrongPick
                      ? "border-rose-600 bg-rose-600 text-white"
                      : isPicked
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-400 bg-white text-slate-600"
                )}
              >
                {(isPicked || isCorrectOpt) && <Check className="h-3.5 w-3.5" />}
              </span>
              <span className="font-semibold text-xs opacity-75">{String.fromCharCode(65 + idx)}.</span>
              <span className="flex-1">{opt}</span>
              {isMissed && <Badge tone="amber">Missed</Badge>}
            </button>
          );
        })}
      </div>
    );
  }

  // Default: MCQ single-select
  const showFeedback = correctAnswer !== null && correctAnswer !== undefined;
  return (
    <div className="space-y-2.5">
      {options.map((opt, idx) => {
        const isPicked = value === idx;
        const isCorrectOpt = showFeedback && correctAnswer === idx;
        const isWrongPick = showFeedback && isPicked && correctAnswer !== idx;
        return (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onChange(idx)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition",
              isCorrectOpt
                ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                : isWrongPick
                  ? "border-rose-500 bg-rose-50 text-rose-900"
                  : isPicked
                    ? "border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500/30"
                    : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                isPicked && !showFeedback ? "border-indigo-600 bg-indigo-600 text-white" : "border-current"
              )}
            >
              {String.fromCharCode(65 + idx)}
            </span>
            <span>{opt}</span>
          </button>
        );
      })}
    </div>
  );
}
