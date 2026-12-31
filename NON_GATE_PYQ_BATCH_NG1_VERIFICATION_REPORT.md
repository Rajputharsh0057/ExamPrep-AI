# Non-GATE Official PYQ Audit & Batch NG-1 Verification Report

> **LOCKED CONSTRAINT:** **GATE CSE is 100% untouched** (`411` total = `392` `verified_official` + `19` `sample_unverified`). Zero GATE questions, sources, answers, counts, or records will be modified.
> **Database Status:** **NO IMPORT EXECUTED YET.** Awaiting your approval of Batch NG-1 below.

---

## 1. Non-GATE Exams Audit (`data/examprep.db` — Read-Only)

| Exam | Slug | Current Total | Verified Official PYQs | Sample (Non-PYQ) | Official Archive Availability | Realistic Target |
|---|---|---:|---:|---:|---|---|
| **JEE Main** | `jee-main` | 46 | **0** | 46 | Partial (`jeemain.nta.nic.in`, needs paired Final Answer Key PDFs) | 300–400 (with paired NTA keys) |
| **NEET UG** | `neet-ug` | 20 | **0** | 20 | Partial (`neet.nta.nic.in` / `nta.gov.in`, needs paired Booklet + Final Key) | 300–400 (with paired NTA keys) |
| **NDA** | `nda` | 18 | **0** | 18 | **YES — Live official PDFs + Final Keys on `www.upsc.gov.in/uploads/`** | **300–400 achievable** |
| **CDS** | `cds` | 18 | **0** | 18 | **YES — Live official QPs on `www.upsc.gov.in/uploads/`** (awaiting final keys) | **300–400 achievable** |
| **UPSC Prelims** | `upsc-prelims` | 18 | **0** | 18 | **YES — Live official QPs on `www.upsc.gov.in/uploads/`** (CSP 2025/2026 QPs found; keys posted post-cycle) | **300–400 achievable** |
| **SSC CGL** | `ssc-cgl` | 18 | **0** | 18 | **No permanent public master PDF archive** (4–7 day login window only) | Cannot verify from public official archive |
| **IBPS PO** | `ibps-po` | 16 | **0** | 16 | **Strict non-disclosure** (IBPS never releases papers or answer keys) | **0 officially possible** |
| **RRB NTPC** | `rrb-ntpc` | 16 | **0** | 16 | **No permanent public master PDF archive** (login window only) | Cannot verify from public official archive |

### Live Verified Official PDF Pairs Downloaded Right Now (`www.upsc.gov.in`)
- **NDA & NA (I) 2026 — GAT (Code 02, Exam Date `12-04-2026`, Series A, 150 Qs, `0` dropped):**
  - QP PDF: `https://www.upsc.gov.in/uploads/2026/07/QP-NDA-NA-I-26-GENERAL-ABILITY-TEST-130426.pdf` (`27.2 MB`, valid `%PDF-`)
  - Final Key PDF: `https://www.upsc.gov.in/uploads/2026/12/AnsKey-NDANAExam-I-2026-GeneralAbilityTest-021226-1.pdf` (`418 KB`, valid `%PDF-`)
- **NDA & NA (I) 2026 — Mathematics (Code 01, 120 Qs):**
  - QP PDF: `https://www.upsc.gov.in/uploads/2026/07/QP-NDA-NA-I-26-MATHEMATICS-130426.pdf` (`31.9 MB`, downloaded)
  - Final Key PDF: `https://www.upsc.gov.in/uploads/2026/12/AnsKey-NDANAExam-I-2026-Mathematics-021226.pdf` (`360 KB`, downloaded)

---

## 2. Batch NG-1 Preview — NDA & NA (I) 2026 GAT (`37` Verified Official PYQs)

- **Batch JSON:** [nda-2026-1-gat-batch-ng1.json](./db/pyq-batches/nda-2026-1-gat-batch-ng1.json) (`imported: false`)
- **Exam / Year / Shift:** `NDA` (`exam_id=4`) · `2026` · `NDA & NA (I) 2026 — GAT (Series A)` · Exam Date `2026-04-12`
- **Marking Scheme:** `+4` / `-1.33` (`600` marks / `150` questions)
- **Verification Standard:** Every single question transcribed directly from the scanned official UPSC booklet (Series A) and checked one-by-one against the official December 2026 UPSC Final Answer Key (`0` dropped).
- **GATE CSE Impact:** **`0`** (completely untouched).

| Range | Pages | Subject / Topic | Count | Official Series A Key Verification |
|---|---|---|---:|---|
| **Q.46–Q.50** | p. 7 | GAT → English (`english-gat`) | **5** | `46:A, 47:D, 48:C, 49:D, 50:A` ✅ |
| **Q.51–Q.71** | pp. 9, 11, 13, 15 | GAT → Physics (`physics-gat`) | **21** | `51:A, 52:C, 53:D, 54:C, 55:B, 56:D, 57:D, 58:A*, 59:D, 60:B, 61:C, 62:A, 63:C, 64:A, 65:B, 66:D, 67:C, 68:A, 69:B, 70:C, 71:B` ✅ |
| **Q.76–Q.86** | pp. 19, 21 | GAT → Chemistry (`chemistry-gat`) | **11** | `76:C, 77:B, 78:D, 79:C, 80:D, 81:C, 82:B, 83:B, 84:A, 85:B, 86:D` ✅ |
| **Total Verified** | — | — | **37** | **37 / 37 matched Official Final Answer Key** |

> *Honest Key Note on **Q.58**:* The official UPSC Final Answer Key (`AnsKey-NDANAExam-I-2026-GeneralAbilityTest-021226-1.pdf`) unambiguously lists **`A`** (`ΔK is the same in both the frames`). Our explanation faithfully preserves the official UPSC key while briefly noting the Galilean frame calculation.

### Pending Diagram Review (Excluded — Not Imported)
| Q.No | Page | Reason Excluded |
|---|---|---|
| **Q.72** | p. 15 | Requires resistor wire network diagram between `X, Y, Z` |
| **Q.73** | p. 17 | Requires equilateral glass prism ray diagram and 4 option diagrams |
| **Q.74** | p. 17 | Requires parallelepiped glass slab `ABCD` angle `θ` diagram |
| **Q.75** | p. 17 | Requires force-time (`F-t`) graph plot |

---

## 3. Proposed Taxonomy Additions (NDA Only — `INSERT OR IGNORE`)
Only adds missing topics/concepts under **`nda` (`exam_id=4`) → `general-ability-test` (`subject_id=11`)** (never touches GATE CSE or existing records):
- Topic `english-gat` (*English Usage & Comprehension*) → Concept `grammar-usage-vocabulary`
- Topic `physics-gat` (*Physics*) → Concepts `mechanics-laws-of-motion`, `thermodynamics-heat`, `optics-mirrors`, `electrostatics-em-waves`
- Topic `chemistry-gat` (*Chemistry*) → Concepts `atoms-matter-bonding`, `solutions-colloids-reactions`, `acids-bases-applied-chemistry`

---

## 4. Projected Counts If Approved (Batch NG-1 Only)
- **NDA:** `18 → 55` total (**`0 → 37` verified official PYQs** + `18` existing sample untouched)
- **GATE CS:** **`411` (`392` verified + `19` sample) — COMPLETELY UNCHANGED**
- **All Other Non-GATE Exams:** Unchanged until next batches (**NG-2:** remaining NDA I 2026 GAT `Q.1–45` & `Q.87–150` = `+109` Qs; **NG-3:** NDA I 2026 Mathematics = up to `120` Qs → pushes **NDA alone past `250+` verified official PYQs** from just this one official exam!).

---

## 5. Approval Required Before Importing
Please confirm:
1. Approve importing **Batch NG-1 (`37` verified official NDA & NA (I) 2026 GAT PYQs)** with fresh DB backup, `INSERT OR IGNORE` NDA-only taxonomy, and `ON CONFLICT(external_key) DO NOTHING` dedup (keeping **GATE CS at `411` untouched**)?
2. After Batch NG-1, would you like me to continue extracting **Batch NG-2** (remaining text-only NDA I 2026 GAT + Math from the already-downloaded official PDFs) to push **NDA** toward `250–300+`, then move on to **NEET UG / JEE Main / UPSC / CDS**?
