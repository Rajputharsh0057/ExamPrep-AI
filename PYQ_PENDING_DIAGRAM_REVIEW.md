# GATE 2025 CS-1 — Pending Diagram Review Report (NOT IMPORTED)

> **Status:** All questions listed below are **authentic, officially verified GATE 2025 CS-1 questions**, intentionally **held back from `data/examprep.db`** until ExamPrep AI adds inline SVG/image diagram rendering support (or you choose to import text-equivalent descriptions).

## Official Sources
- **Question Paper PDF:** `https://gate2026.iitg.ac.in/doc/download/2025/CS12025.pdf`
- **Answer Key PDF:** `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS1_Keys.pdf`
- **Organising Institute:** IIT Roorkee (archived at IIT Guwahati GATE 2026 portal)

---

## Group A — Held Back Per Batch #2 Instruction (Lossless Text-Equivalent Possible)

| Q.No | Page | Type | Marks / Neg | Official Key (`CS1_Keys.pdf`) | Subject > Topic | Diagram Content | Verified Calculation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Q.53** | p. 53 | NAT | +2 / 0 | **`11.83 to 11.87`** (`11.85`) | COA > Cache & Memory Hierarchy | Linear 2-level cache box diagram: Processor → L1 (`Hit=95%, Access=10 ns`) → L2 (`Hit=85%, Access incl. L1 miss penalty=20 ns`) → Main Memory (`Access incl. L1+L2 miss penalty=200 ns`) | `0.95×10 + 0.05×0.85×20 + 0.05×0.15×200 = 11.85 ns` |
| **Q.57** | p. 57 | NAT | +2 / 0 | **`7 to 7`** (`7`) | Computer Networks > IP & Transport Layer | Linear router topology: `Source → Router-1 (MTU=5000 bytes) → Router-2 (MTU=3000 bytes) → Destination` (15000-byte message) | R1 splits `14980` payload into `4976+4976+4976+52` (4); R2 splits each `4976` into `2976+2000` (6) + `52` (1) = `7` fragments |
| **Q.62** | p. 62 | NAT | +2 / 0 | **`5 to 5`** (`5`) | Programming & Data Structures > Trees, Heaps & Linear Structures | Two singly linked list box diagrams: `L1: 1→7→12→3→9→5→11→15→8` (9 nodes), `L2: 1→11→6→9→15→12→4` (7 nodes) | Keeps head `1` + nodes not in L2 (`7, 3, 5, 8`) = `5` nodes |

---

## Group B — Image-Only Diagrams (Requires SVG/Image Rendering Support)

| Q.No | Page | Batch Skipped | Type | Marks / Neg | Official Key (`CS1_Keys.pdf`) | Subject | Diagram Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Q.21** | p. 21 | Batch #1 | MSQ | +1 / 0 | **`B;D`** | DBMS / Data Structures | B+ tree with 5 nodes (`[6,12,19]` root, 4 leaf nodes) |
| **Q.27** | p. 27 | Batch #1 | MSQ | +1 / 0 | **`A;B;C`** | COA | Processor datapath block diagram |
| **Q.50** | p. 50 | Batch #2 | MSQ | +2 / 0 | **`C`** | Theory of Computation (TOC) | 4-state DFA transition diagram over `{a, b}` |
| **Q.60** | p. 60 | Batch #2 | NAT | +2 / 0 | **`7 to 8`** | Digital Logic | 4 D-Flip-Flop sequential circuit wiring diagram (feedback loop) |
| **Q.64** | p. 64 | Batch #2 | NAT | +2 / 0 | **`5 to 5`** | Algorithms | 4-vertex weighted undirected graph (`A, B, C, D` with edge `BC = x`) |

---

## Accounting Summary — GATE 2025 CS-1 (65 Total Questions)
- **General Aptitude (`Q.1`–`Q.10`):** `10` (outside core CS syllabus — not imported)
- **Batch #1 Imported (`verified_official`):** **`18`** (`Q.11`–`Q.20`, `Q.22`, `Q.23`, `Q.25`, `Q.26`, `Q.28`–`Q.31`)
- **Batch #2 Imported (`verified_official`):** **`29`** (`Q.24`, `Q.32`–`Q.49`, `Q.51`, `Q.52`, `Q.54`–`Q.56`, `Q.58`, `Q.59`, `Q.61`, `Q.63`, `Q.65`)
- **Pending Diagram Review (CS-1):** **`8`** (`3` lossless linear/list: `Q.53, Q.57, Q.62` + `5` image-only: `Q.21, Q.27, Q.50, Q.60, Q.64`)
- **Total Core CS-1 Accounted For:** `18 + 29 + 8 = 55` (`100%` of `Q.11`–`Q.65`)

---

## Group C — GATE 2025 CS-2 (Afternoon) Pending Diagram Review (`3` Excluded)
- **Official Question Paper PDF:** `https://gate2026.iitg.ac.in/doc/download/2025/CS22025.pdf`
- **Official Answer Key PDF:** `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS2_Keys.pdf`

| Q.No | Page | Batch Skipped | Type | Marks / Neg | Official Key (`CS2_Keys.pdf`) | Subject | Diagram Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Q.31** | p. 25 | Batch #3 | MSQ | +1 / 0 | **`A;B;C`** | Digital Logic | Logic circuit schematic (`NAND`, `NOT`, `AND`, `OR`) |
| **Q.43** | p. 32 | Batch #3 | MSQ | +2 / 0 | **`A;D`** | Digital Logic | 4×4 Karnaugh Map grid (`wx` × `yz`) |
| **Q.59** | p. 44 | Batch #3 | NAT | +2 / 0 | **`6 to 6`** | Algorithms | Undirected tree figure for `someAlgo(T)` diameter |

### Accounting Summary — GATE 2025 CS-2 (65 Total Questions)
- **General Aptitude (`Q.1`–`Q.10`):** `10` (outside core CS syllabus — not imported)
- **Batch #3 Imported (`verified_official`):** **`52`** (`Q.11`–`Q.30`, `Q.32`–`Q.42`, `Q.44`–`Q.58`, `Q.60`–`Q.65`)
- **Pending Diagram Review (CS-2):** **`3`** (`Q.31, Q.43, Q.59`)
- **Total Core CS-2 Accounted For:** `52 + 3 = 55` (`100%` of `Q.11`–`Q.65`)
- **Combined GATE 2025 CS Pending Diagram Review:** **`11`** (`8` CS-1 + `3` CS-2)

---

## Group D — GATE 2024 CS-1 & CS-2 Pending Diagram Review (`9` Excluded)
- **CS-1 Sources:** `https://gate2026.iitg.ac.in/doc/download/2024/CS124S5.pdf` + `CS1FinalAnswerKey.pdf`
- **CS-2 Sources:** `https://gate2026.iitg.ac.in/doc/download/2024/CS224S6.pdf` + `CS2FinalAnswerKey.pdf`

| Session | Q.No | Page | Type | Marks / Neg | Official Final Key | Subject | Diagram Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CS-1 | **Q.20** | p. 14 | MCQ | +1 / -0.33 | **`D`** | DBMS | 4 ER diagram schematics |
| CS-1 | **Q.28** | p. 18 | MSQ | +1 / 0 | **`A;C`** | Digital Logic | Gate-delay circuit (`X → NOT → AND → Y`) |
| CS-1 | **Q.50** | p. 31 | MSQ | +2 / 0 | **`B;C`** | TOC | 5-state DFA diagram over `{0, 1}` |
| CS-1 | **Q.64** | p. 36 | NAT | +2 / 0 | **`4 to 4`** | Digital Logic | 3-multiplexer digital logic schematic |
| CS-2 | **Q.22** | p. 16 | MCQ | +1 / -0.33 | **`A`** | TOC | 2-state DFA diagram |
| CS-2 | **Q.41** | p. 28 | MCQ | +2 / -0.67 | **`B`** | TOC | 5-state ε-NFA diagram |
| CS-2 | **Q.50** | p. 35 | MSQ | +2 / 0 | **`C;D`** | Digital Logic | AND/OR/XOR logic circuit diagram |
| CS-2 | **Q.59** | p. 38 | NAT | +2 / 0 | **`9 to 9`** | Algorithms | 7-vertex weighted graph (`a`–`g`) |
| CS-2 | **Q.60** | p. 38 | NAT | +2 / 0 | **`2 to 2`** | Discrete Math | 8-vertex graph chromatic number figure |

### Grand Total Pending Diagram Review (GATE 2021–2025 CS)
- **GATE 2025 CS:** `11` (`8` CS-1 + `3` CS-2)
- **GATE 2024 CS:** `9` (`4` CS-1 + `5` CS-2)
- **GATE 2023 CS:** `11` (`Q.14, Q.19, Q.21, Q.30, Q.36, Q.37, Q.40, Q.42, Q.43, Q.44, Q.47`)
- **GATE 2022 CS:** `4` (`Q.12, Q.22, Q.40, Q.50`)
- **GATE 2021 CS-1 (Session 5):** `6` (`Q.17, Q.28, Q.38, Q.47, Q.51, Q.54`)
- **GATE 2021 CS-2 (Session 6):** `4` (`Q.5, Q.17, Q.46, Q.55`)
- **Total Pending Diagram Review:** **`45`**

---

## Group E — Batch 5 (GATE 2023, 2022, 2021 CS) Pending Diagram Review (`25` Excluded)
- **2023 Sources:** `https://gate2026.iitg.ac.in/doc/download/2023/cs_2023.pdf` + `Answer_keys2023/CS_ANS_GATE2023.pdf`
- **2022 Sources:** `https://gate2026.iitg.ac.in/doc/download/2022/cs_2022.pdf` + `Answer_keys2022/cs_2022.pdf`
- **2021 Sources:** `https://gate2026.iitg.ac.in/doc/download/2021/cs_2021.pdf` + `Answer_keys2021/cs_merged_2021.pdf`

| Paper | Q.No | Type | Marks / Neg | Official Key | Subject | Diagram Required |
|---|---|---|---:|---|---|---|
| 2023 CS | **Q.14** | MCQ | +1 / -0.33 | `C` | TOC | 4-state DFA transition diagram |
| 2023 CS | **Q.19** | MCQ | +1 / -0.33 | `C` | TOC | 4 ε-NFA option diagrams |
| 2023 CS | **Q.21** | MCQ | +1 / -0.33 | `B` | Digital Logic | 2-input MUX feedback circuit schematic |
| 2023 CS | **Q.30** | NAT | +1 / 0 | `2 to 2 OR 4 to 4` | Discrete Math | 5-vertex graph with self-loops *(also alternate official key)* |
| 2023 CS | **Q.36** | MCQ | +2 / -0.67 | `A` | Compiler Design | 4 activation tree option diagrams |
| 2023 CS | **Q.37** | MCQ | +2 / -0.67 | `D` | Compiler Design | CFG basic blocks `B1`–`B4` |
| 2023 CS | **Q.40** | MCQ | +2 / -0.67 | `A` | TOC | 3-state PDA transition diagram |
| 2023 CS | **Q.42** | MCQ | +2 / -0.67 | `C` | COA | 4×1KB memory chips + decoder wiring diagram |
| 2023 CS | **Q.43** | MCQ | +2 / -0.67 | `A` | Digital Logic | T/D/T flip-flop sequential circuit schematic |
| 2023 CS | **Q.44** | MCQ | +2 / -0.67 | `C` | Digital Logic | Two 4-to-1 + one 2-to-1 MUX schematic |
| 2023 CS | **Q.47** | MCQ | +2 / -0.67 | `C` | Prog & DS | Binary tree diagram `10 -> 5(3,8), 11(13)` |
| 2022 CS | **Q.12** | MCQ | +1 / -0.33 | `D` | TOC | 3-state finite automaton transition diagram |
| 2022 CS | **Q.22** | MCQ | +1 / -0.33 | `C` | Computer Networks | Enterprise network topology diagram |
| 2022 CS | **Q.40** | MCQ | +2 / -0.67 | `C` | COA / Digital Logic | Digital display system (DDS) block schematic |
| 2022 CS | **Q.50** | MSQ | +2 / 0 | `A, B, C` | Discrete Math | Petersen graph + isomorphic graph diagram in option C |
| 2021 CS-1 | **Q.17** | NAT | +1 / 0 | `3` | Algorithms | 3×3 weighted grid graph |
| 2021 CS-1 | **Q.28** | MCQ | +2 / -0.67 | `A` | Digital Logic | 3-bit T flip-flop ripple counter schematic |
| 2021 CS-1 | **Q.38** | MCQ | +2 / -0.67 | `D` | TOC | 4 DFA option diagrams |
| 2021 CS-1 | **Q.47** | MSQ | +2 / 0 | `C` | DBMS | Dynamic hashing bucket tree diagram |
| 2021 CS-1 | **Q.51** | NAT | +2 / 0 | `50` | TOC | 4-state PDA transition diagram |
| 2021 CS-1 | **Q.54** | NAT | +2 / 0 | `0.04` | Engineering Math / CN | Binary channel transition probability diagram |
| 2021 CS-2 | **Q.5** | MCQ | +1 / -0.33 | `A` | Digital Logic | 4×1 MUX option diagrams |
| 2021 CS-2 | **Q.17** | NAT | +1 / 0 | `256` | TOC | 5-state DFA transition diagram |
| 2021 CS-2 | **Q.46** | MSQ | +2 / 0 | `A; B` | Algorithms | 4×4 directed grid graph |
| 2021 CS-2 | **Q.55** | NAT | +2 / 0 | `929` | Algorithms | 8-vertex weighted DAG diagram |

---

## Group F — Alternate / Disputed Official Keys Held Separately (`3` Excluded)

| Paper | Q.No | Type | Marks / Neg | Official Key | Reason Excluded (No Guessing / No Key Modification) |
|---|---|---|---:|---|---|
| 2023 CS | **Q.27** | MSQ | +1 / 0 | `A, C, D or C, D` | IIT Kanpur officially accepts two distinct MSQ answer sets; schema stores a single array. |
| 2022 CS | **Q.62** | NAT | +2 / 0 | `0 to 0` | Two-queue reversal diagram; official key `0` appears disputed/ambiguous relative to standard queue reversal. |
| 2021 CS-1 | **Q.23** | NAT | +1 / 0 | `819 to 820 OR 205 to 205` | IIT Bombay officially accepts two disjoint numeric ranges; schema stores a single value. |

*(Combined held outside DB across GATE 2021–2025 CS: `45` diagram-dependent + `3` alternate/disputed keys = `48` questions; `392` imported + `48` held = `440` core CS questions across all 8 papers — `100%` accounted for!)*
