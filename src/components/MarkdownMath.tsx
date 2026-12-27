"use client";

import React, { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import { cn } from "@/lib/format";
import { normalizeMarkdownMath } from "@/lib/markdown";

// Strict sanitization schema: strips unsafe HTML/attributes/protocols while keeping
// remark-math's structured `language-math` / `math-inline` / `math-display` classes
// so rehype-katex can safely transform escaped math text nodes into KaTeX output.
const SAFE_SCHEMA = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [
      ...(defaultSchema.attributes?.code ?? []),
      ["className", /^language-[a-z0-9-]+$/i, "math-inline", "math-display"],
    ],
    span: [
      ...(defaultSchema.attributes?.span ?? []),
      ["className", "math-inline", "math-display"],
    ],
    div: [
      ...(defaultSchema.attributes?.div ?? []),
      ["className", "math-display"],
    ],
  },
};

export function MarkdownMath({
  content,
  compact = false,
  className,
}: {
  content: string;
  compact?: boolean;
  className?: string;
}) {
  const normalized = useMemo(() => normalizeMarkdownMath(content), [content]);

  const components: Components = useMemo(
    () => ({
      h1: ({ children }) => (
        <h1 className={cn("mt-4 mb-2 font-bold tracking-tight text-slate-900 first:mt-0", compact ? "text-sm" : "text-lg")}>
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className={cn("mt-4 mb-2 font-bold tracking-tight text-slate-900 first:mt-0", compact ? "text-[13px]" : "text-base")}>
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className={cn("mt-3.5 mb-1.5 font-semibold text-slate-900 first:mt-0", compact ? "text-xs" : "text-[15px]")}>
          {children}
        </h3>
      ),
      h4: ({ children }) => (
        <h4 className="mt-3 mb-1 text-xs font-semibold uppercase tracking-wide text-slate-700 first:mt-0">
          {children}
        </h4>
      ),
      p: ({ children }) => (
        <p className={cn("my-2 leading-relaxed first:mt-0 last:mb-0", compact ? "text-xs" : "text-sm")}>
          {children}
        </p>
      ),
      strong: ({ children }) => <strong className="font-semibold text-slate-900">{children}</strong>,
      em: ({ children }) => <em className="italic">{children}</em>,
      ul: ({ children }) => (
        <ul className={cn("my-2 list-disc space-y-1 pl-5", compact ? "text-xs" : "text-sm")}>
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className={cn("my-2 list-decimal space-y-1.5 pl-5", compact ? "text-xs" : "text-sm")}>
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="leading-relaxed [&>p]:my-1">{children}</li>,
      hr: () => <hr className="my-4 border-slate-200" />,
      blockquote: ({ children }) => (
        <blockquote className="my-3 border-l-3 border-indigo-400 bg-indigo-50/50 px-3.5 py-2 text-slate-700 italic">
          {children}
        </blockquote>
      ),
      a: ({ href, children }) => (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-indigo-600 underline underline-offset-2 hover:text-indigo-700"
        >
          {children}
        </a>
      ),
      table: ({ children }) => (
        <div className="my-3 w-full overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">{children}</table>
        </div>
      ),
      thead: ({ children }) => <thead className="bg-slate-100 text-slate-700">{children}</thead>,
      tbody: ({ children }) => <tbody className="divide-y divide-slate-200 bg-white">{children}</tbody>,
      tr: ({ children }) => <tr className="hover:bg-slate-50/60">{children}</tr>,
      th: ({ children }) => <th className="px-3 py-2 font-semibold whitespace-nowrap">{children}</th>,
      td: ({ children }) => <td className="px-3 py-2 align-top text-slate-800">{children}</td>,
      pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-xl bg-slate-900 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
          {children}
        </pre>
      ),
      code: ({ className: codeClass, children, ...props }) => {
        const isBlock = Boolean(codeClass && /language-/.test(codeClass));
        if (isBlock) {
          return (
            <code className={cn("font-mono text-xs", codeClass)} {...props}>
              {children}
            </code>
          );
        }
        return (
          <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900" {...props}>
            {children}
          </code>
        );
      },
    }),
    [compact]
  );

  return (
    <div className={cn("markdown-math min-w-0 break-words", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          [rehypeSanitize, SAFE_SCHEMA],
          [rehypeKatex, { strict: "ignore", throwOnError: false }],
        ]}
        components={components}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
