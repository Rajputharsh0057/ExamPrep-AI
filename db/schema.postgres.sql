-- PostgreSQL schema for ExamPrep AI (v2.0.0-pg)
-- Fully compatible with Neon PostgreSQL Free, Supabase, RDS, and PostgreSQL 15+.
-- Safe & idempotent: uses CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS exams (
  id SERIAL PRIMARY KEY,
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
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  target_exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
  daily_goal_minutes INTEGER NOT NULL DEFAULT 90,
  exam_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS subjects (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(exam_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_subjects_exam ON subjects(exam_id);

CREATE TABLE IF NOT EXISTS topics (
  id SERIAL PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  weightage_hint DOUBLE PRECISION NOT NULL DEFAULT 1.0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(subject_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id);

CREATE TABLE IF NOT EXISTS concepts (
  id SERIAL PRIMARY KEY,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  formula_notes TEXT NOT NULL DEFAULT '',
  difficulty_level INTEGER NOT NULL DEFAULT 2 CHECK (difficulty_level BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(topic_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_concepts_topic ON concepts(topic_id);

CREATE TABLE IF NOT EXISTS concept_edges (
  id SERIAL PRIMARY KEY,
  prerequisite_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  concept_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  weight DOUBLE PRECISION NOT NULL DEFAULT 1.0 CHECK (weight > 0 AND weight <= 1.0),
  rationale TEXT NOT NULL DEFAULT '',
  CHECK (prerequisite_id <> concept_id),
  UNIQUE(prerequisite_id, concept_id)
);
CREATE INDEX IF NOT EXISTS idx_concept_edges_prereq ON concept_edges(prerequisite_id);
CREATE INDEX IF NOT EXISTS idx_concept_edges_concept ON concept_edges(concept_id);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  concept_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL DEFAULT 'sample' CHECK (source_type IN ('sample', 'pyq', 'practice')),
  source_note TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'sample_unverified' CHECK (verification_status IN ('verified_official', 'sample_unverified', 'ai_practice')),
  year INTEGER,
  shift TEXT NOT NULL DEFAULT '',
  question_type TEXT NOT NULL DEFAULT 'mcq' CHECK (question_type IN ('mcq', 'msq', 'numerical')),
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
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector(
      'simple',
      coalesce(stem, '') || ' ' ||
      coalesce(explanation, '') || ' ' ||
      coalesce(pattern_tag, '') || ' ' ||
      coalesce(shift, '') || ' ' ||
      coalesce(source_note, '') || ' ' ||
      coalesce(year::text, '')
    )
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_questions_exam_year ON questions(exam_id, year);
CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject_id);
CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);
CREATE INDEX IF NOT EXISTS idx_questions_concept ON questions(concept_id);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty, difficulty_b);
CREATE INDEX IF NOT EXISTS idx_questions_filter_combo ON questions(exam_id, subject_id, topic_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_verification ON questions(verification_status, source_type);
CREATE INDEX IF NOT EXISTS idx_questions_type ON questions(question_type);
CREATE INDEX IF NOT EXISTS idx_questions_fts ON questions USING GIN (search_vector);

CREATE TABLE IF NOT EXISTS test_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_test_sessions_user ON test_sessions(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_test_sessions_exam_status ON test_sessions(exam_id, status);

CREATE TABLE IF NOT EXISTS test_items (
  id SERIAL PRIMARY KEY,
  test_session_id INTEGER NOT NULL REFERENCES test_sessions(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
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
CREATE INDEX IF NOT EXISTS idx_test_items_session ON test_items(test_session_id, position);

CREATE TABLE IF NOT EXISTS question_attempts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'pyq' CHECK (mode IN ('pyq', 'mock', 'adaptive', 'revision')),
  test_session_id INTEGER REFERENCES test_sessions(id) ON DELETE SET NULL,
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
CREATE INDEX IF NOT EXISTS idx_attempts_user_time ON question_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_user_question ON question_attempts(user_id, question_id);
CREATE INDEX IF NOT EXISTS idx_attempts_question ON question_attempts(question_id);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, question_id)
);

CREATE TABLE IF NOT EXISTS concept_mastery (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  concept_id INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
  mastery_score DOUBLE PRECISION NOT NULL DEFAULT 0.0 CHECK (mastery_score >= 0 AND mastery_score <= 1),
  attempts_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  avg_time_seconds DOUBLE PRECISION NOT NULL DEFAULT 0,
  last_practiced_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, concept_id)
);

CREATE TABLE IF NOT EXISTS student_ability (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope_type TEXT NOT NULL CHECK (scope_type IN ('overall', 'exam', 'subject')),
  scope_id INTEGER NOT NULL DEFAULT 0,
  theta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  samples INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, scope_type, scope_id)
);

CREATE TABLE IF NOT EXISTS revision_cards (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_type TEXT NOT NULL CHECK (card_type IN ('question', 'concept')),
  question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
  concept_id INTEGER REFERENCES concepts(id) ON DELETE CASCADE,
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
CREATE UNIQUE INDEX IF NOT EXISTS idx_revision_user_question ON revision_cards(user_id, question_id) WHERE question_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_revision_user_concept ON revision_cards(user_id, concept_id) WHERE concept_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_revision_user_due ON revision_cards(user_id, due_at);

CREATE TABLE IF NOT EXISTS revision_logs (
  id SERIAL PRIMARY KEY,
  card_id INTEGER NOT NULL REFERENCES revision_cards(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quality INTEGER NOT NULL CHECK (quality BETWEEN 0 AND 5),
  prev_interval INTEGER NOT NULL,
  next_interval INTEGER NOT NULL,
  prev_ease DOUBLE PRECISION NOT NULL,
  next_ease DOUBLE PRECISION NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_revision_logs_user ON revision_logs(user_id, reviewed_at DESC);

CREATE TABLE IF NOT EXISTS tutor_threads (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
  question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL,
  concept_id INTEGER REFERENCES concepts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tutor_threads_user ON tutor_threads(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS tutor_messages (
  id SERIAL PRIMARY KEY,
  thread_id INTEGER NOT NULL REFERENCES tutor_threads(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tutor_messages_thread ON tutor_messages(thread_id, id ASC);

CREATE TABLE IF NOT EXISTS study_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_study_events_user_date ON study_events(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_notes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
  concept_id INTEGER REFERENCES concepts(id) ON DELETE SET NULL,
  question_id INTEGER REFERENCES questions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_user_notes_user ON user_notes(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, id DESC);

CREATE TABLE IF NOT EXISTS study_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id INTEGER REFERENCES exams(id) ON DELETE SET NULL,
  label TEXT NOT NULL DEFAULT 'Focus Session',
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0),
  mode TEXT NOT NULL DEFAULT 'focus' CHECK (mode IN ('focus', 'break')),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user ON study_sessions(user_id, completed_at DESC);

-- Optional PDF metadata table (binaries stay optional on disk/object storage — NOT stored as BYTEA)
CREATE TABLE IF NOT EXISTS exam_papers (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  year INTEGER,
  shift TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'official_pyq' CHECK (source_type IN ('sample_guide', 'official_pyq')),
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_exam_papers_exam ON exam_papers(exam_id, year DESC);

CREATE TABLE IF NOT EXISTS official_pyq_sources (
  id SERIAL PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  year INTEGER,
  session_label TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  authority TEXT NOT NULL,
  resource_type TEXT NOT NULL DEFAULT 'official_archive' CHECK (resource_type IN ('master_papers_portal', 'official_archive', 'official_pdf', 'answer_key')),
  official_url TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'pdf_only_not_extracted' CHECK (verification_status IN ('verified_official_link', 'pdf_only_not_extracted', 'extracted_verified')),
  notes TEXT NOT NULL DEFAULT '',
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(exam_id, official_url, title)
);
CREATE INDEX IF NOT EXISTS idx_official_pyq_sources_exam ON official_pyq_sources(exam_id, year DESC);

INSERT INTO schema_meta (key, value) VALUES ('version', '2.2.0-pg')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();
