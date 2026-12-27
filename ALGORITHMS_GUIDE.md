# Algorithms Guide (Hinglish — Beginner Friendly)

Interviews aur real engineering mein sabse zyada impress karne wala part yeh hai — **ExamPrep AI** mein kaun-kaun se real algorithms implement kiye gaye hain aur woh simple language mein kaise kaam karte hain!

## 1. SM-2 Spaced Repetition (`src/lib/algorithms/sm2.ts`)
- **Problem**: Student ek formula aaj padhta hai, 1 hafte baad bhool jaata hai.
- **Solution**: SuperMemo-2 algorithm har card ka `ease_factor` (default `2.5`), `interval_days`, aur `repetitions` store karta hai.
  - Agar student bhool gaya (`quality < 3`): `repetitions = 0`, `interval = 1 din`, `lapses++`.
  - Agar yaad tha (`quality >= 3`):
    - 1st time → `1 din`
    - 2nd time → `6 din`
    - 3rd+ time → `round(interval × ease_factor)`
  - Ease factor formula: $EF' = \max(1.3, EF + (0.1 - (5 - q)(0.08 + (5 - q) \cdot 0.02)))$
- **Forgetting Curve Retention**: $R(t) = e^{-t / S}$ dikhata hai ki kitne % yaad rehne ka chance bacha hai!

## 2. 1PL Rasch IRT Adaptive Engine (`src/lib/algorithms/irt.ts`)
- **Problem**: Random questions dene se strong student bore hota hai aur beginner demotivate hota hai.
- **Solution**: Har student ki live ability $\theta \in [-3, +3]$ aur har question ki difficulty $b \in [-3, +3]$ hoti hai.
  - Sahi answer dene ki probability: $P(\text{correct}) = \frac{1}{1 + e^{-(\theta - b)}}$
  - Attempt ke baad update: $\theta_{new} = \theta + K \cdot (y - P)$ (jahaan $y=1$ right, $y=0$ wrong, $K$ sample size ke saath dheere-dheere chhota hota hai).
  - **Fisher Information** $I(\theta, b) = P \cdot (1 - P)$ — yeh $0.25$ par peak hota hai jab $b \approx \theta$ (exact sweet spot!).
  - Next question selector combine karta hai: Fisher Info + Exam DNA weightage + Concept DAG prerequisite readiness gate + unseen bonus!

## 3. Concept Dependency DAG (`src/lib/algorithms/dag.ts`)
- **Data Structure**: Directed Acyclic Graph (edges: `prerequisite_id -> concept_id`).
- **Cycle Prevention (DFS)**: Koi bhi naya edge `(A -> B)` add karne se pehle check hota hai: kya `B` se DFS karke `A` pahunch sakte hain? Agar haan, toh cycle banega → backend `HTTP 409` dekar reject kar deta hai!
- **Layout (Kahn's Topological Sort)**: In-degree `0` wale foundational nodes `depth = 0` par aate hain, unke dependents `depth = 1, 2, ...` par. Isi se clean left-to-right SVG graph banta hai!
- **Weak Root Diagnosis (BFS backwards)**: Agar student `Integration` mein weak hai, toh BFS peeche chalkar check karta hai ki kya `Limits` ya `Derivatives` weak (`< 60%`) hai!

## 4. Exam DNA & ROI Formula (`src/app/api/exam-dna/route.ts`)
- SQL aggregation se har topic ka `weightage%` aur student ki `accuracy` nikalti hai.
- High-Yield ROI score: `ROI = weightagePct × (1 - clampedAccuracy) × (1 + difficulty/10)`.
- Jo topic exam mein zyada aata hai **aur** jisme aap weak ho → wahi Priority #1!

## 5. Exam Readiness Score (0–100) (`src/app/api/analytics/route.ts`)
Weighted formula jo zero dummy numbers use karta hai:
- **40%** Overall Attempt Mastery/Accuracy
- **25%** Mock Test Avg Score %
- **20%** Target Exam Syllabus Coverage %
- **15%** SM-2 Revision Health (`1 - due / totalCards`)

## 6. Server-Authoritative Mock Scoring (`src/lib/algorithms/scoring.ts`)
- MCQ exact match, Numerical `1%` relative tolerance.
- Skipped = `0`, Correct = `+positiveMarks`, Wrong = `-negativeMarks`.
- Time complexity: `O(N)` per test submission, wrapped inside a single ACID SQL transaction (`BEGIN IMMEDIATE ... COMMIT`).

## 7. Security Crypto (`src/lib/auth.ts`)
- **Password hashing**: `scrypt` with unique 16-byte random salt per user (slow & GPU-resistant).
- **Comparison**: `crypto.timingSafeEqual` (timing-attack safe).
- **Session lookup**: 32-byte random token → `SHA-256` hash stored in DB (even if DB leak ho, attacker active sessions hijack nahi kar sakta!).
