# Frontend Guide (Hinglish — Beginner Friendly)

Namaste! Yeh guide batata hai ki **ExamPrep AI** ka Frontend kaise bana hai, har folder/file kya karta hai, aur React/Next.js browser mein backend se kaise baat karta hai.

## 1. Tech Stack Kyun Chuna?
- **Next.js 15 (App Router)**: Ek hi project mein Frontend (UI pages) aur Backend (API routes) dono mil jaate hain.
- **React 19**: Reusable UI components banane ke liye (jaise `Card`, `Button`, `Badge`, `AppShell`).
- **TypeScript**: Errors code likhte waqt hi pakad leta hai (`npm run typecheck`).
- **Tailwind CSS v4**: Fast responsive design (desktop, tablet, mobile browsers) + Dark Mode toggle.
- **Recharts**: Real backend data se bar charts & line charts dikhane ke liye (koi fake numbers nahi).

## 2. Frontend Folder Structure Samjho

```text
src/
├── components/
│   ├── AppShell.tsx             # Sidebar + Top Bar + Dark Mode + Notifications Bell
│   ├── AuthForm.tsx             # Login & Signup reusable form
│   ├── ui.tsx                   # Card, StatCard, Badge, Button, Input, Select, Loading, Error
│   ├── SourceBadge.tsx          # Honest badge: "Sample Question" vs "Official PYQ"
│   └── ExplainMistakeButton.tsx # AI Mistake Explainer button (Gemini API call)
└── app/
    ├── globals.css              # Design tokens + Light/Dark CSS variables
    ├── layout.tsx               # Root HTML layout & metadata
    ├── page.tsx                 # Public Landing Page (logged-in user redirect -> /dashboard)
    ├── (auth)/
    │   ├── login/page.tsx       # Sign in page
    │   └── register/page.tsx    # Signup page
    └── (app)/                   # Protected pages (sidebar ke saath)
        ├── layout.tsx           # Server-side login check (unauthenticated -> /login)
        ├── dashboard/page.tsx   # KPIs, Exam Readiness Score, Weak Concepts, Recent Mocks
        ├── exams/page.tsx       # 9 Exams Library (NDA, CDS, UPSC, GATE, SSC, Banking, Railway, JEE, NEET)
        ├── exams/[slug]/page.tsx# Syllabus tree + Real PDF Viewer modal
        ├── practice/page.tsx    # Practice Zone (subject/topic/difficulty + instant check)
        ├── pyq/page.tsx         # Question Bank (FTS5 search + filters + bookmark + modal)
        ├── mock-tests/page.tsx  # Custom Mock Test Builder + History
        ├── mock-tests/[id]/page.tsx         # Live CBT Exam Runner (timer + palette + autosave)
        ├── mock-tests/[id]/results/page.tsx # Score, Accuracy, Percentile, Solutions
        ├── exam-dna/page.tsx    # Exam DNA Heatmap + PYQ Trend Intelligence
        ├── concept-map/page.tsx # Interactive SVG Concept Dependency DAG
        ├── adaptive/page.tsx    # 1PL Rasch IRT Adaptive Practice + θ Trajectory
        ├── revision/page.tsx    # SM-2 Spaced Repetition + Mistake Notebook
        ├── tutor/page.tsx       # Live Gemini AI Tutor chat
        ├── analytics/page.tsx   # Live SQL charts + 56-day consistency heatmap
        ├── bookmarks/page.tsx   # Saved questions page
        ├── notes/page.tsx       # Personal Notes CRUD
        ├── study-timer/page.tsx # Pomodoro Study-Time Tracker
        ├── settings/page.tsx    # Student Profile settings
        └── admin/page.tsx       # Admin Studio (Questions, Exams & PDFs, DAG Edges, Users)
```

## 3. Server Component vs Client Component (`"use client"`)
- **Server Component** (default, e.g. `src/app/(app)/layout.tsx`, `src/app/page.tsx`): Server par chalta hai, seedha DB/session check karta hai, aur HTML browser ko bhejta hai. Isme password hashes ya private logic browser tak kabhi nahi jaate!
- **Client Component** (`"use client"` top par): Buttons click, timer countdown, charts, forms, dark mode toggle, aur `fetch("/api/...")` calls handle karta hai.

## 4. Frontend Backend se Kaise Connect Hota Hai?
Simple flow dekho (example: **Practice Zone Check Answer**):
1. User option select karke **Check Answer** dabata hai.
2. `fetch("/api/questions/5/attempt", { method: "POST", body: JSON.stringify({ selectedAnswer: 1, ... }) })` browser bhejta hai.
3. Browser automatically `HttpOnly` session cookie saath bhej deta hai.
4. Backend answer verify karta hai, SQLite mein save karta hai, $\theta$ & mastery update karta hai, aur JSON wapas bhejta hai.
5. React `setFeedback(d)` call karke UI turant green/red box + explanation dikhata hai!

## 5. Responsive Design & Dark Mode
- Desktop (`lg:`): Fixed left sidebar (`w-64`).
- Mobile/Tablet: Sidebar drawer ban jaata hai (`Menu` icon dabane par slide open hota hai).
- Dark Mode: Top bar ke Moon/Sun button se `document.documentElement.classList.toggle("dark")` aur `localStorage` mein preference save hoti hai!

## 6. Debugging Tips (Beginners ke liye)
- **White screen / JS error?** Browser mein `F12` → **Console** tab kholo.
- **API fail ho rahi hai?** `F12` → **Network** tab → lal request par click → **Response** dekho exact error message!
- **UI styling weird?** Check karo ki `globals.css` load ho raha hai aur Tailwind class typos nahi hain.
- **Build errors?** Terminal mein run karo: `npm run typecheck` phir `npm run build`.
