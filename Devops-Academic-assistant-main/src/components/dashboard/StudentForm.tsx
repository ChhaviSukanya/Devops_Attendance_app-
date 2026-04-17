import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { createStudent, type Student } from "@/lib/api";

interface Props {
  onCreated: (student: Student) => void;
}

export const StudentRegistrationForm = ({ onCreated }: Props) => {
  const [name, setName] = useState("");
  const [enrollmentNumber, setEnrollmentNumber] = useState("");
  const [branch, setBranch] = useState("");
  const [year, setYear] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name || !enrollmentNumber || !branch || !year) {
      setError("Please fill in every field before submitting.");
      return;
    }

    try {
      setLoading(true);
      const student = await createStudent({
        name: name.trim(),
        enrollment_number: enrollmentNumber.trim(),
        branch: branch.trim(),
        year,
      });
      setName("");
      setEnrollmentNumber("");
      setBranch("");
      setYear(1);
      onCreated(student);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create student.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Registration</CardTitle>
        <CardDescription>Create and save a new student profile to the database.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span>Name</span>
              <input
                className="w-full rounded border px-3 py-2 text-sm"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Aisha Khan"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span>Enrollment Number</span>
              <input
                className="w-full rounded border px-3 py-2 text-sm"
                value={enrollmentNumber}
                onChange={(event) => setEnrollmentNumber(event.target.value)}
                placeholder="DEV2026-001"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span>Branch</span>
              <input
                className="w-full rounded border px-3 py-2 text-sm"
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
                placeholder="Computer Science"
              />
            </label>
            <label className="space-y-2 text-sm">
              <span>Year</span>
              <input
                className="w-full rounded border px-3 py-2 text-sm"
                type="number"
                min={1}
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
              />
            </label>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <CardFooter className="justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Register Student"}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
};
