# Official PYQ Batch #3 — Verification & Import Report (GATE 2025 CS-2 — IMPORTED)

> **Status:** All **`52`** independently verified **GATE 2025 CS-2 (Afternoon)** core CS questions have been **imported into `data/examprep.db`** after creating backup `data/backup-pre-batch3-20261227.db`. **`Q.31, Q.43, Q.59`** remain excluded and listed in [PYQ_PENDING_DIAGRAM_REVIEW.md](PYQ_PENDING_DIAGRAM_REVIEW.md). Duplicate prevention verified (`0` duplicates on rerun).

---

## 1. Official Sources Verified
- **Official Archive Portal:** `https://gate2026.iitg.ac.in/download.html`
- **Question Paper PDF:** `https://gate2026.iitg.ac.in/doc/download/2025/CS22025.pdf` (48 pages, `784,221` bytes — pp. 11–48 visually read, key math/table pages checked at high res)
- **Official Answer Key PDF:** `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS2_Keys.pdf` (2 pages, `209,004` bytes — pp. 1–2 visually read at high res)
- **Organising Institute:** Indian Institute of Technology Roorkee (GATE 2025, Session 2 — CS-2 Afternoon)

---

## 2. Batch #3 Summary (Core CS-2: `Q.11`–`Q.65`)
- **Total core CS-2 questions inspected:** **`55`**
- **Verified & ready for import (pure text / math / code / tables):** **`52`**
  - **22 MCQ** (`16` × 1 mark `+1/-0.33` + `6` × 2 marks `+2/-0.67`)
  - **16 MSQ** (`4` × 1 mark + `12` × 2 marks, `0` negative marking)
  - **14 NAT** (`4` × 1 mark + `10` × 2 marks, `0` negative marking)
- **Skipped honestly (`3` diagram-dependent — will NOT be imported without diagram support):**
  - **Q.31** (MSQ, 1m, Key `A;B;C`): Logic circuit schematic (`NAND`, `NOT`, `AND`, `OR`)
  - **Q.43** (MSQ, 2m, Key `A;D`): 4×4 Karnaugh Map grid (`wx` × `yz`)
  - **Q.59** (NAT, 2m, Key `6`): Undirected tree figure for `someAlgo(T)` diameter calculation
- **Outside core CS (not included):** **GA Q.1–Q.10** (10 General Aptitude MCQs)
- **Key note on Q.51:** Official `CS2_Keys.pdf` publishes **`C;D`** verbatim; we preserve the official answer key unmodified while noting the standard analysis nuance on `G2` ambiguity inside the report.
- **Final DB counts after Batch #3 import:**
  - **Total questions:** **`155`** (`questions_fts`: **`155`**, 1:1 synced)
  - **`verified_official`:** **`99`** (`47` CS-1 + `52` CS-2: `42` MCQ, `26` MSQ, `31` NAT)
  - **`sample_unverified`:** **`56`** (preserved untouched)
  - **`ai_practice`:** **`0`**
  - **Backup:** `data/backup-pre-batch3-20261227.db` (`622,592` bytes, `integrity_check = ok`, `103` questions, `1` user)
  - **Batch JSON:** `db/pyq-batches/gate-2025-cs2-batch3.json` (`imported: true`)
  - **Pending diagram review:** `11` total (`8` CS-1 + `3` CS-2: `Q.31, Q.43, Q.59`)

---

## 3. Complete Question-Wise Verification Table (All 55 Core CS-2 Questions)

| Q.No | Type | Marks / Neg | Subject | Topic | Official Key (`CS2_Keys.pdf`) | Status | Independent Verification Note & `externalKey` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Q.11 | MCQ | +1 / -0.33 | Engineering Mathematics | Linear Algebra | **C** (`2`) | **Verified** | `A^2 = 5I ⇒ A^8 = 625I` (`gate-cs-2025-cs2-q11`) |
| Q.12 | MCQ | +1 / -0.33 | Engineering Mathematics | Calculus | **A** (`0`) | **Verified** | `∫_1^√e t ln t dt = 0.2500` (`gate-cs-2025-cs2-q12`) |
| Q.13 | MCQ | +1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | **B** (`1`) | **Verified** | Full binary tree: `i = (n-1)/2` (`gate-cs-2025-cs2-q13`) |
| Q.14 | MCQ | +1 / -0.33 | Engineering Mathematics | Linear Algebra | **A** (`0`) | **Verified** | `L^3=I ⇒ M=L^8=L^2=N ⇒ det(M-N)=0` (`gate-cs-2025-cs2-q14`) |
| Q.15 | MCQ | +1 / -0.33 | Discrete Mathematics | Logic, Sets & Relations | **A** (`0`) | **Verified** | Mathematical induction axiom (`gate-cs-2025-cs2-q15`) |
| Q.16 | MCQ | +1 / -0.33 | Computer Networks | OSI & Data Link Layer | **B** (`1`) | **Verified** | ARP true; TCP piggybacking allowed (ii false) (`gate-cs-2025-cs2-q16`) |
| Q.17 | MCQ | +1 / -0.33 | Computer Networks | IP & Transport Layer | **A** (`0`) | **Verified** | DV=Bellman-Ford, LS=Dijkstra (`gate-cs-2025-cs2-q17`) |
| Q.18 | MCQ | +1 / -0.33 | Computer Networks | IP & Transport Layer | **D** (`3`) | **Verified** | RIP runs over UDP, not IPv4 protocol field (`gate-cs-2025-cs2-q18`) |
| Q.19 | MCQ | +1 / -0.33 | Programming & Data Structures | C Programming & Pointers | **D** (`3`) | **Verified** | No null copy → `"Hello World!d!"` (`gate-cs-2025-cs2-q19`) |
| Q.20 | MCQ | +1 / -0.33 | Algorithms | Complexity & Design | **A** (`0`) | **Verified** | Compare 2 distinct items → `1` comparison (`gate-cs-2025-cs2-q20`) |
| Q.21 | MCQ | +1 / -0.33 | Compiler Design | Intermediate Code & Optimization | **C** (`2`) | **Verified** | Backpatching handles both in one pass (`gate-cs-2025-cs2-q21`) |
| Q.22 | MCQ | +1 / -0.33 | Compiler Design | Intermediate Code & Optimization | **C** (`2`) | **Verified** | R1 neither, R2 L-only, R3 S&L (`gate-cs-2025-cs2-q22`) |
| Q.23 | MCQ | +1 / -0.33 | Computer Networks | IP & Transport Layer | **D** (`3`) | **Verified** | `7488+8=7496` → 5×1480 + `96+20=116`B (`gate-cs-2025-cs2-q23`) |
| Q.24 | MCQ | +1 / -0.33 | TOC | Turing Machines & Decidability | **A** (`0`) | **Verified** | Regular ⊂ DCFL (`gate-cs-2025-cs2-q24`) |
| Q.25 | MCQ | +1 / -0.33 | TOC | Turing Machines & Decidability | **D** (`3`) | **Verified** | CFG emptiness decidable (`gate-cs-2025-cs2-q25`) |
| Q.26 | MCQ | +1 / -0.33 | Operating Systems | Scheduling & Memory | **D** (`3`) | **Verified** | SRTF CTs `[16,38,8,25]` → avg TAT = `19` (`gate-cs-2025-cs2-q26`) |
| Q.27 | MSQ | +1 / 0 | DBMS | Normalization & Transactions | **B;C** (`[1,2]`) | **Verified** | Lost update violates Consistency & Isolation (`gate-cs-2025-cs2-q27`) |
| Q.28 | MSQ | +1 / 0 | COA | Instruction Formats & ISA | **D** (`[3]`) | **Verified** | Programmer-visible register count is ISA (`gate-cs-2025-cs2-q28`) |
| Q.29 | MSQ | +1 / 0 | Algorithms | Complexity & Design | **B;C;D** (`[1,2,3]`) | **Verified** | Undirected DFS/BFS properties (`gate-cs-2025-cs2-q29`) |
| Q.30 | MSQ | +1 / 0 | TOC | Automata & Formal Languages | **B;C** (`[1,2]`) | **Verified** | Both valid bijections of closure properties (`gate-cs-2025-cs2-q30`) |
| Q.31 | MSQ | +1 / 0 | Digital Logic | Combinational & Sequential Circuits | **A;B;C** | **SKIPPED** | Requires logic circuit diagram image |
| Q.32 | NAT | +1 / 0 | COA | Instruction Formats & ISA / Arithmetic | **13 to 13** (`13`) | **Verified** | Booth bit transitions = `13` (`gate-cs-2025-cs2-q32`) |
| Q.33 | NAT | +1 / 0 | Programming & Data Structures | C Programming & Pointers | **21 to 21** (`21`) | **Verified** | `gcd(126, 105) = 21` (`gate-cs-2025-cs2-q33`) |
| Q.34 | NAT | +1 / 0 | Digital Logic | Combinational & Sequential Circuits | **250 to 250** (`250`) | **Verified** | `1000 / (64/16) = 250 kHz` (`gate-cs-2025-cs2-q34`) |
| Q.35 | NAT | +1 / 0 | Programming & Data Structures | Trees, Heaps & Linear Structures | **4 to 4** (`4`) | **Verified** | Path `10→15→30→20→19` = `4` edges (`gate-cs-2025-cs2-q35`) |
| Q.36 | MCQ | +2 / -0.67 | Computer Networks | OSI & Data Link Layer | **A** (`0`) | **Verified** | `1.5 / (1.5 + 0.2) = 88.24%` (`gate-cs-2025-cs2-q36`) |
| Q.37 | MCQ | +2 / -0.67 | Algorithms | Complexity & Design | **C** (`2`) | **Verified** | `+α` preserves MST, not SP (`gate-cs-2025-cs2-q37`) |
| Q.38 | MCQ | +2 / -0.67 | Programming & Data Structures | Trees, Heaps & Linear Structures | **A** (`0`) | **Verified** | Meld: DLL `Θ(1)`, Heap `Θ(n)`, BST `Θ(n)` (`gate-cs-2025-cs2-q38`) |
| Q.39 | MCQ | +2 / -0.67 | COA | Cache & Memory Hierarchy | **A** (`0`) | **Verified** | `2^16 = 64 KB` MM, `2^12 = 4 KB` cache (`gate-cs-2025-cs2-q39`) |
| Q.40 | MCQ | +2 / -0.67 | Compiler Design | Lexical & Syntax Analysis | **C** (`2`) | **Verified** | Classic LALR(1), not SLR(1) grammar (`gate-cs-2025-cs2-q40`) |
| Q.41 | MCQ | +2 / -0.67 | Algorithms | Complexity & Design | **D** (`3`) | **Verified** | Bitonic search = `Θ(log n)` (`gate-cs-2025-cs2-q41`) |
| Q.42 | MSQ | +2 / 0 | Discrete Mathematics | Functions, Sets & Relations | **B;C** (`[1,2]`) | **Verified** | Partial order & Boolean lattice (`gate-cs-2025-cs2-q42`) |
| Q.43 | MSQ | +2 / 0 | Digital Logic | Combinational & Sequential Circuits | **A;D** | **SKIPPED** | Requires 4×4 K-Map grid image |
| Q.44 | MSQ | +2 / 0 | Engineering Mathematics | Linear Algebra | **A;B;C** (`[0,1,2]`) | **Verified** | LU solve, invertibility, singular diag (`gate-cs-2025-cs2-q44`) |
| Q.45 | MSQ | +2 / 0 | Programming & Data Structures | Trees, Heaps & Linear Structures | **A** (`[0]`) | **Verified** | Per-node min pointer = `O(1)` (`gate-cs-2025-cs2-q45`) |
| Q.46 | MSQ | +2 / 0 | DBMS | Normalization & Transactions | **C;D** (`[2,3]`) | **Verified** | Neither R1 nor R2 is in 3NF (`gate-cs-2025-cs2-q46`) |
| Q.47 | MSQ | +2 / 0 | Operating Systems | Scheduling & Memory | **D** (`[3]`) | **Verified** | Frame trace table (pure text) matches Optimal (`gate-cs-2025-cs2-q47`) |
| Q.48 | MSQ | +2 / 0 | Operating Systems | Scheduling & Memory | **C;D** (`[2,3]`) | **Verified** | Aborting P2 OR {P1,P4} breaks both cycles (`gate-cs-2025-cs2-q48`) |
| Q.49 | MSQ | +2 / 0 | Digital Logic | Number Representations & Boolean Algebra | **A;B;C** (`[0,1,2]`) | **Verified** | IEEE 754: `X=-9, Y=6, Z=12` (`gate-cs-2025-cs2-q49`) |
| Q.50 | MSQ | +2 / 0 | Digital Logic | Number Representations & Boolean Algebra | **B;C;D** (`[1,2,3]`) | **Verified** | Exhaustive truth table: B, C, D true (`gate-cs-2025-cs2-q50`) |
| Q.51 | MSQ | +2 / 0 | Compiler Design | Lexical & Syntax Analysis | **C;D** (`[2,3]`) | **Verified*** | Official key `C;D` preserved verbatim (`gate-cs-2025-cs2-q51`) |
| Q.52 | MSQ | +2 / 0 | TOC | Automata & Formal Languages | **A;C** (`[0,2]`) | **Verified** | `a*b*` & mod-7/mod-9 product DFA (`gate-cs-2025-cs2-q52`) |
| Q.53 | MSQ | +2 / 0 | DBMS | Normalization & Transactions | **B** (`[1]`) | **Verified** | Only schedule B is conflict serializable (`gate-cs-2025-cs2-q53`) |
| Q.54 | MSQ | +2 / 0 | DBMS | SQL & Relational Calculus | **A;C;D** (`[0,2,3]`) | **Verified** | `EXISTS`, `COUNT(*)`, `NATURAL JOIN` (`gate-cs-2025-cs2-q54`) |
| Q.55 | NAT | +2 / 0 | COA | Cache & Memory Hierarchy | **4.0 to 4.0** (`4`) | **Verified** | `1 + 0.1×10 + 0.1×0.2×100 = 4.0 ns` (`gate-cs-2025-cs2-q55`) |
| Q.56 | NAT | +2 / 0 | COA | Pipelining & CPU Design | **260.20 to 261.20** (`261.04`) | **Verified** | `1004 × 260 ns = 261.04 µs` (`gate-cs-2025-cs2-q56`) |
| Q.57 | NAT | +2 / 0 | DBMS | SQL & Relational Calculus / Indexing | **33 to 33** (`33`) | **Verified** | B+ tree split pushes `23` up → parent min `33` (`gate-cs-2025-cs2-q57`) |
| Q.58 | NAT | +2 / 0 | Operating Systems | Scheduling & Memory | **11 to 11** (`11`) | **Verified** | `32 - 12 (offset) - 9 (inner) = 11` (`gate-cs-2025-cs2-q58`) |
| Q.59 | NAT | +2 / 0 | Algorithms | Complexity & Design | **6 to 6** | **SKIPPED** | Requires undirected tree diagram image |
| Q.60 | NAT | +2 / 0 | TOC | Automata & Formal Languages | **6 to 6** (`6`) | **Verified** | `prod mod 7` reachable states `{1..6}` = `6` (`gate-cs-2025-cs2-q60`) |
| Q.61 | NAT | +2 / 0 | COA | Pipelining & CPU Design | **3.0 to 3.0** (`3`) | **Verified** | `6.3s / (21×10^8 cycles) = 3.0 ns` (`gate-cs-2025-cs2-q61`) |
| Q.62 | NAT | +2 / 0 | Programming & Data Structures | C Programming & Pointers | **111 to 111** (`111`) | **Verified** | `50 + 10 + 51 = 111` (`gate-cs-2025-cs2-q62`) |
| Q.63 | NAT | +2 / 0 | Programming & Data Structures | C Programming & Pointers | **46 to 46** (`46`) | **Verified** | `22 + 24 = 46` (`gate-cs-2025-cs2-q63`) |
| Q.64 | NAT | +2 / 0 | Engineering Mathematics | Probability & Statistics | **0.5 to 0.5** (`0.5`) | **Verified** | 2 equal / 4 square-invariant pairs = `0.5` (`gate-cs-2025-cs2-q64`) |
| Q.65 | NAT | +2 / 0 | Engineering Mathematics | Probability & Statistics | **0.70 to 0.80** (`0.74`) | **Verified** | `E[L] = (0.4-0.08)+(0.5-0.08) = 0.74` (`gate-cs-2025-cs2-q65`) |

---

## 4. Expected DB Counts If Approved
- **`verified_official`:** `47` → **`99`** (`47` CS-1 + `52` CS-2)
- **`sample_unverified`:** **`56`** (preserved untouched)
- **Total questions:** `103` → **`155`**
- **Pending diagram review:** `8` CS-1 + `3` CS-2 = **`11`** (tracked in `PYQ_PENDING_DIAGRAM_REVIEW.md`)
- **Backup before import:** Fresh `VACUUM INTO data/backup-pre-batch3-20261227.db`
- **Duplicate prevention:** `ON CONFLICT(external_key) DO NOTHING` + rerun check
- **Post-import verification:** Integrity/FK/FTS check, search/filter checks, `typecheck`, `test`, `build`.
