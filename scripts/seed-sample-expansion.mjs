import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const bankPath = path.resolve(process.cwd(), "./db/sample-banks/expanded-sample-bank-v2.json");

if (!fs.existsSync(dbPath)) {
  console.error(`[seed-sample-v2] Database not found at ${dbPath}`);
  process.exit(1);
}
if (!fs.existsSync(bankPath)) {
  console.log("[seed-sample-v2] No expanded sample bank JSON found; skipping.");
  process.exit(0);
}

function difficultyToB(d) {
  if (d === "easy") return -1.1;
  if (d === "hard") return 1.25;
  return 0.0;
}

const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
if (!Array.isArray(bank?.questions)) {
  console.error("[seed-sample-v2] Invalid bank JSON structure.");
  process.exit(1);
}

const db = new DatabaseSync(dbPath);
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 5000;");

const findTaxonomy = db.prepare(`
  SELECT e.id AS eid, s.id AS sid, t.id AS tid, c.id AS cid
  FROM exams e
  JOIN subjects s ON s.exam_id = e.id AND s.slug = ?
  JOIN topics t ON t.subject_id = s.id AND t.slug = ?
  JOIN concepts c ON c.topic_id = t.id AND c.slug = ?
  WHERE e.slug = ?
`);

// Ensure expanded JEE Main taxonomy exists before Next.js boot (fresh-disk deploys)
function ensureJeeExpandedTaxonomy() {
  const jee = db.prepare("SELECT id FROM exams WHERE slug = 'jee-main'").get();
  if (!jee) return;
  const insSub = db.prepare("INSERT OR IGNORE INTO subjects (exam_id, slug, name, description, sort_order) VALUES (?, ?, ?, ?, ?)");
  const getSub = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = ?");
  const insTop = db.prepare("INSERT OR IGNORE INTO topics (subject_id, slug, name, description, weightage_hint, sort_order) VALUES (?, ?, ?, ?, ?, ?)");
  const getTop = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?");
  const insCon = db.prepare("INSERT OR IGNORE INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level) VALUES (?, ?, ?, ?, '', ?)");

  const tree = [
    {
      slug: "physics",
      name: "Physics",
      desc: "Mechanics, electromagnetism, optics, waves, and modern physics.",
      order: 1,
      topics: [
        { slug: "optics-waves", name: "Optics & Waves", desc: "Ray optics, lenses, interference, diffraction, and standing waves.", w: 1.0, order: 4, concepts: [{ slug: "ray-wave-optics", name: "Ray & Wave Optics", summary: "Mirror/lens formulas, YDSE interference, and polarization.", diff: 3 }] },
      ],
    },
    {
      slug: "organic-chemistry",
      name: "Organic Chemistry",
      desc: "Reaction mechanisms, GOC, hydrocarbons, and functional group transformations.",
      order: 4,
      topics: [
        { slug: "goc", name: "General Organic Chemistry (GOC)", desc: "Inductive/resonance effects, acidity-basicity, isomerism, and intermediates.", w: 1.2, order: 1, concepts: [{ slug: "electronic-effects-mechanisms", name: "Electronic Effects & Mechanisms", summary: "Inductive, mesomeric, hyperconjugation effects, and carbocation stability.", diff: 3 }] },
        { slug: "hydrocarbons-functional-groups", name: "Hydrocarbons & Functional Groups", desc: "SN1/SN2, E1/E2, aromatic substitution, aldehydes, ketones, and amines.", w: 1.1, order: 2, concepts: [{ slug: "carbonyl-aromatic-reactions", name: "Carbonyl & Aromatic Reactions", summary: "Nucleophilic addition, named reactions, and EAS directing groups.", diff: 3 }] },
      ],
    },
    {
      slug: "inorganic-chemistry",
      name: "Inorganic Chemistry",
      desc: "Periodic trends, coordination chemistry, d/f-block, and p-block elements.",
      order: 5,
      topics: [
        { slug: "coordination-d-block", name: "Coordination Compounds & d-Block", desc: "Werner theory, VBT, CFT, spectrochemical series, and isomerism.", w: 1.2, order: 1, concepts: [{ slug: "cft-isomerism", name: "Crystal Field Theory & Isomerism", summary: "Octahedral/tetrahedral splitting, magnetic moment, and complex isomerism.", diff: 3 }] },
        { slug: "periodic-p-block", name: "Periodic Properties & p-Block", desc: "Ionization enthalpy, electron affinity, oxidation states, and bonding.", w: 1.0, order: 2, concepts: [{ slug: "periodic-trends-bonding", name: "Periodic Trends & Bonding", summary: "Periodic anomalies, inert pair effect, and oxoacid trends.", diff: 2 }] },
      ],
    },
    {
      slug: "physical-chemistry",
      name: "Physical Chemistry",
      desc: "Thermodynamics, equilibrium, electrochemistry, kinetics, and solutions.",
      order: 6,
      topics: [
        { slug: "thermo-equilibrium", name: "Thermodynamics & Equilibrium", desc: "Enthalpy, entropy, Gibbs energy, Kp/Kc, buffers, and Ksp.", w: 1.1, order: 1, concepts: [{ slug: "gibbs-equilibrium-constants", name: "Gibbs Energy & Equilibrium", summary: "First/second laws, Le Chatelier principle, and ionic equilibrium.", diff: 3 }] },
        { slug: "electrochemistry-kinetics", name: "Electrochemistry & Kinetics", desc: "Nernst equation, Kohlrausch law, rate laws, and Arrhenius equation.", w: 1.1, order: 2, concepts: [{ slug: "nernst-conductance-rates", name: "Nernst Equation & Rate Laws", summary: "Cell EMF, Faraday laws, reaction order, and activation energy.", diff: 3 }] },
      ],
    },
    {
      slug: "coordinate-geometry",
      name: "Coordinate Geometry",
      desc: "Straight lines, circles, parabola, ellipse, and hyperbola.",
      order: 7,
      topics: [
        { slug: "lines-circles", name: "Straight Lines & Circles", desc: "Slope forms, distance formulas, tangents, normals, and chords.", w: 1.1, order: 1, concepts: [{ slug: "lines-circles-tangents", name: "Lines, Circles & Tangents", summary: "Point-line distance, family of lines, and tangent conditions.", diff: 2 }] },
        { slug: "conic-sections", name: "Conic Sections", desc: "Standard equations, eccentricity, focus, directrix, and focal chords.", w: 1.2, order: 2, concepts: [{ slug: "parabola-ellipse-hyperbola", name: "Parabola, Ellipse & Hyperbola", summary: "Parametric forms, eccentricity relations, and tangent equations.", diff: 3 }] },
      ],
    },
  ];

  for (const s of tree) {
    insSub.run(jee.id, s.slug, s.name, s.desc, s.order);
    const sRow = getSub.get(jee.id, s.slug);
    for (const t of s.topics) {
      insTop.run(sRow.id, t.slug, t.name, t.desc, t.w, t.order);
      const tRow = getTop.get(sRow.id, t.slug);
      for (const c of t.concepts) {
        insCon.run(tRow.id, c.slug, c.name, c.summary, c.diff);
      }
    }
  }
}

const insertQuestion = db.prepare(`
  INSERT INTO questions (
    exam_id, subject_id, topic_id, concept_id,
    source_type, source_note, source_url, verification_status,
    year, shift, question_type, difficulty, difficulty_b,
    marks, negative_marks, stem, options_json, correct_answer_json,
    explanation, pattern_tag, tags_json, external_key, created_by
  ) VALUES (?, ?, ?, ?, 'sample', ?, '', 'sample_unverified', NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  ON CONFLICT(external_key) DO NOTHING
`);

let inserted = 0;
let skipped = 0;

db.exec("BEGIN IMMEDIATE;");
try {
  ensureJeeExpandedTaxonomy();
  for (const q of bank.questions) {
    if (!q.externalKey || !q.stem || !q.explanation) {
      throw new Error(`Incomplete sample question: ${q.externalKey ?? "(missing key)"}`);
    }
    const tax = findTaxonomy.get(q.subjectSlug, q.topicSlug, q.conceptSlug, q.examSlug);
    if (!tax) {
      throw new Error(`Missing taxonomy for ${q.externalKey}: ${q.examSlug}/${q.subjectSlug}/${q.topicSlug}/${q.conceptSlug}`);
    }
    const res = insertQuestion.run(
      tax.eid,
      tax.sid,
      tax.tid,
      tax.cid,
      q.sourceNote || "ExamPrep AI expanded sample practice question — NOT an official past exam paper.",
      q.shift || "Sample Practice",
      q.questionType || "mcq",
      q.difficulty || "medium",
      difficultyToB(q.difficulty),
      q.marks ?? 2,
      q.negativeMarks ?? 0,
      q.stem,
      JSON.stringify(q.options ?? []),
      JSON.stringify(q.correctAnswer),
      q.explanation,
      q.patternTag || "Conceptual",
      JSON.stringify(q.tags ?? ["sample"]),
      q.externalKey
    );
    if (res.changes > 0) inserted++;
    else skipped++;
  }
  db.exec("COMMIT;");
} catch (err) {
  try { db.exec("ROLLBACK;"); } catch {}
  db.close();
  console.error("[seed-sample-v2] Failed:", err);
  process.exit(1);
}

const totalQ = db.prepare("SELECT COUNT(*) AS c FROM questions").get().c;
const totalFts = db.prepare("SELECT COUNT(*) AS c FROM questions_fts").get().c;
const totalSample = db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'sample_unverified'").get().c;
const totalVerified = db.prepare("SELECT COUNT(*) AS c FROM questions WHERE verification_status = 'verified_official'").get().c;
db.close();
console.log(`[seed-sample-v2] Done: inserted=${inserted}, skipped=${skipped}, verified=${totalVerified}, sample=${totalSample}, total=${totalQ} (FTS=${totalFts}).`);
