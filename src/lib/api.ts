import { analyzePassword, type AnalysisResult } from "@/services/passwordService";

const API_URL = import.meta.env['VITE_API_URL'] as string | undefined;

/** Calls the backend analyzer; falls back to local analysis if offline. */
export async function analyzeRemote(password: string): Promise<{ result: AnalysisResult; source: "api" | "local" }> {
  if (!API_URL) return { result: analyzePassword(password), source: "local" };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return { result: (await res.json()) as AnalysisResult, source: "api" };
  } catch {
    return { result: analyzePassword(password), source: "local" };
  } finally { clearTimeout(t); }
}
