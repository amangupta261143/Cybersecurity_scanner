import { analyzePassword, type AnalysisResult } from "./password";

const API_URL = (import.meta.env['VITE_API_URL'] as string | undefined) || "/api/analyze";

/** Calls the backend analyzer; falls back to local analysis if offline. */
export async function analyzeRemote(password: string): Promise<{ result: AnalysisResult; source: "api" | "local" }> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (!res.ok) throw new Error(String(res.status));
    return { result: (await res.json()) as AnalysisResult, source: "api" };
  } catch {
    return { result: analyzePassword(password), source: "local" };
  }
}
