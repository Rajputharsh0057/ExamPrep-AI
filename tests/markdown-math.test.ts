import { describe, it } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { normalizeMarkdownMath } from "../src/lib/markdown";
import { MarkdownMath } from "../src/components/MarkdownMath";

describe("MarkdownMath & normalizeMarkdownMath", () => {
  it("converts \\[...\\] and \\(...\\) while preserving code blocks", () => {
    const input = [
      "Inline: \\(x^2 + 1\\)",
      "Block: \\[\\int_0^a f(x)\\,dx\\]",
      "Code: `\\(not math\\)`",
      "```python",
      "s = r'\\[keep_literal\\]'",
      "```",
    ].join("\n");
    const out = normalizeMarkdownMath(input);
    assert.ok(out.includes("$x^2 + 1$"));
    assert.ok(out.includes("$$\n\\int_0^a f(x)\\,dx\n$$"));
    assert.ok(out.includes("`\\(not math\\)`"));
    assert.ok(out.includes("s = r'\\[keep_literal\\]'"));
  });

  it("separates consecutive display equations cleanly", () => {
    const input = "$$2I = 1$$\n$$I = \\frac{1}{2}$$";
    const out = normalizeMarkdownMath(input);
    assert.ok(out.includes("$$\n2I = 1\n$$"));
    assert.ok(out.includes("$$\nI = \\frac{1}{2}\n$$"));
  });

  it("renders headings, bold, lists, tables, code blocks, inline & block KaTeX math", () => {
    const md = [
      "### King's Property Summary",
      "Formula: $\\int_0^a f(x)\\,dx = \\int_0^a f(a-x)\\,dx$ (**superpower**).",
      "",
      "$$2I = \\int_0^{\\pi/2} \\frac{\\sin x + \\cos x}{\\sin x + \\cos x}\\,dx$$",
      "",
      "- Step 1: Let $I$ be the integral",
      "1. Apply **King's Property**",
      "",
      "| Rule | Expression |",
      "| --- | --- |",
      "| Limit | $0 \\to a$ |",
      "",
      "```js",
      "const ans = Math.PI / 4;",
      "```",
    ].join("\n");

    const html = renderToStaticMarkup(React.createElement(MarkdownMath, { content: md }));
    assert.ok(html.includes("<h3"));
    assert.ok(html.includes("<strong"));
    assert.ok(html.includes("<ul"));
    assert.ok(html.includes("<ol"));
    assert.ok(html.includes("<table"));
    assert.ok(html.includes("<pre"));
    assert.ok(html.includes("katex"));
    assert.ok(html.includes("katex-display"));
    assert.ok(html.includes("superpower"));
    assert.ok(html.includes("const ans = Math.PI / 4;"));
  });

  it("blocks XSS payloads (script, img onerror, javascript links)", () => {
    const xss = [
      '<script>alert("xss")</script>',
      '<img src=x onerror="alert(1)" />',
      "[click me](javascript:alert(1))",
    ].join("\n\n");

    const html = renderToStaticMarkup(React.createElement(MarkdownMath, { content: xss }));
    assert.ok(!html.includes("<script"), "Must never render raw <script>");
    assert.ok(!html.includes("onerror="), "Must never render inline event handlers");
    assert.ok(!html.includes("javascript:"), "Must never render javascript: links");
  });

  it("preserves Hinglish text alongside math", () => {
    const md = "Jab bhi limit **$0$ se $a$** di ho, tab $x$ ko **$(a - x)$** se replace kar dete hain!";
    const html = renderToStaticMarkup(React.createElement(MarkdownMath, { content: md }));
    assert.ok(html.includes("Jab bhi limit"));
    assert.ok(html.includes("se replace kar dete hain!"));
    assert.ok(html.includes("katex"));
  });
});
