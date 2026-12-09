import type { AuthUser } from "@/actions/auth";

export function readCurrentUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.localStorage.getItem("immogest-user") || "null") as AuthUser | null;
  } catch {
    return null;
  }
}
