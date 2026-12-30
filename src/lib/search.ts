import type { DatabaseSync } from "node:sqlite";
import { safeJsonParse, sanitizeFtsQuery } from "./format";

export interface QuestionSearchFilters {
  q?: string;
  examId?: number;
  subjectId?: number;
  topicId?: number;
  conceptId?: number;
  year?: number;
  shift?: string;
  questionType?: string;
  difficulty?: string;
  sourceType?: string;
  verificationStatus?: string;
  bookmarkedOnly?: boolean;
  status?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  userId?: number | null;
}

const SEARCHABLE_EXPR = `lower(
  coalesce(q.stem, '') || ' ' ||
  coalesce(q.explanation, '') || ' ' ||
  coalesce(q.pattern_tag, '') || ' ' ||
  coalesce(q.tags_json, '') || ' ' ||
  coalesce(c.name, '') || ' ' ||
  coalesce(t.name, '') || ' ' ||
  coalesce(s.name, '') || ' ' ||
  coalesce(e.name, '') || ' ' ||
  coalesce(e.short_name, '') || ' ' ||
  coalesce(CAST(q.year AS TEXT), '') || ' ' ||
  coalesce(q.shift, '') || ' ' ||
  coalesce(q.source_note, '')
)`;

export function searchQuestions(db: DatabaseSync, filters: QuestionSearchFilters) {
  const qText = (filters.q || "").trim();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12));
  const offset = (page - 1) * pageSize;
  const userId = filters.userId ?? null;

  const conditions: string[] = [];
  const params: Array<string | number> = [];
  let joinFts = "";
  let orderBy = "q.year DESC, q.id DESC";

  const ftsQuery = sanitizeFtsQuery(qText);
  if (qText) {
    const tokens = qText
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    // Build case-insensitive partial substring conditions across all question + metadata fields
    const likeConds = tokens.map(() => `${SEARCHABLE_EXPR} LIKE ? ESCAPE '\\'`);
    const likeParams = tokens.map((t) => `%${t.replace(/[\\%_]/g, "\\$&")}%`);

    if (ftsQuery) {
      // Combine FTS5 match OR substring LIKE match so BOTH ranked keyword hits AND mid-word partial queries succeed
      joinFts = "LEFT JOIN questions_fts ON questions_fts.rowid = q.id";
      conditions.push(`(q.id IN (SELECT rowid FROM questions_fts WHERE questions_fts MATCH ?) OR (${likeConds.join(" AND ")}))`);
      params.push(ftsQuery, ...likeParams);
      orderBy = `CASE WHEN q.id IN (SELECT rowid FROM questions_fts WHERE questions_fts MATCH ?) THEN 0 ELSE 1 END ASC, q.year DESC, q.id DESC`;
    } else if (likeConds.length > 0) {
      conditions.push(`(${likeConds.join(" AND ")})`);
      params.push(...likeParams);
    }
  }

  if (filters.examId && filters.examId > 0) {
    conditions.push("q.exam_id = ?");
    params.push(filters.examId);
  }
  if (filters.subjectId && filters.subjectId > 0) {
    conditions.push("q.subject_id = ?");
    params.push(filters.subjectId);
  }
  if (filters.topicId && filters.topicId > 0) {
    conditions.push("q.topic_id = ?");
    params.push(filters.topicId);
  }
  if (filters.conceptId && filters.conceptId > 0) {
    conditions.push("q.concept_id = ?");
    params.push(filters.conceptId);
  }
  if (filters.year && filters.year > 0) {
    conditions.push("q.year = ?");
    params.push(filters.year);
  }
  if (filters.shift && filters.shift.trim()) {
    conditions.push("q.shift = ?");
    params.push(filters.shift.trim());
  }
  if (filters.questionType && ["mcq", "msq", "numerical"].includes(filters.questionType)) {
    conditions.push("q.question_type = ?");
    params.push(filters.questionType);
  }
  if (filters.difficulty && ["easy", "medium", "hard"].includes(filters.difficulty)) {
    conditions.push("q.difficulty = ?");
    params.push(filters.difficulty);
  }
  if (filters.sourceType && ["sample", "pyq", "practice"].includes(filters.sourceType)) {
    conditions.push("q.source_type = ?");
    params.push(filters.sourceType);
  }
  if (
    filters.verificationStatus &&
    ["verified_official", "sample_unverified", "ai_practice"].includes(filters.verificationStatus)
  ) {
    conditions.push("q.verification_status = ?");
    params.push(filters.verificationStatus);
  }
  if (filters.bookmarkedOnly) {
    if (userId) {
      conditions.push("EXISTS (SELECT 1 FROM bookmarks b WHERE b.question_id = q.id AND b.user_id = ?)");
      params.push(userId);
    } else {
      conditions.push("1 = 0");
    }
  }
  if (filters.status === "attempted") {
    if (userId) {
      conditions.push("EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ?)");
      params.push(userId);
    } else {
      conditions.push("1 = 0");
    }
  } else if (userId && filters.status === "unattempted") {
    conditions.push("NOT EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ?)");
    params.push(userId);
  } else if (filters.status === "correct") {
    if (userId) {
      conditions.push("EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ? AND qa.is_correct = 1)");
      params.push(userId);
    } else {
      conditions.push("1 = 0");
    }
  } else if (filters.status === "wrong") {
    if (userId) {
      conditions.push("EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ? AND qa.is_correct = 0)");
      params.push(userId);
    } else {
      conditions.push("1 = 0");
    }
  }

  // Safe allowlisted sort modes (never interpolates user input directly)
  const sortMode = (filters.sort || "latest").trim();
  const sortSqlMap: Record<string, string> = {
    latest: "q.id DESC",
    oldest: "q.id ASC",
    year_desc: "COALESCE(q.year, 0) DESC, q.id DESC",
    year_asc: "CASE WHEN q.year IS NULL THEN 1 ELSE 0 END ASC, q.year ASC, q.id ASC",
    difficulty_asc: "CASE q.difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC, q.id DESC",
    difficulty_desc: "CASE q.difficulty WHEN 'hard' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC, q.id DESC",
  };
  const resolvedSort = sortSqlMap[sortMode] ?? "COALESCE(q.year, 0) DESC, q.id DESC";
  if (ftsQuery && (!filters.sort || filters.sort === "relevance")) {
    orderBy = `CASE WHEN q.id IN (SELECT rowid FROM questions_fts WHERE questions_fts MATCH ?) THEN 0 ELSE 1 END ASC, ${resolvedSort}`;
  } else if (ftsQuery) {
    orderBy = `CASE WHEN q.id IN (SELECT rowid FROM questions_fts WHERE questions_fts MATCH ?) THEN 0 ELSE 1 END ASC, ${resolvedSort}`;
  } else {
    orderBy = resolvedSort;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const baseJoins = `
    FROM questions q
    ${joinFts}
    JOIN exams e ON e.id = q.exam_id
    JOIN subjects s ON s.id = q.subject_id
    JOIN topics t ON t.id = q.topic_id
    JOIN concepts c ON c.id = q.concept_id
  `;

  const totalRow = db
    .prepare(`SELECT COUNT(DISTINCT q.id) AS c ${baseJoins} ${whereClause}`)
    .get(...params) as { c: number };

  const selectCols = userId
    ? `EXISTS (SELECT 1 FROM bookmarks b WHERE b.question_id = q.id AND b.user_id = ?) AS is_bookmarked,
       (SELECT qa.is_correct FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ? ORDER BY qa.id DESC LIMIT 1) AS last_is_correct,
       (SELECT COUNT(*) FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = ?) AS my_attempts`
    : `0 AS is_bookmarked, NULL AS last_is_correct, 0 AS my_attempts`;

  const selectParams: number[] = userId ? [userId, userId, userId] : [];
  const orderParams: Array<string | number> = ftsQuery ? [ftsQuery] : [];

  const rows = db
    .prepare(
      `SELECT q.id, q.exam_id, q.subject_id, q.topic_id, q.concept_id, q.source_type, q.source_note, q.source_url, q.verification_status, q.year, q.shift,
              q.question_type, q.difficulty, q.difficulty_b, q.marks, q.negative_marks, q.stem,
              q.options_json, q.pattern_tag, q.tags_json,
              e.short_name AS exam_name, s.name AS subject_name, t.name AS topic_name, c.name AS concept_name,
              ${selectCols}
       ${baseJoins}
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...selectParams, ...params, ...orderParams, pageSize, offset) as Array<Record<string, unknown>>;

  const questions = rows.map((r) => ({
    ...r,
    options: safeJsonParse<string[]>(r.options_json as string, []),
    tags: safeJsonParse<string[]>(r.tags_json as string, []),
    is_bookmarked: Boolean(r.is_bookmarked),
  }));

  const years = db
    .prepare("SELECT DISTINCT year FROM questions WHERE year IS NOT NULL ORDER BY year DESC")
    .all() as Array<{ year: number }>;

  const shifts = db
    .prepare("SELECT DISTINCT shift FROM questions WHERE shift IS NOT NULL AND shift <> '' ORDER BY shift ASC")
    .all() as Array<{ shift: string }>;

  return {
    questions,
    total: totalRow.c,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalRow.c / pageSize)),
    years: years.map((y) => y.year),
    shifts: shifts.map((s) => s.shift),
  };
}
