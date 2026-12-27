import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const schemaPath = path.resolve(process.cwd(), "./db/schema.sql");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(fs.readFileSync(schemaPath, "utf8"));
db.exec("PRAGMA foreign_keys = ON;");

const DIFF_B = { easy: -1.1, medium: 0.0, hard: 1.25 };

// Additional competitive exams requested: NDA, CDS, UPSC Prelims, SSC CGL, Banking (IBPS PO), Railway (RRB NTPC).
// IMPORTANT: All starter questions are explicitly stored with source_type = 'sample' (NOT official PYQs).
const EXTRA_EXAMS = [
  {
    slug: "nda",
    name: "NDA (National Defence Academy)",
    short_name: "NDA",
    category: "Defence",
    description: "UPSC defence entrance covering Mathematics and General Ability Test (English, Physics, Polity, History). Sample starter bank.",
    total_marks: 900,
    duration_minutes: 300,
    default_positive_marks: 2.5,
    default_negative_marks: 0.83,
    subjects: [
      {
        slug: "nda-math",
        name: "Mathematics",
        description: "Trigonometry, Matrices, Calculus, and Probability.",
        topics: [
          {
            slug: "trigonometry",
            name: "Trigonometry",
            weightage_hint: 1.5,
            concepts: [
              { slug: "trig-identities", name: "Trig Identities & Angles", summary: "Standard ratios, double-angle identities, heights and distances.", formula_notes: "sin²θ + cos²θ = 1; sin(2θ) = 2sinθcosθ; tan(A+B) = (tanA+tanB)/(1-tanAtanB)", difficulty_level: 2 },
              { slug: "inverse-trig", name: "Inverse Trigonometry", summary: "Principal value branches and composition identities.", formula_notes: "sin⁻¹x + cos⁻¹x = π/2 for x ∈ [-1,1]", difficulty_level: 3 },
            ],
          },
        ],
      },
      {
        slug: "nda-gat",
        name: "General Ability Test",
        description: "General Science, Indian Polity, History, and English Usage.",
        topics: [
          {
            slug: "gat-gk",
            name: "Defence GK & Polity",
            weightage_hint: 1.3,
            concepts: [
              { slug: "indian-constitution-basics", name: "Constitutional Basics", summary: "Preamble, Fundamental Rights, Directive Principles, Union Executive.", formula_notes: "Art 14-18 Equality; Art 19-22 Freedom; Art 32 Constitutional Remedies", difficulty_level: 2 },
            ],
          },
        ],
      },
    ],
    edges: [["trig-identities", "inverse-trig", 0.9, "Inverse trig simplifies directly via forward angle identities."]],
    questions: [
      { key: "nda-m-1", subject: "nda-math", topic: "trigonometry", concept: "trig-identities", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Standard Identity", tags: ["sample", "trig"], stem: "What is the value of sin²(30°) + cos²(30°) + tan²(45°)?", options: ["1", "2", "3", "3/2"], answer: 1, explanation: "Using sin²θ + cos²θ = 1, we get 1 + tan²(45°) = 1 + 1 = 2." },
      { key: "nda-m-2", subject: "nda-math", topic: "trigonometry", concept: "inverse-trig", year: 2023, shift: "Sample", difficulty: "medium", pattern: "Principal Branch", tags: ["sample", "inverse-trig"], stem: "Evaluate sin⁻¹(1/2) + cos⁻¹(1/2).", options: ["π/6", "π/3", "π/2", "π"], answer: 2, explanation: "For any x in [-1, 1], sin⁻¹(x) + cos⁻¹(x) = π/2." },
      { key: "nda-g-1", subject: "nda-gat", topic: "gat-gk", concept: "indian-constitution-basics", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Article Recall", tags: ["sample", "polity"], stem: "Which Article of the Indian Constitution guarantees the Right to Constitutional Remedies?", options: ["Article 14", "Article 19", "Article 21", "Article 32"], answer: 3, explanation: "Article 32 empowers citizens to approach the Supreme Court directly for enforcement of Fundamental Rights." },
    ],
  },
  {
    slug: "cds",
    name: "CDS (Combined Defence Services)",
    short_name: "CDS",
    category: "Defence",
    description: "UPSC graduate-level defence exam covering Elementary Mathematics, English, and General Knowledge. Sample starter bank.",
    total_marks: 300,
    duration_minutes: 360,
    default_positive_marks: 1,
    default_negative_marks: 0.33,
    subjects: [
      {
        slug: "cds-math",
        name: "Elementary Mathematics",
        description: "Number System, Algebra, Geometry, and Mensuration.",
        topics: [
          {
            slug: "number-system",
            name: "Number System",
            weightage_hint: 1.4,
            concepts: [
              { slug: "hcf-lcm", name: "HCF, LCM & Divisibility", summary: "Prime factorization, Euclidean algorithm, remainder rules.", formula_notes: "HCF(a,b) × LCM(a,b) = a × b", difficulty_level: 1 },
              { slug: "mensuration-3d", name: "3D Mensuration", summary: "Surface area and volume of cylinders, cones, spheres.", formula_notes: "V_sphere = (4/3)πr³; V_cone = (1/3)πr²h", difficulty_level: 2 },
            ],
          },
        ],
      },
      {
        slug: "cds-gk",
        name: "General Knowledge",
        description: "History, Geography, Economy, and Science.",
        topics: [
          {
            slug: "cds-geo",
            name: "Indian Geography",
            weightage_hint: 1.2,
            concepts: [
              { slug: "lat-long-time", name: "Latitude, Longitude & IST", summary: "Time zones, Tropic of Cancer, Indian Standard Meridian.", formula_notes: "15° longitude = 1 hour (1° = 4 minutes); IST = UTC+5:30 (82.5°E)", difficulty_level: 1 },
            ],
          },
        ],
      },
    ],
    edges: [["hcf-lcm", "mensuration-3d", 0.5, "Arithmetic factor cancellation speeds up π and ratio calculations."]],
    questions: [
      { key: "cds-m-1", subject: "cds-math", topic: "number-system", concept: "hcf-lcm", year: 2024, shift: "Sample", difficulty: "easy", pattern: "HCF-LCM Product", tags: ["sample", "hcf"], stem: "The HCF and LCM of two positive integers are 6 and 72 respectively. If one number is 18, what is the other number?", options: ["12", "18", "24", "36"], answer: 2, explanation: "Using a × b = HCF × LCM: 18 × b = 6 × 72 = 432 ⇒ b = 24." },
      { key: "cds-m-2", subject: "cds-math", topic: "number-system", concept: "mensuration-3d", year: 2023, shift: "Sample", difficulty: "medium", pattern: "Volume Ratio", tags: ["sample", "volume"], stem: "A solid sphere and a cylinder share the same radius R. If the cylinder's height equals 2R, what is the ratio of the volume of the sphere to the cylinder?", options: ["1:2", "2:3", "3:4", "1:3"], answer: 1, explanation: "V_sphere = (4/3)πR³ and V_cyl = πR²(2R) = 2πR³. Ratio = (4/3)/2 = 2/3 (2:3)." },
      { key: "cds-g-1", subject: "cds-gk", topic: "cds-geo", concept: "lat-long-time", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Standard Meridian", tags: ["sample", "ist"], stem: "Which longitude serves as the Indian Standard Time (IST) meridian (UTC+5:30)?", options: ["75.5° E", "80.0° E", "82.5° E", "90.0° E"], answer: 2, explanation: "Since 1° longitude equals 4 minutes, 5 hours 30 minutes (330 min) corresponds to 330/4 = 82.5° E." },
    ],
  },
  {
    slug: "upsc-prelims",
    name: "UPSC Civil Services Prelims",
    short_name: "UPSC Prelims",
    category: "Civil Services",
    description: "GS Paper I covering Indian Polity, Economy, Modern History, Geography, and Environment. Sample starter bank.",
    total_marks: 200,
    duration_minutes: 120,
    default_positive_marks: 2,
    default_negative_marks: 0.67,
    subjects: [
      {
        slug: "upsc-polity",
        name: "Indian Polity",
        description: "Parliament, Federalism, Judiciary, and Constitutional Bodies.",
        topics: [
          {
            slug: "parliament-bodies",
            name: "Parliament & Constitutional Bodies",
            weightage_hint: 1.6,
            concepts: [
              { slug: "money-bill-budget", name: "Money Bills & Budget", summary: "Article 110 definition, Lok Sabha supremacy, Consolidated Fund.", formula_notes: "Art 110: Money Bill; Art 112: Annual Financial Statement (Budget)", difficulty_level: 3 },
              { slug: "constitutional-bodies", name: "Constitutional Bodies", summary: "ECI, CAG, Finance Commission, UPSC independence safeguards.", formula_notes: "Art 148 CAG; Art 280 Finance Commission; Art 324 Election Commission", difficulty_level: 2 },
            ],
          },
        ],
      },
      {
        slug: "upsc-economy",
        name: "Indian Economy",
        description: "Monetary policy, inflation, fiscal deficit, and banking.",
        topics: [
          {
            slug: "monetary-policy",
            name: "Monetary Policy",
            weightage_hint: 1.5,
            concepts: [
              { slug: "rbi-tools", name: "RBI Monetary Tools", summary: "Repo rate, reverse repo, CRR, SLR, open market operations.", formula_notes: "Higher Repo Rate → higher borrowing cost → curbs demand-pull inflation", difficulty_level: 2 },
            ],
          },
        ],
      },
    ],
    edges: [["constitutional-bodies", "money-bill-budget", 0.6, "Understanding Article 148 audit scope clarifies budget authorization."]],
    questions: [
      { key: "upsc-p-1", subject: "upsc-polity", topic: "parliament-bodies", concept: "money-bill-budget", year: 2024, shift: "Sample", difficulty: "medium", pattern: "Constitutional Procedure", tags: ["sample", "parliament"], stem: "Who has the final authority to decide whether a Bill introduced in Parliament is a Money Bill under Article 110?", options: ["President of India", "Prime Minister", "Speaker of the Lok Sabha", "Finance Minister"], answer: 2, explanation: "Under Article 110(3) of the Constitution, the decision of the Speaker of the Lok Sabha is final on whether a Bill is a Money Bill." },
      { key: "upsc-p-2", subject: "upsc-polity", topic: "parliament-bodies", concept: "constitutional-bodies", year: 2023, shift: "Sample", difficulty: "easy", pattern: "Constitutional Article", tags: ["sample", "finance-commission"], stem: "Under which Article of the Indian Constitution is the Finance Commission constituted every five years?", options: ["Article 265", "Article 280", "Article 315", "Article 324"], answer: 1, explanation: "Article 280 mandates the President to constitute a Finance Commission to recommend Centre-State tax devolution." },
      { key: "upsc-e-1", subject: "upsc-economy", topic: "monetary-policy", concept: "rbi-tools", year: 2025, shift: "Sample", difficulty: "medium", pattern: "Inflation Control", tags: ["sample", "rbi"], stem: "To tighten liquidity and curb high inflation, the Reserve Bank of India (RBI) typically:", options: ["Lowers the Repo Rate", "Raises the Repo Rate and CRR", "Buys government securities in bulk", "Reduces SLR to zero"], answer: 1, explanation: "Raising the Repo Rate and Cash Reserve Ratio (CRR) raises borrowing costs and locks more cash away from lending, cooling money supply." },
    ],
  },
  {
    slug: "ssc-cgl",
    name: "SSC CGL (Combined Graduate Level)",
    short_name: "SSC CGL",
    category: "Government",
    description: "Staff Selection Commission Tier I/II covering Quant, Reasoning, English, and General Awareness. Sample starter bank.",
    total_marks: 200,
    duration_minutes: 60,
    default_positive_marks: 2,
    default_negative_marks: 0.5,
    subjects: [
      {
        slug: "ssc-quant",
        name: "Quantitative Aptitude",
        description: "Percentage, Profit & Loss, Time-Work, Ratio, and SI/CI.",
        topics: [
          {
            slug: "commercial-math",
            name: "Arithmetic & Percentages",
            weightage_hint: 1.5,
            concepts: [
              { slug: "percentages-profit", name: "Percentages & Profit/Loss", summary: "Successive percentage changes, markup, discount, margin.", formula_notes: "Net % = a + b + ab/100; SP = CP × (1 + Profit%/100)", difficulty_level: 1 },
              { slug: "time-and-work", name: "Time, Work & Pipes", summary: "LCM efficiency method, combined work, alternating shifts.", formula_notes: "Work = Efficiency × Time", difficulty_level: 2 },
            ],
          },
        ],
      },
      {
        slug: "ssc-reasoning",
        name: "General Intelligence",
        description: "Series, Coding-Decoding, Syllogisms, and Analogies.",
        topics: [
          {
            slug: "logical-series",
            name: "Series & Analogies",
            weightage_hint: 1.3,
            concepts: [
              { slug: "number-series", name: "Number Series Patterns", summary: "Squares, cubes, prime gaps, geometric jumps, second differences.", formula_notes: "Check first diff, second diff, then n²±k / n³±k", difficulty_level: 1 },
            ],
          },
        ],
      },
    ],
    edges: [["percentages-profit", "time-and-work", 0.6, "Fractional rate thinking carries straight from ratios into work rates."]],
    questions: [
      { key: "ssc-q-1", subject: "ssc-quant", topic: "commercial-math", concept: "percentages-profit", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Successive Change", tags: ["sample", "percent"], stem: "A price is first increased by 20% and then decreased by 20%. What is the net percentage change?", options: ["0% (No change)", "-4% (4% decrease)", "+4% (4% increase)", "-2% (2% decrease)"], answer: 1, explanation: "Using a + b + ab/100 = 20 - 20 + (20)(-20)/100 = -4%, i.e., a 4% net decrease." },
      { key: "ssc-q-2", subject: "ssc-quant", topic: "commercial-math", concept: "time-and-work", year: 2023, shift: "Sample", difficulty: "medium", pattern: "Combined Efficiency", tags: ["sample", "time-work"], stem: "A can finish a task in 12 days and B can finish it in 18 days. Working together, how many days will they take?", options: ["6.0 days", "7.2 days", "8.0 days", "15.0 days"], answer: 1, explanation: "LCM(12, 18) = 36 units. A does 3 units/day, B does 2 units/day. Together: 5 units/day ⇒ 36/5 = 7.2 days." },
      { key: "ssc-r-1", subject: "ssc-reasoning", topic: "logical-series", concept: "number-series", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Difference Series", tags: ["sample", "series"], stem: "Find the missing term in the series: 2, 6, 12, 20, 30, ?", options: ["38", "40", "42", "44"], answer: 2, explanation: "Terms are n(n+1): 1×2=2, 2×3=6, 3×4=12, 4×5=20, 5×6=30, so next is 6×7 = 42." },
    ],
  },
  {
    slug: "ibps-po",
    name: "Banking (IBPS PO)",
    short_name: "IBPS PO",
    category: "Banking",
    description: "Probationary Officer exam covering Quantitative Aptitude, Reasoning, English, and Banking Awareness. Sample starter bank.",
    total_marks: 100,
    duration_minutes: 60,
    default_positive_marks: 1,
    default_negative_marks: 0.25,
    subjects: [
      {
        slug: "bank-quant",
        name: "Quantitative Aptitude",
        description: "Compound Interest, Data Interpretation, Ratios, and Averages.",
        topics: [
          {
            slug: "bank-interest",
            name: "Interest & DI",
            weightage_hint: 1.5,
            concepts: [
              { slug: "si-ci", name: "Simple & Compound Interest", summary: "Annual/half-yearly compounding and 2-year SI-CI difference shortcut.", formula_notes: "CI - SI (2 yrs) = P × (R/100)²", difficulty_level: 2 },
            ],
          },
        ],
      },
      {
        slug: "bank-awareness",
        name: "Banking Awareness",
        description: "Payment systems, Basel norms, financial regulators.",
        topics: [
          {
            slug: "banking-systems",
            name: "Digital Payments & Regulators",
            weightage_hint: 1.3,
            concepts: [
              { slug: "payment-rails", name: "UPI, NEFT & RTGS", summary: "Settlement speeds, operating hours, minimum transaction limits.", formula_notes: "RTGS minimum: ₹2 lakh (24×7); NEFT: no minimum (24×7)", difficulty_level: 1 },
            ],
          },
        ],
      },
    ],
    edges: [],
    questions: [
      { key: "bank-q-1", subject: "bank-quant", topic: "bank-interest", concept: "si-ci", year: 2024, shift: "Sample", difficulty: "medium", pattern: "SI-CI Difference", tags: ["sample", "ci"], stem: "What is the difference between Compound Interest (compounded annually) and Simple Interest on ₹10,000 at 10% per annum for 2 years?", options: ["₹50", "₹100", "₹150", "₹200"], answer: 1, explanation: "2-year difference = P × (R/100)² = 10,000 × (0.1)² = ₹100." },
      { key: "bank-a-1", subject: "bank-awareness", topic: "banking-systems", concept: "payment-rails", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Payment Limit", tags: ["sample", "rtgs"], stem: "What is the minimum transaction amount required for a Real Time Gross Settlement (RTGS) transfer in India?", options: ["No minimum", "₹50,000", "₹1 lakh", "₹2 lakh"], answer: 3, explanation: "RTGS is designed for high-value instantaneous settlement and has a minimum transaction amount of ₹2 lakh." },
    ],
  },
  {
    slug: "rrb-ntpc",
    name: "Railway (RRB NTPC)",
    short_name: "RRB NTPC",
    category: "Railways",
    description: "Railway Recruitment Board CBT covering Mathematics, General Intelligence, and General Science. Sample starter bank.",
    total_marks: 100,
    duration_minutes: 90,
    default_positive_marks: 1,
    default_negative_marks: 0.33,
    subjects: [
      {
        slug: "rrb-math",
        name: "Mathematics",
        description: "Speed-Distance-Time, Trains, Ratio, and Averages.",
        topics: [
          {
            slug: "motion-trains",
            name: "Speed, Distance & Trains",
            weightage_hint: 1.5,
            concepts: [
              { slug: "relative-speed-trains", name: "Relative Speed & Trains", summary: "Unit conversion km/h ↔ m/s, crossing poles vs platforms.", formula_notes: "km/h × 5/18 = m/s; T = (L_train + L_platform) / Speed", difficulty_level: 2 },
            ],
          },
        ],
      },
      {
        slug: "rrb-science",
        name: "General Science",
        description: "Everyday Physics, Chemistry, and Life Sciences.",
        topics: [
          {
            slug: "science-units",
            name: "SI Units & Basic Laws",
            weightage_hint: 1.3,
            concepts: [
              { slug: "si-units", name: "SI Units & Instruments", summary: "Standard SI units for force, work, power, pressure, current.", formula_notes: "Power = Watt (J/s); Force = Newton; Pressure = Pascal (N/m²)", difficulty_level: 1 },
            ],
          },
        ],
      },
    ],
    edges: [],
    questions: [
      { key: "rrb-m-1", subject: "rrb-math", topic: "motion-trains", concept: "relative-speed-trains", year: 2024, shift: "Sample", difficulty: "easy", pattern: "Train Platform Time", tags: ["sample", "train"], stem: "A 150 m long train running at 54 km/h crosses a 250 m long platform. How many seconds does it take?", options: ["20 s", "26.67 s", "30 s", "32 s"], answer: 1, explanation: "Speed = 54 × (5/18) = 15 m/s. Total distance = 150 + 250 = 400 m. Time = 400 / 15 ≈ 26.67 s." },
      { key: "rrb-s-1", subject: "rrb-science", topic: "science-units", concept: "si-units", year: 2023, shift: "Sample", difficulty: "easy", pattern: "SI Unit Recall", tags: ["sample", "units"], stem: "What is the SI unit of electrical resistance?", options: ["Ampere", "Volt", "Ohm", "Watt"], answer: 2, explanation: "Resistance R = V/I has the SI unit Ohm (Ω)." },
    ],
  },
];

let inserted = 0;
db.exec("BEGIN");
try {
  // Ensure existing starter questions are honestly marked 'sample' (NEVER downgrade verified_official PYQs)
  db.prepare(
    "UPDATE questions SET source_type = 'sample' WHERE verification_status <> 'verified_official' AND (external_key LIKE 'jee-%' OR external_key LIKE 'gate-%' OR external_key LIKE 'neet-%')"
  ).run();

  const upsertExam = db.prepare(`
    INSERT INTO exams (slug, name, short_name, category, description, total_marks, duration_minutes, default_positive_marks, default_negative_marks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET name = excluded.name, short_name = excluded.short_name, description = excluded.description
  `);
  const upsertSubject = db.prepare(`
    INSERT INTO subjects (exam_id, slug, name, description, sort_order) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(exam_id, slug) DO UPDATE SET name = excluded.name
  `);
  const upsertTopic = db.prepare(`
    INSERT INTO topics (subject_id, slug, name, description, weightage_hint, sort_order) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(subject_id, slug) DO UPDATE SET name = excluded.name, weightage_hint = excluded.weightage_hint
  `);
  const upsertConcept = db.prepare(`
    INSERT INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(topic_id, slug) DO UPDATE SET name = excluded.name, summary = excluded.summary, formula_notes = excluded.formula_notes
  `);
  const insertEdge = db.prepare(`
    INSERT INTO concept_edges (prerequisite_id, concept_id, weight, rationale) VALUES (?, ?, ?, ?)
    ON CONFLICT(prerequisite_id, concept_id) DO UPDATE SET weight = excluded.weight, rationale = excluded.rationale
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO questions (
      exam_id, subject_id, topic_id, concept_id, source_type, year, shift,
      question_type, difficulty, difficulty_b, marks, negative_marks,
      stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json, external_key
    ) VALUES (?, ?, ?, ?, 'sample', ?, ?, 'mcq', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(external_key) DO UPDATE SET source_type = 'sample'
  `);

  for (const exam of EXTRA_EXAMS) {
    upsertExam.run(
      exam.slug, exam.name, exam.short_name, exam.category, exam.description,
      exam.total_marks, exam.duration_minutes, exam.default_positive_marks, exam.default_negative_marks
    );
    const examRow = db.prepare("SELECT id FROM exams WHERE slug = ?").get(exam.slug);
    const sIds = {}, tIds = {}, cIds = {};

    exam.subjects.forEach((subj, si) => {
      upsertSubject.run(examRow.id, subj.slug, subj.name, subj.description, si);
      const sRow = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = ?").get(examRow.id, subj.slug);
      sIds[subj.slug] = sRow.id;
      subj.topics.forEach((topic, ti) => {
        upsertTopic.run(sRow.id, topic.slug, topic.name, "", topic.weightage_hint, ti);
        const tRow = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?").get(sRow.id, topic.slug);
        tIds[topic.slug] = tRow.id;
        for (const c of topic.concepts) {
          upsertConcept.run(tRow.id, c.slug, c.name, c.summary, c.formula_notes, c.difficulty_level);
          const cRow = db.prepare("SELECT id FROM concepts WHERE topic_id = ? AND slug = ?").get(tRow.id, c.slug);
          cIds[c.slug] = cRow.id;
        }
      });
    });

    for (const [p, c, w, r] of exam.edges) {
      insertEdge.run(cIds[p], cIds[c], w, r);
    }

    for (const q of exam.questions) {
      const res = insertQuestion.run(
        examRow.id, sIds[q.subject], tIds[q.topic], cIds[q.concept], q.year, q.shift,
        q.difficulty, DIFF_B[q.difficulty] ?? 0, exam.default_positive_marks, exam.default_negative_marks,
        q.stem, JSON.stringify(q.options), JSON.stringify(q.answer), q.explanation, q.pattern, JSON.stringify(q.tags), q.key
      );
      if (res.changes > 0) inserted++;
    }
  }
  db.exec("COMMIT");
} catch (err) {
  db.exec("ROLLBACK");
  db.close();
  console.error("[seed-extra] Failed:", err);
  process.exit(1);
}

const totalExams = db.prepare("SELECT COUNT(*) c FROM exams").get().c;
const totalQ = db.prepare("SELECT COUNT(*) c FROM questions").get().c;
const totalFts = db.prepare("SELECT COUNT(*) c FROM questions_fts").get().c;
db.close();
console.log(`[seed-extra] Done! Total exams: ${totalExams}, Total questions: ${totalQ} (FTS: ${totalFts}), Upserted extra: ${inserted}`);
