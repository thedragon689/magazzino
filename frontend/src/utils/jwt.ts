import type { AuthUser } from "../types/api";

/** Decodifica payload JWT (base64url). */
export function parseJwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) throw new Error("Token non valido");
  const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  return JSON.parse(atob(padded)) as Record<string, unknown>;
}

export function userFromToken(token: string): AuthUser | null {
  try {
    const payload = parseJwtPayload(token);
    const exp = typeof payload.exp === "number" ? payload.exp : null;
    if (exp !== null && exp * 1000 <= Date.now()) return null;
    const companyId = typeof payload.companyId === "string" ? payload.companyId : "";
    if (!companyId) return null;
    return {
      id: typeof payload.sub === "string" ? payload.sub : "",
      email: typeof payload.email === "string" ? payload.email : "",
      role: typeof payload.role === "string" ? payload.role : "VIEWER",
      companyId,
    };
  } catch {
    return null;
  }
}
