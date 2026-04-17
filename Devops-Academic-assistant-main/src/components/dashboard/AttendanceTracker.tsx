import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import type { AttendanceRecord, Student } from "@/lib/api";

interface Props {
  student: Student | null;
  attendance: AttendanceRecord[];
  onAddAttendance: (data: { date: string; status: "present" | "absent" }) => Promise<void>;
}

export const AttendanceTracker = ({ student, attendance, onAddAttendance }: Props) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<"present" | "absent">("present");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!student) {
      setError("Select a student before adding attendance.");
      return;
    }

    try {
      setLoading(true);
      await onAddAttendance({ date, status });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add attendance.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance Tracker</CardTitle>
        <CardDescription>Log attendance and review the latest record history.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span>Date</span>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="w-full rounded border px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span>Status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as "present" | "absent")}
                className="w-full rounded border px-3 py-2 text-sm"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
              </select>
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <CardFooter className="justify-end">
            <Button type="submit" disabled={!student || loading}>
              {loading ? "Saving..." : "Add Attendance"}
            </Button>
          </CardFooter>
        </form>
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-foreground">Recent Attendance</h3>
          <div className="mt-3 space-y-2">
            {attendance.length === 0 ? (
              <p className="text-sm text-muted-foreground">No attendance records yet.</p>
            ) : (
              attendance.slice(0, 5).map((record) => (
                <div key={record.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <span>{new Date(record.date).toLocaleDateString()}</span>
                  <span className={record.status === "present" ? "text-emerald-600" : "text-destructive"}>
                    {record.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
