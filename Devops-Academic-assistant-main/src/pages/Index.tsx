import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { TodayStatusCard } from "@/components/dashboard/TodayStatusCard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { MarksCard } from "@/components/dashboard/MarksCard";
import { InsightsCard } from "@/components/dashboard/InsightsCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StudentRegistrationForm } from "@/components/dashboard/StudentForm";
import { AttendanceTracker } from "@/components/dashboard/AttendanceTracker";
import { AssignmentTracker } from "@/components/dashboard/AssignmentTracker";

import {
  initialAlerts,
  initialAssignments,
  initialAttendance,
  initialMarks,
  type Alert,
  type Assignment,
  type AttendanceData,
} from "@/data/dashboardData";

import { generateInsights, predictAttendance } from "@/lib/dashboardLogic";
import {
  addAssignment,
  addAttendance,
  getAssignments,
  getAttendance,
  getStudents,
  getStudentFull,
} from "@/lib/api";

const Index = () => {
  const [attendance, setAttendance] = useState<AttendanceData>(initialAttendance);
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const [marks] = useState(initialMarks);
  const [selectedEnrollment, setSelectedEnrollment] = useState("");

  const queryClient = useQueryClient();

  const studentsQuery = useQuery(["students"], getStudents);

  const studentFullQuery = useQuery(
    ["studentFull", selectedEnrollment],
    () => getStudentFull(selectedEnrollment),
    { enabled: !!selectedEnrollment }
  );

  const attendanceQuery = useQuery(
    ["attendance", selectedEnrollment],
    () => getAttendance(selectedEnrollment),
    { enabled: !!selectedEnrollment }
  );

  const assignmentQuery = useQuery(
    ["assignments", selectedEnrollment],
    () => getAssignments(selectedEnrollment),
    { enabled: !!selectedEnrollment }
  );

  const attendanceMutation = useMutation(
    (data: { date: string; status: "present" | "absent" }) =>
      addAttendance({ enrollment_number: selectedEnrollment, ...data }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["attendance", selectedEnrollment]);
        queryClient.invalidateQueries(["studentFull", selectedEnrollment]);
      },
    }
  );

  const assignmentMutation = useMutation(
    (data: { assignment_title: string; submission_status: "submitted" | "not submitted"; marks: number }) =>
      addAssignment({ enrollment_number: selectedEnrollment, ...data }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["assignments", selectedEnrollment]);
        queryClient.invalidateQueries(["studentFull", selectedEnrollment]);
      },
    }
  );

  useEffect(() => {
    if (!selectedEnrollment && studentsQuery.data?.length) {
      setSelectedEnrollment(studentsQuery.data[0].enrollment_number);
    }
  }, [studentsQuery.data, selectedEnrollment]);

  const student = studentFullQuery.data?.student ?? null;
  const studentAttendance = attendanceQuery.data ?? [];
  const studentAssignments = assignmentQuery.data ?? [];

  const prediction = useMemo(() => predictAttendance(attendance), [attendance]);

  const insights = useMemo(
    () => generateInsights(prediction, marks, assignments),
    [prediction, marks, assignments]
  );

  const dismissAlert = (id: string) => setAlerts((prev) => prev.filter((a) => a.id !== id));

  const pendingCount = assignments.filter((a) => a.status === "pending").length;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        
        {/* Header */}
        <DashboardHeader />

        <main className="space-y-6 md:space-y-8">

          {/* Top Summary */}
          <TodayStatusCard
            classesToday={5}
            pendingAssignments={pendingCount}
            alertsCount={alerts.length}
            streak={4} // ✅ FIXED (realistic)
          />

          {/* Alerts */}
          <section aria-label="Smart alerts">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-foreground">
                Smart Alerts
              </h2>

              {alerts.length > 0 && (
                <button
                  onClick={() => setAlerts([])}
                  className="text-xs font-semibold text-primary hover:text-primary-glow transition-smooth"
                >
                  Dismiss all
                </button>
              )}
            </div>

            <AlertsPanel alerts={alerts} onDismiss={dismissAlert} />
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <StudentRegistrationForm
                onCreated={(student) => {
                  queryClient.invalidateQueries(["students"]);
                  setSelectedEnrollment(student.enrollment_number);
                }}
              />

              <Card>
                <CardHeader>
                  <CardTitle>Student Profile</CardTitle>
                  <CardDescription>View the selected student’s enrollment details and record counts.</CardDescription>
                </CardHeader>
                <CardContent>
                  {studentsQuery.isLoading ? (
                    <p className="text-sm text-muted-foreground">Loading student list…</p>
                  ) : studentsQuery.error ? (
                    <p className="text-sm text-destructive">Unable to load students.</p>
                  ) : (
                    <div className="space-y-4">
                      <label className="block text-sm font-medium text-foreground">Select student</label>
                      <select
                        className="w-full rounded border px-3 py-2 text-sm"
                        value={selectedEnrollment}
                        onChange={(event) => setSelectedEnrollment(event.target.value)}
                      >
                        <option value="">Select a student</option>
                        {studentsQuery.data?.map((student) => (
                          <option key={student.id} value={student.enrollment_number}>
                            {student.name} · {student.enrollment_number}
                          </option>
                        ))}
                      </select>

                      {student ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Name</p>
                            <p>{student.name}</p>
                          </div>
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Enrollment</p>
                            <p>{student.enrollment_number}</p>
                          </div>
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Branch</p>
                            <p>{student.branch}</p>
                          </div>
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Year</p>
                            <p>{student.year}</p>
                          </div>
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Attendance records</p>
                            <p>{studentAttendance.length}</p>
                          </div>
                          <div className="rounded-lg border bg-muted p-4">
                            <p className="text-sm font-semibold">Assignments</p>
                            <p>{studentAssignments.length}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">Register a student and select them to begin tracking attendance and assignments.</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <AttendanceTracker
                student={student}
                attendance={studentAttendance}
                onAddAttendance={({ date, status }) => attendanceMutation.mutateAsync({ date, status })}
              />
            </div>

            <div className="lg:col-span-1 space-y-6">
              <AssignmentTracker
                student={student}
                assignments={studentAssignments}
                onAddAssignment={({ assignment_title, submission_status, marks }) =>
                  assignmentMutation.mutateAsync({ assignment_title, submission_status, marks })
                }
              />
            </div>
          </section>

          {/* Bottom Section */}
          <section className="grid gap-6 lg:grid-cols-2">
            <MarksCard marks={marks} />
            <InsightsCard insights={insights} />
          </section>

          {/* Footer */}
          <footer className="pt-4 pb-2 text-center text-xs text-muted-foreground">
            StudyOps · Your smart academic assistant
          </footer>

        </main>
      </div>
    </div>
  );
};

export default Index;