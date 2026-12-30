/**
 * Minimal RFC-4180 CSV parser for Admin bulk question imports.
 * Handles quoted fields, escaped quotes (""), embedded commas and newlines.
 */
export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && input[i + 1] === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim().length > 0));
}

export function csvTextToQuestionInputs(csvText: string): Array<Record<string, unknown>> {
  const rows = parseCsvRows(csvText.trim());
  if (rows.length < 2) {
    throw new Error("CSV must contain a header row and at least one data row.");
  }

  const headers = rows[0].map((h) => h.trim());
  const required = ["examId", "subjectId", "topicId", "conceptId", "questionType", "difficulty", "stem", "correctAnswer", "explanation"];
  for (const col of required) {
    if (!headers.includes(col)) {
      throw new Error(`CSV is missing required column: ${col}`);
    }
  }

  const out: Array<Record<string, unknown>> = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const get = (key: string) => {
      const idx = headers.indexOf(key);
      return idx >= 0 ? (cells[idx] ?? "").trim() : "";
    };

    const questionType = get("questionType") || "mcq";
    const optionsRaw = get("options");
    const options =
      questionType === "numerical"
        ? []
        : optionsRaw
          ? optionsRaw.split("|").map((o) => o.trim()).filter((o) => o.length > 0)
          : [];

    const ansRaw = get("correctAnswer");
    let correctAnswer: number | number[] | string = ansRaw;
    if (questionType === "msq") {
      correctAnswer = ansRaw
        .split(/[,;|]/)
        .map((v) => Number(v.trim()))
        .filter((n) => Number.isInteger(n) && n >= 0);
    } else if (questionType === "mcq") {
      correctAnswer = Number(ansRaw);
    } else if (ansRaw !== "" && Number.isFinite(Number(ansRaw))) {
      correctAnswer = Number(ansRaw);
    }

    const yearRaw = get("year");
    const marksRaw = get("marks");
    const negRaw = get("negativeMarks");
    const tagsRaw = get("tags");
    const extRaw = get("externalKey");

    out.push({
      examId: Number(get("examId")),
      subjectId: Number(get("subjectId")),
      topicId: Number(get("topicId")),
      conceptId: Number(get("conceptId")),
      sourceType: get("sourceType") || "sample",
      sourceNote: get("sourceNote") || "",
      sourceUrl: get("sourceUrl") || "",
      year: yearRaw ? Number(yearRaw) : null,
      shift: get("shift") || "",
      questionType,
      difficulty: get("difficulty") || "medium",
      marks: marksRaw ? Number(marksRaw) : 2,
      negativeMarks: negRaw !== "" ? Number(negRaw) : 0,
      stem: get("stem"),
      options,
      correctAnswer,
      explanation: get("explanation"),
      patternTag: get("patternTag") || "Conceptual",
      tags: tagsRaw ? tagsRaw.split(/[,|]/).map((t) => t.trim()).filter(Boolean) : [],
      externalKey: extRaw || undefined,
    });
  }

  return out;
}

export const SAMPLE_CSV_TEMPLATE = [
  "examId,subjectId,topicId,conceptId,sourceType,sourceNote,sourceUrl,year,shift,questionType,difficulty,marks,negativeMarks,stem,options,correctAnswer,explanation,patternTag,tags,externalKey",
  '1,1,1,1,sample,"ExamPrep AI sample question — NOT an official PYQ",,,Sample Practice,mcq,easy,4,1,"A car moves at constant 20 m/s for 5 s. Distance covered?","50 m|80 m|100 m|120 m",2,"d = v * t = 20 * 5 = 100 m.","Uniform Motion","sample|physics|kinematics",csv-demo-001',
].join("\n");
