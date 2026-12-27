# Authentic PYQ Import Guide (GATE CSE & JEE Main)

This guide explains how to import **verified official previous-year questions (PYQs)** into ExamPrep AI safely using the **existing SQLite schema** and **Admin Studio**.

> **Zero-Fabrication Rule**
> - Use `sourceType: "pyq"` **only** after verifying the exact question text, options, marks, and answer against the **official PDF and official answer key**.
> - Never copy from unauthorized commercial coaching websites.
> - Never invent a question, answer key, year, shift, or URL.
> - Keep all existing `56` starter questions labeled **`Sample Question`** (`sample_unverified`).

---

## 1. Current Database Schema (`questions` + `official_pyq_sources`)

### Relevant columns in `questions` (`db/schema.sql`)
| Column | Type | Required on Import? | Notes |
| --- | --- | --- | --- |
| `exam_id` | `INTEGER` FK | Yes (`examId`) | `2` = GATE CS, `1` = JEE Main |
| `subject_id` | `INTEGER` FK | Yes (`subjectId`) | See ID tables below |
| `topic_id` | `INTEGER` FK | Yes (`topicId`) | See ID tables below |
| `concept_id` | `INTEGER` FK | Yes (`conceptId`) | See ID tables below |
| `source_type` | `TEXT` | Yes (`sourceType`) | `'sample'` \| `'pyq'` \| `'practice'` |
| `source_note` | `TEXT` | Recommended (`sourceNote`) | Citation note (e.g. `"Official IIT Guwahati GATE 2026 CS-1 Q.XX"`) |
| `source_url` | `TEXT` | **Required if `sourceType="pyq"`** | Must be a valid `https://` official URL |
| `verification_status` | `TEXT` | Auto-set by server | `'verified_official'` (when `pyq` + `https://` URL), `'ai_practice'` (`practice`), or `'sample_unverified'` (`sample`) |
| `year` | `INTEGER` | **Required if `sourceType="pyq"`** | Range `1990–2030` |
| `shift` | `TEXT` | Recommended (`shift`) | e.g. `"CS-1 (Forenoon)"`, `"Session 1 · Jan 22 Shift 1"` (max 40 chars) |
| `question_type` | `TEXT` | Yes (`questionType`) | `'mcq'` \| `'numerical'` *(MSQ not yet supported in schema)* |
| `difficulty` | `TEXT` | Yes (`difficulty`) | `'easy'` \| `'medium'` \| `'hard'` |
| `marks` | `REAL` | Yes (`marks`) | GATE: `1` or `2`; JEE Main: `4` |
| `negative_marks` | `REAL` | Yes (`negativeMarks`) | GATE MCQ: `0.33` (1-mark) or `0.67` (2-mark); NAT: `0`; JEE Main: `1` |
| `stem` | `TEXT` | Yes (`stem`) | Exact question text (`8–4000` chars) |
| `options_json` | `TEXT` (JSON array) | Yes (`options`) | `["opt A","opt B","opt C","opt D"]` for `mcq`; `[]` for `numerical` |
| `correct_answer_json` | `TEXT` | Yes (`correctAnswer`) | `0–3` (`0`=A, `1`=B, `2`=C, `3`=D) for `mcq`; number/string for `numerical` |
| `explanation` | `TEXT` | Yes (`explanation`) | Verified explanation (`4–4000` chars). If only an official key is published, cite the official answer key PDF & question number rather than inventing steps. |
| `pattern_tag` | `TEXT` | Optional (`patternTag`) | Short tag (max 80 chars), default `"Conceptual"` |
| `tags_json` | `TEXT` (JSON array) | Optional (`tags`) | Up to 12 tags, max 40 chars each |
| `external_key` | `TEXT UNIQUE` | **Strongly recommended** | Prevents duplicate imports (`ON CONFLICT(external_key) DO NOTHING`), e.g. `"gate-cs-2026-cs1-q01"` |

> **Current database counts:** `56` questions (`source_type='sample'`, `verification_status='sample_unverified'`), `0` verified official PYQs.

---

## 2. Exact Taxonomy IDs (Read From `data/examprep.db`)

### GATE Computer Science (`examId = 2`, slug: `gate-cs`)
| `subjectId` | Subject | `topicId` | Topic | `conceptId` | Concept |
| --- | --- | --- | --- | --- | --- |
| `4` | Algorithms | `8` | Complexity & Design | `18` | Asymptotic Analysis |
| `4` | Algorithms | `8` | Complexity & Design | `19` | Divide & Conquer |
| `4` | Algorithms | `8` | Complexity & Design | `20` | Dynamic Programming |
| `4` | Algorithms | `8` | Complexity & Design | `21` | Graph Algorithms |
| `5` | Operating Systems | `9` | Scheduling & Memory | `22` | Processes & Threads |
| `5` | Operating Systems | `9` | Scheduling & Memory | `23` | CPU Scheduling |
| `5` | Operating Systems | `9` | Scheduling & Memory | `24` | Deadlocks & Banker's |
| `5` | Operating Systems | `9` | Scheduling & Memory | `25` | Virtual Memory & Paging |
| `6` | DBMS | `10` | Normalization & Transactions | `26` | Keys & Functional Dependencies |
| `6` | DBMS | `10` | Normalization & Transactions | `27` | Normalization (1NF–BCNF) |
| `6` | DBMS | `10` | Normalization & Transactions | `28` | Transactions & Serializability |
| `7` | Computer Networks | `11` | IP & Transport Layer | `29` | IPv4 & CIDR Subnetting |
| `7` | Computer Networks | `11` | IP & Transport Layer | `30` | TCP Flow & Congestion Control |

### JEE Main (`examId = 1`, slug: `jee-main`)
| `subjectId` | Subject | `topicId` | Topic | `conceptId` | Concept |
| --- | --- | --- | --- | --- | --- |
| `1` | Physics | `1` | Mechanics | `1` | Kinematics |
| `1` | Physics | `1` | Mechanics | `2` | Newton's Laws & Friction |
| `1` | Physics | `1` | Mechanics | `3` | Work, Energy & Power |
| `1` | Physics | `1` | Mechanics | `4` | Rotational Motion |
| `1` | Physics | `2` | Electromagnetism | `5` | Electrostatics & Gauss Law |
| `1` | Physics | `2` | Electromagnetism | `6` | Current Electricity |
| `1` | Physics | `3` | Modern Physics | `7` | Photoelectric Effect & de Broglie |
| `2` | Mathematics | `4` | Calculus | `8` | Limits & Continuity |
| `2` | Mathematics | `4` | Calculus | `9` | Derivatives & Chain Rule |
| `2` | Mathematics | `4` | Calculus | `10` | Integration by Parts & Substitution |
| `2` | Mathematics | `4` | Calculus | `11` | Differential Equations |
| `2` | Mathematics | `5` | Algebra & Probability | `12` | Matrices & Determinants |
| `2` | Mathematics | `5` | Algebra & Probability | `13` | Conditional Probability & Bayes |
| `3` | Chemistry | `6` | Physical Chemistry | `14` | Chemical Thermodynamics |
| `3` | Chemistry | `6` | Physical Chemistry | `15` | Chemical Kinetics |
| `3` | Chemistry | `6` | Physical Chemistry | `16` | Chemical Equilibrium |
| `3` | Chemistry | `7` | Atomic Structure & Bonding | `17` | Hybridization & VSEPR |

---

## 3. Verified Official Archives Found

### GATE CSE (Official Organizing Institutes)
| Year | Authority | Papers | Official Portal |
| --- | --- | --- | --- |
| 2026 | IIT Guwahati | CS-1 & CS-2 Master Papers + Answer Keys | `https://gate2026.iitg.ac.in/download.html` |
| 2025 | IIT Roorkee | CS-1 (Forenoon) & CS-2 (Afternoon) Master Papers + Final Answer Keys | `https://gate2025.iitr.ac.in/` |
| 2024 | IISc Bangalore | CS-1 (Forenoon) & CS-2 (Afternoon) Master Papers + Final Answer Keys | `https://gate2024.iisc.ac.in/` |

> **Important GATE note:** Official Answer Keys follow the numbering of the **Master Question Paper**, which can differ from randomized candidate response sheet ordering.

### JEE Main (National Testing Agency — Official)
| Scope | Authority | Papers | Official Portal |
| --- | --- | --- | --- |
| Archive | NTA | Past public notices, bulletins, and archived papers | `https://jeemain.nta.nic.in/document-category/archive/` |
| Recent Cycles | NTA | Shift-wise B.E./B.Tech, B.Arch, B.Plan Question Papers & Final Answer Keys | `https://jeemain.nta.nic.in/` |

---

## 4. How to Import Verified Questions (Step by Step)

1. Download the official **Question Paper PDF** and **Final Answer Key PDF** from one of the official portals above.
2. Copy [pyq-import.template.json](./db/templates/pyq-import.template.json) to a new file (do **not** commit unverified placeholders).
3. Replace **every** `REPLACE_WITH_...` field with the exact verified text, options, answer (`0`-indexed for MCQ), marks, negative marks, year, shift, and `https://` official URL.
4. Give each question a unique `externalKey` (e.g. `gate-cs-2026-cs1-q01`).
5. Log in as an **admin** account and open **`/admin` → Questions → Bulk Import Questions (JSON)** (max `200` questions per batch; endpoint: `POST /api/admin/questions/import`).
   - Accepts either a JSON array `[ ... ]` or `{ "questions": [ ... ] }`.
   - Server validates every item with Zod (`createQuestionSchema`): rejects `sourceType: "pyq"` without a valid `https://` `sourceUrl` or `year`.
   - Uses a single transaction + `ON CONFLICT(external_key) DO NOTHING`, so rerunning the same import skips duplicates safely.
   - Automatically triggers SQLite FTS5 indexing so imported questions are immediately searchable on `/pyq`.
6. Open **`/pyq`**, filter by **Source: Official PYQs** and **Verification: Verified Official**, and click **`ORIGINAL SOURCE`** to verify the link works.

---

## 5. Notes & Current Limitations
- **MCQ, MSQ, and Numerical (NAT)** are all supported (`questionType: "mcq" | "msq" | "numerical"`). For MSQ, `correctAnswer` is a non-empty array of 0-based indices (e.g. `[0, 2]`), and grading requires an exact full-set match.
- **Expanded subjects & topics** are seeded automatically on startup for **GATE CSE** (`Compiler Design`, `Computer Organization and Architecture (COA)`, `Theory of Computation (TOC)`, `Discrete Mathematics`) and **JEE Main** (`Physics`, `Organic Chemistry`, `Inorganic Chemistry`, `Physical Chemistry`, `Coordinate Geometry`). Check `/api/exams/gate-cs` or `/api/exams/jee-main` for the newly assigned IDs.
- **Admin Studio** on `/admin` includes built-in MCQ, MSQ, and Numerical JSON template buttons documenting all required fields (`sourceUrl`, `year`, `questionType`, `correctAnswer`).
- **Remaining limitation:** Verified official PYQs still require checking against official IIT/NTA PDFs and final answer keys before importing — `0` official PYQs have been auto-extracted so nothing is fabricated.
