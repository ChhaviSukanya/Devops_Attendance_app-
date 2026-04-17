import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import type { AssignmentRecord, Student } from "@/lib/api";

interface Props {
  student: Student | null;
  assignments: AssignmentRecord[];
  onAddAssignment: (data: {
    assignment_title: string;
    submission_status: "submitted" | "not submitted";
    marks: number;
  }) => Promise<void>;
}

export const AssignmentTracker = ({ student, assignments, onAddAssignment }: Props) => {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<"submitted" | "not submitted">("not submitted");
  const [marks, setMarks] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!student) {
      setError("Select a student before adding assignments.");
      return;
    }

    if (!title) {
      setError("Please provide an assignment title.");
      return;
    }

    try {
      setLoading(true);
      await onAddAssignment({ assignment_title: title.trim(), submission_status: status, marks });
      setTitle("");
      setStatus("not submitted");
      setMarks(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add assignment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assignment Tracker</CardTitle>
        <CardDescription>Submit new assignment records and inspect the latest progress.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-3">
            <label className="space-y-2 text-sm">
              <span>Assignment Title</span>
              <input
                className="w-full rounded border px-3 py-2 text-sm"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Cloud Infrastructure Report"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-2 text-sm">
                <span>Status</span>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as "submitted" | "not submitted")}
                  className="w-full rounded border px-3 py-2 text-sm"
                >
                  <option value="not submitted">Not Submitted</option>
                  <option value="submitted">Submitted</option>
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span>Marks</span>
                <input
                  type="number"
                  min={0}
                  className="w-full rounded border px-3 py-2 text-sm"
                  value={marks}
                  onChange={(event) => setMarks(Number(event.target.value))}
                />
              </label>
            </div>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <CardFooter className="justify-end">
            <Button type="submit" disabled={!student || loading}>
              {loading ? "Saving..." : "Add Assignment"}
            </Button>
          </CardFooter>
        </form>
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-foreground">Recent Assignments</h3>
          <div className="mt-3 space-y-2">
            {assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No assignment records yet.</p>
            ) : (
              assignments.slice(0, 5).map((assignment) => (
                <div key={assignment.id} className="rounded-lg border px-3 py-2 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-medium">{assignment.assignment_title}</span>
                    <span className={assignment.submission_status === "submitted" ? "text-emerald-600" : "text-amber-600"}>
                      {assignment.submission_status}
                    </span>
                  </div>
                  <p className="text-muted-foreground">Marks: {assignment.marks}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
