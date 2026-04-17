-- PostgreSQL schema for student management

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  enrollment_number TEXT NOT NULL UNIQUE,
  branch TEXT NOT NULL,
  year INTEGER NOT NULL CHECK (year > 0)
);

CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
  UNIQUE(student_id, date)
);

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  assignment_title TEXT NOT NULL,
  submission_status TEXT NOT NULL CHECK (submission_status IN ('submitted', 'not submitted')),
  marks INTEGER NOT NULL CHECK (marks >= 0)
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO app_settings (key, value)
VALUES ('attendance_enabled', 'true')
ON CONFLICT (key) DO NOTHING;
