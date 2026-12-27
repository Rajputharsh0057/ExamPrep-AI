# Official PYQ Batch #4 — Verification & Import Report (GATE 2024 CS-1 & CS-2 — IMPORTED)

> **Status:** All **`101`** verified **GATE 2024** core CS questions (`51` CS-1 + `50` CS-2) have been **imported into `data/examprep.db`** after creating backup `data/backup-pre-batch4-20261227.db`. All **`9`** diagram-dependent questions remain excluded and listed in [PYQ_PENDING_DIAGRAM_REVIEW.md](PYQ_PENDING_DIAGRAM_REVIEW.md).

---

## 1. Official Sources Verified (All HTTP `200 OK`)
- **Official Archive Portal:** `https://gate2026.iitg.ac.in/download.html`
- **GATE 2024 CS-1 (Session 5, Forenoon):**
  - Question Paper PDF: `https://gate2026.iitg.ac.in/doc/download/2024/CS124S5.pdf` (`36` pp., `834,514` bytes — pp. 8–36 visually read)
  - Final Answer Key PDF: `https://gate2026.iitg.ac.in/doc/download/2024/CS1FinalAnswerKey.pdf` (`2` pp., `313,008` bytes — high-res verified)
- **GATE 2024 CS-2 (Session 6, Afternoon):**
  - Question Paper PDF: `https://gate2026.iitg.ac.in/doc/download/2024/CS224S6.pdf` (`40` pp., `886,167` bytes — pp. 8–40 visually read)
  - Final Answer Key PDF: `https://gate2026.iitg.ac.in/doc/download/2024/CS2FinalAnswerKey.pdf` (`2` pp., `313,035` bytes — high-res verified)

---

## 2. Batch #4 Summary & Duplicate Check
- **Final DB counts after Batch #4 import:**
  - **Total questions:** **`256`** (`questions_fts`: **`256`**, 1:1 synced)
  - **`verified_official`:** **`200`** (`99` GATE 2025 + `101` GATE 2024: `80` MCQ, `61` MSQ, `59` NAT)
  - **`sample_unverified`:** **`56`** (preserved untouched)
  - **`ai_practice`:** **`0`**
  - **Backup:** `data/backup-pre-batch4-20261227.db` (`753,664` bytes, `integrity_check = ok`, `155` questions, `1` user)
  - **Batch JSONs:** `db/pyq-batches/gate-2024-cs1-batch4.json` (`51`) & `db/pyq-batches/gate-2024-cs2-batch4.json` (`50`)
  - **Pending diagram review:** **`20`** total (`11` GATE 2025 + `9` GATE 2024)
- **Duplicate check (`gate-cs-2024-*` / `year=2024 AND source_type='pyq'`):** **`0` existing rows** (`0` duplicates)
- **Core CS questions inspected:** **`110`** (`55` CS-1 + `55` CS-2)
- **Verified & ready for import (pure text / math / code / tables):** **`101`**
  - **GATE 2024 CS-1 (`51`):** `18` MCQ + `18` MSQ + `15` NAT
  - **GATE 2024 CS-2 (`50`):** `20` MCQ + `17` MSQ + `13` NAT
  - **Combined Batch #4:** **`38` MCQ, `35` MSQ, `28` NAT**
- **Skipped honestly (`9` image-only diagrams — kept pending, will NOT be imported):**
  - **CS-1 (`4`):** `Q.20` (ER diagrams), `Q.28` (gate-delay schematic), `Q.50` (5-state DFA diagram), `Q.64` (3-MUX logic circuit)
  - **CS-2 (`5`):** `Q.22` (2-state DFA diagram), `Q.41` (5-state ε-NFA diagram), `Q.50` (AND/OR/XOR circuit), `Q.59` (7-vertex weighted graph), `Q.60` (8-vertex chromatic graph)
- **Outside core CS (not included):** GA `Q.1`–`Q.10` from each session (`20` General Aptitude MCQs).

---

## 3. GATE 2024 CS-1 Question-Wise Verification (`Q.11`–`Q.65`, 51 Ready / 4 Skipped)

| Q | Type | Marks/Neg | Subject | Official Key | Status & Check |
| --- | --- | --- | --- | --- | --- |
| Q.11 | MCQ | +1/-0.33 | Engg Math (Calculus) | **D** | Verified (`max{x,x^3}` corners `{-1,0,1}`) |
| Q.12 | MCQ | +1/-0.33 | Engg Math (Linear Algebra) | **B** | Verified (`det([1..9]) = 0`) |
| Q.13 | MCQ | +1/-0.33 | Digital Logic | **B** | Verified (`A-B = 10-(-6) = 16`, 5-bit overflow) |
| Q.14 | MCQ | +1/-0.33 | Engg Math (Probability) | **B** | Verified (`X, Y` disjoint positions → independent) |
| Q.15 | MCQ | +1/-0.33 | COA | **C** | Verified (Programmed I/O worse CPU util than interrupt) |
| Q.16 | MCQ | +1/-0.33 | Computer Networks | **C** | Verified (DNS → TCP SYN → GET index → GET image) |
| Q.17 | MCQ | +1/-0.33 | Algorithms | **A** | Verified (single pass sorted check: `O(N)` and `Ω(N)`) |
| Q.18 | MCQ | +1/-0.33 | Programming & DS (C) | **C** | Verified (`a=6/12+1=1` infinite loop) |
| Q.19 | MCQ | +1/-0.33 | Programming & DS (C) | **C** | Verified (recursive reverse prints `4321`) |
| Q.20 | MCQ | +1/-0.33 | DBMS | **D** | **SKIPPED** (4 ER diagram schematics) |
| Q.21 | MCQ | +1/-0.33 | DBMS | **A** | Verified (B+ tree root relaxes 50% fill) |
| Q.22 | MSQ | +1/0 | DBMS | **A;C** | Verified (1NF: multi-attr key OK, no composite attr) |
| Q.23 | MSQ | +1/0 | TOC | **C;D** | Verified (complement of non-reg is non-reg; reg closed) |
| Q.24 | MSQ | +1/0 | Operating Systems | **D** | Verified (process threads share memory, unprotected) |
| Q.25 | MSQ | +1/0 | Operating Systems | **B;C** | Verified (Wait→Run & Ready→Wait impossible) |
| Q.26 | MSQ | +1/0 | Compiler Design | **A;D** | Verified (Shift-reduce & LR are bottom-up) |
| Q.27 | MSQ | +1/0 | Engg Math (Probability) | **B;C** | Verified (`P(A∪B)=0.7, P(A∩Bc)=0.2`; `A,B` not indep.) |
| Q.28 | MSQ | +1/0 | Digital Logic | **A;C** | **SKIPPED** (gate-delay circuit diagram) |
| Q.29 | MSQ | +1/0 | Computer Networks | **A;D** | Verified (TCP random ISN, `N_Q = N_P + 1`) |
| Q.30 | MSQ | +1/0 | COA | **A;B;C** | Verified (forwarding rules; load-use stall remains) |
| Q.31 | MSQ | +1/0 | Computer Networks | **A;C** | Verified (outbound NAT changes Src IP & Checksum) |
| Q.32 | NAT | +1/0 | Discrete Math | **2 to 2** | Verified (`|A| ∈ {1, 2}`) |
| Q.33 | NAT | +1/0 | Compiler Design | **6 to 6** | Verified (precedence/assoc trace = `6`) |
| Q.34 | NAT | +1/0 | Discrete Math (Graphs) | **16 to 16** | Verified (Cayley `K_4 = 4^2 = 16`) |
| Q.35 | NAT | +1/0 | DBMS (Rel. Algebra) | **2 to 2** | Verified (`(10,20,90)` & `(30,40,45)` → `2`) |
| Q.36 | MCQ | +2/-0.67 | Computer Networks | **B** | Verified (`8s + 0.008s = 8.008s`) |
| Q.37 | MCQ | +2/-0.67 | Compiler Design (SDD) | **A** | Verified (`MMLK`: `5+40-5+5 = 45`) |
| Q.38 | MCQ | +2/-0.67 | Compiler Design (FIRST/FOLLOW) | **A** | Verified (`S→Rf, T→ε, R→cTR`) |
| Q.39 | MCQ | +2/-0.67 | Compiler Design (TAC) | **D** | Verified (`7` basic blocks, max `6` instrs) |
| Q.40 | MCQ | +2/-0.67 | Operating Systems (Threads) | **A** | Verified (`(4,4), (3,3), (4,3)`) |
| Q.41 | MCQ | +2/-0.67 | Programming & DS (Heaps) | **D** | Verified (max-heapify first 3: `131, 111, 90`) |
| Q.42 | MCQ | +2/-0.67 | Algorithms (Recurrences) | **A** | Verified (`Θ(n log log n)`) |
| Q.43 | MCQ | +2/-0.67 | Programming & DS (Heaps) | **A** | Verified (105-node min-heap leaves = `53`) |
| Q.44 | MSQ | +2/0 | DBMS (FDs) | **B;C;D** | Verified (Armstrong's decomposition/pseudotransitivity/transitivity) |
| Q.45 | MSQ | +2/0 | Algorithms (Graphs) | **C** | Verified (simultaneous DFS+BFS ⇒ no forward edges) |
| Q.46 | MSQ | +2/0 | DBMS (Transactions) | **B;C;D** | Verified (precedence graph `T3→T2`, `T1` isolated) |
| Q.47 | MSQ | +2/0 | Digital Logic | **A;B** | Verified (`Π(0,1,2,4)` and `XY+YZ+XZ`) |
| Q.48 | MSQ | +2/0 | Programming & DS (C) | **B;D** | Verified (`BigInt` check: B & D `> 2^20`) |
| Q.49 | MSQ | +2/0 | Engg Math (Linear Algebra) | **A** | Verified (nullity `≥ m - n`) |
| Q.50 | MSQ | +2/0 | TOC | **B;C** | **SKIPPED** (5-state DFA diagram) |
| Q.51 | MSQ | +2/0 | Discrete Math (Graphs) | **B;C** | Verified (largest color class `≥ n/k`, edges `≥ k(k-1)/2`) |
| Q.52 | MSQ | +2/0 | Discrete Math (Algebra) | **B;D** | Verified (`□` mult assoc & distributes over `◇`) |
| Q.53 | MSQ | +2/0 | COA (Cache) | **B;C** | Verified (WTC read miss never write-back; WBC hit sets dirty) |
| Q.54 | NAT | +2/0 | COA (Disk) | **4096 to 4096** | Verified (`512GB / (32×4096×1024) = 4096`) |
| Q.55 | NAT | +2/0 | COA / OS (Amdahl) | **3 to 3** | Verified (`min 10+90/k+10(k-1)` at `k=3`) |
| Q.56 | NAT | +2/0 | COA (Cache CPI) | **3.00 to 3.00** | Verified (`(2+2+2)/2 = 3.00`) |
| Q.57 | NAT | +2/0 | Operating Systems (`fork`) | **14 to 14** | Verified (`2+4+8 = 14` prints) |
| Q.58 | NAT | +2/0 | Computer Networks (CIDR) | **40 to 40** | Verified (`2` hosts via R2 × `20 = 40`) |
| Q.59 | NAT | +2/0 | TOC (CNF) | **179 to 179** | Verified (`2×90 - 1 = 179`) |
| Q.60 | NAT | +2/0 | Algorithms (Graphs) | **60 to 60** | Verified (`100 - 40 = 60` components) |
| Q.61 | NAT | +2/0 | TOC (Regex) | **44 to 44** | Verified (exhaustive len `≤5` check = `44`) |
| Q.62 | NAT | +2/0 | Operating Systems (Paging) | **6596 to 6596** | Verified (`3×2048 + 452 = 6596`) |
| Q.63 | NAT | +2/0 | Engg Math (Probability) | **0.370 to 0.380** | Verified (`9/24 = 0.375`) |
| Q.64 | NAT | +2/0 | Digital Logic | **4 to 4** | **SKIPPED** (3-MUX circuit diagram) |
| Q.65 | NAT | +2/0 | Computer Networks (IPv4) | **6 to 6** | Verified (L1 542 → 3 frags; L2 360 → `6` frags) |

---

## 4. GATE 2024 CS-2 Question-Wise Verification (`Q.11`–`Q.65`, 50 Ready / 5 Skipped)

| Q | Type | Marks/Neg | Subject | Official Key | Status & Check |
| --- | --- | --- | --- | --- | --- |
| Q.11 | MCQ | +1/-0.33 | COA (DMA) | **C** | Verified (`0.01×4e6×8×8 = 25,60,000` bps) |
| Q.12 | MCQ | +1/-0.33 | Discrete Math (Logic) | **A** | Verified (`q → ¬p`) |
| Q.13 | MCQ | +1/-0.33 | Programming & DS (C) | **A** | Verified (right-to-left args: `20101020`) |
| Q.14 | MCQ | +1/-0.33 | Digital Logic (IEEE 754) | **B** | Verified (`exp=11111110, man=1..1` max finite) |
| Q.15 | MCQ | +1/-0.33 | Algorithms (Recurrences) | **A** | Verified (`T(n)=2^n` → `Θ(2^n)`) |
| Q.16 | MCQ | +1/-0.33 | Engg Math (Calculus) | **B** | Verified (King's property: `2I = 2 ⇒ I = 1`) |
| Q.17 | MCQ | +1/-0.33 | Discrete Math (Graphs) | **B** | Verified (`A=A^-1` simple graph ⇒ perfect matching) |
| Q.18 | MCQ | +1/-0.33 | Engg Math (Probability) | **B** | Verified (`6!/6^6 = 5/324`) |
| Q.19 | MCQ | +1/-0.33 | DBMS (Transactions) | **A** | Verified (Durability) |
| Q.20 | MCQ | +1/-0.33 | DBMS (ER Model) | **A** | Verified (Weak entity total participation) |
| Q.21 | MCQ | +1/-0.33 | Compiler Design | **B** | Verified (`P-2, Q-3, R-1, S-4`) |
| Q.22 | MCQ | +1/-0.33 | TOC | **A** | **SKIPPED** (2-state DFA diagram) |
| Q.23 | MSQ | +1/0 | Computer Networks | **B** | Verified (Dst IP = `Y`, Dst MAC = `R`, not `S`) |
| Q.24 | MSQ | +1/0 | Operating Systems (MMU) | **B;C;D** | Verified (translate + fault traps; OS allocates table) |
| Q.25 | MSQ | +1/0 | Operating Systems | **A;B** | Verified (blocking syscall & page fault always switch) |
| Q.26 | MSQ | +1/0 | DBMS (Storage) | **A;B** | Verified (Sorted & Heap sequential scan efficient) |
| Q.27 | MSQ | +1/0 | DBMS (2PL) | **A;C;D** | Verified (serializable, shrinking phase, deadlock possible) |
| Q.28 | MSQ | +1/0 | Computer Networks (IPv4) | **B;C** | Verified (any router fragments; destination reassembles) |
| Q.29 | MSQ | +1/0 | Compiler Design | **B;D** | Verified (both false statements per official key) |
| Q.30 | MSQ | +1/0 | Digital Logic | **B;C** | Verified (`x+1=x` and `x·x=0` are FALSE) |
| Q.31 | MSQ | +1/0 | COA (Pipelining) | **A** | Verified (only `RAW` on `R3` between `I1, I2`) |
| Q.32 | MSQ | +1/0 | Computer Networks (IPv4) | **C;D** | Verified (TTL & Header Checksum always modified) |
| Q.33 | MSQ | +1/0 | Programming & DS (C) | **A;B;D** | Verified (reads null-terminated literal/array safely) |
| Q.34 | NAT | +1/0 | Discrete Math (Posets) | **5 to 5** | Verified (`5` linear extensions) |
| Q.35 | NAT | +1/0 | Algorithms (LIS) | **3 to 3** | Verified (`7 - LNDS(4) = 3`) |
| Q.36 | MCQ | +2/-0.67 | Programming & DS (C) | **B** | Verified (`q-p=1, *q-*p=5` → `1,5`) |
| Q.37 | MCQ | +2/-0.67 | Operating Systems | **B** | Verified (`SRTF = 6`, `NP-SJF = 7.5`) |
| Q.38 | MCQ | +2/-0.67 | Computer Networks (CIDR) | **A** | Verified (`10.12.2.0/23`) |
| Q.39 | MCQ | +2/-0.67 | Programming & DS (BST) | **A** | Verified (Inorder is simply sorted `V`) |
| Q.40 | MCQ | +2/-0.67 | Compiler Design (LL(1)) | **A** | Verified (LL(1) table fill, pure text table) |
| Q.41 | MCQ | +2/-0.67 | TOC | **B** | **SKIPPED** (5-state ε-NFA diagram) |
| Q.42 | MCQ | +2/-0.67 | Programming & DS (C) | **B** | Verified (`(P) 1, (Q) len1+1`) |
| Q.43 | MCQ | +2/-0.67 | Compiler Design (Triples) | **A** | Verified (pure text triples table) |
| Q.44 | MCQ | +2/-0.67 | Engg Math (Probability) | **D** | Verified (`0≤y≤1 ⇒ xy≤x ⇒ E[z]≤E[x]`) |
| Q.45 | MCQ | +2/-0.67 | DBMS (Rel. Algebra) | **B** | Verified (self-join 3 copies → `2` cross products) |
| Q.46 | MSQ | +2/0 | Operating Systems (Sem.) | **B;C** | Verified (`T2` first prints `1,2`; `T1` first deadlocks) |
| Q.47 | MSQ | +2/0 | Engg Math (Linear Algebra) | **A;B** | Verified (`det(B)=-det(A)`, invertibility preserved) |
| Q.48 | MSQ | +2/0 | Programming & DS (Stacks) | **A;B;D** | Verified (S2 cap=2; `400,200,100,300` impossible) |
| Q.49 | MSQ | +2/0 | Digital Logic | **A;B;D** | Verified (`224_5 = 64 = 100_8 = 121_7`) |
| Q.50 | MSQ | +2/0 | Digital Logic | **C;D** | **SKIPPED** (AND/OR/XOR logic circuit diagram) |
| Q.51 | MSQ | +2/0 | Algorithms (Graphs) | **D** | Verified (cycle edges share same parity) |
| Q.52 | MSQ | +2/0 | TOC (CFG) | **B;C** | Verified (`n_c = n_b + 1`, `n_a ≥ n_b > n_c - 2`) |
| Q.53 | NAT | +2/0 | COA (Disk) | **29.50 to 30.50** | Verified (`3000 × 10.02 ms = 30.06 s`) |
| Q.54 | NAT | +2/0 | Computer Networks (TCP) | **4 to 4** | Verified (`ssthresh=6`, RTT1=1, RTT2=2, RTT3=4) |
| Q.55 | NAT | +2/0 | Computer Networks (CSMA) | **500 to 500** | Verified (`2×(500/2e8)×1e8 = 500` bits) |
| Q.56 | NAT | +2/0 | DBMS (FDs) | **50 to 50** | Verified (`3^4 - 2×2^4 + 1 = 50`) |
| Q.57 | NAT | +2/0 | COA (ISA) | **32 to 32** | Verified (`2^(32-3-8-16) = 32`) |
| Q.58 | NAT | +2/0 | COA (Pipelining) | **2.9 to 3.1** | Verified (`6 / (1+0.4+0.6) = 3.0`) |
| Q.59 | NAT | +2/0 | Algorithms (MST) | **9 to 9** | **SKIPPED** (7-vertex weighted graph diagram) |
| Q.60 | NAT | +2/0 | Discrete Math (Graphs) | **2 to 2** | **SKIPPED** (8-vertex chromatic graph diagram) |
| Q.61 | NAT | +2/0 | COA (ISA) | **34 to 34** | Verified (`X=6, Y=8, Z=12 ⇒ 6+16+12 = 34`) |
| Q.62 | NAT | +2/0 | TOC (Regex) | **15 to 15** | Verified (odd `#a` in len `≤4` = `15`) |
| Q.63 | NAT | +2/0 | Discrete Math (Groups) | **4 to 4** | Verified (`2×1×2 = 4` self-inverses) |
| Q.64 | NAT | +2/0 | Operating Systems (Paging) | **1028 to 1028** | Verified (`min 3 + max 1025 = 1028`) |
| Q.65 | NAT | +2/0 | Compiler Design (SLR) | **9 to 9** | Verified (`GOTO(I0, S)` closure size = `9`) |

---

## 5. Expected Database Counts If Approved
- **Current DB:** `155` total (`99` `verified_official` GATE 2025 + `56` `sample_unverified`)
- **Batch #4 additions:** **`+101`** (`51` GATE 2024 CS-1 + `50` GATE 2024 CS-2)
- **Expected post-import totals:** **`256`** total (**`200`** `verified_official` + **`56`** `sample_unverified` + `0` `ai_practice`)
- **Pending diagram review:** `11` (2025) + `9` (2024) = **`20`** total
- **Safety:** Fresh `VACUUM INTO data/backup-pre-batch4-20261227.db`, transactional import in small chunks, `ON CONFLICT(external_key) DO NOTHING`, rerun duplicate test, FTS5/FK/integrity checks, search/filter tests, `typecheck`, `test`, and `build`.
