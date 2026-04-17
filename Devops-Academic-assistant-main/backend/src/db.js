import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

const connectionString = process.env.PG_CONNECTION_STRING;

if (!connectionString) {
  throw new Error("Missing PG_CONNECTION_STRING in backend/.env");
}

export const pool = new Pool({ connectionString });

export async function query(text, params) {
  return pool.query(text, params);
}

export async function getStudentByEnrollment(enrollmentNumber) {
  const result = await query(
    "SELECT id, name, enrollment_number, branch, year FROM students WHERE enrollment_number = $1",
    [enrollmentNumber]
  );
  return result.rows[0] ?? null;
}

export async function getAttendanceEnabled() {
  const result = await query(
    "SELECT value FROM app_settings WHERE key = 'attendance_enabled'",
    []
  );
  if (!result.rows.length) return true;
  return result.rows[0].value === "true";
}

export async function setAttendanceEnabled(enabled) {
  const stringValue = enabled ? "true" : "false";
  await query(
    "INSERT INTO app_settings (key, value) VALUES ('attendance_enabled', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [stringValue]
  );
  return enabled;
}
