# API Guide (Hinglish — Beginner Friendly)

Yahan **ExamPrep AI** ke sabhi real Backend REST API endpoints ki list aur examples hain. Har API JSON return karti hai aur galat input par clean HTTP status codes (`400`, `401`, `403`, `404`, `409`, `429`, `503`) bhejti hai.

## Auth & Profile
| Method | Endpoint | Auth | Kaam |
|---|---|---|---|
| `GET` | `/api/health` | Public | DB status, schema version, counts, AI config check |
| `POST` | `/api/auth/register` | Public | User signup (`scrypt` + HttpOnly cookie) |
| `POST` | `/api/auth/login` | Public | Login + session cookie |
| `POST` | `/api/auth/logout` | User | Session revoke + cookie clear |
| `GET` | `/api/auth/me` | Optional | Current logged-in user (ya `user: null`) |
| `PATCH` | `/api/auth/me` | User | Name, target exam, daily goal, exam date update |

## Exams, Concepts, Papers & Questions
| Method | Endpoint | Auth | Kaam |
|---|---|---|---|
| `GET` | `/api/exams` | Optional | All 9 exams with live counts & user mastery |
| `GET` | `/api/exams/[slug]` | Optional | Full Subject → Topic → Concept syllabus tree |
| `GET` | `/api/concepts?examId=` | Public | Flat list of concepts (for dropdowns/Admin) |
| `GET` | `/api/questions?q=&examId=&subjectId=&topicId=&year=&difficulty=&sourceType=&bookmarked=1` | Optional | FTS5 search + filters + pagination |
| `GET` | `/api/questions/[id]` | Optional | Question detail (solution revealed only after attempt or Admin) |
| `POST` | `/api/questions/[id]/attempt` | User | Submit answer → score, mastery, $\theta$, SM-2 auto-queue |
| `POST` | `/api/questions/[id]/bookmark` | User | Toggle bookmark (+ auto-enqueue in SM-2) |
| `GET` | `/api/papers?examId=` | Public | List uploaded PDF papers |
| `POST` | `/api/papers` | Admin | Upload real PDF (validates `%PDF-`, max 15 MB) |
| `GET` | `/api/papers/[id]?download=1` | Public | Stream PDF inline or download |
| `DELETE` | `/api/papers/[id]` | Admin | Delete PDF record & file |

## Mock Test Engine
| Method | Endpoint | Auth | Kaam |
|---|---|---|---|
| `GET` | `/api/tests` | User | Logged-in user's mock test history |
| `POST` | `/api/tests` | User | Generate real snapshot test session |
| `GET` | `/api/tests/[id]` | User | Fetch active test items (**no answers leaked!**) + server remaining time |
| `PATCH` | `/api/tests/[id]/answer` | User | Autosave selected answer, status, time, tab switches |
| `POST` | `/api/tests/[id]/submit` | User | Atomic server-side grading & finalization |
| `GET` | `/api/tests/[id]/results` | User | Exact score, subject breakdown, real cohort percentile, solutions |

## AI & Intelligence Engines
| Method | Endpoint | Auth | Kaam |
|---|---|---|---|
| `GET` | `/api/exam-dna?examId=` | Optional | Heatmap, ROI blueprint, patterns, `yearlyTrends`, `sourceBreakdown` |
| `GET` | `/api/concept-map?examId=` | Optional | Kahn topo-sort DAG nodes/edges + weak root diagnosis |
| `GET` | `/api/adaptive/state?examId=` | User | Live $\theta$ (overall/exam/subject) + trajectory |
| `POST` | `/api/adaptive/next` | User | Select highest Fisher-info next question |
| `POST` | `/api/adaptive/answer` | User | Submit adaptive answer & recalibrate $\theta$ |
| `GET` | `/api/revision` | User | Due SM-2 cards, 14-day forecast, Mistake Notebook |
| `POST` | `/api/revision/[id]/review` | User | Rate recall (0–5) & update SM-2 interval |
| `PATCH` | `/api/revision/mistakes/[id]` | User | Update error category & reflection note |
| `GET` | `/api/tutor/status` | Public | Check if `GEMINI_API_KEY` is configured |
| `GET/POST` | `/api/tutor/threads` | User | List / create chat threads |
| `GET/DELETE` | `/api/tutor/threads/[id]` | User | Read messages / delete thread |
| `POST` | `/api/tutor/threads/[id]/messages` | User | Send message to Gemini AI (`503 AI_NOT_CONFIGURED` if key missing) |
| `POST` | `/api/ai/explain-mistake` | User | One-click AI breakdown of a wrong answer (`503` if key missing) |
| `GET` | `/api/analytics` | User | Full dashboard stats + **Exam Readiness Score (0–100)** + 56-day heatmap |

## Workspace & Admin
| Method | Endpoint | Auth | Kaam |
|---|---|---|---|
| `GET/POST` | `/api/bookmarks` | User | List all saved bookmarks |
| `GET/POST` | `/api/notes` | User | List / create personal study notes |
| `PATCH/DELETE` | `/api/notes/[id]` | User | Update / delete personal note |
| `GET/PATCH` | `/api/notifications` | User | Fetch DB notifications / mark read |
| `GET/POST` | `/api/study-time` | User | Today/week stats & log completed Pomodoro block |
| `GET` | `/api/admin/users` | Admin | List registered users & stats |
| `PATCH` | `/api/admin/users/[id]` | Admin | Change user role (self-demote blocked) |
| `POST` | `/api/admin/exams` | Admin | Create new exam |
| `POST` | `/api/admin/questions` | Admin | Create single question |
| `DELETE` | `/api/admin/questions/[id]` | Admin | Delete question |
| `POST` | `/api/admin/questions/import` | Admin | Transactional bulk JSON import |
| `POST` | `/api/admin/concepts/edges` | Admin | Add DAG edge (DFS cycle guard returns `409`) |
| `DELETE` | `/api/admin/concepts/edges/[id]` | Admin | Delete DAG edge |
