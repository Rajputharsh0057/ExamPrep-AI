# Non-GATE Official PYQ Batch NG-4 Verification Report (IMPORTED & VERIFIED)

> **Status:** **IMPORTED & VERIFIED** into `data/examprep.db` on `2026-12-31` (local only — **NOT** committed, pushed, or deployed).
> **GATE CSE Lock:** Completely untouched (`411` rows: `392` verified + `19` sample; pre/post SHA-256 identical).

## 1. Sources & Official Answer Key

- **Authority:** National Testing Agency (NTA) — JEE (Main) 2026 Session 2 (B.E./B.Tech)
- **Official Final Answer Key PDF (released 20-04-2026, 18 pages):**
  `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260420409057044.pdf`
  - Page 2: `02.04.2026 Shift: Second` (`QID 691121151–691121225`, **0** dropped)
  - Page 3: `04.04.2026 Shift: First` (`QID 695278226–695278300`, **1** dropped: `695278261`)
  - Page 4: `04.04.2026 Shift: Second` (`QID 695278376–695278450`, **0** dropped)

## 2. Batch Breakdown (NG-4A, NG-4B, NG-4C)

| Batch | Shift | Official Question Paper PDF | Imported | MCQ | Numerical | Pending Diagrams | Dropped | Total Accounted |
|---|---|---|---:|---:|---:|---:|---:|---:|
| **NG-4A** | 2 Apr 2026 Shift 2 (Session 2) | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409481957146.pdf` | **64** | 51 | 13 | 11 | 0 | 75 / 75 |
| **NG-4B** | 4 Apr 2026 Shift 1 (Session 2) | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/202604091916616339.pdf` | **62** | 48 | 14 | 12 | 1 | 75 / 75 |
| **NG-4C** | 4 Apr 2026 Shift 2 (Session 2) | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409432593766.pdf` | **62** | 48 | 14 | 13 | 0 | 75 / 75 |
| **NG-4 Total** | **3 Shifts** | — | **188** | **147** | **41** | **36** | **1** | **225 / 225** |

Batch JSON files saved under `db/pyq-batches/`:
- `jee-main-2026-apr2-s2-batch-ng4a.json` (`imported: true`)
- `jee-main-2026-apr4-s1-batch-ng4b.json` (`imported: true`)
- `jee-main-2026-apr4-s2-batch-ng4c.json` (`imported: true`)

## 3. Excluded Items

### Dropped Question (1)
- **NG-4B Q.36 (`QID 695278261`)** — Explicitly marked **`Dropped`** in the official NTA Final Answer Key (page 3, `04.04.2026 Shift: First`). Verified `0` references leaked into `questions`.

### Pending Diagram / Graph / Structure Review (36)
- **NG-4A (11):** Q.28 (`691121178`), Q.30 (`691121180`), Q.41 (`691121191`), Q.42 (`691121192`), Q.50 (`691121200`), Q.57 (`691121207`), Q.63 (`691121213`), Q.66 (`691121216`), Q.67 (`691121217`), Q.68 (`691121218`), Q.75 (`691121225`)
- **NG-4B (12):** Q.32 (`695278257`), Q.38 (`695278263`), Q.39 (`695278264`), Q.42 (`695278267`), Q.43 (`695278268`), Q.45 (`695278270`), Q.64 (`695278289`), Q.66 (`695278291`), Q.67 (`695278292`), Q.68 (`695278293`), Q.70 (`695278295`), Q.72 (`695278297`)
- **NG-4C (13):** Q.35 (`695278410`), Q.37 (`695278412`), Q.48 (`695278423`), Q.53 (`695278428`), Q.54 (`695278429`), Q.61 (`695278436`), Q.63 (`695278438`), Q.64 (`695278439`), Q.65 (`695278440`), Q.66 (`695278441`), Q.67 (`695278442`), Q.68 (`695278443`), Q.70 (`695278445`)

## 4. Transactional Note on Official Key Fidelity

- **NG-4B Q.19 (`QID 695278244`)** and **NG-4B Q.54 (`QID 695278279`)** preserve the exact verbatim wording and exact official NTA Final Answer Key option IDs (`695278839` and `695278951` respectively), with transparent notes in their explanations. No answers were altered or guessed.

## 5. Backup, Idempotency & Integrity Proof

- **Pre-NG4 Backup:** `data/backup-pre-ng4-20261231.db` (`2,723,840` bytes)
- **Idempotency (`node scripts/seed-non-gate-batches.mjs`):**
  - Pass 1: `filesLoaded: 7`, `inserted: 188`, `skipped: 334`, `grandTotal: 1103`, `ftsTotal: 1103`
  - Pass 2: `filesLoaded: 7`, `inserted: 0`, `skipped: 522`, `grandTotal: 1103`, `ftsTotal: 1103`
- **GATE CSE Lock SHA-256 (`SELECT * FROM questions WHERE exam_id = 2 ORDER BY id`):**
  - Pre-NG4:  `3d84d96216a7d61d787ac16fd1147430e6ab5c69adb7fabe8ea69130774a4a96` (`411` rows)
  - Post-NG4: `3d84d96216a7d61d787ac16fd1147430e6ab5c69adb7fabe8ea69130774a4a96` (`411` rows) — **MATCH = TRUE**
- **User Data Tables (Pre vs Post):** `users: 1`, `sessions: 1`, `question_attempts: 17`, `bookmarks: 1`, `user_notes: 1`, `test_sessions: 3`, `test_items: 16`, `revision_cards: 12`, `revision_logs: 2`, `study_sessions: 1`, `study_events: 17`, `tutor_threads: 7`, `tutor_messages: 6` — **delta = 0 across every non-`questions` table**
- **Database Integrity:** `PRAGMA integrity_check = ok`, `PRAGMA foreign_key_check = []`, `ftsMissing = 0`, `droppedLeak = 0`, `dupExtKeys = []`, `dupStemOpts = 0`, `badOfficialUrls = 0`, `missingExplanations = 0`.
- **Scoring Metadata:** All `188` NG-4 questions verified with `year = 2026`, `marks = 4`, `negative_marks = 1`, `verification_status = 'verified_official'`.

## 6. Post-NG4 Database Totals

| Exam | Total | Verified Official PYQ | Archived / Sample | AI Practice |
|---|---:|---:|---:|---:|
| **GATE Computer Science** *(locked)* | **411** | 392 | 19 | 0 |
| **JEE Main (Engineering)** | **302** | **256** | 46 | 0 |
| **NDA (National Defence Academy)** | **284** | 266 | 18 | 0 |
| **NEET UG (Medical)** | **20** | 0 | 20 | 0 |
| **CDS (Combined Defence Services)** | **18** | 0 | 18 | 0 |
| **UPSC Civil Services Prelims** | **18** | 0 | 18 | 0 |
| **SSC CGL (Combined Graduate Level)** | **18** | 0 | 18 | 0 |
| **Banking (IBPS PO)** | **16** | 0 | 16 | 0 |
| **Railway (RRB NTPC)** | **16** | 0 | 16 | 0 |
| **Grand Total** | **1,103** | **914** | **189** | **0** |

*Note: `QUESTION_BANK_REPORT.md` lists `dupStems = 1` because `NDA GAT Q.36–40` share the verbatim official prompt `"Select the grammatically correct sentence:"` with 5 distinct option sets (`0` duplicate `(stem, options_json)` pairs across all `1,103` rows).*
