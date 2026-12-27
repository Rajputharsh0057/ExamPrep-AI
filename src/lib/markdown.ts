/**
 * Normalizes LaTeX math delimiters emitted by LLMs (e.g. Gemini) so remark-math
 * renders inline and display equations reliably, without touching fenced or inline code.
 */
export function normalizeMarkdownMath(input: string): string {
  if (!input) return "";

  // Split by fenced code blocks (```...```) so code examples stay untouched
  const fenceSplit = input.split(/(```[\s\S]*?```)/g);

  return fenceSplit
    .map((segment, idx) => {
      if (idx % 2 === 1) return segment; // fenced code block — leave verbatim

      // Split by inline code (`...`) so inline code stays untouched
      const inlineSplit = segment.split(/(`[^`\n]*`)/g);
      return inlineSplit
        .map((part, pIdx) => {
          if (pIdx % 2 === 1) return part; // inline code — leave verbatim

          let out = part;

          // Convert \[ ... \] display math to $$\n...\n$$
          out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, expr: string) => `\n$$\n${expr.trim()}\n$$\n`);

          // Convert \( ... \) inline math to $...$
          out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, expr: string) => `$${expr.trim()}$`);

          // Convert standalone single-line $$...$$ equations into multi-line fenced display math
          // (preserving list indentation) so remark-math ALWAYS classifies them as display blocks (math-display).
          out = out.replace(
            /^([ \t]*)\$\$([^\n$]+?)\$\$[ \t]*$/gm,
            (_m, indent: string, expr: string) => `\n${indent}$$\n${indent}${expr.trim()}\n${indent}$$\n`
          );

          // Collapse 3+ consecutive newlines created by consecutive display blocks
          out = out.replace(/\n{3,}/g, "\n\n");

          return out;
        })
        .join("");
    })
    .join("");
}
