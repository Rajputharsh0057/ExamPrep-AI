import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || "./data/examprep.db");
const schemaPath = path.resolve(process.cwd(), "./db/schema.sql");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);
db.exec(fs.readFileSync(schemaPath, "utf8"));
db.exec("PRAGMA foreign_keys = ON;");

const DIFF_B = { easy: -1.1, medium: 0.0, hard: 1.25 };

// Curated, factually verified starter syllabus & exam-style question bank.
// All questions include verified keys and derivations. Idempotent via external_key + UNIQUE slugs.
const DATA = {
  exams: [
    {
      slug: "jee-main",
      name: "JEE Main (Engineering)",
      short_name: "JEE Main",
      category: "Engineering",
      description: "National engineering entrance covering Physics, Chemistry, and Mathematics with +4/-1 marking.",
      total_marks: 300,
      duration_minutes: 180,
      default_positive_marks: 4,
      default_negative_marks: 1,
      subjects: [
        {
          slug: "physics",
          name: "Physics",
          description: "Mechanics, Electromagnetism, Thermodynamics, and Modern Physics.",
          topics: [
            {
              slug: "mechanics",
              name: "Mechanics",
              weightage_hint: 1.4,
              concepts: [
                { slug: "kinematics", name: "Kinematics", summary: "Motion in 1D/2D, equations of motion, projectile trajectories.", formula_notes: "v = u + at; s = ut + ½at²; v² = u² + 2as; R = u²sin(2θ)/g", difficulty_level: 1 },
                { slug: "newtons-laws", name: "Newton's Laws & Friction", summary: "Free-body diagrams, equilibrium, static and kinetic friction.", formula_notes: "F_net = ma; f_s ≤ μ_s N; f_k = μ_k N", difficulty_level: 2 },
                { slug: "work-energy", name: "Work, Energy & Power", summary: "Work-energy theorem, conservative forces, potential energy.", formula_notes: "W_net = ΔK; P = F·v; U_spring = ½kx²", difficulty_level: 2 },
                { slug: "rotational-motion", name: "Rotational Motion", summary: "Torque, moment of inertia, rolling without slipping, angular momentum.", formula_notes: "τ = Iα; L = Iω; I = I_cm + Md²; K_roll = ½mv² + ½Iω²", difficulty_level: 4 },
              ],
            },
            {
              slug: "electromagnetism",
              name: "Electromagnetism",
              weightage_hint: 1.3,
              concepts: [
                { slug: "electrostatics", name: "Electrostatics & Gauss Law", summary: "Coulomb's law, electric field, flux, potential, capacitors.", formula_notes: "E = kq/r²; ∮E·dA = q_in/ε₀; C = ε₀A/d; U = ½CV²", difficulty_level: 3 },
                { slug: "current-electricity", name: "Current Electricity", summary: "Ohm's law, Kirchhoff's laws, Wheatstone bridge, RC transients.", formula_notes: "V = IR; P = I²R; q(t) = CV(1 - e^(-t/RC))", difficulty_level: 2 },
              ],
            },
            {
              slug: "modern-physics",
              name: "Modern Physics",
              weightage_hint: 1.1,
              concepts: [
                { slug: "photoelectric-effect", name: "Photoelectric Effect & de Broglie", summary: "Photon energy, work function, stopping potential, matter waves.", formula_notes: "K_max = hν - φ; eV₀ = hν - φ; λ = h/p", difficulty_level: 2 },
              ],
            },
          ],
        },
        {
          slug: "mathematics",
          name: "Mathematics",
          description: "Calculus, Algebra, Coordinate Geometry, and Probability.",
          topics: [
            {
              slug: "calculus",
              name: "Calculus",
              weightage_hint: 1.5,
              concepts: [
                { slug: "limits", name: "Limits & Continuity", summary: "Indeterminate forms, L'Hôpital's rule, standard trigonometric limits.", formula_notes: "lim(x→0) sin(x)/x = 1; lim(x→0) (e^x - 1)/x = 1", difficulty_level: 1 },
                { slug: "derivatives", name: "Derivatives & Chain Rule", summary: "Product, quotient, chain rule, implicit differentiation, tangents.", formula_notes: "d/dx[f(g(x))] = f'(g(x))·g'(x)", difficulty_level: 2 },
                { slug: "integration", name: "Integration by Parts & Substitution", summary: "Definite and indefinite integrals, King's property, area under curves.", formula_notes: "∫u dv = uv - ∫v du; ∫₀ᵃ f(x)dx = ∫₀ᵃ f(a-x)dx", difficulty_level: 3 },
                { slug: "differential-equations", name: "Differential Equations", summary: "Variable separable and first-order linear ODEs using integrating factor.", formula_notes: "IF = e^(∫P dx); y·IF = ∫Q·IF dx + C", difficulty_level: 4 },
              ],
            },
            {
              slug: "algebra",
              name: "Algebra & Probability",
              weightage_hint: 1.2,
              concepts: [
                { slug: "matrices-determinants", name: "Matrices & Determinants", summary: "Inverse, rank, eigenvalues, Cayley-Hamilton theorem, linear systems.", formula_notes: "det(AB) = det(A)det(B); A·adj(A) = det(A)·I", difficulty_level: 2 },
                { slug: "probability-bayes", name: "Conditional Probability & Bayes", summary: "Independent events, total probability theorem, Bayes' rule.", formula_notes: "P(A|B) = P(B|A)P(A) / P(B)", difficulty_level: 3 },
              ],
            },
          ],
        },
        {
          slug: "chemistry",
          name: "Chemistry",
          description: "Physical, Organic, and Inorganic Chemistry fundamentals.",
          topics: [
            {
              slug: "physical-chemistry",
              name: "Physical Chemistry",
              weightage_hint: 1.3,
              concepts: [
                { slug: "chemical-thermodynamics", name: "Chemical Thermodynamics", summary: "First & second laws, enthalpy, entropy, Gibbs free energy.", formula_notes: "ΔG = ΔH - TΔS; ΔG° = -RT ln K", difficulty_level: 3 },
                { slug: "chemical-kinetics", name: "Chemical Kinetics", summary: "Order of reaction, integrated rate laws, half-life, Arrhenius equation.", formula_notes: "First order: t₁/₂ = ln(2)/k ≈ 0.693/k; k = Ae^(-Ea/RT)", difficulty_level: 2 },
                { slug: "chemical-equilibrium", name: "Chemical Equilibrium", summary: "Kp vs Kc, Le Chatelier's principle, ionic equilibrium & pH.", formula_notes: "Kp = Kc(RT)^Δn; pH = -log₁₀[H⁺]", difficulty_level: 2 },
              ],
            },
            {
              slug: "inorganic-bonding",
              name: "Atomic Structure & Bonding",
              weightage_hint: 1.1,
              concepts: [
                { slug: "vsepr-hybridization", name: "Hybridization & VSEPR", summary: "Steric number, molecular geometry, bond angles, dipole moment.", formula_notes: "Steric no. = ½(V + M - C + A)", difficulty_level: 2 },
              ],
            },
          ],
        },
      ],
      edges: [
        ["kinematics", "newtons-laws", 1.0, "Acceleration from kinematics connects directly to F = ma."],
        ["newtons-laws", "work-energy", 0.9, "Work requires resolving forces acting along displacement."],
        ["newtons-laws", "rotational-motion", 0.95, "Torque and rolling friction generalize free-body equations."],
        ["work-energy", "rotational-motion", 0.85, "Rolling motion combines translational and rotational kinetic energy."],
        ["work-energy", "electrostatics", 0.7, "Electrostatic potential energy uses the conservative work integral."],
        ["limits", "derivatives", 1.0, "Derivative is formally defined as a limit of the difference quotient."],
        ["derivatives", "integration", 0.9, "Antiderivatives and u-substitution rely directly on the chain rule."],
        ["integration", "differential-equations", 1.0, "Solving ODEs requires integrating both separable and linear forms."],
        ["chemical-thermodynamics", "chemical-equilibrium", 0.95, "Equilibrium constant K is governed by ΔG° = -RT ln K."],
        ["vsepr-hybridization", "electrostatics", 0.6, "Dipole moments stem from charge separation geometry."],
      ],
      questions: [
        { key: "jee-phy-1", subject: "physics", topic: "mechanics", concept: "kinematics", year: 2024, shift: "Jan S1", difficulty: "easy", pattern: "Projectile Range", tags: ["projectile", "angle"], stem: "A projectile is launched from level ground with speed 20 m/s at an angle of 30° above the horizontal. Taking g = 10 m/s², what is its horizontal range?", options: ["20√3 m", "40√3 m", "20 m", "40 m"], answer: 0, explanation: "R = u² sin(2θ)/g = (20² × sin 60°)/10 = (400 × √3/2)/10 = 20√3 m." },
        { key: "jee-phy-2", subject: "physics", topic: "mechanics", concept: "newtons-laws", year: 2023, shift: "Apr S2", difficulty: "medium", pattern: "Friction Threshold", tags: ["friction", "block"], stem: "A 5 kg block rests on a horizontal surface with μ_s = 0.4 and μ_k = 0.3 (g = 10 m/s²). A horizontal force of 15 N is applied. What is the magnitude of friction acting on the block?", options: ["20 N", "15 N", "10 N", "5 N"], answer: 1, explanation: "Maximum static friction f_s,max = μ_s N = 0.4 × 50 = 20 N. Since applied force 15 N < 20 N, the block remains at rest and static friction matches the applied force: 15 N." },
        { key: "jee-phy-3", subject: "physics", topic: "mechanics", concept: "work-energy", year: 2022, shift: "Jun S1", difficulty: "medium", pattern: "Work-Energy Theorem", tags: ["spring", "energy"], stem: "A block of mass 2 kg moving at 4 m/s compresses an ideal horizontal spring of spring constant k = 200 N/m on a frictionless table. What is the maximum compression of the spring?", options: ["0.2 m", "0.4 m", "0.8 m", "0.1 m"], answer: 1, explanation: "By conservation of energy: ½mv² = ½kx² ⇒ 2 × 16 = 200 × x² ⇒ x² = 32/200 = 0.16 ⇒ x = 0.4 m." },
        { key: "jee-phy-4", subject: "physics", topic: "mechanics", concept: "rotational-motion", year: 2024, shift: "Apr S1", difficulty: "hard", pattern: "Pure Rolling", tags: ["sphere", "incline"], stem: "A solid sphere rolls without slipping down an incline starting from rest. What fraction of its total kinetic energy is rotational kinetic energy?", options: ["2/5", "2/7", "3/7", "1/2"], answer: 1, explanation: "For a solid sphere, I = (2/5)mR². K_rot = ½Iω² = (1/5)mv². K_trans = ½mv². K_total = (7/10)mv². Ratio K_rot / K_total = (1/5)/(7/10) = 2/7." },
        { key: "jee-phy-5", subject: "physics", topic: "mechanics", concept: "rotational-motion", year: 2021, shift: "Feb S2", difficulty: "medium", pattern: "Parallel Axis Theorem", tags: ["rod", "inertia"], stem: "What is the moment of inertia of a uniform thin rod of mass M and length L about an axis perpendicular to the rod passing through one of its ends?", options: ["ML²/12", "ML²/3", "ML²/6", "ML²/4"], answer: 1, explanation: "Using the parallel axis theorem: I = I_cm + Md² = ML²/12 + M(L/2)² = ML²/12 + ML²/4 = ML²/3." },
        { key: "jee-phy-6", subject: "physics", topic: "electromagnetism", concept: "electrostatics", year: 2023, shift: "Jan S2", difficulty: "medium", pattern: "Capacitor Energy", tags: ["capacitor", "dielectric"], stem: "A parallel-plate capacitor of capacitance C is charged to voltage V and then disconnected from the battery. If the plate separation is doubled, what happens to the stored electrostatic energy?", options: ["Halved", "Doubled", "Quadrupled", "Unchanged"], answer: 1, explanation: "Since disconnected, charge Q stays constant. Doubling d halves C (C' = C/2). U = Q²/(2C) ⇒ U' = Q²/(2(C/2)) = 2U." },
        { key: "jee-phy-7", subject: "physics", topic: "electromagnetism", concept: "current-electricity", year: 2022, shift: "Jul S1", difficulty: "easy", pattern: "Equivalent Resistance", tags: ["resistors", "circuit"], stem: "Two resistors of 6 Ω and 3 Ω are connected in parallel, and this combination is connected in series with a 4 Ω resistor across a 12 V battery. What is the total current drawn from the battery?", options: ["1 A", "2 A", "3 A", "4 A"], answer: 1, explanation: "R_p = (6 × 3)/(6 + 3) = 2 Ω. R_total = 2 + 4 = 6 Ω. I = V / R_total = 12 / 6 = 2 A." },
        { key: "jee-phy-8", subject: "physics", topic: "modern-physics", concept: "photoelectric-effect", year: 2024, shift: "Jan S2", difficulty: "easy", pattern: "Einstein Photoelectric", tags: ["photon", "work-function"], stem: "Light of photon energy 5.2 eV falls on a metal surface with work function 2.2 eV. What is the stopping potential?", options: ["2.2 V", "3.0 V", "5.2 V", "7.4 V"], answer: 1, explanation: "eV₀ = hν - φ = 5.2 eV - 2.2 eV = 3.0 eV, so stopping potential V₀ = 3.0 V." },
        { key: "jee-phy-9", subject: "physics", topic: "electromagnetism", concept: "electrostatics", year: 2025, shift: "Jan S1", difficulty: "hard", pattern: "Gauss Law Symmetry", tags: ["gauss", "shell"], stem: "A thin spherical conducting shell of radius R carries a total charge +Q. What is the electric field at a point at distance r = R/2 from the center?", options: ["kQ/R²", "4kQ/R²", "Zero", "kQ/(2R²)"], answer: 2, explanation: "By Gauss's law, a Gaussian sphere of radius r < R encloses zero net charge (all charge resides on the outer surface of the conductor), so E = 0." },
        { key: "jee-math-1", subject: "mathematics", topic: "calculus", concept: "limits", year: 2023, shift: "Jan S1", difficulty: "easy", pattern: "Standard Trig Limit", tags: ["limits", "trig"], stem: "Evaluate lim(x→0) [ (1 - cos(2x)) / x² ].", options: ["0", "1", "2", "4"], answer: 2, explanation: "Using 1 - cos(2x) = 2 sin²(x), the limit becomes 2 × lim(x→0) (sin(x)/x)² = 2 × 1 = 2." },
        { key: "jee-math-2", subject: "mathematics", topic: "calculus", concept: "derivatives", year: 2022, shift: "Jun S2", difficulty: "medium", pattern: "Chain Rule", tags: ["derivative", "composition"], stem: "If y = ln(sin(x²)), what is dy/dx?", options: ["2x cot(x²)", "cot(x²)", "2x tan(x²)", "cos(x²)/x"], answer: 0, explanation: "By chain rule: dy/dx = (1/sin(x²)) × cos(x²) × 2x = 2x cot(x²)." },
        { key: "jee-math-3", subject: "mathematics", topic: "calculus", concept: "integration", year: 2024, shift: "Apr S1", difficulty: "medium", pattern: "King's Property", tags: ["definite-integral", "symmetry"], stem: "What is the value of ∫₀^(π/2) [ sin(x) / (sin(x) + cos(x)) ] dx?", options: ["π/2", "π/4", "1", "0"], answer: 1, explanation: "By King's property, I = ∫₀^(π/2) [cos(x)/(cos(x)+sin(x))] dx. Adding both gives 2I = ∫₀^(π/2) 1 dx = π/2 ⇒ I = π/4." },
        { key: "jee-math-4", subject: "mathematics", topic: "calculus", concept: "integration", year: 2021, shift: "Mar S1", difficulty: "medium", pattern: "Integration by Parts", tags: ["parts", "logarithm"], stem: "What is ∫₀¹ ln(x) dx (convergent improper integral)?", options: ["0", "-1", "1", "-2"], answer: 1, explanation: "Antiderivative of ln(x) is x ln(x) - x. Evaluating from 0⁺ to 1 gives (0 - 1) - (0 - 0) = -1." },
        { key: "jee-math-5", subject: "mathematics", topic: "calculus", concept: "differential-equations", year: 2024, shift: "Jan S2", difficulty: "hard", pattern: "Integrating Factor", tags: ["ode", "linear"], stem: "The integrating factor of the linear differential equation dy/dx + (2/x)y = x² (x > 0) is:", options: ["x", "x²", "e^(2x)", "ln(x²)"], answer: 1, explanation: "IF = e^(∫(2/x)dx) = e^(2 ln x) = e^(ln x²) = x²." },
        { key: "jee-math-6", subject: "mathematics", topic: "algebra", concept: "matrices-determinants", year: 2023, shift: "Apr S1", difficulty: "easy", pattern: "Determinant Scaling", tags: ["matrix", "determinant"], stem: "If A is a 3×3 matrix with det(A) = 5, what is det(2A)?", options: ["10", "20", "40", "125"], answer: 2, explanation: "For an n×n matrix, det(kA) = kⁿ det(A). Here n = 3, k = 2 ⇒ 2³ × 5 = 40." },
        { key: "jee-math-7", subject: "mathematics", topic: "algebra", concept: "probability-bayes", year: 2025, shift: "Jan S2", difficulty: "hard", pattern: "Bayes Theorem", tags: ["bayes", "conditional"], stem: "Box A has 2 red and 3 blue balls; Box B has 4 red and 1 blue ball. A box is chosen uniformly at random and a red ball is drawn. What is the probability it came from Box B?", options: ["1/3", "2/3", "3/5", "4/5"], answer: 1, explanation: "P(R|A)=2/5, P(R|B)=4/5. By Bayes: P(B|R) = (½ × 4/5) / (½ × 2/5 + ½ × 4/5) = 4/6 = 2/3." },
        { key: "jee-chem-1", subject: "chemistry", topic: "physical-chemistry", concept: "chemical-thermodynamics", year: 2023, shift: "Jan S1", difficulty: "easy", pattern: "Spontaneity Criterion", tags: ["gibbs", "spontaneous"], stem: "For a process with ΔH < 0 and ΔS > 0, the reaction is spontaneous at:", options: ["Only low temperatures", "Only high temperatures", "All temperatures", "No temperature"], answer: 2, explanation: "ΔG = ΔH - TΔS. With ΔH < 0 and ΔS > 0 (and T > 0 K), ΔG is always negative at all temperatures." },
        { key: "jee-chem-2", subject: "chemistry", topic: "physical-chemistry", concept: "chemical-kinetics", year: 2024, shift: "Apr S2", difficulty: "easy", pattern: "First Order Half-Life", tags: ["kinetics", "half-life"], stem: "A first-order reaction has a rate constant k = 0.693 × 10⁻² s⁻¹. What is its half-life?", options: ["50 s", "100 s", "200 s", "69.3 s"], answer: 1, explanation: "For a first-order reaction, t₁/₂ = ln(2)/k = 0.693 / (0.693 × 10⁻²) = 100 s." },
        { key: "jee-chem-3", subject: "chemistry", topic: "physical-chemistry", concept: "chemical-equilibrium", year: 2022, shift: "Jun S1", difficulty: "medium", pattern: "Kp-Kc Relation", tags: ["equilibrium", "kp-kc"], stem: "For the gas-phase equilibrium N₂(g) + 3H₂(g) ⇌ 2NH₃(g), what is Δn_g in the relation Kp = Kc(RT)^Δn_g?", options: ["+2", "-2", "0", "-1"], answer: 1, explanation: "Δn_g = moles of gaseous products - moles of gaseous reactants = 2 - (1 + 3) = -2." },
        { key: "jee-chem-4", subject: "chemistry", topic: "inorganic-bonding", concept: "vsepr-hybridization", year: 2024, shift: "Jan S1", difficulty: "medium", pattern: "VSEPR Geometry", tags: ["vsepr", "shape"], stem: "According to VSEPR theory, what is the molecular shape of XeF₄?", options: ["Tetrahedral", "See-saw", "Square planar", "Square pyramidal"], answer: 2, explanation: "XeF₄ has 4 bond pairs + 2 lone pairs (steric number 6, sp³d²). Placing the two lone pairs axially opposite minimizes repulsion, yielding a square planar shape." },
        { key: "jee-chem-5", subject: "chemistry", topic: "physical-chemistry", concept: "chemical-kinetics", year: 2025, shift: "Jan S1", difficulty: "medium", pattern: "First Order Decay", tags: ["kinetics", "fraction"], stem: "In a first-order reaction with half-life 20 min, how long does it take for 75% of the reactant to react?", options: ["30 min", "40 min", "60 min", "80 min"], answer: 1, explanation: "75% reacted means 25% (= 1/4 = (1/2)²) remains, which takes exactly 2 half-lives = 2 × 20 = 40 min." },
        { key: "jee-chem-6", subject: "chemistry", topic: "physical-chemistry", concept: "chemical-equilibrium", year: 2023, shift: "Apr S1", difficulty: "easy", pattern: "pH Calculation", tags: ["ph", "acid"], stem: "What is the pH of a 10⁻³ M aqueous solution of HCl (assuming complete dissociation at 298 K)?", options: ["1", "3", "7", "11"], answer: 1, explanation: "HCl is a strong monoprotic acid: [H⁺] = 10⁻³ M ⇒ pH = -log₁₀(10⁻³) = 3." },
      ],
    },
    {
      slug: "gate-cs",
      name: "GATE Computer Science",
      short_name: "GATE CS",
      category: "Engineering PG",
      description: "Graduate Aptitude Test in Engineering covering Algorithms, OS, DBMS, and Computer Networks.",
      total_marks: 100,
      duration_minutes: 180,
      default_positive_marks: 2,
      default_negative_marks: 0.67,
      subjects: [
        {
          slug: "algorithms",
          name: "Algorithms",
          description: "Complexity, Divide & Conquer, Greedy, Dynamic Programming, and Graphs.",
          topics: [
            {
              slug: "complexity-dp",
              name: "Complexity & Design",
              weightage_hint: 1.5,
              concepts: [
                { slug: "asymptotic-analysis", name: "Asymptotic Analysis", summary: "Big-O, Omega, Theta bounds, Master theorem recurrences.", formula_notes: "T(n) = aT(n/b) + f(n); compare f(n) with n^(log_b a)", difficulty_level: 1 },
                { slug: "divide-conquer", name: "Divide & Conquer", summary: "Merge sort, Quick sort, binary search, recurrence trees.", formula_notes: "Merge sort: T(n) = 2T(n/2) + O(n) = O(n log n)", difficulty_level: 2 },
                { slug: "dynamic-programming", name: "Dynamic Programming", summary: "Optimal substructure, overlapping subproblems, knapsack, LCS.", formula_notes: "0/1 Knapsack: O(nW); LCS: O(mn)", difficulty_level: 4 },
                { slug: "graph-algorithms", name: "Graph Algorithms", summary: "BFS/DFS, Dijkstra, Bellman-Ford, Kruskal/Prim MST, topological sort.", formula_notes: "Dijkstra with binary heap: O((V + E) log V)", difficulty_level: 3 },
              ],
            },
          ],
        },
        {
          slug: "operating-systems",
          name: "Operating Systems",
          description: "Processes, CPU Scheduling, Synchronization, Deadlocks, and Virtual Memory.",
          topics: [
            {
              slug: "os-core",
              name: "Scheduling & Memory",
              weightage_hint: 1.4,
              concepts: [
                { slug: "processes-threads", name: "Processes & Threads", summary: "PCB, context switch, address space sharing, fork semantics.", formula_notes: "k fork() calls in sequence create 2^k total processes", difficulty_level: 1 },
                { slug: "cpu-scheduling", name: "CPU Scheduling", summary: "FCFS, SJF/SRTF, Round Robin, turnaround & waiting times.", formula_notes: "TAT = CT - AT; WT = TAT - BT", difficulty_level: 2 },
                { slug: "deadlocks", name: "Deadlocks & Banker's", summary: "Coffman conditions, resource allocation graphs, safe sequences.", formula_notes: "Max processes deadlock-free: R ≥ Σ(Max_i - 1) + 1", difficulty_level: 3 },
                { slug: "virtual-memory", name: "Virtual Memory & Paging", summary: "Page tables, TLB EMAT, page replacement (LRU, FIFO, Optimal).", formula_notes: "EMAT = h(t + m) + (1 - h)(t + 2m)", difficulty_level: 3 },
              ],
            },
          ],
        },
        {
          slug: "dbms",
          name: "DBMS",
          description: "ER modeling, Normalization, SQL, Indexing, and Concurrency Control.",
          topics: [
            {
              slug: "dbms-core",
              name: "Normalization & Transactions",
              weightage_hint: 1.3,
              concepts: [
                { slug: "functional-deps", name: "Keys & Functional Dependencies", summary: "Attribute closure, candidate keys, minimal cover.", formula_notes: "X → Y holds if Y ⊆ X⁺", difficulty_level: 2 },
                { slug: "normalization", name: "Normalization (1NF–BCNF)", summary: "Lossless join, dependency preservation, 3NF vs BCNF.", formula_notes: "BCNF: for every non-trivial X → Y, X is a superkey", difficulty_level: 3 },
                { slug: "transactions", name: "Transactions & Serializability", summary: "ACID, conflict serializability, precedence graph, 2PL.", formula_notes: "Conflict serializable ⇔ precedence graph is acyclic", difficulty_level: 4 },
              ],
            },
          ],
        },
        {
          slug: "computer-networks",
          name: "Computer Networks",
          description: "Subnetting, Routing, TCP/UDP, Flow & Congestion Control.",
          topics: [
            {
              slug: "cn-core",
              name: "IP & Transport Layer",
              weightage_hint: 1.2,
              concepts: [
                { slug: "subnetting", name: "IPv4 & CIDR Subnetting", summary: "Prefix length, host count, broadcast address, VLSM.", formula_notes: "Usable hosts in /p = 2^(32-p) - 2", difficulty_level: 2 },
                { slug: "tcp-congestion", name: "TCP Flow & Congestion Control", summary: "Slow start, congestion avoidance, sliding window efficiency.", formula_notes: "η = W / (1 + 2a), where a = T_prop / T_trans", difficulty_level: 3 },
              ],
            },
          ],
        },
      ],
      edges: [
        ["asymptotic-analysis", "divide-conquer", 1.0, "Master theorem directly bounds divide-and-conquer recurrences."],
        ["asymptotic-analysis", "dynamic-programming", 0.85, "Evaluating DP table states relies on tight complexity bounds."],
        ["asymptotic-analysis", "graph-algorithms", 0.8, "Heap vs matrix choice depends on O(V) vs O(E) analysis."],
        ["divide-conquer", "dynamic-programming", 0.75, "DP optimizes recursive subproblems that overlap."],
        ["processes-threads", "cpu-scheduling", 1.0, "Schedulers dispatch ready processes/threads using PCB state."],
        ["processes-threads", "deadlocks", 0.8, "Mutual exclusion and hold-and-wait occur across concurrent processes."],
        ["cpu-scheduling", "virtual-memory", 0.65, "Page faults trigger context switches handled by the scheduler."],
        ["functional-deps", "normalization", 1.0, "3NF and BCNF definitions depend directly on candidate keys and FDs."],
        ["normalization", "transactions", 0.6, "Reducing anomalies simplifies concurrent update consistency."],
        ["subnetting", "tcp-congestion", 0.5, "Packets routed via IP carry TCP segments end-to-end."],
      ],
      questions: [
        { key: "gate-algo-1", subject: "algorithms", topic: "complexity-dp", concept: "asymptotic-analysis", year: 2024, shift: "Set 1", difficulty: "easy", pattern: "Master Theorem", tags: ["recurrence", "master"], stem: "What is the tight asymptotic time complexity of the recurrence T(n) = 2T(n/2) + n log n?", options: ["Θ(n log n)", "Θ(n log² n)", "Θ(n²)", "Θ(n)"], answer: 1, explanation: "Here a=2, b=2, so n^(log_b a) = n. Since f(n) = n log n = Θ(n log¹ n), by the extended Master Theorem Case 2, T(n) = Θ(n log² n)." },
        { key: "gate-algo-2", subject: "algorithms", topic: "complexity-dp", concept: "divide-conquer", year: 2022, shift: "Set 1", difficulty: "easy", pattern: "Quicksort Analysis", tags: ["sorting", "worst-case"], stem: "What is the worst-case time complexity of deterministic Quicksort when always choosing the first element as pivot on an already sorted array of n elements?", options: ["O(n log n)", "O(n²)", "O(n)", "O(log n)"], answer: 1, explanation: "The partition splits into sizes 0 and n-1 at every step: T(n) = T(n-1) + Θ(n) = Θ(n²)." },
        { key: "gate-algo-3", subject: "algorithms", topic: "complexity-dp", concept: "graph-algorithms", year: 2023, shift: "Set 1", difficulty: "medium", pattern: "Shortest Path Constraints", tags: ["dijkstra", "negative"], stem: "Which shortest-path algorithm correctly handles graphs with negative edge weights AND detects negative-weight cycles?", options: ["Dijkstra's algorithm", "Bellman-Ford algorithm", "BFS", "Prim's algorithm"], answer: 1, explanation: "Bellman-Ford relaxes all edges V-1 times and runs a V-th pass to detect any remaining relaxation indicating a negative cycle. Dijkstra assumes non-negative weights." },
        { key: "gate-algo-4", subject: "algorithms", topic: "complexity-dp", concept: "dynamic-programming", year: 2024, shift: "Set 2", difficulty: "medium", pattern: "LCS DP", tags: ["dp", "strings"], stem: "What is the length of the Longest Common Subsequence (LCS) of strings 'AGGTAB' and 'GXTXAYB'?", options: ["3", "4", "5", "6"], answer: 1, explanation: "The longest common subsequence is 'GTAB', which has length 4." },
        { key: "gate-os-1", subject: "operating-systems", topic: "os-core", concept: "processes-threads", year: 2021, shift: "Set 1", difficulty: "easy", pattern: "Fork Tree", tags: ["fork", "process"], stem: "A C program executes `fork(); fork(); fork();` sequentially with no failures. How many total processes exist (including the original parent)?", options: ["3", "6", "7", "8"], answer: 3, explanation: "Each fork doubles the number of processes. After 3 forks: 2³ = 8 total processes (1 parent + 7 children)." },
        { key: "gate-os-2", subject: "operating-systems", topic: "os-core", concept: "deadlocks", year: 2023, shift: "Set 2", difficulty: "medium", pattern: "Deadlock Avoidance Bound", tags: ["deadlock", "resources"], stem: "A system has 3 processes sharing identical instances of resource R. Each process needs at most 4 instances. What is the minimum number of instances of R required to guarantee the system is deadlock-free?", options: ["9", "10", "11", "12"], answer: 1, explanation: "Worst-case near-deadlock holds 3 × (4 - 1) = 9 instances. Adding 1 more ensures at least one process finishes: 9 + 1 = 10." },
        { key: "gate-os-3", subject: "operating-systems", topic: "os-core", concept: "virtual-memory", year: 2024, shift: "Set 1", difficulty: "medium", pattern: "TLB EMAT", tags: ["tlb", "paging"], stem: "A paging system has TLB access time 10 ns, main memory access time 100 ns, and TLB hit rate 90%. What is the Effective Memory Access Time (EMAT)?", options: ["110 ns", "120 ns", "130 ns", "140 ns"], answer: 1, explanation: "EMAT = 0.9(10 + 100) + 0.1(10 + 200) = 99 + 21 = 120 ns." },
        { key: "gate-os-4", subject: "operating-systems", topic: "os-core", concept: "cpu-scheduling", year: 2022, shift: "Set 1", difficulty: "hard", pattern: "Turnaround Calculation", tags: ["scheduling", "sjf"], stem: "Three jobs arrive at t=0 with burst times P1=8, P2=4, P3=2. Under non-preemptive Shortest Job First (SJF), what is the average waiting time?", options: ["2.0", "2.67", "4.0", "5.33"], answer: 1, explanation: "Order: P3(0..2), P2(2..6), P1(6..14). Waiting times: P3=0, P2=2, P1=6. Average = (0 + 2 + 6)/3 = 8/3 ≈ 2.67." },
        { key: "gate-db-1", subject: "dbms", topic: "dbms-core", concept: "functional-deps", year: 2023, shift: "Set 1", difficulty: "medium", pattern: "Candidate Key Closure", tags: ["fd", "keys"], stem: "For relation R(A, B, C, D) with FDs { A→B, B→C, C→D }, how many candidate keys does R have?", options: ["1", "2", "3", "4"], answer: 0, explanation: "Attribute A does not appear on the RHS of any FD, so it must belong to every candidate key. Its closure A⁺ = {A,B,C,D}. Hence {A} is the sole candidate key." },
        { key: "gate-db-2", subject: "dbms", topic: "dbms-core", concept: "normalization", year: 2024, shift: "Set 1", difficulty: "medium", pattern: "BCNF vs 3NF", tags: ["bcnf", "3nf"], stem: "Which statement is ALWAYS true regarding Boyce-Codd Normal Form (BCNF) and Third Normal Form (3NF)?", options: ["Every 3NF decomposition is in BCNF", "Every BCNF relation is in 3NF", "BCNF always preserves all functional dependencies", "3NF does not guarantee lossless-join decomposition"], answer: 1, explanation: "BCNF is strictly stronger than 3NF: every BCNF relation satisfies 3NF. However, BCNF decomposition need not always preserve every functional dependency." },
        { key: "gate-db-3", subject: "dbms", topic: "dbms-core", concept: "transactions", year: 2025, shift: "Set 1", difficulty: "hard", pattern: "Conflict Serializability", tags: ["serializability", "precedence"], stem: "Consider schedule S: R1(X), W2(X), W1(X). Is schedule S conflict serializable?", options: ["Yes, equivalent to T1→T2", "Yes, equivalent to T2→T1", "No, precedence graph has a cycle T1↔T2", "Cannot be determined"], answer: 2, explanation: "R1(X) before W2(X) adds edge T1→T2. W2(X) before W1(X) adds edge T2→T1. The cycle T1↔T2 means S is NOT conflict serializable." },
        { key: "gate-cn-1", subject: "computer-networks", topic: "cn-core", concept: "subnetting", year: 2024, shift: "Set 1", difficulty: "easy", pattern: "CIDR Host Count", tags: ["cidr", "ipv4"], stem: "How many usable host IPv4 addresses are available in a /26 subnet?", options: ["30", "62", "64", "126"], answer: 1, explanation: "Host bits = 32 - 26 = 6. Total addresses = 2⁶ = 64. Subtract network and broadcast addresses: 64 - 2 = 62 usable hosts." },
        { key: "gate-cn-2", subject: "computer-networks", topic: "cn-core", concept: "tcp-congestion", year: 2023, shift: "Set 2", difficulty: "hard", pattern: "Sliding Window Efficiency", tags: ["tcp", "utilization"], stem: "In Stop-and-Wait ARQ, transmission delay is 1 ms and one-way propagation delay is 4.5 ms. Ignoring processing/ACK transmission delays, what is the link utilization?", options: ["10%", "18.2%", "20%", "50%"], answer: 0, explanation: "a = T_prop / T_trans = 4.5 / 1 = 4.5. Utilization η = 1 / (1 + 2a) = 1 / (1 + 9) = 1/10 = 10%." },
      ],
    },
    {
      slug: "neet-ug",
      name: "NEET UG (Medical)",
      short_name: "NEET UG",
      category: "Medical",
      description: "National Eligibility cum Entrance Test covering Biology, Physics, and Chemistry.",
      total_marks: 720,
      duration_minutes: 200,
      default_positive_marks: 4,
      default_negative_marks: 1,
      subjects: [
        {
          slug: "biology",
          name: "Biology",
          description: "Cell Biology, Genetics, Molecular Biology, and Human Physiology.",
          topics: [
            {
              slug: "genetics-cell",
              name: "Cell & Genetics",
              weightage_hint: 1.6,
              concepts: [
                { slug: "cell-organelles", name: "Cell Structure & Organelles", summary: "Prokaryotic vs eukaryotic cells, mitochondria, ribosomes, ER, Golgi.", formula_notes: "Prokaryotes: 70S ribosomes; Eukaryotes: 80S (cytoplasm), 70S (mitochondria/chloroplast)", difficulty_level: 1 },
                { slug: "dna-replication", name: "DNA Structure & Replication", summary: "Watson-Crick pairing, semi-conservative replication, enzymes.", formula_notes: "Chargaff's rule: [A]=[T], [G]=[C]; A-T (2 H-bonds), G-C (3 H-bonds)", difficulty_level: 2 },
                { slug: "mendelian-genetics", name: "Mendelian Inheritance", summary: "Monohybrid/dihybrid crosses, test cross, incomplete dominance.", formula_notes: "Dihybrid F₂ phenotypic ratio = 9:3:3:1", difficulty_level: 2 },
              ],
            },
          ],
        },
        {
          slug: "neet-physics",
          name: "Physics",
          description: "Optics, Electrostatics, and Mechanics essentials.",
          topics: [
            {
              slug: "optics",
              name: "Ray Optics",
              weightage_hint: 1.2,
              concepts: [
                { slug: "mirror-lens", name: "Mirrors & Thin Lenses", summary: "Mirror formula, lens maker's formula, magnification, power.", formula_notes: "1/f = 1/v - 1/u (lens); P = 1/f (in meters, diopters)", difficulty_level: 2 },
              ],
            },
          ],
        },
      ],
      edges: [
        ["cell-organelles", "dna-replication", 0.9, "Nucleus and mitochondrial compartments house DNA replication."],
        ["dna-replication", "mendelian-genetics", 0.95, "Faithful DNA copying underlies allele transmission across gametes."],
      ],
      questions: [
        { key: "neet-bio-1", subject: "biology", topic: "genetics-cell", concept: "cell-organelles", year: 2023, shift: "Main", difficulty: "easy", pattern: "Organelle Function", tags: ["cell", "atp"], stem: "Which eukaryotic organelle is semi-autonomous, contains its own circular DNA and 70S ribosomes, and is the primary site of aerobic ATP synthesis?", options: ["Golgi apparatus", "Lysosome", "Mitochondrion", "Peroxisome"], answer: 2, explanation: "Mitochondria contain circular DNA and 70S ribosomes (endosymbiotic origin) and generate ATP via oxidative phosphorylation." },
        { key: "neet-bio-2", subject: "biology", topic: "genetics-cell", concept: "dna-replication", year: 2024, shift: "Main", difficulty: "easy", pattern: "Chargaff's Rule", tags: ["dna", "base-pairing"], stem: "If a double-stranded DNA molecule contains 22% Adenine (A), what percentage of Cytosine (C) does it contain?", options: ["22%", "28%", "44%", "56%"], answer: 1, explanation: "By Chargaff's rule: A = T = 22%, so A + T = 44%. Thus G + C = 56%, and since G = C, C = 28%." },
        { key: "neet-bio-3", subject: "biology", topic: "genetics-cell", concept: "mendelian-genetics", year: 2022, shift: "Main", difficulty: "medium", pattern: "Test Cross Ratio", tags: ["genetics", "cross"], stem: "A heterozygous tall pea plant (Tt) is crossed with a homozygous dwarf plant (tt). What percentage of the offspring will be dwarf?", options: ["0%", "25%", "50%", "75%"], answer: 2, explanation: "Tt × tt produces genotypes Tt and tt in a 1:1 ratio, so 50% of offspring are dwarf (tt)." },
        { key: "neet-phy-1", subject: "neet-physics", topic: "optics", concept: "mirror-lens", year: 2024, shift: "Main", difficulty: "easy", pattern: "Lens Power", tags: ["optics", "diopter"], stem: "What is the focal length of a convex lens having power +2.5 diopters?", options: ["+25 cm", "+40 cm", "-40 cm", "+2.5 cm"], answer: 1, explanation: "P = 1/f (in meters) ⇒ f = 1 / 2.5 = +0.4 m = +40 cm." },
        { key: "neet-phy-2", subject: "neet-physics", topic: "optics", concept: "mirror-lens", year: 2023, shift: "Main", difficulty: "medium", pattern: "Thin Lens Formula", tags: ["optics", "image"], stem: "An object is placed 30 cm in front of a convex lens of focal length 15 cm. Where is the real image formed on the other side?", options: ["10 cm", "15 cm", "30 cm", "60 cm"], answer: 2, explanation: "Object at 2f (30 cm = 2 × 15 cm) forms an inverted real image of equal size at 2f = 30 cm on the opposite side." },
      ],
    },
  ],
};

let counts = { exams: 0, subjects: 0, topics: 0, concepts: 0, edges: 0, questions: 0 };

db.exec("BEGIN");
try {
  const upsertExam = db.prepare(`
    INSERT INTO exams (slug, name, short_name, category, description, total_marks, duration_minutes, default_positive_marks, default_negative_marks)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      short_name = excluded.short_name,
      description = excluded.description
  `);
  const upsertSubject = db.prepare(`
    INSERT INTO subjects (exam_id, slug, name, description, sort_order)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(exam_id, slug) DO UPDATE SET name = excluded.name
  `);
  const upsertTopic = db.prepare(`
    INSERT INTO topics (subject_id, slug, name, description, weightage_hint, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(subject_id, slug) DO UPDATE SET name = excluded.name, weightage_hint = excluded.weightage_hint
  `);
  const upsertConcept = db.prepare(`
    INSERT INTO concepts (topic_id, slug, name, summary, formula_notes, difficulty_level)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(topic_id, slug) DO UPDATE SET name = excluded.name, summary = excluded.summary, formula_notes = excluded.formula_notes
  `);
  const insertEdge = db.prepare(`
    INSERT INTO concept_edges (prerequisite_id, concept_id, weight, rationale)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(prerequisite_id, concept_id) DO UPDATE SET weight = excluded.weight, rationale = excluded.rationale
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO questions (
      exam_id, subject_id, topic_id, concept_id, source_type, year, shift,
      question_type, difficulty, difficulty_b, marks, negative_marks,
      stem, options_json, correct_answer_json, explanation, pattern_tag, tags_json, external_key
    ) VALUES (?, ?, ?, ?, 'sample', ?, ?, 'mcq', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(external_key) DO UPDATE SET source_type = 'sample'
  `);

  for (const exam of DATA.exams) {
    upsertExam.run(
      exam.slug, exam.name, exam.short_name, exam.category, exam.description,
      exam.total_marks, exam.duration_minutes, exam.default_positive_marks, exam.default_negative_marks
    );
    const examRow = db.prepare("SELECT id FROM exams WHERE slug = ?").get(exam.slug);
    counts.exams++;

    const subjectIds = {};
    const topicIds = {};
    const conceptIds = {};

    exam.subjects.forEach((subj, sIdx) => {
      upsertSubject.run(examRow.id, subj.slug, subj.name, subj.description, sIdx);
      const sRow = db.prepare("SELECT id FROM subjects WHERE exam_id = ? AND slug = ?").get(examRow.id, subj.slug);
      subjectIds[subj.slug] = sRow.id;
      counts.subjects++;

      subj.topics.forEach((topic, tIdx) => {
        upsertTopic.run(sRow.id, topic.slug, topic.name, "", topic.weightage_hint, tIdx);
        const tRow = db.prepare("SELECT id FROM topics WHERE subject_id = ? AND slug = ?").get(sRow.id, topic.slug);
        topicIds[topic.slug] = tRow.id;
        counts.topics++;

        for (const concept of topic.concepts) {
          upsertConcept.run(
            tRow.id, concept.slug, concept.name, concept.summary, concept.formula_notes, concept.difficulty_level
          );
          const cRow = db.prepare("SELECT id FROM concepts WHERE topic_id = ? AND slug = ?").get(tRow.id, concept.slug);
          conceptIds[concept.slug] = cRow.id;
          counts.concepts++;
        }
      });
    });

    for (const [prereqSlug, conceptSlug, weight, rationale] of exam.edges) {
      const pid = conceptIds[prereqSlug];
      const cid = conceptIds[conceptSlug];
      if (!pid || !cid) throw new Error(`Missing edge endpoint: ${prereqSlug} -> ${conceptSlug}`);
      insertEdge.run(pid, cid, weight, rationale);
      counts.edges++;
    }

    for (const q of exam.questions) {
      const res = insertQuestion.run(
        examRow.id,
        subjectIds[q.subject],
        topicIds[q.topic],
        conceptIds[q.concept],
        q.year,
        q.shift,
        q.difficulty,
        DIFF_B[q.difficulty] ?? 0.0,
        exam.default_positive_marks,
        exam.default_negative_marks,
        q.stem,
        JSON.stringify(q.options),
        JSON.stringify(q.answer),
        q.explanation,
        q.pattern,
        JSON.stringify(q.tags),
        q.key
      );
      if (res.changes > 0) counts.questions++;
    }
  }
  db.exec("COMMIT");
} catch (err) {
  db.exec("ROLLBACK");
  db.close();
  console.error("[db:seed] Failed:", err);
  process.exit(1);
}

const totalQ = db.prepare("SELECT COUNT(*) as c FROM questions").get().c;
const totalFts = db.prepare("SELECT COUNT(*) as c FROM questions_fts").get().c;
db.close();
console.log(`[db:seed] Complete. Inserted new questions: ${counts.questions}. Total questions: ${totalQ} (FTS rows: ${totalFts}).`, counts);
