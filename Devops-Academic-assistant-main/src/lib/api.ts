const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.error || payload?.message || "API request failed.");
  }

  return payload;
}

export interface Student {
  id: number;
  name: string;
  enrollment_number: string;
  branch: string;
  year: number;
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  date: string;
  status: "present" | "absent";
}

export interface AssignmentRecord {
  id: number;
  student_id: number;
  assignment_title: string;
  submission_status: "submitted" | "not submitted";
  marks: number;
}

export interface StudentFullData {
  student: Student;
  attendance: AttendanceRecord[];
  assignments: AssignmentRecord[];
}

export async function getStudents(): Promise<Student[]> {
  return apiFetch("/api/students");
}

export async function createStudent(data: {
  name: string;
  enrollment_number: string;
  branch: string;
  year: number;
}): Promise<Student> {
  return apiFetch("/api/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getStudentByEnrollment(enrollmentNumber: string): Promise<Student> {
  return apiFetch(`/api/students/${encodeURIComponent(enrollmentNumber)}`);
}

export async function getStudentFull(enrollmentNumber: string): Promise<StudentFullData> {
  return apiFetch(`/api/students/${encodeURIComponent(enrollmentNumber)}/full`);
}

export async function getAttendance(enrollmentNumber: string): Promise<AttendanceRecord[]> {
  return apiFetch(`/api/attendance/${encodeURIComponent(enrollmentNumber)}`);
}

export async function addAttendance(data: {
  enrollment_number: string;
  date: string;
  status: "present" | "absent";
}): Promise<AttendanceRecord> {
  return apiFetch("/api/attendance", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAssignments(enrollmentNumber: string): Promise<AssignmentRecord[]> {
  return apiFetch(`/api/assignments/${encodeURIComponent(enrollmentNumber)}`);
}

export async function addAssignment(data: {
  enrollment_number: string;
  assignment_title: string;
  submission_status: "submitted" | "not submitted";
  marks: number;
}): Promise<AssignmentRecord> {
  return apiFetch("/api/assignments", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
