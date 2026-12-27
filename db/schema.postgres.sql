-- PostgreSQL production migration schema for ExamPrep AI (multi-instance cloud deployments)
-- Compatible with PostgreSQL 15+, Supabase, Neon, AWS RDS.

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exams (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  total_marks DOUBLE PRECISION NOT NULL DEFAULT 300,
  duration_minutes INTEGER NOT NULL DEFAULT 180,
  default_positive_marks DOUBLE PRECISION NOT NULL DEFAULT 4,
  default_negative_marks DOUBLE PRECISION NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  target_exam_id BIGINT REFERENCES exams(id) ON DELETE SET NULL,
  daily_goal_minutes INTEGER NOT NULL DEFAULT 90,
  exam_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subjects (
  id BIGSERIAL PRIMARY KEY,
  exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(exam_id, slug)
);

CREATE TABLE IF NOT EXISTS topics (
  id BIGSERIAL PRIMARY KEY,
  subject_id BIGINT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  weightage_hint DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(subject_id, slug)
);

CREATE TABLE IF NOT EXISTS concepts (
  id BIGSERIAL PRIMARY KEY,
  topic_id BIGINT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  formula_notes TEXT NOT NULL DEFAULT '',
  difficulty_level INTEGER NOT NULL DEFAULT 2 CHECK (difficulty_level BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(topic_id, slug)
);

CREATE TABLE IF NOT EXISTS concept_edges (
  id BIGSERIAL PRIMARY KEY,
  prerequisite_id BIGINT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  concept_id BIGINT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  weight DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (weight > 0 AND weight <= 1.0),
  rationale TEXT NOT NULL DEFAULT '',
  CHECK (prerequisite_id <> concept_id),
  UNIQUE(prerequisite_id, concept_id)
);

CREATE TABLE IF NOT EXISTS questions (
  id BIGSERIAL PRIMARY KEY,
  exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  subject_id BIGINT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  topic_id BIGINT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  concept_id BIGINT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL DEFAULT 'sample' CHECK (source_type IN ('sample', 'pyq', 'practice')),
  source_note TEXT NOT NULL DEFAULT '',
  year INTEGER,
  shift TEXT NOT NULL DEFAULT '',
  question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'numerical')),
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  difficulty_b DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  marks DOUBLE PRECISION NOT NULL DEFAULT 4,
  negative_marks DOUBLE PRECISION NOT NULL DEFAULT 1,
  stem TEXT NOT NULL,
  options_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer_json JSONB NOT NULL,
  explanation TEXT NOT NULL,
  pattern_tag TEXT NOT NULL DEFAULT 'Conceptual',
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  external_key TEXT UNIQUE,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(stem, '') || ' ' || coalesce(explanation, '') || ' ' || coalesce(pattern_tag, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_questions_fts ON questions USING GIN (search_vector);

CREATE TABLE IF NOT EXISTS test_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'custom' CHECK (mode IN ('full', 'subject', 'custom')),
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'expired')),
  duration_seconds INTEGER NOT NULL,
  positive_marks DOUBLE PRECISION NOT NULL DEFAULT 4,
  negative_marks DOUBLE PRECISION NOT NULL DEFAULT 1,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  tab_switches INTEGER NOT NULL DEFAULT 0,
  score DOUBLE PRECISION,
  max_score DOUBLE PRECISION,
  accuracy DOUBLE PRECISION,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  unattempted_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS test_items (
  id BIGSERIAL PRIMARY KEY,
  test_session_id BIGINT NOT NULL REFERENCES test_sessions(id) ON DELETE CASCADE,
  question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_visited' CHECK (status IN ('not_visited', 'not_answered', 'answered', 'marked_review', 'answered_marked')),
  selected_answer_json JSONB,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  is_correct BOOLEAN,
  marks_awarded DOUBLE PRECISION,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_session_id, question_id),
  UNIQUE(test_session_id, position)
);

CREATE TABLE IF NOT EXISTS question_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'pyq' CHECK (mode IN ('pyq', 'mock', 'adaptive', 'revision')),
  test_session_id BIGINT REFERENCES test_sessions(id) ON DELETE SET NULL,
  selected_answer_json JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL,
  marks_awarded DOUBLE PRECISION NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  confidence INTEGER NOT NULL DEFAULT 2 CHECK (confidence BETWEEN 1 AND 3),
  error_category TEXT NOT NULL DEFAULT 'none' CHECK (error_category IN ('none', 'concept_gap', 'silly_mistake', 'time_pressure', 'guess')),
  reflection_note TEXT NOT NULL DEFAULT '',
  theta_after DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id BIGINT NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS concept_mastery (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_id BIGINT NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  mastery_score DOUBLE PRECISION NOT NULL DEFAULT 0.0 CHECK (mastery_score >= 0 AND mastery_score <= 1),
  attempts_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  avg_time_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
  last_practiced_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, concept_id)
);

CREATE TABLE IF NOT EXISTS student_ability (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('overall', 'exam', 'subject')),
  scope_id BIGINT NOT NULL DEFAULT 0,
  theta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  samples INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, scope_type, scope_id)
);

CREATE TABLE IF NOT EXISTS revision_cards (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_type TEXT NOT NULL CHECK (card_type IN ('question', 'concept')),
  question_id BIGINT REFERENCES questions(id) ON DELETE CASCADE,
  concept_id BIGINT REFERENCES concepts(id) ON DELETE CASCADE,
  ease_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 1,
  repetitions INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  last_quality INTEGER,
  last_reviewed_at TIMESTAMPTZ,
  due_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (card_type = 'question' AND question_id IS NOT NULL AND concept_id IS NULL) OR
    (card_type = 'concept' AND concept_id IS NOT NULL AND question_id IS NULL)
  )
);

CREATE TABLE IF NOT EXISTS revision_logs (
  id BIGSERIAL PRIMARY KEY,
  card_id BIGINT NOT NULL REFERENCES revision_cards(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quality INTEGER NOT NULL CHECK (quality BETWEEN 0 AND 5),
  prev_interval INTEGER NOT NULL,
  next_interval INTEGER NOT NULL,
  prev_ease DOUBLE PRECISION NOT NULL,
  next_ease DOUBLE PRECISION NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutor_threads (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  exam_id BIGINT REFERENCES exams(id) ON DELETE SET NULL,
  question_id BIGINT REFERENCES questions(id) ON DELETE SET NULL,
  concept_id BIGINT REFERENCES concepts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tutor_messages (
  id BIGSERIAL PRIMARY KEY,
  thread_id BIGINT NOT NULL REFERENCES tutor_threads(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS study_events (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_notes (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id BIGINT REFERENCES exams(id) ON DELETE SET NULL,
  concept_id BIGINT REFERENCES concepts(id) ON DELETE SET NULL,
  question_id BIGINT REFERENCES questions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id BIGINT REFERENCES exams(id) ON DELETE SET NULL,
  label TEXT NOT NULL DEFAULT 'Focus Session',
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
  mode TEXT NOT NULL DEFAULT 'focus' CHECK (mode IN ('focus', 'break')),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exam_papers (
  id BIGSERIAL PRIMARY KEY,
  exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  year INTEGER,
  shift TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'official_pyq' CHECK (source_type IN ('sample_guide', 'official_pyq')),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  size_bytes BIGINT NOT NULL DEFAULT 0,
  uploaded_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_meta (key, value) VALUES ('version', '1.1.0')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
