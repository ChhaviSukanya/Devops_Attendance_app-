const ADMIN_API_BASE = "http://localhost:4000/api";

interface AdminLoginArgs {
  id: string;
  password: string;
}

interface AdminLoginResponse {
  token: string;
}

async function adminFetch<T>(path: string, token: string | null, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.headers,
  } as Record<string, string>;

  const response = await fetch(`${ADMIN_API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const message = payload?.error || response.statusText;
    throw new Error(message);
  }

  return response.json();
}

export async function adminLogin({ id, password }: AdminLoginArgs): Promise<AdminLoginResponse> {
  return adminFetch<AdminLoginResponse>("/admin/login", null, {
    method: "POST",
    body: JSON.stringify({ id, password }),
  });
}

export async function getAdminStudents(token: string): Promise<Array<Record<string, unknown>>> {
  return adminFetch("/admin/students", token);
}

export async function getAdminAttendance(token: string): Promise<Array<Record<string, unknown>>> {
  return adminFetch("/admin/attendance", token);
}

export async function getAdminAssignments(token: string): Promise<Array<Record<string, unknown>>> {
  return adminFetch("/admin/assignments", token);
}

export async function getAttendanceStatus(token: string): Promise<{ enabled: boolean }> {
  return adminFetch<{ enabled: boolean }>("/admin/attendance-status", token);
}

export async function setAttendanceStatus(token: string, enabled: boolean): Promise<{ enabled: boolean }> {
  return adminFetch<{ enabled: boolean }>("/admin/attendance-status", token, {
    method: "PUT",
    body: JSON.stringify({ enabled }),
  });
}
