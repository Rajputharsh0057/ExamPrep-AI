import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  targetExamId: z.number().int().positive().nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  targetExamId: z.number().int().positive().nullable().optional(),
  dailyGoalMinutes: z.number().int().min(15).max(720).optional(),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const attemptSchema = z.object({
  selectedAnswer: z.union([
    z.number().int().min(0).max(20),
    z.number().finite(),
    z.string(),
    z.array(z.number().int().min(0).max(20)).min(1).max(20),
  ]),
  timeSpentSeconds: z.number().int().min(0).max(7200).default(0),
  confidence: z.number().int().min(1).max(3).default(2),
  errorCategory: z.enum(["none", "concept_gap", "silly_mistake", "time_pressure", "guess"]).default("none"),
  reflectionNote: z.string().max(1000).default(""),
});

export const bookmarkSchema = z.object({
  note: z.string().max(500).optional(),
});

export const createTestSchema = z.object({
  examId: z.number().int().positive(),
  title: z.string().trim().min(2).max(120).optional(),
  mode: z.enum(["full", "subject", "custom"]).default("custom"),
  subjectIds: z.array(z.number().int().positive()).optional(),
  topicIds: z.array(z.number().int().positive()).optional(),
  difficulties: z.array(z.enum(["easy", "medium", "hard"])).optional(),
  sourceTypes: z.array(z.enum(["sample", "pyq", "practice"])).optional(),
  year: z.number().int().min(1990).max(2030).optional(),
  questionCount: z.number().int().min(1).max(100).default(10),
  durationMinutes: z.number().int().min(5).max(300).default(20),
  positiveMarks: z.number().min(0).max(20).optional(),
  negativeMarks: z.number().min(0).max(10).optional(),
});

export const saveTestAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.union([
    z.number().int().min(0).max(20),
    z.number().finite(),
    z.string(),
    z.array(z.number().int().min(0).max(20)).max(20),
    z.null(),
  ]),
  status: z.enum(["not_visited", "not_answered", "answered", "marked_review", "answered_marked"]),
  timeSpentSeconds: z.number().int().min(0).max(10800).default(0),
  tabSwitches: z.number().int().min(0).max(1000).optional(),
});

export const adaptiveNextSchema = z.object({
  examId: z.number().int().positive(),
  subjectId: z.number().int().positive().nullable().optional(),
  respectPrereqs: z.boolean().default(true),
  excludeQuestionIds: z.array(z.number().int().positive()).max(100).default([]),
});

export const createRevisionCardSchema = z.object({
  cardType: z.enum(["question", "concept"]),
  questionId: z.number().int().positive().optional(),
  conceptId: z.number().int().positive().optional(),
});

export const reviewCardSchema = z.object({
  quality: z.number().int().min(0).max(5),
});

export const updateMistakeSchema = z.object({
  errorCategory: z.enum(["none", "concept_gap", "silly_mistake", "time_pressure", "guess"]),
  reflectionNote: z.string().max(1000),
});

export const createExamSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(60),
  name: z.string().trim().min(2).max(120),
  shortName: z.string().trim().min(2).max(40),
  category: z.string().trim().min(2).max(50),
  description: z.string().max(500).default(""),
  totalMarks: z.number().positive().max(2000).default(300),
  durationMinutes: z.number().int().min(10).max(600).default(180),
  defaultPositiveMarks: z.number().min(0).max(20).default(4),
  defaultNegativeMarks: z.number().min(0).max(10).default(1),
});

export const createQuestionSchema = z
  .object({
    examId: z.number().int().positive(),
    subjectId: z.number().int().positive(),
    topicId: z.number().int().positive(),
    conceptId: z.number().int().positive(),
    sourceType: z.enum(["sample", "pyq", "practice"]).default("sample"),
    sourceNote: z.string().trim().max(300).default(""),
    sourceUrl: z
      .string()
      .trim()
      .max(500)
      .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "sourceUrl must be a valid https:// URL")
      .default(""),
    year: z.number().int().min(1990).max(2030).nullable().optional(),
    shift: z.string().max(40).default(""),
    questionType: z.enum(["mcq", "msq", "numerical"]).default("mcq"),
    difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
    marks: z.number().min(0).max(20).default(4),
    negativeMarks: z.number().min(0).max(10).default(1),
    stem: z.string().trim().min(8).max(4000),
    options: z.array(z.string().min(1)).default([]),
    correctAnswer: z.union([
      z.number(),
      z.string(),
      z.array(z.number().int().min(0).max(20)).min(1).max(20),
    ]),
    explanation: z.string().trim().min(4).max(4000),
    patternTag: z.string().trim().max(80).default("Conceptual"),
    tags: z.array(z.string().max(40)).max(12).default([]),
    externalKey: z.string().max(120).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.sourceType === "pyq" && !/^https:\/\/[^\s]+$/i.test(val.sourceUrl)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceUrl"],
        message: "Official PYQs require a verified https:// sourceUrl pointing to the official exam source.",
      });
    }
    if (val.sourceType === "pyq" && !val.year) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["year"],
        message: "Official PYQs require an exam year.",
      });
    }
    if (val.questionType === "mcq") {
      if (val.options.length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["options"], message: "MCQ questions require at least 2 options." });
      }
      if (typeof val.correctAnswer !== "number" || !Number.isInteger(val.correctAnswer) || val.correctAnswer < 0 || val.correctAnswer >= val.options.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: "MCQ correctAnswer must be a valid 0-based option index." });
      }
    } else if (val.questionType === "msq") {
      if (val.options.length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["options"], message: "MSQ questions require at least 2 options." });
      }
      if (!Array.isArray(val.correctAnswer) || val.correctAnswer.length === 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: "MSQ correctAnswer must be a non-empty array of option indices (e.g. [0, 2])." });
      } else {
        const seen = new Set<number>();
        for (const idx of val.correctAnswer) {
          if (!Number.isInteger(idx) || idx < 0 || idx >= val.options.length) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: `MSQ option index ${idx} is out of range.` });
          }
          if (seen.has(idx)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: `MSQ correctAnswer contains duplicate index ${idx}.` });
          }
          seen.add(idx);
        }
      }
    } else if (val.questionType === "numerical") {
      if (Array.isArray(val.correctAnswer)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: "Numerical correctAnswer must be a number or string, not an array." });
      } else if (String(val.correctAnswer).trim().length === 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["correctAnswer"], message: "Numerical correctAnswer cannot be empty." });
      }
    }
  });

export const createEdgeSchema = z.object({
  prerequisiteId: z.number().int().positive(),
  conceptId: z.number().int().positive(),
  weight: z.number().min(0.1).max(1.0).default(0.8),
  rationale: z.string().max(300).default(""),
});

export const createThreadSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  examId: z.number().int().positive().nullable().optional(),
  questionId: z.number().int().positive().nullable().optional(),
  conceptId: z.number().int().positive().nullable().optional(),
});

export const sendTutorMessageSchema = z.object({
  content: z.string().trim().min(1).max(4000),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  content: z.string().trim().min(1, "Content is required").max(8000),
  examId: z.number().int().positive().nullable().optional(),
  conceptId: z.number().int().positive().nullable().optional(),
  questionId: z.number().int().positive().nullable().optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  content: z.string().trim().min(1).max(8000).optional(),
});

export const logStudySessionSchema = z.object({
  examId: z.number().int().positive().nullable().optional(),
  label: z.string().trim().min(1).max(120).default("Focus Session"),
  durationSeconds: z.number().int().min(10).max(28800),
  mode: z.enum(["focus", "break"]).default("focus"),
});

export const explainMistakeSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.union([z.number(), z.string(), z.array(z.number().int().min(0).max(20))]),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["student", "admin"]),
});
