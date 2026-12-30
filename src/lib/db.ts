import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDatabasePath } from "./env";

type GlobalWithDb = typeof globalThis & {
  __examprepDb?: DatabaseSync;
  __examprepDbPath?: string;
};

const g = globalThis as GlobalWithDb;

function ensureSchema(db: DatabaseSync): void {
  const schemaPath = path.resolve(process.cwd(), "db", "schema.sql");
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Database schema file not found at ${schemaPath}`);
  }
  const hasMeta = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'schema_meta'")
    .get();
  const hasNotes = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'user_notes'")
    .get();
  if (!hasMeta || !hasNotes) {
    db.exec(fs.readFileSync(schemaPath, "utf8"));
  } else {
    db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  }

  // Non-destructive additive column migration for source_note (preserves all existing records)
  const cols = db.prepare("PRAGMA table_info(questions)").all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === "source_note")) {
    db.exec("ALTER TABLE questions ADD COLUMN source_note TEXT NOT NULL DEFAULT '';");
    db.prepare(
      "UPDATE questions SET source_note = ? WHERE source_type = 'sample' AND source_note = ''"
    ).run("ExamPrep AI starter sample question — NOT an official past exam paper.");
  }

  // Non-destructive additive columns for authentic PYQ verification & official source URL
  if (!cols.some((c) => c.name === "source_url")) {
    db.exec("ALTER TABLE questions ADD COLUMN source_url TEXT NOT NULL DEFAULT '';");
  }
  if (!cols.some((c) => c.name === "verification_status")) {
    db.exec(
      "ALTER TABLE questions ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'sample_unverified' CHECK (verification_status IN ('verified_official', 'sample_unverified', 'ai_practice'));"
    );
    db.exec(
      `UPDATE questions SET verification_status = CASE
         WHEN source_type = 'pyq' AND source_url <> '' THEN 'verified_official'
         WHEN source_type = 'practice' THEN 'ai_practice'
         ELSE 'sample_unverified'
       END`
    );
  }

  // Official verified PYQ portal/archive directory (no fabricated question extraction)
  db.exec(`
    CREATE TABLE IF NOT EXISTS official_pyq_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
      year INTEGER,
      session_label TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      authority TEXT NOT NULL,
      resource_type TEXT NOT NULL DEFAULT 'official_archive' CHECK (resource_type IN ('master_papers_portal', 'official_archive', 'official_pdf', 'answer_key')),
      official_url TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'pdf_only_not_extracted' CHECK (verification_status IN ('verified_official_link', 'pdf_only_not_extracted', 'extracted_verified')),
      notes TEXT NOT NULL DEFAULT '',
      checked_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(exam_id, official_url, title)
    );
    CREATE INDEX IF NOT EXISTS idx_official_pyq_sources_exam ON official_pyq_sources(exam_id, year DESC);
  `);

  // Non-destructive table CHECK rebuild to allow 'msq' in questions.question_type
  let rebuiltQuestions = false;
  const qTableSqlRow = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'questions'")
    .get() as { sql: string } | undefined;
  if (qTableSqlRow?.sql && !qTableSqlRow.sql.includes("'msq'")) {
    db.exec("PRAGMA foreign_keys = OFF;");
    db.exec("BEGIN IMMEDIATE;");
    try {
      db.exec(`
        DROP TRIGGER IF EXISTS questions_ai;
        DROP TRIGGER IF EXISTS questions_ad;
        DROP TRIGGER IF EXISTS questions_au;
        DROP TRIGGER IF EXISTS concepts_au_fts;
        DROP TRIGGER IF EXISTS topics_au_fts;
        DROP TRIGGER IF EXISTS subjects_au_fts;
        DROP TRIGGER IF EXISTS exams_au_fts;

        CREATE TABLE questions_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
          subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
          topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
          concept_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
          source_type TEXT NOT NULL DEFAULT 'sample' CHECK (source_type IN ('sample', 'pyq', 'practice')),
          source_note TEXT NOT NULL DEFAULT '',
          source_url TEXT NOT NULL DEFAULT '',
          verification_status TEXT NOT NULL DEFAULT 'sample_unverified' CHECK (verification_status IN ('verified_official', 'sample_unverified', 'ai_practice')),
          year INTEGER,
          shift TEXT NOT NULL DEFAULT '',
          question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'msq', 'numerical')),
          difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
          difficulty_b REAL NOT NULL DEFAULT 0.0,
          marks REAL NOT NULL DEFAULT 4,
          negative_marks REAL NOT NULL DEFAULT 1,
          stem TEXT NOT NULL,
          options_json TEXT NOT NULL DEFAULT '[]',
          correct_answer_json TEXT NOT NULL,
          explanation TEXT NOT NULL,
          pattern_tag TEXT NOT NULL DEFAULT 'Conceptual',
          tags_json TEXT NOT NULL DEFAULT '[]',
          external_key TEXT UNIQUE,
          created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        INSERT INTO questions_new (
          id, exam_id, subject_id, topic_id, concept_id, source_type, source_note, source_url, verification_status,
          year, shift, question_type, difficulty, difficulty_b, marks, negative_marks,
          stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json,
          external_key, created_by, created_at, updated_at
        )
        SELECT
          id, exam_id, subject_id, topic_id, concept_id, source_type, source_note, source_url, verification_status,
          year, shift, question_type, difficulty, difficulty_b, marks, negative_marks,
          stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json,
          external_key, created_by, created_at, updated_at
        FROM questions;

        DROP TABLE questions;
        ALTER TABLE questions_new RENAME TO questions;

        CREATE INDEX IF NOT EXISTS idx_questions_exam_year ON questions(exam_id, year);
        CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject_id);
        CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);
        CREATE INDEX IF NOT EXISTS idx_questions_concept ON questions(concept_id);
        CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty, difficulty_b);
        CREATE INDEX IF NOT EXISTS idx_questions_filter_combo ON questions(exam_id, subject_id, topic_id, difficulty);
        CREATE INDEX IF NOT EXISTS idx_questions_verification ON questions(verification_status, source_type);
        CREATE INDEX IF NOT EXISTS idx_questions_type ON questions(question_type);
      `);
      db.exec("COMMIT;");
      rebuiltQuestions = true;
    } catch (err) {
      try { db.exec("ROLLBACK;"); } catch {}
      throw err;
    } finally {
      db.exec("PRAGMA foreign_keys = ON;");
    }
  }

  seedOfficialPyqSources(db);
  seedExpandedTaxonomy(db);

  // Safe additive composite indexes for fast multi-facet question bank filtering
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_questions_filter_combo ON questions(exam_id, subject_id, topic_id, difficulty);
    CREATE INDEX IF NOT EXISTS idx_questions_verification ON questions(verification_status, source_type);
    CREATE INDEX IF NOT EXISTS idx_questions_type ON questions(question_type);
  `);

  // Non-destructive FTS5 upgrade: ensure metadata columns (concept_name, topic_name, subject_name, exam_name, year_text) are indexed
  const ftsCols = db.prepare("PRAGMA table_info(questions_fts)").all() as Array<{ name: string }>;
  const hasMetadataFts = ftsCols.some((c) => c.name === "concept_name") && ftsCols.some((c) => c.name === "topic_name");
  const qCountRow = db.prepare("SELECT COUNT(*) AS c FROM questions").get() as { c: number };
  const ftsCountRow = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get() as { c: number };
  if (rebuiltQuestions || !hasMetadataFts || qCountRow.c !== ftsCountRow.c) {
    db.exec(`
      DROP TRIGGER IF EXISTS questions_ai;
      DROP TRIGGER IF EXISTS questions_ad;
      DROP TRIGGER IF EXISTS questions_au;
      DROP TRIGGER IF EXISTS concepts_au_fts;
      DROP TRIGGER IF EXISTS topics_au_fts;
      DROP TRIGGER IF EXISTS subjects_au_fts;
      DROP TRIGGER IF EXISTS exams_au_fts;
      DROP TABLE IF EXISTS questions_fts;

      CREATE VIRTUAL TABLE questions_fts USING fts5(
        stem, explanation, pattern_tag, tags_json,
        concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note,
        tokenize='unicode61 remove_diacritics 2'
      );

      INSERT INTO questions_fts(
        rowid, stem, explanation, pattern_tag, tags_json,
        concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
      )
      SELECT
        q.id, q.stem, q.explanation, q.pattern_tag, q.tags_json,
        c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(q.year AS TEXT), ''), q.shift, q.source_note
      FROM questions q
      JOIN concepts c ON c.id = q.concept_id
      JOIN topics t ON t.id = q.topic_id
      JOIN subjects s ON s.id = q.subject_id
      JOIN exams e ON e.id = q.exam_id;

      CREATE TRIGGER questions_ai AFTER INSERT ON questions BEGIN
        INSERT INTO questions_fts(
          rowid, stem, explanation, pattern_tag, tags_json,
          concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
        )
        SELECT
          new.id, new.stem, new.explanation, new.pattern_tag, new.tags_json,
          c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(new.year AS TEXT), ''), new.shift, new.source_note
        FROM concepts c
        JOIN topics t ON t.id = new.topic_id
        JOIN subjects s ON s.id = new.subject_id
        JOIN exams e ON e.id = new.exam_id
        WHERE c.id = new.concept_id;
      END;

      CREATE TRIGGER questions_ad AFTER DELETE ON questions BEGIN
        DELETE FROM questions_fts WHERE rowid = old.id;
      END;

      CREATE TRIGGER questions_au AFTER UPDATE ON questions BEGIN
        DELETE FROM questions_fts WHERE rowid = old.id;
        INSERT INTO questions_fts(
          rowid, stem, explanation, pattern_tag, tags_json,
          concept_name, topic_name, subject_name, exam_name, year_text, shift, source_note
        )
        SELECT
          new.id, new.stem, new.explanation, new.pattern_tag, new.tags_json,
          c.name, t.name, s.name, e.name || ' ' || e.short_name, COALESCE(CAST(new.year AS TEXT), ''), new.shift, new.source_note
        FROM concepts c
        JOIN topics t ON t.id = new.topic_id
        JOIN subjects s ON s.id = new.subject_id
        JOIN exams e ON e.id = new.exam_id
        WHERE c.id = new.concept_id;
      END;

      CREATE TRIGGER concepts_au_fts AFTER UPDATE OF name ON concepts BEGIN
        UPDATE questions_fts SET concept_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE concept_id = new.id);
      END;

      CREATE TRIGGER topics_au_fts AFTER UPDATE OF name ON topics BEGIN
        UPDATE questions_fts SET topic_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE topic_id = new.id);
      END;

      CREATE TRIGGER subjects_au_fts AFTER UPDATE OF name ON subjects BEGIN
        UPDATE questions_fts SET subject_name = new.name WHERE rowid IN (SELECT id FROM questions WHERE subject_id = new.id);
      END;

      CREATE TRIGGER exams_au_fts AFTER UPDATE OF name, short_name ON exams BEGIN
        UPDATE questions_fts SET exam_name = new.name || ' ' || new.short_name WHERE rowid IN (SELECT id FROM questions WHERE exam_id = new.id);
      END;
    `);
  }
}

export function getDb(): DatabaseSync {
  const resolved = path.resolve(process.cwd(), getDatabasePath());
  if (g.__examprepDb && g.__examprepDbPath === resolved) {
    return g.__examprepDb;
  }
  if (g.__examprepDb) {
    try {
      g.__examprepDb.close();
    } catch {
      // ignore
    }
  }
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  ensureSchema(db);
  g.__examprepDb = db;
  g.__examprepDbPath = resolved;
  return db;
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}

export function seedOfficialPyqSources(db: DatabaseSync): void {
  const findExam = db.prepare("SELECT id FROM exams WHERE slug = ?");
  const insert = db.prepare(
    `INSERT OR IGNORE INTO official_pyq_sources
       (exam_id, year, session_label, title, authority, resource_type, official_url, verification_status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const gate = findExam.get("gate-cs") as { id: number } | undefined;
  if (gate) {
    insert.run(
      gate.id,
      2026,
      "CS-1 & CS-2",
      "GATE 2026 Official Master Question Papers & Answer Keys",
      "IIT Guwahati (GATE 2026 Organizing Institute)",
      "master_papers_portal",
      "https://gate2026.iitg.ac.in/download.html",
      "pdf_only_not_extracted",
      "Official GATE 2026 download portal hosting CS-1 & CS-2 master question paper PDFs and official answer keys. Individual questions are NOT auto-extracted until verified line-by-line against the official PDFs."
    );
    insert.run(
      gate.id,
      2026,
      "Portal & GOAPS",
      "GATE 2026 Official Information & Candidate Portal",
      "IIT Guwahati (GATE 2026 Organizing Institute)",
      "official_archive",
      "https://gate2026.iitg.ac.in/",
      "verified_official_link",
      "Official portal for GATE 2026 announcements, syllabus, GOAPS response sheets, and master paper links."
    );
  }

  const jee = findExam.get("jee-main") as { id: number } | undefined;
  if (jee) {
    insert.run(
      jee.id,
      null,
      "Archive",
      "JEE Main Official Archive (Past Notices, Bulletins & Papers)",
      "National Testing Agency (NTA)",
      "official_archive",
      "https://jeemain.nta.nic.in/document-category/archive/",
      "pdf_only_not_extracted",
      "Official NTA JEE Main archive directory containing past bulletins, public notices, and paper links. Individual shift questions are NOT auto-extracted until verified against official PDFs."
    );
    insert.run(
      jee.id,
      null,
      "Main Portal",
      "JEE Main Official Portal (Question Papers & Answer Keys)",
      "National Testing Agency (NTA)",
      "master_papers_portal",
      "https://jeemain.nta.nic.in/",
      "verified_official_link",
      "Official NTA portal for current and past JEE Main shift-wise question papers and provisional/final answer keys."
    );
  }
}

export function seedExpandedTaxonomy(db: DatabaseSync): void {
  const findExam = db.prepare("SELECT id FROM exams WHERE slug = ?");
  const insertSubject = db.prepare(
    "INSERT OR IGNORE INTO subjects (exam_id, slug, name, description, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  const findSubject = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = ?");
  const insertTopic = db.prepare(
    "INSERT OR IGNORE INTO topics (subject_id, slug, name, description, weightage_hint, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const findTopic = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?");
  const insertConcept = db.prepare(
    "INSERT OR IGNORE INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level) VALUES (?, ?, ?, ?, ?, ?)"
  );

  const ensureTree = (
    examSlug: string,
    subjects: Array<{
      slug: string;
      name: string;
      description: string;
      sortOrder: number;
      topics: Array<{
        slug: string;
        name: string;
        description: string;
        weightageHint: number;
        sortOrder: number;
        concepts: Array<{ slug: string; name: string; summary: string; difficultyLevel: number }>;
      }>;
    }>
  ) => {
    const exam = findExam.get(examSlug) as { id: number } | undefined;
    if (!exam) return;
    for (const s of subjects) {
      insertSubject.run(exam.id, s.slug, s.name, s.description, s.sortOrder);
      const sRow = findSubject.get(exam.id, s.slug) as { id: number } | undefined;
      if (!sRow) continue;
      for (const t of s.topics) {
        insertTopic.run(sRow.id, t.slug, t.name, t.description, t.weightageHint, t.sortOrder);
        const tRow = findTopic.get(sRow.id, t.slug) as { id: number } | undefined;
        if (!tRow) continue;
        for (const c of t.concepts) {
          insertConcept.run(tRow.id, c.slug, c.name, c.summary, "", c.difficultyLevel);
        }
      }
    }
  };

  // Missing GATE CSE subjects & topics
  ensureTree("gate-cs", [
    {
      slug: "operating-systems",
      name: "Operating Systems",
      description: "Processes, scheduling, concurrency, memory management, and file systems.",
      sortOrder: 2,
      topics: [
        {
          slug: "os-core",
          name: "Scheduling & Memory",
          description: "CPU scheduling, deadlocks, virtual memory, paging, and disk allocation.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "file-systems-disk-allocation", name: "File Systems & Disk Allocation", summary: "Contiguous, linked, and indexed allocation, inodes, and internal fragmentation.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "dbms",
      name: "DBMS",
      description: "Relational model, SQL, relational calculus, normalization, and transactions.",
      sortOrder: 3,
      topics: [
        {
          slug: "sql-relational-calculus",
          name: "SQL & Relational Calculus",
          description: "SQL queries, joins, nested subqueries, relational algebra, and tuple/domain calculus.",
          weightageHint: 1.2,
          sortOrder: 2,
          concepts: [
            { slug: "sql-queries-relational-calculus", name: "SQL Queries & Relational Calculus", summary: "SELECT/GROUP BY/nested queries, TRC/DRC expressions, and equivalence with relational algebra.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "computer-networks",
      name: "Computer Networks",
      description: "OSI/TCP-IP layering, data link control, routing, IP addressing, and transport protocols.",
      sortOrder: 4,
      topics: [
        {
          slug: "osi-data-link-layer",
          name: "OSI & Data Link Layer",
          description: "OSI/TCP-IP layer responsibilities, framing, error detection, and flow control.",
          weightageHint: 1.0,
          sortOrder: 2,
          concepts: [
            { slug: "osi-model-layer-functions", name: "OSI Model & Layer Functions", summary: "Responsibilities of Physical, Data Link, Network, Transport, and Application layers.", difficultyLevel: 2 },
          ],
        },
      ],
    },
    {
      slug: "compiler-design",
      name: "Compiler Design",
      description: "Lexical analysis, parsing, syntax-directed translation, and code optimization.",
      sortOrder: 5,
      topics: [
        {
          slug: "lexical-syntax-analysis",
          name: "Lexical & Syntax Analysis",
          description: "Tokenization, FIRST/FOLLOW, LL(1), LR(0), SLR, LALR, and CLR parsing.",
          weightageHint: 1.0,
          sortOrder: 1,
          concepts: [
            { slug: "ll1-lr-parsing", name: "LL(1) & LR Parsing", summary: "FIRST/FOLLOW sets, parse table conflicts, and bottom-up shift-reduce parsing.", difficultyLevel: 3 },
            { slug: "symbol-table-runtime", name: "Symbol Table & Runtime Environments", summary: "Symbol table usage across compiler phases, scoping, and activation records.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "intermediate-code-optimization",
          name: "Intermediate Code & Optimization",
          description: "Syntax-directed translation, three-address code, SSA, and liveness analysis.",
          weightageHint: 0.9,
          sortOrder: 2,
          concepts: [
            { slug: "sdt-three-address-code", name: "Syntax-Directed Translation & TAC", summary: "Synthesized/inherited attributes, DAGs, and local/global code optimizations.", difficultyLevel: 3 },
            { slug: "code-optimization-liveness", name: "Code Optimization & Liveness Analysis", summary: "Live variable analysis, register allocation, constant folding, and strength reduction.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "coa",
      name: "Computer Organization and Architecture (COA)",
      description: "Processor architecture, pipelining, memory hierarchy, and I/O systems.",
      sortOrder: 6,
      topics: [
        {
          slug: "pipelining-cpu-design",
          name: "Pipelining & CPU Design",
          description: "Instruction cycles, speedup, structural/data/control hazards, and forwarding.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "instruction-pipelining-hazards", name: "Instruction Pipelining & Hazards", summary: "Pipeline throughput, CPI with stalls, operand forwarding, and branch penalties.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "cache-memory-hierarchy",
          name: "Cache & Memory Hierarchy",
          description: "Direct/associative cache mapping, tag bits, write policies, and AMAT.",
          weightageHint: 1.2,
          sortOrder: 2,
          concepts: [
            { slug: "cache-mapping-amat", name: "Cache Mapping & AMAT", summary: "Tag/index/offset breakdown, hit ratio, write-through vs write-back, and AMAT.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "cpu-control-interrupts",
          name: "CPU Control & Interrupts",
          description: "Instruction cycle, control unit, interrupts, ISR sequencing, and DMA.",
          weightageHint: 1.0,
          sortOrder: 3,
          concepts: [
            { slug: "interrupt-handling-io", name: "Interrupt Handling & I/O", summary: "Asynchronous interrupts, PC saving, ISR vectoring, and programmed/DMA I/O.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "instruction-formats-isa",
          name: "Instruction Formats & ISA",
          description: "Machine instruction encoding, opcode/register/immediate fields, and addressing modes.",
          weightageHint: 1.0,
          sortOrder: 4,
          concepts: [
            { slug: "instruction-encoding-isa", name: "Instruction Formats & ISA", summary: "Opcode width, register specifiers, immediate operand sizing, and addressing modes.", difficultyLevel: 2 },
          ],
        },
      ],
    },
    {
      slug: "toc",
      name: "Theory of Computation (TOC)",
      description: "Finite automata, context-free grammars, Turing machines, and decidability.",
      sortOrder: 7,
      topics: [
        {
          slug: "automata-formal-languages",
          name: "Automata & Formal Languages",
          description: "DFA/NFA, regular expressions, Myhill-Nerode, and pumping lemma.",
          weightageHint: 1.1,
          sortOrder: 1,
          concepts: [
            { slug: "dfa-nfa-regex", name: "DFA, NFA & Regular Expressions", summary: "State minimization, closure properties, and regular language equivalence.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "turing-machines-decidability",
          name: "Turing Machines & Decidability",
          description: "CFG, PDA, recursive/recursively enumerable languages, and Rice's theorem.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "cfg-pda-decidability", name: "CFG, PDA & Decidability", summary: "Context-free ambiguity, halting problem, reductions, and decidability.", difficultyLevel: 4 },
          ],
        },
      ],
    },
    {
      slug: "discrete-mathematics",
      name: "Discrete Mathematics",
      description: "Logic, sets, relations, combinatorics, graph theory, and linear algebra basics.",
      sortOrder: 8,
      topics: [
        {
          slug: "logic-sets-relations",
          name: "Logic, Sets & Relations",
          description: "Propositional/first-order logic, equivalence relations, posets, and lattices.",
          weightageHint: 1.1,
          sortOrder: 1,
          concepts: [
            { slug: "propositional-predicate-logic", name: "Propositional & Predicate Logic", summary: "Truth tables, quantifiers, inference rules, and normal forms.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "combinatorics-graph-theory",
          name: "Combinatorics & Graph Theory",
          description: "Counting, recurrence relations, generating functions, connectivity, and coloring.",
          weightageHint: 1.2,
          sortOrder: 2,
          concepts: [
            { slug: "graph-theory-recurrences", name: "Graph Theory & Recurrences", summary: "Handshaking lemma, Euler/Hamilton graphs, planarity, and inclusion-exclusion.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "functions-sets-relations",
          name: "Functions, Sets & Relations",
          description: "Injective/surjective/bijective functions, compositions, equivalence relations, and posets.",
          weightageHint: 1.0,
          sortOrder: 3,
          concepts: [
            { slug: "functions-injective-surjective", name: "Functions & Surjectivity", summary: "Onto/into mappings, function composition properties, and cardinality.", difficultyLevel: 2 },
            { slug: "algebraic-structures-groups-monoids", name: "Algebraic Structures (Groups & Monoids)", summary: "Closure, associativity, identity, inverses, semigroups, monoids, and Abelian groups.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "engineering-mathematics",
      name: "Engineering Mathematics",
      description: "Linear algebra, calculus, and probability & statistics per official GATE CSE syllabus.",
      sortOrder: 9,
      topics: [
        {
          slug: "linear-algebra",
          name: "Linear Algebra",
          description: "Matrices, determinants, systems of linear equations, eigenvalues, and LU decomposition.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "linear-systems-matrices", name: "Systems of Linear Equations & Matrices", summary: "Rank, consistency, unique/infinite/no solution conditions, and determinants.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "calculus",
          name: "Calculus",
          description: "Limits, continuity, differentiability, mean value theorems, maxima/minima, and integration.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "limits-continuity-differentiability", name: "Limits, Continuity & Differentiability", summary: "One-sided limits, piecewise continuity, differentiability, and derivatives.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "probability-statistics",
          name: "Probability & Statistics",
          description: "Conditional probability, Bayes theorem, random variables, and standard distributions.",
          weightageHint: 1.1,
          sortOrder: 3,
          concepts: [
            { slug: "probability-distributions", name: "Conditional Probability & Distributions", summary: "Expectation, variance, uniform, normal, exponential, Poisson, and binomial distributions.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "digital-logic",
      name: "Digital Logic",
      description: "Boolean algebra, combinational/sequential circuits, and number representations per official GATE CSE syllabus.",
      sortOrder: 10,
      topics: [
        {
          slug: "number-rep-boolean",
          name: "Number Representations & Boolean Algebra",
          description: "Fixed/floating point, 1's/2's complement, sign extension, and Boolean minimization.",
          weightageHint: 1.1,
          sortOrder: 1,
          concepts: [
            { slug: "twos-complement-number-systems", name: "2's Complement & Number Systems", summary: "Signed binary arithmetic, range, overflow, and sign extension across bit widths.", difficultyLevel: 2 },
            { slug: "boolean-algebra-logic-functions", name: "Boolean Algebra & Logic Functions", summary: "Boolean identities, majority/threshold functions, duality, and canonical forms.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "combinational-sequential-circuits",
          name: "Combinational & Sequential Circuits",
          description: "Logic gates, K-maps, MUX/decoders, adders, flip-flops, and counters.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "logic-gates-kmaps-flipflops", name: "Logic Gates, K-Maps & Flip-Flops", summary: "Minimization, hazard-free circuits, state transitions, and timing analysis.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "programming-data-structures",
      name: "Programming & Data Structures",
      description: "C programming, recursion, linear structures, trees, heaps, and graphs per official GATE CSE syllabus.",
      sortOrder: 11,
      topics: [
        {
          slug: "trees-heaps-structures",
          name: "Trees, Heaps & Linear Structures",
          description: "Stacks, queues, linked lists, binary trees, BSTs, AVL trees, and binary heaps.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "bst-trees-traversals", name: "Binary Search Trees & Traversals", summary: "BST invariants, inorder/preorder/postorder traversals, skewed height, and search bounds.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "c-programming-pointers",
          name: "C Programming & Pointers",
          description: "Pointers, parameter passing, recursion, loops, arrays, and memory tracing in C.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "pointers-recursion-control-flow", name: "Pointers, Recursion & Control Flow", summary: "Call-by-value/pointer dereferencing, recursive call tracing, and digit/array loops.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "hashing-searching",
          name: "Hashing & Searching",
          description: "Hash functions, collision resolution, linear/quadratic probing, and double hashing.",
          weightageHint: 1.0,
          sortOrder: 3,
          concepts: [
            { slug: "double-hashing-open-addressing", name: "Double Hashing & Open Addressing", summary: "Probe sequences, clustering behavior, load factor, and slot computation.", difficultyLevel: 3 },
          ],
        },
      ],
    },
  ]);

  // Expand JEE Main subjects & topics (preserving existing Physics, Mathematics, Chemistry untouched)
  ensureTree("jee-main", [
    {
      slug: "physics",
      name: "Physics",
      description: "Mechanics, electromagnetism, optics, waves, and modern physics.",
      sortOrder: 1,
      topics: [
        {
          slug: "optics-waves",
          name: "Optics & Waves",
          description: "Ray optics, lenses, interference, diffraction, and standing waves.",
          weightageHint: 1.0,
          sortOrder: 4,
          concepts: [
            { slug: "ray-wave-optics", name: "Ray & Wave Optics", summary: "Mirror/lens formulas, YDSE interference, and polarization.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "organic-chemistry",
      name: "Organic Chemistry",
      description: "Reaction mechanisms, GOC, hydrocarbons, and functional group transformations.",
      sortOrder: 4,
      topics: [
        {
          slug: "goc",
          name: "General Organic Chemistry (GOC)",
          description: "Inductive/resonance effects, acidity-basicity, isomerism, and intermediates.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "electronic-effects-mechanisms", name: "Electronic Effects & Mechanisms", summary: "Inductive, mesomeric, hyperconjugation effects, and carbocation stability.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "hydrocarbons-functional-groups",
          name: "Hydrocarbons & Functional Groups",
          description: "SN1/SN2, E1/E2, aromatic substitution, aldehydes, ketones, and amines.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "carbonyl-aromatic-reactions", name: "Carbonyl & Aromatic Reactions", summary: "Nucleophilic addition, named reactions, and EAS directing groups.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "inorganic-chemistry",
      name: "Inorganic Chemistry",
      description: "Periodic trends, coordination chemistry, d/f-block, and p-block elements.",
      sortOrder: 5,
      topics: [
        {
          slug: "coordination-d-block",
          name: "Coordination Compounds & d-Block",
          description: "Werner theory, VBT, CFT, spectrochemical series, and isomerism.",
          weightageHint: 1.2,
          sortOrder: 1,
          concepts: [
            { slug: "cft-isomerism", name: "Crystal Field Theory & Isomerism", summary: "Octahedral/tetrahedral splitting, magnetic moment, and complex isomerism.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "periodic-p-block",
          name: "Periodic Properties & p-Block",
          description: "Ionization enthalpy, electron affinity, oxidation states, and bonding.",
          weightageHint: 1.0,
          sortOrder: 2,
          concepts: [
            { slug: "periodic-trends-bonding", name: "Periodic Trends & Bonding", summary: "Periodic anomalies, inert pair effect, and oxoacid trends.", difficultyLevel: 2 },
          ],
        },
      ],
    },
    {
      slug: "physical-chemistry",
      name: "Physical Chemistry",
      description: "Thermodynamics, equilibrium, electrochemistry, kinetics, and solutions.",
      sortOrder: 6,
      topics: [
        {
          slug: "thermo-equilibrium",
          name: "Thermodynamics & Equilibrium",
          description: "Enthalpy, entropy, Gibbs energy, Kp/Kc, buffers, and Ksp.",
          weightageHint: 1.1,
          sortOrder: 1,
          concepts: [
            { slug: "gibbs-equilibrium-constants", name: "Gibbs Energy & Equilibrium", summary: "First/second laws, Le Chatelier principle, and ionic equilibrium.", difficultyLevel: 3 },
          ],
        },
        {
          slug: "electrochemistry-kinetics",
          name: "Electrochemistry & Kinetics",
          description: "Nernst equation, Kohlrausch law, rate laws, and Arrhenius equation.",
          weightageHint: 1.1,
          sortOrder: 2,
          concepts: [
            { slug: "nernst-conductance-rates", name: "Nernst Equation & Rate Laws", summary: "Cell EMF, Faraday laws, reaction order, and activation energy.", difficultyLevel: 3 },
          ],
        },
      ],
    },
    {
      slug: "coordinate-geometry",
      name: "Coordinate Geometry",
      description: "Straight lines, circles, parabola, ellipse, and hyperbola.",
      sortOrder: 7,
      topics: [
        {
          slug: "lines-circles",
          name: "Straight Lines & Circles",
          description: "Slope forms, distance formulas, tangents, normals, and chords.",
          weightageHint: 1.1,
          sortOrder: 1,
          concepts: [
            { slug: "lines-circles-tangents", name: "Lines, Circles & Tangents", summary: "Point-line distance, family of lines, and tangent conditions.", difficultyLevel: 2 },
          ],
        },
        {
          slug: "conic-sections",
          name: "Conic Sections",
          description: "Standard equations, eccentricity, focus, directrix, and focal chords.",
          weightageHint: 1.2,
          sortOrder: 2,
          concepts: [
            { slug: "parabola-ellipse-hyperbola", name: "Parabola, Ellipse & Hyperbola", summary: "Parametric forms, eccentricity relations, and tangent equations.", difficultyLevel: 3 },
          ],
        },
      ],
    },
  ]);
}

export function resetDbForTests(): void {
  if (g.__examprepDb) {
    try {
      g.__examprepDb.close();
    } catch {
      // ignore
    }
  }
  g.__examprepDb = undefined;
  g.__examprepDbPath = undefined;
}
