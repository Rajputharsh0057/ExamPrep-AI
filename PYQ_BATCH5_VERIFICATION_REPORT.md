# PYQ Batch 5 Verification Report — GATE CSE 2023, 2022, and 2021

> **STATUS: IMPORTED & VERIFIED (Batch #5 committed to `data/examprep.db`).**
> All **192** verified Batch 5 questions were imported transactionally after fresh backup `data/backup-pre-batch5-import-20261228.db`. All **25** diagram-dependent questions and **3** alternate/disputed-key questions remain excluded.

## 1. Executive Summary

| Paper | Total Core CS | Verified Ready (Text/Math/Code/Table) | MCQ | MSQ | NAT | Skipped (Diagram) | Held (Alternate/Disputed Key) |
|---|---:|---:|---:|---:|---:|---:|---:|
| GATE 2023 CS (IIT Kanpur) | 55 | **43** | 14 | 14 | 15 | 11 | 1 |
| GATE 2022 CS (IIT Kharagpur) | 55 | **50** | 19 | 14 | 17 | 4 | 1 |
| GATE 2021 CS-1 — Session 5 (IIT Bombay) | 55 | **48** | 22 | 12 | 14 | 6 | 1 |
| GATE 2021 CS-2 — Session 6 (IIT Bombay) | 55 | **51** | 23 | 12 | 16 | 4 | 0 |
| **TOTAL** | **220** | **192** | **78** | **52** | **62** | **25** | **3** |

### Database Safety & Expected Post-Import Counts

- **Fresh Backup Created:** `data/backup-pre-batch5-20261227.db` (`987,136` bytes, verified `PRAGMA integrity_check = ok`)
- **Current Live DB (`data/examprep.db` — UNCHANGED):** **256** total questions (**200** `verified_official`, **56** `sample_unverified`, **0** `ai_practice`), **1** user (`student`).
- **Expected DB Counts After Approved Import:** **448** total questions (**392** `verified_official`, **56** `sample_unverified`, **0** `ai_practice`).
- **Duplicate Check (Read-Only):** **0** existing rows for 2021–2023; **0** `externalKey` collisions across all 192 Batch 5 items and all 256 live DB rows.
- **Schema & FK Validation (Read-Only):** **192 / 192 PASS** against `createQuestionSchema` and live SQLite `exams → subjects → topics → concepts` foreign keys (**0 errors**, **0 taxonomy additions required**).

## 2. Official Sources (IIT Guwahati GATE 2026 Archive)

| Paper | Official Question Paper PDF | Official Answer Key PDF |
|---|---|---|
| GATE 2023 CS (IIT Kanpur) | https://gate2026.iitg.ac.in/doc/download/2023/cs_2023.pdf | https://gate2026.iitg.ac.in/doc/download/Answer_keys2023/CS_ANS_GATE2023.pdf |
| GATE 2022 CS (IIT Kharagpur) | https://gate2026.iitg.ac.in/doc/download/2022/cs_2022.pdf | https://gate2026.iitg.ac.in/doc/download/Answer_keys2022/cs_2022.pdf |
| GATE 2021 CS-1 — Session 5 (IIT Bombay) | https://gate2026.iitg.ac.in/doc/download/2021/cs_2021.pdf | https://gate2026.iitg.ac.in/doc/download/Answer_keys2021/cs_merged_2021.pdf |
| GATE 2021 CS-2 — Session 6 (IIT Bombay) | https://gate2026.iitg.ac.in/doc/download/2021/cs_2021.pdf | https://gate2026.iitg.ac.in/doc/download/Answer_keys2021/cs_merged_2021.pdf |

## 3. Alternate / Disputed Official Keys — Held for Manual Review (`3` questions)

These questions are **excluded** from the ready-to-import JSONs until you decide how to handle multi-key/disputed entries:

| Paper | Q.No | Type | Official Key | Reason Held |
|---|---|---|---|---|
| GATE 2023 CS | Q.27 | MSQ (1m) | `A, C, D or C, D` | IIT Kanpur officially accepts two distinct MSQ answer sets; current schema stores one array. |
| GATE 2022 CS | Q.62 | NAT (2m) | `0 to 0` | Two-queue reversal diagram; official key `0` appears disputed/ambiguous relative to standard queue reversal (avoided guessing an explanation). |
| GATE 2021 CS-1 | Q.23 | NAT (1m) | `819 to 820 OR 205 to 205` | IIT Bombay officially accepts two disjoint numeric ranges; current schema stores one numeric value. |

*(Note: GATE 2023 CS Q.30 also has an alternate official key `2 to 2 OR 4 to 4` AND requires a 5-vertex graph diagram; it is listed under Diagram-Dependent Skips below.)*

## 4. Illustrative Figures Represented Faithfully in Text (`4` included questions)

These 4 questions include a simple illustrative figure in the official PDF, while **100% of data required to solve the question is self-contained in the text**. Flagged transparently in case you prefer moving any of them to manual diagram review before import:

- **GATE 2023 CS Q.62** (NAT, Key `6`): Illustrative primary index + data file schematic; all record/block/pointer sizes are explicitly stated in stem.
- **GATE 2022 CS Q.15** (MCQ, Key `A`): Illustrative singly linked list `a -> b -> c -> d -> e -> NULL` reversed to `e -> d -> c -> b -> a -> NULL`.
- **GATE 2022 CS Q.57** (NAT, Key `0.5`): Simple 3-node line topology `P — Q — R`, unit link costs.
- **GATE 2021 CS-2 Q.45** (MSQ, Key `B, C`): Partial network topology diagram; all link costs and neighbor routing vectors are explicitly stated in stem.

## 5. Pending Manual Diagram Review (`25` excluded questions)

### GATE 2023 CS (IIT Kanpur) (11 skipped)
- **Q14**: 4-state DFA transition diagram (MCQ, 1m, Key: C)
- **Q19**: 4 epsilon-NFA option diagrams (MCQ, 1m, Key: C)
- **Q21**: 2-input MUX feedback circuit schematic (MCQ, 1m, Key: B)
- **Q30**: 5-vertex graph with self-loops (NAT, 1m, Key: 2 to 2 OR 4 to 4 — also alternate key)
- **Q36**: 4 activation tree option diagrams (MCQ, 2m, Key: A)
- **Q37**: Control Flow Graph (CFG) basic blocks B1-B4 (MCQ, 2m, Key: D)
- **Q40**: 3-state PDA transition diagram (MCQ, 2m, Key: A)
- **Q42**: 4x1KB memory chips + decoder wiring diagram (MCQ, 2m, Key: C)
- **Q43**: T/D/T flip-flop sequential circuit schematic (MCQ, 2m, Key: A)
- **Q44**: Two 4-to-1 + one 2-to-1 MUX schematic (MCQ, 2m, Key: C)
- **Q47**: Binary tree diagram 10 -> 5(3,8), 11(13) (MCQ, 2m, Key: C)

### GATE 2022 CS (IIT Kharagpur) (4 skipped)
- **Q12**: 3-state finite automaton transition diagram (MCQ, 1m, Key: D)
- **Q22**: Enterprise network topology diagram (MCQ, 1m, Key: C)
- **Q40**: Digital display system (DDS) block schematic (MCQ, 2m, Key: C)
- **Q50**: Petersen graph + isomorphic graph diagram in option C (MSQ, 2m, Key: A, B, C)

### GATE 2021 CS-1 — Session 5 (IIT Bombay) (6 skipped)
- **Q17**: 3x3 weighted grid graph (NAT, 1m, Key: 3)
- **Q28**: 3-bit T flip-flop ripple counter schematic (MCQ, 2m, Key: A)
- **Q38**: 4 DFA option diagrams (MCQ, 2m, Key: D)
- **Q47**: Dynamic hashing bucket tree diagram (MSQ, 2m, Key: C)
- **Q51**: 4-state PDA transition diagram (NAT, 2m, Key: 50)
- **Q54**: Binary channel transition probability diagram (NAT, 2m, Key: 0.04)

### GATE 2021 CS-2 — Session 6 (IIT Bombay) (4 skipped)
- **Q05**: 4x1 MUX option diagrams (MCQ, 1m, Key: A)
- **Q17**: 5-state DFA transition diagram (NAT, 1m, Key: 256)
- **Q46**: 4x4 directed grid graph (MSQ, 2m, Key: A; B)
- **Q55**: 8-vertex weighted DAG diagram (NAT, 2m, Key: 929)

## 6. Question-by-Question Verification Tables (`192` Ready Questions)

### GATE 2023 CS (IIT Kanpur) — `db/pyq-batches/gate-2023-cs-batch5.json` (`imported: false`, 43 questions)

| External Key | Type | Marks / Neg | Subject | Topic | Official Key | Status |
|---|---|---:|---|---|---|---|
| `gate-cs-2023-q11` | MCQ | 1 / -0.33 | Compiler Design | Lexical & Syntax Analysis | `B` | VERIFIED_READY |
| `gate-cs-2023-q12` | MCQ | 1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | `B` | VERIFIED_READY |
| `gate-cs-2023-q13` | MCQ | 1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | `D` | VERIFIED_READY |
| `gate-cs-2023-q15` | MCQ | 1 / -0.33 | Discrete Mathematics | Combinatorics & Graph Theory | `A` | VERIFIED_READY |
| `gate-cs-2023-q16` | MCQ | 1 / -0.33 | DBMS | Normalization & Transactions | `A` | VERIFIED_READY |
| `gate-cs-2023-q17` | MCQ | 1 / -0.33 | Computer Networks | OSI & Data Link Layer | `B` | VERIFIED_READY |
| `gate-cs-2023-q18` | MCQ | 1 / -0.33 | Engineering Mathematics | Linear Algebra | `B` | VERIFIED_READY |
| `gate-cs-2023-q20` | MCQ | 1 / -0.33 | Programming & Data Structures | Hashing & Searching | `C` | VERIFIED_READY |
| `gate-cs-2023-q22` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `B, C, D` | VERIFIED_READY |
| `gate-cs-2023-q23` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `C, D` | VERIFIED_READY |
| `gate-cs-2023-q24` | MSQ | 1 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `A, C, D` | VERIFIED_READY |
| `gate-cs-2023-q25` | MSQ | 1 / -0 | Computer Networks | IP & Transport Layer | `A, C` | VERIFIED_READY |
| `gate-cs-2023-q26` | MSQ | 1 / -0 | Discrete Mathematics | Logic, Sets & Relations | `B, C` | VERIFIED_READY |
| `gate-cs-2023-q28` | MSQ | 1 / -0 | Engineering Mathematics | Calculus | `B, D` | VERIFIED_READY |
| `gate-cs-2023-q29` | MSQ | 1 / -0 | Algorithms | Complexity & Design | `A, C` | VERIFIED_READY |
| `gate-cs-2023-q31` | NUMERICAL | 1 / -0 | Engineering Mathematics | Calculus | `0` | VERIFIED_READY |
| `gate-cs-2023-q32` | NUMERICAL | 1 / -0 | Digital Logic | Number Representations & Boolean Algebra | `110` | VERIFIED_READY |
| `gate-cs-2023-q33` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | Pipelining & CPU Design | `2040` | VERIFIED_READY |
| `gate-cs-2023-q34` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | CPU Control & Interrupts | `10.2` | VERIFIED_READY |
| `gate-cs-2023-q35` | NUMERICAL | 1 / -0 | Programming & Data Structures | C Programming & Pointers | `7` | VERIFIED_READY |
| `gate-cs-2023-q38` | MCQ | 2 / -0.67 | Operating Systems | Scheduling & Memory | `C` | VERIFIED_READY |
| `gate-cs-2023-q39` | MCQ | 2 / -0.67 | Theory of Computation (TOC) | Turing Machines & Decidability | `B` | VERIFIED_READY |
| `gate-cs-2023-q41` | MCQ | 2 / -0.67 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `B` | VERIFIED_READY |
| `gate-cs-2023-q45` | MCQ | 2 / -0.67 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `C` | VERIFIED_READY |
| `gate-cs-2023-q46` | MCQ | 2 / -0.67 | Programming & Data Structures | Trees, Heaps & Linear Structures | `B` | VERIFIED_READY |
| `gate-cs-2023-q48` | MCQ | 2 / -0.67 | Discrete Mathematics | Combinatorics & Graph Theory | `D` | VERIFIED_READY |
| `gate-cs-2023-q49` | MSQ | 2 / -0 | Discrete Mathematics | Functions, Sets & Relations | `B, C, D` | VERIFIED_READY |
| `gate-cs-2023-q50` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `B, C, D` | VERIFIED_READY |
| `gate-cs-2023-q51` | MSQ | 2 / -0 | Discrete Mathematics | Functions, Sets & Relations | `A, D` | VERIFIED_READY |
| `gate-cs-2023-q52` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `C, D` | VERIFIED_READY |
| `gate-cs-2023-q53` | MSQ | 2 / -0 | Engineering Mathematics | Probability & Statistics | `C, D` | VERIFIED_READY |
| `gate-cs-2023-q54` | MSQ | 2 / -0 | Algorithms | Complexity & Design | `A, D` | VERIFIED_READY |
| `gate-cs-2023-q55` | MSQ | 2 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `A, B` | VERIFIED_READY |
| `gate-cs-2023-q56` | NUMERICAL | 2 / -0 | Algorithms | Complexity & Design | `5040` | VERIFIED_READY |
| `gate-cs-2023-q57` | NUMERICAL | 2 / -0 | Operating Systems | Scheduling & Memory | `4096` | VERIFIED_READY |
| `gate-cs-2023-q58` | NUMERICAL | 2 / -0 | Operating Systems | Scheduling & Memory | `5` | VERIFIED_READY |
| `gate-cs-2023-q59` | NUMERICAL | 2 / -0 | Programming & Data Structures | Trees, Heaps & Linear Structures | `8` | VERIFIED_READY |
| `gate-cs-2023-q60` | NUMERICAL | 2 / -0 | Compiler Design | Intermediate Code & Optimization | `2.375` | VERIFIED_READY |
| `gate-cs-2023-q61` | NUMERICAL | 2 / -0 | DBMS | SQL & Relational Calculus | `2` | VERIFIED_READY |
| `gate-cs-2023-q62` | NUMERICAL | 2 / -0 | DBMS | Normalization & Transactions | `6` | VERIFIED_READY |
| `gate-cs-2023-q63` | NUMERICAL | 2 / -0 | Theory of Computation (TOC) | Automata & Formal Languages | `4` | VERIFIED_READY |
| `gate-cs-2023-q64` | NUMERICAL | 2 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `19` | VERIFIED_READY |
| `gate-cs-2023-q65` | NUMERICAL | 2 / -0 | Computer Networks | IP & Transport Layer | `3` | VERIFIED_READY |

### GATE 2022 CS (IIT Kharagpur) — `db/pyq-batches/gate-2022-cs-batch5.json` (`imported: false`, 50 questions)

| External Key | Type | Marks / Neg | Subject | Topic | Official Key | Status |
|---|---|---:|---|---|---|---|
| `gate-cs-2022-q11` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `A` | VERIFIED_READY |
| `gate-cs-2022-q13` | MCQ | 1 / -0.33 | Compiler Design | Lexical & Syntax Analysis | `D` | VERIFIED_READY |
| `gate-cs-2022-q14` | MCQ | 1 / -0.33 | DBMS | Normalization & Transactions | `A` | VERIFIED_READY |
| `gate-cs-2022-q15` | MCQ | 1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | `A` | VERIFIED_READY |
| `gate-cs-2022-q16` | MCQ | 1 / -0.33 | Programming & Data Structures | Hashing & Searching | `B` | VERIFIED_READY |
| `gate-cs-2022-q17` | MCQ | 1 / -0.33 | Computer Organization and Architecture (COA) | CPU Control & Interrupts | `A` | VERIFIED_READY |
| `gate-cs-2022-q18` | MCQ | 1 / -0.33 | Digital Logic | Number Representations & Boolean Algebra | `B` | VERIFIED_READY |
| `gate-cs-2022-q19` | MCQ | 1 / -0.33 | Operating Systems | Scheduling & Memory | `C` | VERIFIED_READY |
| `gate-cs-2022-q20` | MCQ | 1 / -0.33 | Engineering Mathematics | Linear Algebra | `C` | VERIFIED_READY |
| `gate-cs-2022-q21` | MCQ | 1 / -0.33 | Programming & Data Structures | C Programming & Pointers | `D` | VERIFIED_READY |
| `gate-cs-2022-q23` | MSQ | 1 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `B, C, D` | VERIFIED_READY |
| `gate-cs-2022-q24` | MSQ | 1 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `A, B, D` | VERIFIED_READY |
| `gate-cs-2022-q25` | MSQ | 1 / -0 | DBMS | SQL & Relational Calculus | `A, B` | VERIFIED_READY |
| `gate-cs-2022-q26` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `A, D` | VERIFIED_READY |
| `gate-cs-2022-q27` | MSQ | 1 / -0 | Discrete Mathematics | Functions, Sets & Relations | `A, B, C` | VERIFIED_READY |
| `gate-cs-2022-q28` | NUMERICAL | 1 / -0 | Programming & Data Structures | Trees, Heaps & Linear Structures | `509` | VERIFIED_READY |
| `gate-cs-2022-q29` | NUMERICAL | 1 / -0 | Compiler Design | Lexical & Syntax Analysis | `5` | VERIFIED_READY |
| `gate-cs-2022-q30` | NUMERICAL | 1 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `36` | VERIFIED_READY |
| `gate-cs-2022-q31` | NUMERICAL | 1 / -0 | DBMS | Normalization & Transactions | `8` | VERIFIED_READY |
| `gate-cs-2022-q32` | NUMERICAL | 1 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `7` | VERIFIED_READY |
| `gate-cs-2022-q33` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `0.85` | VERIFIED_READY |
| `gate-cs-2022-q34` | NUMERICAL | 1 / -0 | Engineering Mathematics | Calculus | `-0.5` | VERIFIED_READY |
| `gate-cs-2022-q35` | NUMERICAL | 1 / -0 | Computer Networks | IP & Transport Layer | `4` | VERIFIED_READY |
| `gate-cs-2022-q36` | MCQ | 2 / -0.67 | Discrete Mathematics | Combinatorics & Graph Theory | `A` | VERIFIED_READY |
| `gate-cs-2022-q37` | MCQ | 2 / -0.67 | Discrete Mathematics | Combinatorics & Graph Theory | `D` | VERIFIED_READY |
| `gate-cs-2022-q38` | MCQ | 2 / -0.67 | Operating Systems | Scheduling & Memory | `C` | VERIFIED_READY |
| `gate-cs-2022-q39` | MCQ | 2 / -0.67 | DBMS | Normalization & Transactions | `A` | VERIFIED_READY |
| `gate-cs-2022-q41` | MCQ | 2 / -0.67 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `B` | VERIFIED_READY |
| `gate-cs-2022-q42` | MCQ | 2 / -0.67 | Operating Systems | Scheduling & Memory | `D` | VERIFIED_READY |
| `gate-cs-2022-q43` | MCQ | 2 / -0.67 | Programming & Data Structures | C Programming & Pointers | `A` | VERIFIED_READY |
| `gate-cs-2022-q44` | MCQ | 2 / -0.67 | Programming & Data Structures | C Programming & Pointers | `A` | VERIFIED_READY |
| `gate-cs-2022-q45` | MCQ | 2 / -0.67 | Engineering Mathematics | Linear Algebra | `D` | VERIFIED_READY |
| `gate-cs-2022-q46` | MSQ | 2 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `A, B, C` | VERIFIED_READY |
| `gate-cs-2022-q47` | MSQ | 2 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `A, B, C` | VERIFIED_READY |
| `gate-cs-2022-q48` | MSQ | 2 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `B, C, D` | VERIFIED_READY |
| `gate-cs-2022-q49` | MSQ | 2 / -0 | Algorithms | Complexity & Design | `A, B, C` | VERIFIED_READY |
| `gate-cs-2022-q51` | MSQ | 2 / -0 | Algorithms | Complexity & Design | `A, B, C` | VERIFIED_READY |
| `gate-cs-2022-q52` | MSQ | 2 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `A` | VERIFIED_READY |
| `gate-cs-2022-q53` | MSQ | 2 / -0 | Engineering Mathematics | Linear Algebra | `A, C, D` | VERIFIED_READY |
| `gate-cs-2022-q54` | MSQ | 2 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `A, B, D` | VERIFIED_READY |
| `gate-cs-2022-q55` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `B, D` | VERIFIED_READY |
| `gate-cs-2022-q56` | NUMERICAL | 2 / -0 | DBMS | SQL & Relational Calculus | `2` | VERIFIED_READY |
| `gate-cs-2022-q57` | NUMERICAL | 2 / -0 | Computer Networks | IP & Transport Layer | `0.5` | VERIFIED_READY |
| `gate-cs-2022-q58` | NUMERICAL | 2 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `24` | VERIFIED_READY |
| `gate-cs-2022-q59` | NUMERICAL | 2 / -0 | Computer Networks | OSI & Data Link Layer | `7.08` | VERIFIED_READY |
| `gate-cs-2022-q60` | NUMERICAL | 2 / -0 | Computer Networks | IP & Transport Layer | `33` | VERIFIED_READY |
| `gate-cs-2022-q61` | NUMERICAL | 2 / -0 | Computer Organization and Architecture (COA) | Pipelining & CPU Design | `1.43` | VERIFIED_READY |
| `gate-cs-2022-q63` | NUMERICAL | 2 / -0 | Operating Systems | Scheduling & Memory | `153` | VERIFIED_READY |
| `gate-cs-2022-q64` | NUMERICAL | 2 / -0 | Operating Systems | Scheduling & Memory | `0.6` | VERIFIED_READY |
| `gate-cs-2022-q65` | NUMERICAL | 2 / -0 | Compiler Design | Intermediate Code & Optimization | `80` | VERIFIED_READY |

### GATE 2021 CS-1 — Session 5 (IIT Bombay) — `db/pyq-batches/gate-2021-cs1-batch5.json` (`imported: false`, 48 questions)

| External Key | Type | Marks / Neg | Subject | Topic | Official Key | Status |
|---|---|---:|---|---|---|---|
| `gate-cs-2021-cs1-q01` | MCQ | 1 / -0.33 | Theory of Computation (TOC) | Turing Machines & Decidability | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q02` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q03` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q04` | MCQ | 1 / -0.33 | Compiler Design | Lexical & Syntax Analysis | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q05` | MCQ | 1 / -0.33 | Compiler Design | Lexical & Syntax Analysis | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q06` | MCQ | 1 / -0.33 | Digital Logic | Number Representations & Boolean Algebra | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q07` | MCQ | 1 / -0.33 | Discrete Mathematics | Logic, Sets & Relations | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q08` | MCQ | 1 / -0.33 | Computer Networks | OSI & Data Link Layer | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q09` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q10` | MCQ | 1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | `D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q11` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `A, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q12` | MSQ | 1 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q13` | MSQ | 1 / -0 | DBMS | Normalization & Transactions | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q14` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `A, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q15` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `A, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q16` | NUMERICAL | 1 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `11` | VERIFIED_READY |
| `gate-cs-2021-cs1-q18` | NUMERICAL | 1 / -0 | Engineering Mathematics | Probability & Statistics | `0.37` | VERIFIED_READY |
| `gate-cs-2021-cs1-q19` | NUMERICAL | 1 / -0 | Discrete Mathematics | Combinatorics & Graph Theory | `65` | VERIFIED_READY |
| `gate-cs-2021-cs1-q20` | NUMERICAL | 1 / -0 | Engineering Mathematics | Calculus | `0.25` | VERIFIED_READY |
| `gate-cs-2021-cs1-q21` | NUMERICAL | 1 / -0 | Programming & Data Structures | Trees, Heaps & Linear Structures | `86` | VERIFIED_READY |
| `gate-cs-2021-cs1-q22` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `17` | VERIFIED_READY |
| `gate-cs-2021-cs1-q24` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `-7.75` | VERIFIED_READY |
| `gate-cs-2021-cs1-q25` | NUMERICAL | 1 / -0 | Operating Systems | Scheduling & Memory | `12` | VERIFIED_READY |
| `gate-cs-2021-cs1-q26` | MCQ | 2 / -0.67 | Compiler Design | Intermediate Code & Optimization | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q27` | MCQ | 2 / -0.67 | DBMS | SQL & Relational Calculus | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q29` | MCQ | 2 / -0.67 | Computer Networks | OSI & Data Link Layer | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q30` | MCQ | 2 / -0.67 | Algorithms | Complexity & Design | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q31` | MCQ | 2 / -0.67 | Compiler Design | Lexical & Syntax Analysis | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q32` | MCQ | 2 / -0.67 | DBMS | Normalization & Transactions | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q33` | MCQ | 2 / -0.67 | DBMS | Normalization & Transactions | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q34` | MCQ | 2 / -0.67 | Discrete Mathematics | Functions, Sets & Relations | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q35` | MCQ | 2 / -0.67 | Engineering Mathematics | Probability & Statistics | `D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q36` | MCQ | 2 / -0.67 | Algorithms | Complexity & Design | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q37` | MCQ | 2 / -0.67 | Programming & Data Structures | C Programming & Pointers | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q39` | MCQ | 2 / -0.67 | Theory of Computation (TOC) | Turing Machines & Decidability | `A` | VERIFIED_READY |
| `gate-cs-2021-cs1-q40` | MSQ | 2 / -0 | Algorithms | Complexity & Design | `A, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q41` | MSQ | 2 / -0 | Algorithms | Complexity & Design | `B` | VERIFIED_READY |
| `gate-cs-2021-cs1-q42` | MSQ | 2 / -0 | Digital Logic | Number Representations & Boolean Algebra | `B, C, D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q43` | MSQ | 2 / -0 | Discrete Mathematics | Functions, Sets & Relations | `C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q44` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `A, B, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q45` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `A, C` | VERIFIED_READY |
| `gate-cs-2021-cs1-q46` | MSQ | 2 / -0 | Operating Systems | Scheduling & Memory | `A, B, D` | VERIFIED_READY |
| `gate-cs-2021-cs1-q48` | NUMERICAL | 2 / -0 | Programming & Data Structures | C Programming & Pointers | `1023` | VERIFIED_READY |
| `gate-cs-2021-cs1-q49` | NUMERICAL | 2 / -0 | Computer Networks | OSI & Data Link Layer | `51` | VERIFIED_READY |
| `gate-cs-2021-cs1-q50` | NUMERICAL | 2 / -0 | Compiler Design | Intermediate Code & Optimization | `6` | VERIFIED_READY |
| `gate-cs-2021-cs1-q52` | NUMERICAL | 2 / -0 | Engineering Mathematics | Linear Algebra | `3` | VERIFIED_READY |
| `gate-cs-2021-cs1-q53` | NUMERICAL | 2 / -0 | Computer Organization and Architecture (COA) | Pipelining & CPU Design | `17160` | VERIFIED_READY |
| `gate-cs-2021-cs1-q55` | NUMERICAL | 2 / -0 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `50` | VERIFIED_READY |

### GATE 2021 CS-2 — Session 6 (IIT Bombay) — `db/pyq-batches/gate-2021-cs2-batch5.json` (`imported: false`, 51 questions)

| External Key | Type | Marks / Neg | Subject | Topic | Official Key | Status |
|---|---|---:|---|---|---|---|
| `gate-cs-2021-cs2-q01` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q02` | MCQ | 1 / -0.33 | Programming & Data Structures | Trees, Heaps & Linear Structures | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q03` | MCQ | 1 / -0.33 | Compiler Design | Lexical & Syntax Analysis | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q04` | MCQ | 1 / -0.33 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q06` | MCQ | 1 / -0.33 | DBMS | Normalization & Transactions | `D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q07` | MCQ | 1 / -0.33 | Computer Networks | IP & Transport Layer | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q08` | MCQ | 1 / -0.33 | Algorithms | Complexity & Design | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q09` | MCQ | 1 / -0.33 | Theory of Computation (TOC) | Automata & Formal Languages | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q10` | MCQ | 1 / -0.33 | Programming & Data Structures | C Programming & Pointers | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q11` | MSQ | 1 / -0 | Discrete Mathematics | Functions, Sets & Relations | `B, C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q12` | MSQ | 1 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `B, C, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q13` | MSQ | 1 / -0 | Compiler Design | Intermediate Code & Optimization | `D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q14` | MSQ | 1 / -0 | Operating Systems | Scheduling & Memory | `A, C, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q15` | MSQ | 1 / -0 | Discrete Mathematics | Logic, Sets & Relations | `B, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q16` | NUMERICAL | 1 / -0 | Programming & Data Structures | Trees, Heaps & Linear Structures | `1` | VERIFIED_READY |
| `gate-cs-2021-cs2-q18` | NUMERICAL | 1 / -0 | Digital Logic | Number Representations & Boolean Algebra | `3` | VERIFIED_READY |
| `gate-cs-2021-cs2-q19` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `2` | VERIFIED_READY |
| `gate-cs-2021-cs2-q20` | NUMERICAL | 1 / -0 | Computer Organization and Architecture (COA) | CPU Control & Interrupts | `80000` | VERIFIED_READY |
| `gate-cs-2021-cs2-q21` | NUMERICAL | 1 / -0 | DBMS | Normalization & Transactions | `698` | VERIFIED_READY |
| `gate-cs-2021-cs2-q22` | NUMERICAL | 1 / -0 | Engineering Mathematics | Probability & Statistics | `15.49` | VERIFIED_READY |
| `gate-cs-2021-cs2-q23` | NUMERICAL | 1 / -0 | Programming & Data Structures | C Programming & Pointers | `15` | VERIFIED_READY |
| `gate-cs-2021-cs2-q24` | NUMERICAL | 1 / -0 | Engineering Mathematics | Linear Algebra | `4` | VERIFIED_READY |
| `gate-cs-2021-cs2-q25` | NUMERICAL | 1 / -0 | Engineering Mathematics | Calculus | `19` | VERIFIED_READY |
| `gate-cs-2021-cs2-q26` | MCQ | 2 / -0.67 | Algorithms | Complexity & Design | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q27` | MCQ | 2 / -0.67 | Computer Organization and Architecture (COA) | Cache & Memory Hierarchy | `A` | VERIFIED_READY |
| `gate-cs-2021-cs2-q28` | MCQ | 2 / -0.67 | Digital Logic | Combinational & Sequential Circuits | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q29` | MCQ | 2 / -0.67 | Engineering Mathematics | Probability & Statistics | `D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q30` | MCQ | 2 / -0.67 | Compiler Design | Intermediate Code & Optimization | `D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q31` | MCQ | 2 / -0.67 | DBMS | SQL & Relational Calculus | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q32` | MCQ | 2 / -0.67 | DBMS | Normalization & Transactions | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q33` | MCQ | 2 / -0.67 | Engineering Mathematics | Probability & Statistics | `A` | VERIFIED_READY |
| `gate-cs-2021-cs2-q34` | MCQ | 2 / -0.67 | Computer Networks | OSI & Data Link Layer | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q35` | MCQ | 2 / -0.67 | Programming & Data Structures | Trees, Heaps & Linear Structures | `D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q36` | MCQ | 2 / -0.67 | Theory of Computation (TOC) | Turing Machines & Decidability | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q37` | MCQ | 2 / -0.67 | Engineering Mathematics | Linear Algebra | `B` | VERIFIED_READY |
| `gate-cs-2021-cs2-q38` | MCQ | 2 / -0.67 | Compiler Design | Intermediate Code & Optimization | `A` | VERIFIED_READY |
| `gate-cs-2021-cs2-q39` | MCQ | 2 / -0.67 | Algorithms | Complexity & Design | `C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q40` | MSQ | 2 / -0 | DBMS | Normalization & Transactions | `A, C, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q41` | MSQ | 2 / -0 | Theory of Computation (TOC) | Turing Machines & Decidability | `B, C, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q42` | MSQ | 2 / -0 | Operating Systems | Scheduling & Memory | `A, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q43` | MSQ | 2 / -0 | Operating Systems | Scheduling & Memory | `A, B, C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q44` | MSQ | 2 / -0 | Computer Organization and Architecture (COA) | Instruction Formats & ISA | `A, D` | VERIFIED_READY |
| `gate-cs-2021-cs2-q45` | MSQ | 2 / -0 | Computer Networks | IP & Transport Layer | `B, C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q47` | MSQ | 2 / -0 | Theory of Computation (TOC) | Automata & Formal Languages | `A, B, C` | VERIFIED_READY |
| `gate-cs-2021-cs2-q48` | NUMERICAL | 2 / -0 | Operating Systems | Scheduling & Memory | `4108` | VERIFIED_READY |
| `gate-cs-2021-cs2-q49` | NUMERICAL | 2 / -0 | Programming & Data Structures | C Programming & Pointers | `60` | VERIFIED_READY |
| `gate-cs-2021-cs2-q50` | NUMERICAL | 2 / -0 | Discrete Mathematics | Functions, Sets & Relations | `59049` | VERIFIED_READY |
| `gate-cs-2021-cs2-q51` | NUMERICAL | 2 / -0 | Compiler Design | Lexical & Syntax Analysis | `8` | VERIFIED_READY |
| `gate-cs-2021-cs2-q52` | NUMERICAL | 2 / -0 | Digital Logic | Combinational & Sequential Circuits | `6` | VERIFIED_READY |
| `gate-cs-2021-cs2-q53` | NUMERICAL | 2 / -0 | Computer Organization and Architecture (COA) | Pipelining & CPU Design | `1.88` | VERIFIED_READY |
| `gate-cs-2021-cs2-q54` | NUMERICAL | 2 / -0 | Computer Networks | OSI & Data Link Layer | `135` | VERIFIED_READY |

## 7. Quantitative / Code Cross-Verification Scripts (Executed)

- `verify-gate2023-math.ts` — **PASS 100%** (Q.12, Q.15, Q.18, Q.31–Q.35, Q.45, Q.50, Q.56–Q.60, Q.62, Q.64, Q.65)
- `verify-gate2022-math.ts` — **PASS 100%** (Q.18, Q.21, Q.28, Q.30–Q.35, Q.41, Q.43–Q.45, Q.51, Q.53, Q.54, Q.56, Q.58–Q.61, Q.63–Q.65)
- `verify-gate2021-math.ts` — **PASS 100%** (CS-2 Q.10, Q.18–Q.26, Q.29, Q.34, Q.48–Q.50, Q.53, Q.54)
- `verify-gate2021-cs2-tail.ts` + K-map solver — **PASS 100%** (CS-2 Q.44 endianness, Q.47 regex mod-3 across 0..63, Q.51 LR(0) closure, Q.52 minimal SOP `x'y' + xy + wz` = 6 literals)
- `merge-and-validate-batch5.ts` — **PASS 192 / 192** (`createQuestionSchema`, SQLite FKs read-only, 0 duplicate/colliding `externalKey`s)

## 8. Next Step — Awaiting User Approval

Reply to approve importing all **192** verified Batch 5 questions (or ask to exclude any of the 4 illustrative-figure questions or handle the 3 held alternate/disputed keys differently). Upon approval, we will run a transactional import, verify FTS5 search + MCQ/MSQ/NAT scoring, update `PYQ_PENDING_DIAGRAM_REVIEW.md` and `tests/security-and-flows.test.ts` (200 → 392), and run `typecheck`, `test`, and `build`.
