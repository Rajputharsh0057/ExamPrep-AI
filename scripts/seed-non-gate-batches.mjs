import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const batchesDir = path.resolve(process.cwd(), "./db/pyq-batches");

if (!fs.existsSync(dbPath)) {
  console.error(`[seed-non-gate] Database not found at ${dbPath}`);
  process.exit(1);
}
if (!fs.existsSync(batchesDir)) {
  console.log("[seed-non-gate] No db/pyq-batches directory found; skipping.");
  process.exit(0);
}

function difficultyToB(d) {
  if (d === "easy") return -1.1;
  if (d === "hard") return 1.25;
  return 0.0;
}

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 5000;");

// Add NDA-only GAT taxonomy idempotently (NEVER touches GATE CSE!)
function ensureNdaGatTaxonomy() {
  const nda = db.prepare("SELECT id FROM exams WHERE slug = 'nda'").get();
  if (!nda) return;
  const gat = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = 'nda-gat'").get(nda.id);
  if (!gat) return;

  const insTopic = db.prepare(
    "INSERT OR IGNORE INTO topics (subject_id, slug, name, description, weightage_hint, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const findTopic = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?");
  const insConcept = db.prepare(
    "INSERT OR IGNORE INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level) VALUES (?, ?, ?, ?, '', ?)"
  );

  const ndaTopics = [
    {
      slug: "english-gat",
      name: "English Usage & Comprehension",
      desc: "Active/passive voice, direct/indirect speech, idioms, vocabulary, and grammar.",
      weight: 1.2,
      order: 2,
      concepts: [
        { slug: "grammar-usage-vocabulary", name: "Grammar, Voice, Narration & Vocabulary", summary: "Voice/speech transformation, idioms, one-word substitution, and standard usage.", diff: 2 },
      ],
    },
    {
      slug: "physics-gat",
      name: "Physics",
      desc: "Mechanics, heat & thermodynamics, optics, electricity, magnetism, and EM waves.",
      weight: 1.3,
      order: 3,
      concepts: [
        { slug: "mechanics-laws-of-motion", name: "Mechanics, Work-Energy & Gravitation", summary: "Pendulum, force vectors, momentum, impulse, equilibrium, buoyancy, and Kepler laws.", diff: 2 },
        { slug: "thermodynamics-heat", name: "Thermodynamics, Heat & Sound", summary: "Ideal gas laws, calorimetry, specific heat, phase change, and speed of sound.", diff: 2 },
        { slug: "optics-mirrors", name: "Ray Optics & Mirrors", summary: "Plane/spherical mirrors, periscopes, refraction, and image formation.", diff: 2 },
        { slug: "electrostatics-em-waves", name: "Electrostatics & Electromagnetic Waves", summary: "Corona discharge, lightning protection, and electromagnetic wave properties.", diff: 2 },
      ],
    },
    {
      slug: "chemistry-gat",
      name: "Chemistry",
      desc: "Atomic structure, chemical combinations, solutions, acids/bases, and applied chemistry.",
      weight: 1.0,
      order: 4,
      concepts: [
        { slug: "atoms-matter-bonding", name: "Atomic Structure & Allotropes", summary: "Ions, nucleons, electrons, isotopes, and thermodynamic stability of carbon allotropes.", diff: 2 },
        { slug: "solutions-colloids-reactions", name: "Mixtures, Colloids & Chemical Reactions", summary: "Colloids vs suspensions, Tyndall effect, separation techniques, conservation of mass, oxidation.", diff: 2 },
        { slug: "acids-bases-applied-chemistry", name: "Acids, Bases & Applied Chemistry", summary: "Arrhenius concept, fertilizers (superphosphate, nitrolim), and emulsion paints.", diff: 3 },
      ],
    },
    {
      slug: "biology-gat",
      name: "Biology & Life Sciences",
      desc: "Cell structure, human physiology, reproduction, and plant tissues.",
      weight: 1.0,
      order: 5,
      concepts: [
        { slug: "human-physiology-cells", name: "Human Physiology & Cell Biology", summary: "Alveoli, cardiac valves, lung volumes, meiosis, prokaryotic vs eukaryotic cells.", diff: 2 },
        { slug: "plant-biology-tissues", name: "Plant Tissues & Reproduction", summary: "Sclerenchyma, false fruits, ovule structure, and nucellus.", diff: 2 },
      ],
    },
    {
      slug: "geography-gat",
      name: "Geography & Earth Sciences",
      desc: "Physical geography, geomorphology, climatology, Indian resources, and ports.",
      weight: 1.1,
      order: 6,
      concepts: [
        { slug: "physical-geography-earth", name: "Earth Interior, Climate & Weathering", summary: "Seismic waves, crust, volcanoes, rock cycle, temperature inversion, cyclones, atmosphere.", diff: 2 },
        { slug: "indian-geography-resources", name: "Indian Geography, Climate & Resources", summary: "Rainfall zones, land use, mountain passes, ports, critical minerals, and RAD scheme.", diff: 2 },
      ],
    },
    {
      slug: "history-current-gat",
      name: "History & Current Affairs",
      desc: "Indian & world history, freedom movement, international organizations, and defence.",
      weight: 1.1,
      order: 7,
      concepts: [
        { slug: "indian-world-history", name: "Indian & World History", summary: "Harappan civilization, Jain sites, classical texts, Industrial/Russian revolutions, Rowlatt Act, Five-Year Plans.", diff: 2 },
        { slug: "current-affairs-defence", name: "Current Affairs, UN & Defence", summary: "Rescue operations, SDGs, UN peacekeeping, BrahMos, ASEAN, UNESCO, and sports.", diff: 2 },
      ],
    },
  ];

  for (const t of ndaTopics) {
    insTopic.run(gat.id, t.slug, t.name, t.desc, t.weight, t.order);
    const tRow = findTopic.get(gat.id, t.slug);
    for (const c of t.concepts) {
      insConcept.run(tRow.id, c.slug, c.name, c.summary, c.diff);
    }
  }

  // NDA Mathematics expanded topics (under nda -> nda-math, NEVER touches GATE CSE!)
  const mathSub = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = 'nda-math'").get(nda.id);
  if (mathSub) {
    const mathTopics = [
      {
        slug: "algebra-calculus-nda",
        name: "Algebra & Calculus",
        desc: "AP/GP, complex numbers, quadratics, P&C, matrices, sets, limits, derivatives, integrals, and DEs.",
        weight: 1.4,
        order: 2,
        concepts: [
          { slug: "sequences-complex-quadratics", name: "Sequences, Complex Numbers & Quadratics", summary: "AP/GP, cube roots of unity, quadratics, logarithms, and binomial approximations.", diff: 2 },
          { slug: "combinatorics-sets-matrices", name: "Sets, Combinatorics & Matrices", summary: "Permutations, combinations, sets/relations, determinants, adjoints, and matrix properties.", diff: 2 },
          { slug: "limits-derivatives-integrals", name: "Limits, Differentiation & Integration", summary: "Continuity, differentiability, maxima/minima, King's property, area under curves, and ODEs.", diff: 2 },
        ],
      },
      {
        slug: "geometry-vectors-nda",
        name: "Geometry, Vectors & Probability",
        desc: "2D/3D coordinate geometry, conic sections, vectors, probability, and statistics.",
        weight: 1.3,
        order: 3,
        concepts: [
          { slug: "coordinate-geometry-3d", name: "2D/3D Coordinate Geometry & Conics", summary: "Lines, circles, ellipses, hyperbolas, planes, and spheres.", diff: 2 },
          { slug: "vectors-probability-stats", name: "Vectors, Probability & Statistics", summary: "Dot/cross products, Bayes theorem, binomial distribution, regression, mean deviation, and SD.", diff: 2 },
        ],
      },
    ];
    for (const t of mathTopics) {
      insTopic.run(mathSub.id, t.slug, t.name, t.desc, t.weight, t.order);
      const tRow = findTopic.get(mathSub.id, t.slug);
      for (const c of t.concepts) {
        insConcept.run(tRow.id, c.slug, c.name, c.summary, c.diff);
      }
    }
  }
}

const findTax = db.prepare(`
  SELECT e.id AS eid, s.id AS sid, t.id AS tid, c.id AS cid
  FROM exams e
  JOIN subjects s ON s.exam_id = e.id AND s.slug = ?
  JOIN topics t ON t.subject_id = s.id AND t.slug = ?
  JOIN concepts c ON c.topic_id = t.id AND c.slug = ?
  WHERE e.slug = ?
`);

const insertQuestion = db.prepare(`
  INSERT INTO questions (
    exam_id, subject_id, topic_id, concept_id,
    source_type, source_note, source_url, verification_status,
    year, shift, question_type, difficulty, difficulty_b,
    marks, negative_marks, stem, options_json, correct_answer_json,
    explanation, pattern_tag, tags_json, external_key, created_by
  ) VALUES (?, ?, ?, ?, 'pyq', ?, ?, 'verified_official', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  ON CONFLICT(external_key) DO NOTHING
`);

const batchFiles = fs
  .readdirSync(batchesDir)
  .filter((f) => f.endsWith(".json") && f.includes("-batch-ng"))
  .sort();

let inserted = 0;
let skipped = 0;
let filesLoaded = 0;
let archivedNdaSamples = 0;

db.exec("BEGIN IMMEDIATE;");
try {
  ensureNdaGatTaxonomy();

  // Separate existing sample records clearly as archived for active non-GATE PYQ exams (NEVER deletes any rows/user history!)
  let archivedSamples = 0;
  for (const slug of ["nda", "jee-main"]) {
    const row = db.prepare("SELECT id FROM exams WHERE slug = ?").get(slug);
    if (!row) continue;
    const upd = db
      .prepare(`
        UPDATE questions
        SET year = NULL,
            shift = CASE WHEN shift = '' OR shift LIKE '%20%' THEN 'Archived Sample (Non-PYQ)' ELSE shift END,
            source_note = CASE
              WHEN source_note LIKE '[Archived Sample%' THEN source_note
              ELSE '[Archived Sample — NOT an Official PYQ] ' || source_note
            END,
            updated_at = datetime('now')
        WHERE exam_id = ? AND verification_status = 'sample_unverified'
          AND (year IS NOT NULL OR source_note NOT LIKE '[Archived Sample%')
      `)
      .run(row.id);
    archivedSamples += upd.changes;
  }
  archivedNdaSamples = archivedSamples;

  for (const file of batchFiles) {
    const batch = JSON.parse(fs.readFileSync(path.join(batchesDir, file), "utf8"));
    if (batch.imported !== true) continue;
    // Hard safety guard: NEVER allow this script to modify GATE CSE!
    if (batch.examSlug === "gate-cs" || batch.examId === 2) {
      throw new Error(`SAFETY ABORT: ${file} targets gate-cs; non-GATE importer refuses to touch GATE CSE.`);
    }
    if (!batch.officialPaperUrl?.startsWith("https://")) {
      throw new Error(`Missing valid https:// officialPaperUrl in ${file}`);
    }
    filesLoaded++;

    for (const q of batch.questions) {
      if (!q.externalKey || !q.stem || !q.explanation) {
        throw new Error(`Incomplete verified PYQ in ${file}: Q.${q.qNo ?? "?"}`);
      }
      const tax = findTax.get(q.subjectSlug, q.topicSlug, q.conceptSlug, batch.examSlug);
      if (!tax) {
        throw new Error(`Missing taxonomy for ${q.externalKey}: ${batch.examSlug}/${q.subjectSlug}/${q.topicSlug}/${q.conceptSlug}`);
      }
      const sourceNote = q.questionId
        ? `Official ${batch.authority} ${batch.exam} ${batch.shift} (${batch.examDate}), Q.${q.qNo} [QID ${q.questionId} → ${q.correctOptionId}] — verified against Official Final Answer Key (${batch.officialAnswerKeyUrl}).`
        : `Official ${batch.authority} ${batch.shift} (${batch.examDate}), Q.${q.qNo} — verified against Official Final Answer Key (${batch.officialAnswerKeyUrl}).`;
      const res = insertQuestion.run(
        tax.eid,
        tax.sid,
        tax.tid,
        tax.cid,
        sourceNote,
        batch.officialPaperUrl,
        batch.year,
        batch.shift,
        q.questionType || "mcq",
        q.difficulty || "medium",
        difficultyToB(q.difficulty),
        batch.marks ?? 4,
        batch.negativeMarks ?? 1.33,
        q.stem,
        JSON.stringify(q.options ?? []),
        JSON.stringify(q.correctAnswer),
        q.explanation,
        `Official ${batch.exam} ${batch.year}`,
        JSON.stringify([batch.examSlug, String(batch.year), q.topicSlug, "verified-pyq"]),
        q.externalKey
      );
      if (res.changes > 0) inserted++;
      else skipped++;
    }
  }
  db.exec("COMMIT;");
} catch (err) {
  try { db.exec("ROLLBACK;"); } catch {}
  db.close();
  console.error("[seed-non-gate] Failed:", err);
  process.exit(1);
}

const ndaCounts = db.prepare(`
  SELECT verification_status, COUNT(*) AS cnt
  FROM questions
  WHERE exam_id = (SELECT id FROM exams WHERE slug = 'nda')
  GROUP BY verification_status
`).all();
const jeeCounts = db.prepare(`
  SELECT verification_status, COUNT(*) AS cnt
  FROM questions
  WHERE exam_id = (SELECT id FROM exams WHERE slug = 'jee-main')
  GROUP BY verification_status
`).all();
const gateTotal = db.prepare("SELECT COUNT(*) AS c FROM questions WHERE exam_id = (SELECT id FROM exams WHERE slug = 'gate-cs')").get().c;
const grandTotal = db.prepare("SELECT COUNT(*) AS c FROM questions").get().c;
const ftsTotal = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c;
db.close();

console.log(JSON.stringify({
  filesLoaded,
  inserted,
  skipped,
  archivedSamples: archivedNdaSamples,
  ndaCounts,
  jeeCounts,
  gateTotal,
  grandTotal,
  ftsTotal,
}, null, 2));
