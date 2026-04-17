import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { query, getStudentByEnrollment, getAttendanceEnabled, setAttendanceEnabled } from "./db.js";

dotenv.config();

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const ADMIN_ID = process.env.ADMIN_ID || "admin123";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "password";
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "admin-secret-token";

app.use(cors({ origin: frontendOrigin }));
app.use(express.json());

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing admin token." });
  }

  const token = authHeader.slice(7);
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: "Invalid admin token." });
  }

  next();
}

app.post("/api/admin/login", (req, res) => {
  const { id, password } = req.body;
  if (!id || !password) {
    return res.status(400).json({ error: "Missing admin credentials." });
  }

  if (id !== ADMIN_ID || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Invalid admin credentials." });
  }

  return res.json({ token: ADMIN_TOKEN });
});

app.get("/api/students", async (req, res) => {
  const result = await query("SELECT id, name, enrollment_number, branch, year FROM students ORDER BY name");
  res.json(result.rows);
});

app.get("/api/students/:enrollmentNumber/full", async (req, res) => {
  const { enrollmentNumber } = req.params;
  const student = await getStudentByEnrollment(enrollmentNumber);

  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  const [attendanceResult, assignmentResult] = await Promise.all([
    query("SELECT id, student_id, date, status FROM attendance WHERE student_id = $1 ORDER BY date DESC", [student.id]),
    query(
      "SELECT id, student_id, assignment_title, submission_status, marks FROM assignments WHERE student_id = $1 ORDER BY id DESC",
      [student.id]
    ),
  ]);

  res.json({ student, attendance: attendanceResult.rows, assignments: assignmentResult.rows });
});

app.get("/api/students/:enrollmentNumber", async (req, res) => {
  const { enrollmentNumber } = req.params;
  const student = await getStudentByEnrollment(enrollmentNumber);

  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  res.json(student);
});

app.post("/api/attendance", async (req, res) => {
  const { enrollment_number, date, status } = req.body;

  if (!enrollment_number || !date || !status) {
    return res.status(400).json({ error: "Missing attendance fields." });
  }

  if (!["present", "absent"].includes(status)) {
    return res.status(400).json({ error: "Status must be either 'present' or 'absent'." });
  }

  const enabled = await getAttendanceEnabled();
  if (!enabled) {
    return res.status(403).json({ error: "Attendance marking is currently disabled." });
  }

  const student = await getStudentByEnrollment(enrollment_number);
  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  try {
    const insertResult = await query(
      "INSERT INTO attendance (student_id, date, status) VALUES ($1, $2, $3) RETURNING id, student_id, date, status",
      [student.id, date, status]
    );
    return res.status(201).json(insertResult.rows[0]);
  } catch (error) {
    const message = error?.message ?? "Unable to add attendance.";
    if (message.includes("unique")) {
      return res.status(409).json({ error: "Attendance record already exists for that date." });
    }

    console.error(error);
    return res.status(500).json({ error: "Server error while adding attendance." });
  }
});

app.get("/api/attendance/:enrollmentNumber", async (req, res) => {
  const { enrollmentNumber } = req.params;
  const student = await getStudentByEnrollment(enrollmentNumber);

  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  const result = await query(
    "SELECT id, student_id, date, status FROM attendance WHERE student_id = $1 ORDER BY date DESC",
    [student.id]
  );
  res.json(result.rows);
});

app.post("/api/assignments", async (req, res) => {
  const { enrollment_number, assignment_title, submission_status, marks } = req.body;

  if (!enrollment_number || !assignment_title || !submission_status || marks === undefined) {
    return res.status(400).json({ error: "Missing assignment fields." });
  }

  if (!["submitted", "not submitted"].includes(submission_status)) {
    return res.status(400).json({ error: "Submission status must be 'submitted' or 'not submitted'." });
  }

  const numericMarks = Number(marks);
  if (!Number.isInteger(numericMarks) || numericMarks < 0) {
    return res.status(400).json({ error: "Marks must be a non-negative integer." });
  }

  const student = await getStudentByEnrollment(enrollment_number);
  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  try {
    const insertResult = await query(
      "INSERT INTO assignments (student_id, assignment_title, submission_status, marks) VALUES ($1, $2, $3, $4) RETURNING id, student_id, assignment_title, submission_status, marks",
      [student.id, assignment_title.trim(), submission_status, numericMarks]
    );
    return res.status(201).json(insertResult.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error while adding assignment." });
  }
});

app.get("/api/assignments/:enrollmentNumber", async (req, res) => {
  const { enrollmentNumber } = req.params;

  const student = await getStudentByEnrollment(enrollmentNumber);
  if (!student) {
    return res.status(404).json({ error: "Student not found." });
  }

  const result = await query(
    "SELECT id, student_id, assignment_title, submission_status, marks FROM assignments WHERE student_id = $1 ORDER BY id DESC",
    [student.id]
  );
  res.json(result.rows);
});

app.use("/api/admin", requireAdminAuth);

app.get("/api/admin/students", async (req, res) => {
  const result = await query("SELECT id, name, enrollment_number, branch, year FROM students ORDER BY name");
  res.json(result.rows);
});

app.get("/api/admin/attendance", async (req, res) => {
  const result = await query(
    `SELECT a.id, a.student_id, a.date, a.status,
            s.name AS student_name,
            s.enrollment_number,
            s.branch,
            s.year
     FROM attendance a
     JOIN students s ON a.student_id = s.id
     ORDER BY a.date DESC`
  );
  res.json(result.rows);
});

app.get("/api/admin/assignments", async (req, res) => {
  const result = await query(
    `SELECT asg.id, asg.student_id, asg.assignment_title, asg.submission_status, asg.marks,
            s.name AS student_name,
            s.enrollment_number,
            s.branch,
            s.year
     FROM assignments asg
     JOIN students s ON asg.student_id = s.id
     ORDER BY asg.id DESC`
  );
  res.json(result.rows);
});

app.get("/api/admin/attendance-status", async (req, res) => {
  const enabled = await getAttendanceEnabled();
  res.json({ enabled });
});

app.put("/api/admin/attendance-status", async (req, res) => {
  const { enabled } = req.body;
  if (typeof enabled !== "boolean") {
    return res.status(400).json({ error: "Attendance enabled state must be a boolean." });
  }

  const value = await setAttendanceEnabled(enabled);
  res.json({ enabled: value });
});

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found." });
});

app.listen(port, () => {
  console.log(`Student management backend running on http://localhost:${port}`);
});
