# Official PYQ Batch #1 — Verification & Import Report (IMPORTED)

> **Status:** Extracted, verified line-by-line against the official IIT Roorkee / IIT Guwahati PDFs, **and imported into `data/examprep.db`** after fresh backup (`data/backup-pre-batch1-20261227.db`). Duplicate prevention verified (`0` duplicates on rerun).

---

## 1. Official PDF Sources Discovered

### GATE CSE (Official Direct PDFs — IIT Guwahati `gate2026.iitg.ac.in` Archive)
| Year | Paper | Direct Official Question Paper PDF | Direct Official Answer Key PDF |
| --- | --- | --- | --- |
| **2025** | CS-1 (Forenoon) | `https://gate2026.iitg.ac.in/doc/download/2025/CS12025.pdf` | `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS1_Keys.pdf` |
| **2025** | CS-2 (Afternoon) | `https://gate2026.iitg.ac.in/doc/download/2025/CS22025.pdf` | `https://gate2026.iitg.ac.in/doc/download/2025_Key/CS2_Keys.pdf` |
| **2024** | CS-1 (Forenoon) | `https://gate2026.iitg.ac.in/doc/download/2024/CS124S5.pdf` | `https://gate2026.iitg.ac.in/doc/download/2024/CS1FinalAnswerKey.pdf` |
| **2024** | CS-2 (Afternoon) | `https://gate2026.iitg.ac.in/doc/download/2024/CS224S6.pdf` | `https://gate2026.iitg.ac.in/doc/download/2024/CS2FinalAnswerKey.pdf` |
| **2023** | CS | `https://gate2026.iitg.ac.in/doc/download/2023/cs_2023.pdf` | `https://gate2026.iitg.ac.in/doc/download/Answer_keys2023/CS_ANS_GATE2023.pdf` |
| **2022** | CS | `https://gate2026.iitg.ac.in/doc/download/2022/cs_2022.pdf` | `https://gate2026.iitg.ac.in/doc/download/Answer_keys2022/cs_2022.pdf` |
| **2021** | CS | `https://gate2026.iitg.ac.in/doc/download/2021/cs_2021.pdf` | `https://gate2026.iitg.ac.in/doc/download/Answer_keys2021/cs_merged_2021.pdf` |
| **2020** | CS | `https://gate2026.iitg.ac.in/doc/download/2020/cs_2020.pdf` | *(Verify on IIT Delhi/Guwahati archive)* |
| **2019** | CS | `https://gate2026.iitg.ac.in/doc/download/2019/cs_2019.pdf` | *(Verify on IIT Madras/Guwahati archive)* |

### JEE Main (Official Direct PDFs — NTA Archive `jeemain.nta.nic.in`)
| Paper | Shift | Official PDF URL |
| --- | --- | --- |
| B.Tech 2 Apr 2026 | Shift 1 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/202604092096865379.pdf` |
| B.Tech 2 Apr 2026 | Shift 2 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409481957146.pdf` |
| B.Tech 4 Apr 2026 | Shift 1 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/202604091916616339.pdf` |
| B.Tech 4 Apr 2026 | Shift 2 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409432593766.pdf` |
| B.Tech 5 Apr 2026 | Shift 1 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409828731207.pdf` |
| B.Tech 5 Apr 2026 | Shift 2 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409829414602.pdf` |
| B.Tech 6 Apr 2026 | Shift 1 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/202604092007095665.pdf` |
| B.Tech 6 Apr 2026 | Shift 2 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409725707538.pdf` |
| B.Tech 8 Apr 2026 | Shift 2 | `https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260409932754345.pdf` |

*(Note: Those 2026 JEE Main PDFs are official NTA Question Papers — we will inspect whether each PDF includes embedded answer keys/final answer key PDFs before extracting any JEE Main question so nothing is guessed!)*

---

## 2. Batch #1 Summary (`db/pyq-batches/gate-2025-cs1-batch1.json`)
- **Total verified questions imported:** **`18`** authentic **GATE 2025 CS-1 (Forenoon)** questions (`id` `#57`–`#74`)
  - **10 MCQ** (Q.11–Q.20 · `+1 / -0.33`)
  - **5 MSQ** (Q.22, Q.23, Q.25, Q.26, Q.28 · `+1 / 0`)
  - **3 NAT** (Q.29, Q.30, Q.31 · `+1 / 0`)
- **Residual tags cleaned before import:**
  - **Q.25:** removed `"coa"` tag → `["gate-cs", "2025", "cs-1", "digital-logic", "msq", "official-pyq"]`
  - **Q.26:** replaced `"algorithms"` tag with `"data-structures"` → `["gate-cs", "2025", "cs-1", "data-structures", "bst", "msq", "official-pyq"]`
- **Database counts after import:**
  - **Total questions:** `74` (`questions_fts` synced: `74`)
  - **Verified Official PYQs (`verified_official`):** `18` (GATE CS)
  - **Sample Questions (`sample_unverified`):** `56` (untouched)
  - **AI Practice (`ai_practice`):** `0`
  - **Users:** `1` (`student` role, untouched; all bookmarks/notes/attempts/sessions untouched)
  - **Backup:** `data/backup-pre-batch1-20261227.db` (`471,040` bytes, `PRAGMA integrity_check = ok`, `56` questions, `1` user)
- **Exact GATE CSE syllabus subject distribution (after taxonomy correction):**
  - `Algorithms` (`2`), `Programming & Data Structures` (`1`), `Operating Systems` (`2`), `DBMS` (`1`), `Computer Networks` (`2`), `Compiler Design` (`2`), `Computer Organization and Architecture (COA)` (`1`), `Digital Logic` (`1`), `Theory of Computation (TOC)` (`2`), `Discrete Mathematics` (`2`), `Engineering Mathematics` (`2`)
- **Key taxonomy corrections applied:**
  - **Q.23** (Linear Equations): moved from `Discrete Mathematics` → **`Engineering Mathematics` > `Linear Algebra` > `Systems of Linear Equations & Matrices`**
  - **Q.25** (2's Complement Sign Extension): moved from `COA` → **`Digital Logic` > `Number Representations & Boolean Algebra` > `2's Complement & Number Systems`**
  - **Q.26** (BST Properties): moved from `Algorithms` → **`Programming & Data Structures` > `Trees, Heaps & Linear Structures` > `Binary Search Trees & Traversals`**
  - **Q.31** (Piecewise Differentiability & Continuity): moved from `Discrete Mathematics` → **`Engineering Mathematics` > `Calculus` > `Limits, Continuity & Differentiability`**
  - Refined exact topic/concept mappings on **Q.11** (`CPU Control & Interrupts`), **Q.12** (`Symbol Table & Runtime Environments`), **Q.13** (`Code Optimization & Liveness Analysis`), **Q.16** (`OSI & Data Link Layer`), and **Q.17** (`Functions, Sets & Relations`).
- **Skipped from Q.11–Q.31 (documented honestly):**
  - **Q.21** (MSQ — requires embedded B+ tree diagram)
  - **Q.27** (MSQ — requires embedded processor datapath diagram)
  - **Q.24** (Boolean majority expression — queued for Batch #2 alongside Q.32–Q.65)

| Q.No | Type | Subject | Topic | Concept | Official Key (`CS1_Keys.pdf`) | Marks / Neg | `externalKey` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Q.11 | MCQ | COA | CPU Control & Interrupts | Interrupt Handling & I/O | **A** (`0`) | +1 / -0.33 | `gate-cs-2025-cs1-q11` |
| Q.12 | MCQ | Compiler Design | Lexical & Syntax Analysis | Symbol Table & Runtime Environments | **C** (`2`) | +1 / -0.33 | `gate-cs-2025-cs1-q12` |
| Q.13 | MCQ | Compiler Design | Intermediate Code & Optimization | Code Optimization & Liveness Analysis | **B** (`1`) | +1 / -0.33 | `gate-cs-2025-cs1-q13` |
| Q.14 | MCQ | Operating Systems | Scheduling & Memory | Virtual Memory & Paging | **A** (`0`) | +1 / -0.33 | `gate-cs-2025-cs1-q14` |
| Q.15 | MCQ | DBMS | Normalization & Transactions | Transactions & Serializability | **C** (`2`) | +1 / -0.33 | `gate-cs-2025-cs1-q15` |
| Q.16 | MCQ | Computer Networks | OSI & Data Link Layer | OSI Model & Layer Functions | **B** (`1`) | +1 / -0.33 | `gate-cs-2025-cs1-q16` |
| Q.17 | MCQ | Discrete Mathematics | Functions, Sets & Relations | Functions & Surjectivity | **D** (`3`) | +1 / -0.33 | `gate-cs-2025-cs1-q17` |
| Q.18 | MCQ | Algorithms | Complexity & Design | Graph Algorithms | **B** (`1`) | +1 / -0.33 | `gate-cs-2025-cs1-q18` |
| Q.19 | MCQ | Theory of Computation (TOC) | Turing Machines & Decidability | CFG, PDA & Decidability | **A** (`0`) | +1 / -0.33 | `gate-cs-2025-cs1-q19` |
| Q.20 | MCQ | Algorithms | Complexity & Design | Divide & Conquer | **A** (`0`) | +1 / -0.33 | `gate-cs-2025-cs1-q20` |
| Q.22 | MSQ | Computer Networks | IP & Transport Layer | TCP Flow & Congestion Control | **B;D** (`[1, 3]`) | +1 / 0 | `gate-cs-2025-cs1-q22` |
| Q.23 | MSQ | **Engineering Mathematics** | **Linear Algebra** | **Systems of Linear Equations & Matrices** | **A;D** (`[0, 3]`) | +1 / 0 | `gate-cs-2025-cs1-q23` |
| Q.25 | MSQ | **Digital Logic** | **Number Representations & Boolean Algebra** | **2's Complement & Number Systems** | **B;D** (`[1, 3]`) | +1 / 0 | `gate-cs-2025-cs1-q25` |
| Q.26 | MSQ | **Programming & Data Structures** | **Trees, Heaps & Linear Structures** | **Binary Search Trees & Traversals** | **A;B** (`[0, 1]`) | +1 / 0 | `gate-cs-2025-cs1-q26` |
| Q.28 | MSQ | Theory of Computation (TOC) | Automata & Formal Languages | DFA, NFA & Regular Expressions | **D** (`[3]`) | +1 / 0 | `gate-cs-2025-cs1-q28` |
| Q.29 | NAT | Operating Systems | Scheduling & Memory | Processes & Threads | **21 to 21** (`21`) | +1 / 0 | `gate-cs-2025-cs1-q29` |
| Q.30 | NAT | Discrete Mathematics | Combinatorics & Graph Theory | Graph Theory & Recurrences | **195 to 195** (`195`) | +1 / 0 | `gate-cs-2025-cs1-q30` |
| Q.31 | NAT | **Engineering Mathematics** | **Calculus** | **Limits, Continuity & Differentiability** | **-2.1 to -1.9** (`-2`) | +1 / 0 | `gate-cs-2025-cs1-q31` |

---

## 3. UI & Code Upgrades Applied Alongside This Batch
- Added **Shift** and **Question Type** (`MCQ`, `MSQ`, `Numerical (NAT)`) filters to `/pyq`, `GET /api/questions`, and `src/lib/search.ts`.
- Fixed landing page stat card label (`src/app/page.tsx`): **`Verified questions`** → **`Practice questions`** so unverified sample items are never misrepresented as verified PYQs.
