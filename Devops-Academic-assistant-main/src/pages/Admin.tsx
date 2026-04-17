import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdmin } from "@/context/AdminContext";
import {
  getAdminAssignments,
  getAdminAttendance,
  getAdminStudents,
  getAttendanceStatus,
  setAttendanceStatus,
} from "@/lib/adminApi";

interface StudentRecord {
  id: number;
  name: string;
  enrollment_number: string;
  branch: string;
  year: number;
}

interface AttendanceRecord {
  id: number;
  student_id: number;
  date: string;
  status: string;
  student_name: string;
  enrollment_number: string;
  branch: string;
  year: number;
}

interface AssignmentRecord {
  id: number;
  student_id: number;
  assignment_title: string;
  submission_status: string;
  marks: number;
  student_name: string;
  enrollment_number: string;
  branch: string;
  year: number;
}

const ITEMS_PER_PAGE = 10;

const sortItems = <T extends Record<string, unknown>>(items: T[], field: string, direction: "asc" | "desc") => {
  return [...items].sort((a, b) => {
    const left = a[field];
    const right = b[field];

    if (left === right) return 0;
    if (left === null || left === undefined) return 1;
    if (right === null || right === undefined) return -1;

    if (typeof left === "number" && typeof right === "number") {
      return direction === "asc" ? left - right : right - left;
    }

    const leftString = String(left).toLowerCase();
    const rightString = String(right).toLowerCase();
    return direction === "asc" ? leftString.localeCompare(rightString) : rightString.localeCompare(leftString);
  });
};

const Admin = () => {
  const { token, logout } = useAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [studentBranchFilter, setStudentBranchFilter] = useState("");
  const [attendanceBranchFilter, setAttendanceBranchFilter] = useState("");
  const [attendanceDateFilter, setAttendanceDateFilter] = useState("");
  const [assignmentBranchFilter, setAssignmentBranchFilter] = useState("");
  const [studentSortField, setStudentSortField] = useState<"name" | "branch" | "year">("name");
  const [studentSortDirection, setStudentSortDirection] = useState<"asc" | "desc">("asc");
  const [assignmentSortField, setAssignmentSortField] = useState<"assignment_title" | "submission_status" | "marks">("assignment_title");
  const [assignmentSortDirection, setAssignmentSortDirection] = useState<"asc" | "desc">("asc");
  const [studentPage, setStudentPage] = useState(0);
  const [attendancePage, setAttendancePage] = useState(0);
  const [assignmentPage, setAssignmentPage] = useState(0);

  const attendanceStatusQuery = useQuery(
    ["adminAttendanceStatus", token],
    () => getAttendanceStatus(token!),
    { enabled: Boolean(token) }
  );

  const studentsQuery = useQuery(["adminStudents", token], () => getAdminStudents(token!), {
    enabled: Boolean(token),
  });

  const attendanceQuery = useQuery(["adminAttendance", token], () => getAdminAttendance(token!), {
    enabled: Boolean(token),
  });

  const assignmentsQuery = useQuery(["adminAssignments", token], () => getAdminAssignments(token!), {
    enabled: Boolean(token),
  });

  const updateAttendanceStatusMutation = useMutation((enabled: boolean) => setAttendanceStatus(token!, enabled), {
    onSuccess: () => {
      queryClient.invalidateQueries(["adminAttendanceStatus", token]);
    },
  });

  const handleLogout = () => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  const availableBranches = useMemo(() => {
    const branches = new Set<string>();
    (studentsQuery.data ?? []).forEach((student) => {
      if (typeof student.branch === "string") {
        branches.add(student.branch);
      }
    });
    return Array.from(branches).sort();
  }, [studentsQuery.data]);

  const students = useMemo(() => {
    const list = studentsQuery.data ?? [];
    const filtered = studentBranchFilter
      ? list.filter((student) => student.branch === studentBranchFilter)
      : list;
    return sortItems(filtered, studentSortField, studentSortDirection);
  }, [studentsQuery.data, studentBranchFilter, studentSortDirection, studentSortField]);

  const attendanceRecords = useMemo(() => {
    const list = attendanceQuery.data ?? [];
    const filtered = list.filter((record) => {
      let match = true;
      if (attendanceBranchFilter) {
        match = match && record.branch === attendanceBranchFilter;
      }
      if (attendanceDateFilter) {
        match = match && record.date === attendanceDateFilter;
      }
      return match;
    });
    return filtered;
  }, [attendanceQuery.data, attendanceBranchFilter, attendanceDateFilter]);

  const assignmentRecords = useMemo(() => {
    const list = assignmentsQuery.data ?? [];
    const filtered = assignmentBranchFilter ? list.filter((record) => record.branch === assignmentBranchFilter) : list;
    return sortItems(filtered, assignmentSortField, assignmentSortDirection);
  }, [assignmentsQuery.data, assignmentBranchFilter, assignmentSortDirection, assignmentSortField]);

  const studentPageCount = Math.max(1, Math.ceil(students.length / ITEMS_PER_PAGE));
  const attendancePageCount = Math.max(1, Math.ceil(attendanceRecords.length / ITEMS_PER_PAGE));
  const assignmentPageCount = Math.max(1, Math.ceil(assignmentRecords.length / ITEMS_PER_PAGE));

  const displayedStudents = students.slice(studentPage * ITEMS_PER_PAGE, studentPage * ITEMS_PER_PAGE + ITEMS_PER_PAGE);
  const displayedAttendance = attendanceRecords.slice(attendancePage * ITEMS_PER_PAGE, attendancePage * ITEMS_PER_PAGE + ITEMS_PER_PAGE);
  const displayedAssignments = assignmentRecords.slice(assignmentPage * ITEMS_PER_PAGE, assignmentPage * ITEMS_PER_PAGE + ITEMS_PER_PAGE);

  const attendanceEnabled = attendanceStatusQuery.data?.enabled ?? false;

  return (
    <main className="space-y-8 px-4 py-8 lg:px-10">
      <header className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">Admin Dashboard</p>
          <h1 className="text-3xl font-semibold">Student Management</h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" onClick={handleLogout}>
            Log out
          </Button>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Attendance marking is <span className="font-semibold">{attendanceEnabled ? "Enabled" : "Disabled"}</span>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Controls</p>
            <h2 className="mt-3 text-xl font-semibold">Attendance Toggle</h2>
            <p className="mt-2 text-sm text-slate-600">Enable or disable attendance submissions for the entire app.</p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              className="w-full"
              onClick={() => updateAttendanceStatusMutation.mutate(!attendanceEnabled)}
              disabled={updateAttendanceStatusMutation.isLoading}
            >
              {attendanceEnabled ? "Disable Attendance" : "Enable Attendance"}
            </Button>
            {updateAttendanceStatusMutation.error ? (
              <p className="text-sm text-red-600">Failed to update attendance status.</p>
            ) : null}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-semibold">Overview</p>
            <p className="mt-3">Students: {studentsQuery.data?.length ?? 0}</p>
            <p className="mt-1">Attendance records: {attendanceQuery.data?.length ?? 0}</p>
            <p className="mt-1">Assignments: {assignmentsQuery.data?.length ?? 0}</p>
          </div>
        </aside>

        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm text-slate-500">Students</p>
                <h2 className="mt-1 text-xl font-semibold">Student Directory</h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="studentBranch">Filter by branch</Label>
                  <select
                    id="studentBranch"
                    value={studentBranchFilter}
                    onChange={(e) => setStudentBranchFilter(e.target.value)}
                    className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                  >
                    <option value="">All branches</option>
                    {availableBranches.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="studentSort">Sort by</Label>
                  <select
                    id="studentSort"
                    value={`${studentSortField}-${studentSortDirection}`}
                    onChange={(event) => {
                      const [field, direction] = event.target.value.split("-") as ["name" | "branch" | "year", "asc" | "desc"];
                      setStudentSortField(field);
                      setStudentSortDirection(direction);
                    }}
                    className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                  >
                    <option value="name-asc">Name ▲</option>
                    <option value="name-desc">Name ▼</option>
                    <option value="branch-asc">Branch ▲</option>
                    <option value="branch-desc">Branch ▼</option>
                    <option value="year-asc">Year ▲</option>
                    <option value="year-desc">Year ▼</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Enrollment</th>
                    <th className="px-3 py-3">Branch</th>
                    <th className="px-3 py-3">Year</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedStudents.map((student) => (
                    <tr key={student.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">{student.name}</td>
                      <td className="px-3 py-3">{student.enrollment_number}</td>
                      <td className="px-3 py-3">{student.branch}</td>
                      <td className="px-3 py-3">{student.year}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <p>
                Showing {displayedStudents.length} of {students.length} student{students.length === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" disabled={studentPage === 0} onClick={() => setStudentPage((current) => Math.max(0, current - 1))}>
                  Previous
                </Button>
                <Button variant="outline" disabled={studentPage >= studentPageCount - 1} onClick={() => setStudentPage((current) => Math.min(studentPageCount - 1, current + 1))}>
                  Next
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm text-slate-500">Attendance</p>
                <h2 className="mt-1 text-xl font-semibold">Attendance Records</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="attendanceBranch">Branch filter</Label>
                  <select
                    id="attendanceBranch"
                    value={attendanceBranchFilter}
                    onChange={(e) => setAttendanceBranchFilter(e.target.value)}
                    className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                  >
                    <option value="">All branches</option>
                    {availableBranches.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="attendanceDate">Date filter</Label>
                  <Input
                    id="attendanceDate"
                    type="date"
                    value={attendanceDateFilter}
                    onChange={(e) => setAttendanceDateFilter(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="px-3 py-3">Date</th>
                    <th className="px-3 py-3">Student</th>
                    <th className="px-3 py-3">Enrollment</th>
                    <th className="px-3 py-3">Branch</th>
                    <th className="px-3 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedAttendance.map((record) => (
                    <tr key={record.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">{new Date(record.date).toLocaleDateString()}</td>
                      <td className="px-3 py-3">{record.student_name}</td>
                      <td className="px-3 py-3">{record.enrollment_number}</td>
                      <td className="px-3 py-3">{record.branch}</td>
                      <td className="px-3 py-3 capitalize">{record.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <p>
                Showing {displayedAttendance.length} of {attendanceRecords.length} records
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" disabled={attendancePage === 0} onClick={() => setAttendancePage((current) => Math.max(0, current - 1))}>
                  Previous
                </Button>
                <Button variant="outline" disabled={attendancePage >= attendancePageCount - 1} onClick={() => setAttendancePage((current) => Math.min(attendancePageCount - 1, current + 1))}>
                  Next
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-sm text-slate-500">Assignments</p>
                <h2 className="mt-1 text-xl font-semibold">Assignment Tracking</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="assignmentBranch">Branch filter</Label>
                  <select
                    id="assignmentBranch"
                    value={assignmentBranchFilter}
                    onChange={(e) => setAssignmentBranchFilter(e.target.value)}
                    className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                  >
                    <option value="">All branches</option>
                    {availableBranches.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="assignmentSort">Sort by</Label>
                  <select
                    id="assignmentSort"
                    value={`${assignmentSortField}-${assignmentSortDirection}`}
                    onChange={(event) => {
                      const [field, direction] = event.target.value.split("-") as ["assignment_title" | "submission_status" | "marks", "asc" | "desc"];
                      setAssignmentSortField(field);
                      setAssignmentSortDirection(direction);
                    }}
                    className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                  >
                    <option value="assignment_title-asc">Title ▲</option>
                    <option value="assignment_title-desc">Title ▼</option>
                    <option value="submission_status-asc">Status ▲</option>
                    <option value="submission_status-desc">Status ▼</option>
                    <option value="marks-asc">Marks ▲</option>
                    <option value="marks-desc">Marks ▼</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600">
                    <th className="px-3 py-3">Title</th>
                    <th className="px-3 py-3">Student</th>
                    <th className="px-3 py-3">Branch</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedAssignments.map((assignment) => (
                    <tr key={assignment.id} className="border-b border-slate-100">
                      <td className="px-3 py-3">{assignment.assignment_title}</td>
                      <td className="px-3 py-3">{assignment.student_name}</td>
                      <td className="px-3 py-3">{assignment.branch}</td>
                      <td className="px-3 py-3 capitalize">{assignment.submission_status}</td>
                      <td className="px-3 py-3">{assignment.marks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <p>
                Showing {displayedAssignments.length} of {assignmentRecords.length} assignment{assignmentRecords.length === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" disabled={assignmentPage === 0} onClick={() => setAssignmentPage((current) => Math.max(0, current - 1))}>
                  Previous
                </Button>
                <Button variant="outline" disabled={assignmentPage >= assignmentPageCount - 1} onClick={() => setAssignmentPage((current) => Math.min(assignmentPageCount - 1, current + 1))}>
                  Next
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Admin;
