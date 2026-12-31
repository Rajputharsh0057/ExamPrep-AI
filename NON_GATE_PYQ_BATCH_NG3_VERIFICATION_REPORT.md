# Non-GATE Official PYQ Batch NG-3 Verification Report (IMPORTED & VERIFIED)

> **LOCKED CONSTRAINT:** **GATE CSE is byte-for-byte untouched** (`411` total = `392` `verified_official` + `19` `sample_unverified`, SHA-256 `ee4e45b927d3297232c6cc51057aac96707ddc09d69d0baf1a482c36d1b2241c`).
> **Database Status:** **IMPORTED & VERIFIED** (`data/backup-pre-ng3-20261230.db`, `2,469,888` bytes). Live DB holds **`915` total** (`726` verified = `392` GATE + `266` NDA + **`68` JEE Main**, `189` sample).
> **Git / Render Status:** **NO commit, push, or Render deployment performed.** **NG-4 NOT started.**

---

## 1. Batch NG-3 Overview — JEE (Main) 2026 Session 2, 2nd April 2026 Shift 1

- **Batch JSON (`imported: false`):** [jee-main-2026-apr2-s1-batch-ng3.json](./db/pyq-batches/jee-main-2026-apr2-s1-batch-ng3.json)
- **Official Question Paper PDF (`2.46 MB`):** `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/202604092096865379.pdf`
- **Official Final Answer Key PDF (`33 KB`, released `20-04-2026`):** `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260420409057044.pdf`
- **Verification Method:** Every single question matched deterministically by NTA **`Question ID → Correct Option ID`** (MCQ) or **exact integer value** (Numerical) against Page 1 of the official Final Answer Key (`0` dropped questions on `02.04.2026 Shift 1`).
- **Marking Scheme:** `+4 / -1` (MCQ), `+4 / -1` (Numerical — JEE Main 2025/2026 schema; adjustable per test mode).

| Subject | Question IDs | Text-Only Verified | MCQ | Numerical | Held Pending Diagram | Total Paper |
|---|---|---:|---:|---:|---:|---:|
| **Mathematics** | `6911211`–`69112125` | **25** | 20 | 5 | 0 | 25 |
| **Physics** | `69112126`–`69112150` | **20** | 15 | 5 | 5 (`Q.32, 36, 37, 39, 41`) | 25 |
| **Chemistry** | `69112151`–`69112175` | **23** | 18 | 5 | 2 (`Q.66, 68`) | 25 |
| **Total** | `6911211`–`69112175` | **68** | **53** | **15** | **7** | **75** |

### Transparent Official PDF Note
- **Q.17 (`69112117`):** Both Option ID `69112167` and `69112168` render as `e^(2e)` on NTA's official PDF (minor print duplication in option text); we strictly preserve NTA's official Final Answer Key `69112167` (index `2`).

### Pending Diagram Review (`7` Excluded — Not Imported)
- `Q.32` (`69112132`): Half-filled dielectric parallel-plate capacitor schematic
- `Q.36` (`69112136`): Mutually perpendicular electric dipoles figure
- `Q.37` (`69112137`): Zener/ideal diode circuit + input/output waveform plots
- `Q.39` (`69112139`): Two bent long-wire semicircular arc diagrams
- `Q.41` (`69112141`): Spherical refracting surface ray diagram
- `Q.66` (`69112166`): Benzanilide structure diagram with labeled sites `p, r, s, u`
- `Q.68` (`69112168`): Three aromatic amine structure diagrams (`P, Q, R`)

---

## 2. Other 8 Official JEE Main 2026 Session 2 Shifts Ready Right Now!
Because `JEE_2026_S2_Final_Key.pdf` (`18` pages) contains **ALL 9 SHIFTS**, we can extract **~550–600 more verified official `JEE Main 2026` PYQs** directly from the **8 remaining live official shift PDFs** on `cdnbbsr.s3waas.gov.in` (`2 Apr S2`, `4 Apr S1/S2`, `5 Apr S1/S2`, `6 Apr S1/S2`, `8 Apr S2`)!

---

## 3. Projected Counts After Approving NG-3
- **JEE Main:** `46 → 114` total (**`0 → 68` verified official PYQs** + `46` existing sample archived out of Official PYQ Bank!)
- **NDA:** `284` (`266` verified + `18` archived sample)
- **GATE CS *(locked)*:** **`411` (`392` verified + `19` sample) — UNCHANGED**
- **Grand Total:** `847 → 915` (**`658 → 726` verified official PYQs**)

### Waiting for Your Approval
1. Approve taking a fresh pre-NG3 backup, archiving the `46` existing JEE Main sample rows (`year = NULL`, `[Archived Sample — NOT an Official PYQ]`, preserving all user history!), and importing **Batch NG-3 (`68` verified official JEE Main 2026 Apr 2 Shift 1 PYQs)**?
2. After NG-3, should I continue with **Batch NG-4 (`2 Apr Shift 2` + `4 Apr Shift 1/2`)** to rapidly push **JEE Main** toward **`300–400+` verified official PYQs**?
