import { GoogleGenAI } from "@google/genai";
import { getDb } from "./db";
import { getGeminiApiKey, getGeminiModel } from "./env";
import { safeJsonParse } from "./format";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("GEMINI_API_KEY is not configured. Add it to .env.local to enable the live AI Tutor.");
    this.name = "AiNotConfiguredError";
  }
}

export class AiRateLimitError extends Error {
  constructor() {
    super("Gemini API rate limit or quota exceeded. Please wait a moment and try again.");
    this.name = "AiRateLimitError";
  }
}

export class AiAuthError extends Error {
  constructor() {
    super("The configured GEMINI_API_KEY was rejected by Google Gemini API. Verify the key in .env.local and restart.");
    this.name = "AiAuthError";
  }
}

export class AiUpstreamError extends Error {
  constructor(message = "Gemini API could not generate a response right now. Please try again.") {
    super(message);
    this.name = "AiUpstreamError";
  }
}

function classifyGeminiError(err: unknown): Error {
  if (err instanceof AiNotConfiguredError || err instanceof AiRateLimitError || err instanceof AiAuthError) {
    return err;
  }
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;

  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg)) {
    return new AiRateLimitError();
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|invalid api key|permission denied/i.test(msg)) {
    return new AiAuthError();
  }
  if (status === 404 || /NOT_FOUND|no longer available|model.*not found/i.test(msg)) {
    return new AiUpstreamError(
      `Configured model "${getGeminiModel()}" was rejected (404). Update GEMINI_MODEL in .env.local (for example: gemini-3.5-flash-lite).`
    );
  }
  if (/timeout|aborted|ETIMEDOUT/i.test(msg)) {
    return new AiUpstreamError("Gemini API request timed out. Please try again.");
  }
  return new AiUpstreamError("Gemini API failed to respond. Check network connectivity and model name.");
}

export function buildTutorSystemContext(
  userId: number,
  options: { examId?: number | null; questionId?: number | null; conceptId?: number | null }
): string {
  const db = getDb();
  const user = db
    .prepare("SELECT name, target_exam_id, daily_goal_minutes, exam_date FROM users WHERE id = ?")
    .get(userId) as { name: string; target_exam_id: number | null; daily_goal_minutes: number; exam_date: string | null } | undefined;

  const examId = options.examId ?? user?.target_exam_id ?? null;
  const exam = examId
    ? (db.prepare("SELECT name, short_name FROM exams WHERE id = ?").get(examId) as { name: string; short_name: string } | undefined)
    : undefined;

  const weakConcepts = db
    .prepare(
      `SELECT c.name, s.name AS subject_name, cm.mastery_score, cm.attempts_count
       FROM concept_mastery cm
       JOIN concepts c ON c.id = cm.concept_id
       JOIN topics t ON t.id = c.topic_id
       JOIN subjects s ON s.id = t.subject_id
       WHERE cm.user_id = ?
       ORDER BY cm.mastery_score ASC
       LIMIT 6`
    )
    .all(userId) as Array<{ name: string; subject_name: string; mastery_score: number; attempts_count: number }>;

  const dueCount = (
    db
      .prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ? AND due_at <= datetime('now')")
      .get(userId) as { c: number }
  ).c;

  const ability = db
    .prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = 'overall' AND scope_id = 0")
    .get(userId) as { theta: number; samples: number } | undefined;

  const lines: string[] = [
    "You are ExamPrep AI, a crisp, encouraging Senior Academic Mentor & Competitive Exam Tutor.",
    "Always guide with step-by-step derivations, highlight common traps, and connect to prerequisite concepts.",
    "Do NOT invent user statistics that are not listed below.",
    "",
    `Student Name: ${user?.name ?? "Student"}`,
    `Target Exam: ${exam?.name ?? "Not selected yet"}`,
    `Daily Goal: ${user?.daily_goal_minutes ?? 90} min/day`,
    `Overall IRT Ability (theta): ${ability ? `${ability.theta.toFixed(2)} (${ability.samples} attempts)` : "No attempts yet"}`,
    `Due SM-2 Revision Cards: ${dueCount}`,
  ];

  if (weakConcepts.length > 0) {
    lines.push("Weakest Practiced Concepts (from real SQL mastery table):");
    for (const wc of weakConcepts) {
      lines.push(`- ${wc.subject_name} / ${wc.name}: mastery ${(wc.mastery_score * 100).toFixed(0)}% (${wc.attempts_count} attempts)`);
    }
  } else {
    lines.push("Weakest Concepts: Student has not attempted questions yet.");
  }

  if (options.conceptId) {
    const c = db
      .prepare("SELECT name, summary, formula_notes FROM concepts WHERE id = ?")
      .get(options.conceptId) as { name: string; summary: string; formula_notes: string } | undefined;
    if (c) {
      lines.push("", `Active Concept Focus: ${c.name}`, `Summary: ${c.summary}`, `Formulas: ${c.formula_notes}`);
    }
  }

  if (options.questionId) {
    const q = db
      .prepare(
        `SELECT q.stem, q.options_json, q.correct_answer_json, q.explanation, q.difficulty, q.year, q.pattern_tag,
                q.source_type, c.name AS concept_name, s.name AS subject_name
         FROM questions q
         JOIN concepts c ON c.id = q.concept_id
         JOIN subjects s ON s.id = q.subject_id
         WHERE q.id = ?`
      )
      .get(options.questionId) as
      | {
          stem: string;
          options_json: string;
          correct_answer_json: string;
          explanation: string;
          difficulty: string;
          year: number | null;
          pattern_tag: string;
          source_type: string;
          concept_name: string;
          subject_name: string;
        }
      | undefined;

    if (q) {
      const opts = safeJsonParse<string[]>(q.options_json, []);
      const ans = safeJsonParse<number | number[] | string>(q.correct_answer_json, "");
      const formattedAns = Array.isArray(ans)
        ? ans.map((i) => String.fromCharCode(65 + i)).join(", ")
        : typeof ans === "number" && opts.length > 0
          ? String.fromCharCode(65 + ans)
          : String(ans);
      const label = q.source_type === "pyq" ? "Official PYQ" : "Sample Practice Question";
      lines.push(
        "",
        `Active Question (${label} · ${q.subject_name} · ${q.concept_name} · ${q.difficulty}${q.year ? ` · ${q.year}` : ""}):`,
        q.stem,
        ...opts.map((o, i) => `  ${String.fromCharCode(65 + i)}) ${o}`),
        `Verified Correct Answer: ${formattedAns}`,
        `Reference Explanation: ${q.explanation}`,
        `Pattern Tag: ${q.pattern_tag}`
      );
    }
  }

  return lines.join("\n");
}

export async function generateTutorReply(params: {
  systemInstruction: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{ text: string; model: string; promptTokens: number | null; completionTokens: number | null }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new AiNotConfiguredError();
  }
  const model = getGeminiModel();
  const ai = new GoogleGenAI({ apiKey });

  const contents = params.history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.4,
      },
    });

    const text = response.text?.trim() ?? "";
    if (!text) {
      throw new AiUpstreamError("Gemini API returned an empty response. Please rephrase and try again.");
    }

    return {
      text,
      model,
      promptTokens: response.usageMetadata?.promptTokenCount ?? null,
      completionTokens: response.usageMetadata?.candidatesTokenCount ?? null,
    };
  } catch (err) {
    throw classifyGeminiError(err);
  }
}
