# Non-GATE Official PYQ Batch NG-2 Verification Report

> **LOCKED CONSTRAINT:** **GATE CSE is byte-for-byte untouched** (`411` total = `392` `verified_official` + `19` `sample_unverified`, SHA-256 `ee4e45b927d3297232c6cc51057aac96707ddc09d69d0baf1a482c36d1b2241c`).
> **Pre-NG2 Backup:** `data/backup-pre-ng2-20261230.db` (`1,863,680` bytes).
> **Git / Render Status:** **NO commit, push, or Render deployment performed.**

---

## 1. What Was Imported in Batch NG-2 (`+229` New Verified Official PYQs)

| Batch File | Paper / Session | Official Source PDF | Official Final Answer Key PDF | Marking | Count |
|---|---|---|---|---|---:|
| [nda-2026-1-gat-batch-ng2a.json](./db/pyq-batches/nda-2026-1-gat-batch-ng2a.json) | **NDA & NA (I) 2026 — GAT (Series A)**, `Q.1–45`, `Q.87–150` | `https://www.upsc.gov.in/uploads/2026/07/QP-NDA-NA-I-26-GENERAL-ABILITY-TEST-130426.pdf` | `https://www.upsc.gov.in/uploads/2026/12/AnsKey-NDANAExam-I-2026-GeneralAbilityTest-021226-1.pdf` (`0` dropped) | `+4 / -1.33` | **109** |
| [nda-2026-1-math-batch-ng2b.json](./db/pyq-batches/nda-2026-1-math-batch-ng2b.json) | **NDA & NA (I) 2026 — Mathematics (Series A)**, `Q.1–120` | `https://www.upsc.gov.in/uploads/2026/07/QP-NDA-NA-I-26-MATHEMATICS-130426.pdf` | `https://www.upsc.gov.in/uploads/2026/12/AnsKey-NDANAExam-I-2026-Mathematics-021226.pdf` (`0` dropped) | `+2.5 / -0.83` | **120** |
| *(Already imported in NG-1)* | **NDA & NA (I) 2026 — GAT (Series A)**, `Q.46–71`, `Q.76–86` | *(same official GAT QP)* | *(same official GAT Final Key)* | `+4 / -1.33` | **37** |
| **Total Verified Official NDA PYQs** | **NDA & NA (I) 2026** (`12-04-2026`) | `www.upsc.gov.in` | `www.upsc.gov.in` | — | **266** |

### Accounting Summary — NDA & NA (I) 2026 (270 Total Official Questions)
- **Paper-II GAT (`150` Qs):** **`146`** imported (`37` NG-1 + `109` NG-2A) + **`4`** pending diagram review (`Q.72, Q.73, Q.74, Q.75` — excluded) = **`150 / 150`** (`100%`).
- **Paper-I Mathematics (`120` Qs):** **`120`** imported (`NG-2B`) + **`0`** diagrams + **`0`** dropped = **`120 / 120`** (`100%`).
- **Honest Official Key Notes Preserved:**
  - **GAT Q.58** (NG-1): Preserves official UPSC Final Key **`A`** with a brief Galilean-frame kinematics note.
  - **Math Q.67** (NG-2B): Preserves official UPSC Final Key **`C`** with a brief algebraic note (`|b|=1, |a|=|c|` strictly from `a×b=c, b×c=a`).

---

## 2. Updated Exam-Wise Counts (Live SQLite `data/examprep.db`)

| Exam | Total | Verified Official PYQs | Archived / Sample (Non-PYQ) | Change from NG-1 |
|---|---:|---:|---:|---|
| **GATE CS** *(locked)* | **411** | **392** | 19 | **0 (SHA-256 unchanged!)** |
| **NDA** | **284** | **266** | 18 *(archived, `year=NULL`)* | **`+229` verified official PYQs!** |
| **JEE Main** | 46 | 0 | 46 | 0 |
| **NEET UG** | 20 | 0 | 20 | 0 |
| **CDS** | 18 | 0 | 18 | 0 |
| **UPSC Prelims** | 18 | 0 | 18 | 0 |
| **SSC CGL** | 18 | 0 | 18 | 0 |
| **IBPS PO** | 16 | 0 | 16 | 0 |
| **RRB NTPC** | 16 | 0 | 16 | 0 |
| **Grand Total** | **847** | **658** | **189** | **`+229` verified official PYQs** |

---

## 3. Sample Question Separation in Official PYQ Bank (`/pyq`)
- `/pyq` now **defaults to `verificationStatus = "verified_official"`**, and clicking **Clear filters** resets back to `"verified_official"`.
- Result: **Only the `658` Verified Official PYQs** (`392` GATE CSE + `266` NDA) appear in the Official PYQ Bank by default. **Zero sample questions are shown there.**
- All `189` existing sample rows (including the `18` archived NDA sample rows with `year = NULL` and `[Archived Sample — NOT an Official PYQ]`) remain intact in SQLite to preserve every user attempt, bookmark, note, test item, revision card, and AI tutor thread.

---

## 4. Deduplication & Integrity Checks
- **Idempotency Test (`scripts/seed-non-gate-batches.mjs`):**
  - Pass 1: `filesLoaded=3, inserted=229, skipped=37, ndaVerified=266, gateTotal=411, grandTotal=847, ftsTotal=847`
  - Pass 2: `filesLoaded=3, inserted=0, skipped=266, ndaVerified=266, gateTotal=411, grandTotal=847, ftsTotal=847`
- **NG-2 Verified PYQ Audit:** `bad_source_type=0`, `bad_url=0`, `bad_year=0`, `bad_options=0`, `bad_ans=0`, `short_exp=0`, `leaked_diagrams=0`
- **Duplicate Check:** `dupKeys=0`, `0` duplicate `(stem, options_json)` pairs *(note: `NDA GAT Q.36–Q.40` are 5 genuinely distinct sentence-correction questions that share the official instruction prompt `"Select the grammatically correct sentence:"` — preserved verbatim without altering official wording)*.
- **FTS5 Sync:** `847 / 847` synced.
