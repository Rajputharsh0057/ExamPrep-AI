# Official PYQ Batch #2 — Verification & Import Report (IMPORTED — 29 STRICTLY VERIFIED)

> **Status:** Strictly **`29`** fully verified official **GATE 2025 CS-1** questions have been **imported into `data/examprep.db`** after creating backup `data/backup-pre-batch2-20261227.db`. **`Q.53, Q.57, Q.62`** were held back per your instruction and preserved with `Q.21, Q.27, Q.50, Q.60, Q.64` in [PYQ_PENDING_DIAGRAM_REVIEW.md](PYQ_PENDING_DIAGRAM_REVIEW.md). Duplicate prevention verified (`0` duplicates on rerun).

---

## 1. Official Sources Used
- **Official Archive Portal:** `https://gate2026.iitg.ac.in/download.html`
- **GATE 2025 CS-1 (Forenoon) Question Paper PDF:** `https://gate2026.iitg.ac.in/doc/download/2025/CS12025.pdf` (64 pages, visually verified pp. 24, 32–64)
- **GATE 2025 CS-1 (Forenoon) Official Answer Key PDF:** `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS1_Keys.pdf` (2 pages, visually verified pp. 1–2)
- **Organising Institute:** Indian Institute of Technology Roorkee (GATE 2025)

*(Note: GATE 2025 CS-2 Afternoon PDFs are also archived at `doc/download/2025/CS22025.pdf` + `doc/download/2025_Key/CS2_Keys.pdf` and can be prepared as Batch #3.)*

---

## 2. Batch #2 Summary (Remaining GATE 2025 CS-1 Core CS: Q.24, Q.32–Q.65)
- **Total remaining core CS-1 questions inspected:** **`35`** (`Q.24`, `Q.32`–`Q.65`)
- **Already imported in Batch #1:** `18` (`Q.11`–`Q.20`, `Q.22`, `Q.23`, `Q.25`, `Q.26`, `Q.28`–`Q.31`)
- **Verified & ready for Batch #2:** **`32`** (`29` pure text/code/table + `3` lossless linear/list diagrams flagged below)
  - **10 MCQ** (2 marks, `+2 / -0.67` — GATE `-2/3` marking)
  - **5 MSQ** (`Q.24` 1 mark + `Q.46`–`Q.49` 2 marks, `0` negative marking)
  - **17 NAT** (`Q.32`–`Q.35` 1 mark + `Q.51`–`Q.59`, `Q.61`–`Q.63`, `Q.65` 2 marks, `0` negative marking)
- **Skipped honestly (image-only diagrams — NOT imported):** **`3`**
  - **Q.50** (MSQ, 2m, Key `C`): Requires **DFA state transition diagram** image.
  - **Q.60** (NAT, 2m, Key `7 to 8`): Requires **D-Flip-Flop sequential circuit wiring diagram** image.
  - **Q.64** (NAT, 2m, Key `5 to 5`): Requires **weighted undirected graph diagram** image.
- **Outside core CS (not included in this batch):** **GA Q.1–Q.10** (10 General Aptitude MCQs — can be queued separately if desired).
- **Final DB counts after Batch #2 import:**
  - **Total questions:** **`103`** (`questions_fts` synced: **`103`**)
  - **Verified Official PYQs (`verified_official` / `pyq`):** **`47`** (`18` Batch #1 + `29` Batch #2: `20` MCQ, `10` MSQ, `17` NAT)
  - **Sample Questions (`sample_unverified` / `sample`):** **`56`** (preserved untouched)
  - **AI Practice (`ai_practice`):** **`0`**
  - **Users:** `1` (`student` role, untouched; all bookmarks/notes/attempts/sessions untouched)
  - **Backup:** `data/backup-pre-batch2-20261227.db` (`516,096` bytes, `PRAGMA integrity_check = ok`, `74` questions, `1` user)
  - **Batch JSON:** `db/pyq-batches/gate-2025-cs1-batch2.json` (`imported: true`)
  - **Pending diagram review (`8` core CS-1 skipped):** `PYQ_PENDING_DIAGRAM_REVIEW.md` (`Q.53, Q.57, Q.62` held back + `Q.21, Q.27, Q.50, Q.60, Q.64` image-only)

### Flagged for Your Confirmation Before Import
1. **3 Lossless Linear/List Diagrams (`Q.53`, `Q.57`, `Q.62`):**
   - **Q.53** (2-level cache linear box values: L1 95%/10ns → L2 85%/20ns incl. L1 miss → Main Memory 200ns incl. L1+L2 miss)
   - **Q.57** (linear IPv4 path: `Source → Router-1 (MTU=5000 bytes) → Router-2 (MTU=3000 bytes) → Destination`)
   - **Q.62** (two singly linked lists: `L1: 1→7→12→3→9→5→11→15→8`, `L2: 1→11→6→9→15→12→4`)
   - All three are 100% unambiguous in text. Approve **`32` questions** to include them, or **`29` questions** to skip them strictly.
2. **Optional Additive Taxonomy Additions (to avoid misfiling 6 questions):**
   - Under `Programming & Data Structures (38)`: add topic **`C Programming & Pointers`** (`Q.34`, `Q.61`, `Q.63`) and topic **`Hashing & Searching`** (`Q.65`)
   - Under `DBMS (6)`: add topic **`SQL & Relational Calculus`** (`Q.39`, `Q.55`)
   - Under `Operating Systems (5) > Scheduling & Memory`: add concept **`File Systems & Disk Allocation`** (`Q.51`)
   - Under `COA (23)`: add concept **`Instruction Formats & ISA`** (`Q.37`)
   - Under `Digital Logic (37) > Number Representations & Boolean Algebra`: add concept **`Boolean Algebra & Logic Functions`** (`Q.24`)
   - Under `Discrete Mathematics (25) > Functions, Sets & Relations`: add concept **`Algebraic Structures (Groups & Monoids)`** (`Q.49`)
   - *(All additions are purely additive `INSERT OR IGNORE` and do NOT alter any existing question or user row.)*

---

## 3. Complete Question-Wise Verification Table (All 35 Remaining Core CS-1 Questions)

| Q.No | Type | Marks / Neg | Subject (Proposed) | Topic / Concept (Proposed) | Official Key (`CS1_Keys.pdf`) | Status | Math/Logic Check & `externalKey` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Q.24 | MSQ | +1 / 0 | Digital Logic | Number Representations & Boolean Algebra / Boolean Algebra* | **B;D** (`[1,3]`) | **Verified** | Exhaustive truth table: B & D true (`gate-cs-2025-cs1-q24`) |
| Q.32 | NAT | +1 / 0 | Engineering Mathematics | Probability & Statistics / Conditional Probability | **0.49 to 0.51** (`0.5`) | **Verified** | Bayes: `0.2 / (0.2 + 0.2) = 0.5000` (`gate-cs-2025-cs1-q32`) |
| Q.33 | NAT | +1 / 0 | Algorithms | Complexity & Design / Asymptotic Analysis | **435 to 435** (`435`) | **Verified** | Bubble sort swaps: `30×29/2 = 435` (`gate-cs-2025-cs1-q33`) |
| Q.34 | NAT | +1 / 0 | Programming & Data Structures | C Programming & Pointers* | **25 to 25** (`25`) | **Verified** | `*z = a = b = 25` (`gate-cs-2025-cs1-q34`) |
| Q.35 | NAT | +1 / 0 | Programming & Data Structures | Trees, Heaps & Linear Structures | **5 to 5** (`5`) | **Verified** | Min-Heap height: `floor(log2(32)) = 5` (`gate-cs-2025-cs1-q35`) |
| Q.36 | MCQ | +2 / -0.67 | COA | Cache & Memory Hierarchy / Cache Mapping & AMAT | **A** (`0`) | **Verified** | `6` tag bits × `2^10` lines = `6×2^10` (`gate-cs-2025-cs1-q36`) |
| Q.37 | MCQ | +2 / -0.67 | COA | Instruction Formats & ISA* | **B** (`1`) | **Verified** | `32 - 6 (opcode) - 6 (reg) = 20` (`gate-cs-2025-cs1-q37`) |
| Q.38 | MCQ | +2 / -0.67 | Operating Systems | Scheduling & Memory / CPU Scheduling | **A** (`0`) | **Verified** | Wait: P1=0, P2=0, P3=20, P4=16 → `9.00` (`gate-cs-2025-cs1-q38`) |
| Q.39 | MCQ | +2 / -0.67 | DBMS | SQL & Relational Calculus* | **A** (`0`) | **Verified** | Proper join `p.tid = t.tid` (`gate-cs-2025-cs1-q39`) |
| Q.40 | MCQ | +2 / -0.67 | Computer Networks | IP & Transport Layer / IPv4 & CIDR Subnetting | **A** (`0`) | **Verified** | Longest prefix match `/18` → `E3` (`gate-cs-2025-cs1-q40`) |
| Q.41 | MCQ | +2 / -0.67 | Engineering Mathematics | Linear Algebra / Systems of Linear Equations & Matrices | **D** (`3`) | **Verified** | `(±√2)^13 = ±64√2` (`gate-cs-2025-cs1-q41`) |
| Q.42 | MCQ | +2 / -0.67 | Digital Logic | Combinational & Sequential Circuits / Logic Gates, K-Maps & Flip-Flops | **A** (`0`) | **Verified** | Exact minterms `{0,2,4,8,10,11,12}` (`gate-cs-2025-cs1-q42`) |
| Q.43 | MCQ | +2 / -0.67 | Algorithms | Complexity & Design / Graph Algorithms | **C** (`2`) | **Verified** | `height ≥ ceil(diameter/2) = 15` (`gate-cs-2025-cs1-q43`) |
| Q.44 | MCQ | +2 / -0.67 | Theory of Computation (TOC) | Automata & Formal Languages / DFA, NFA & Regular Expressions | **C** (`2`) | **Verified** | `L1` non-regular; `L2 = a(a|b)+a` regular (`gate-cs-2025-cs1-q44`) |
| Q.45 | MCQ | +2 / -0.67 | Theory of Computation (TOC) | Turing Machines & Decidability / CFG, PDA & Decidability | **C** (`2`) | **Verified** | `L1` non-CFL; `L2 = a^m(b^n c^n)c^m` CFL (`gate-cs-2025-cs1-q45`) |
| Q.46 | MSQ | +2 / 0 | Compiler Design | Lexical & Syntax Analysis / LL(1) & LR Parsing | **A;D** (`[0,3]`) | **Verified** | `ε ∈ First(A)`, `$ ∈ Follow(S)` (`gate-cs-2025-cs1-q46`) |
| Q.47 | MSQ | +2 / 0 | DBMS | Normalization & Transactions / Normalization (1NF–BCNF) | **B;C** (`[1,2]`) | **Verified** | `t1, t2` BCNF & lossless join on `name` (`gate-cs-2025-cs1-q47`) |
| Q.48 | MSQ | +2 / 0 | Discrete Mathematics | Logic, Sets & Relations / Propositional & Predicate Logic | **B;D** (`[1,3]`) | **Verified** | Equivalent "exactly one mother" formulas (`gate-cs-2025-cs1-q48`) |
| Q.49 | MSQ | +2 / 0 | Discrete Mathematics | Functions, Sets & Relations / Algebraic Structures* | **B** (`[1]`) | **Verified** | Commutative, associative, id=0, no inverses (`gate-cs-2025-cs1-q49`) |
| Q.50 | MSQ | +2 / 0 | Theory of Computation (TOC) | Automata & Formal Languages | **C** | **SKIPPED** | Requires DFA state transition diagram |
| Q.51 | NAT | +2 / 0 | Operating Systems | Scheduling & Memory / File Systems & Disk Allocation* | **65468 to 65468** (`65468`) | **Verified** | `17 × 65532 - 1048576 = 65468` (`gate-cs-2025-cs1-q51`) |
| Q.52 | NAT | +2 / 0 | Compiler Design | Intermediate Code & Optimization / Syntax-Directed Translation & TAC | **6 to 6** (`6`) | **Verified** | Leaders: `1001,1002,1003,1010,1012,1013` (`gate-cs-2025-cs1-q52`) |
| Q.53 | NAT | +2 / 0 | COA | Cache & Memory Hierarchy / Cache Mapping & AMAT | **11.83 to 11.87** (`11.85`) | **Verified*** | Linear diagram values → `11.85 ns` (`gate-cs-2025-cs1-q53`) |
| Q.54 | NAT | +2 / 0 | Operating Systems | Scheduling & Memory / Virtual Memory & Paging | **6 to 6** (`6`) | **Verified** | 4-step lookahead trace → `6` faults (`gate-cs-2025-cs1-q54`) |
| Q.55 | NAT | +2 / 0 | DBMS | SQL & Relational Calculus* | **26 to 26** (`26`) | **Verified** | Mark→MI→`min(31, 26) = 26` (`gate-cs-2025-cs1-q55`) |
| Q.56 | NAT | +2 / 0 | Engineering Mathematics | Probability & Statistics / Conditional Probability | **0.949 to 0.952** (`0.951`) | **Verified** | `0.99^5 = 0.95099 ≈ 0.951` (`gate-cs-2025-cs1-q56`) |
| Q.57 | NAT | +2 / 0 | Computer Networks | IP & Transport Layer / IPv4 & CIDR Subnetting | **7 to 7** (`7`) | **Verified*** | Linear diagram: R1(5000)→R2(3000) → `7` (`gate-cs-2025-cs1-q57`) |
| Q.58 | NAT | +2 / 0 | Engineering Mathematics | Probability & Statistics / Conditional Probability | **0.300 to 0.302** (`0.302`) | **Verified** | `19/63 = 0.30159 ≈ 0.302` (`gate-cs-2025-cs1-q58`) |
| Q.59 | NAT | +2 / 0 | Digital Logic | Combinational & Sequential Circuits / Logic Gates, K-Maps & Flip-Flops | **5 to 5** (`5`) | **Verified** | Merged `{A,C},{B,E},{D,H},{F},{G}` → `5` (`gate-cs-2025-cs1-q59`) |
| Q.60 | NAT | +2 / 0 | Digital Logic | Combinational & Sequential Circuits | **7 to 8** | **SKIPPED** | Requires D-Flip-Flop sequential circuit diagram |
| Q.61 | NAT | +2 / 0 | Programming & Data Structures | C Programming & Pointers* | **5 to 5** (`5`) | **Verified** | Runs in `{0,1,2,2,2,0,0,1,1}` = `5` (`gate-cs-2025-cs1-q61`) |
| Q.62 | NAT | +2 / 0 | Programming & Data Structures | Trees, Heaps & Linear Structures | **5 to 5** (`5`) | **Verified*** | List diagram `L1\L2` (keep head `1`) → `5` (`gate-cs-2025-cs1-q62`) |
| Q.63 | NAT | +2 / 0 | Programming & Data Structures | C Programming & Pointers* | **46 to 46** (`46`) | **Verified** | Alternating MSB digits of `14362` → `46` (`gate-cs-2025-cs1-q63`) |
| Q.64 | NAT | +2 / 0 | Algorithms | Complexity & Design / Graph Algorithms | **5 to 5** | **SKIPPED** | Requires weighted graph diagram |
| Q.65 | NAT | +2 / 0 | Programming & Data Structures | Hashing & Searching* | **10 to 11** (`10`) | **Verified** | Double hashing places `24` at slot `10` (`gate-cs-2025-cs1-q65`) |

*\*Asterisk on Topic/Concept = proposed additive taxonomy addition; asterisk on `Verified*` = lossless linear/list diagram awaiting your confirmation.*

---

## 4. Exact Impact If Approved
- **`verified_official`:** `18` → **`50`** (if all `32` approved) or **`47`** (if `Q.53, Q.57, Q.62` skipped)
- **`sample_unverified`:** **`56`** (preserved untouched)
- **Total questions:** `74` → **`106`** (or `103`)
- **Fresh atomic backup** will be created via `VACUUM INTO` before any DB write.
- **Duplicate protection:** `ON CONFLICT(external_key) DO NOTHING` (plus rerun check).
- **Post-import verification:** SQLite integrity/FK/FTS check, search & filter tests, `npm run typecheck`, `npm test`, and `npm run build`.
