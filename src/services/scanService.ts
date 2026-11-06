export type ThreatLevel = "Safe" | "Warning" | "Malicious";
export interface Finding { title: string; snippet: string }
export interface ScanCheck { label: string; passed: boolean; detail: string }
export interface ScanResult {
  level: ThreatLevel;
  verdict: string;
  score: number;
  findings: Finding[];
  checks: ScanCheck[];
  advice: string[];
}
export type ScanResponse = { result: ScanResult; source: "api" | "local" };

function validResult(value: unknown): value is ScanResult {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<ScanResult>;
  return ["Safe", "Warning", "Malicious"].includes(r.level ?? "") && typeof r.verdict === "string" &&
    typeof r.score === "number" && Number.isFinite(r.score) && r.score >= 0 && r.score <= 100 &&
    Array.isArray(r.findings) && r.findings.every(f => typeof f?.title === "string" && typeof f?.snippet === "string") &&
    Array.isArray(r.checks) && r.checks.every(c => typeof c?.label === "string" && typeof c?.passed === "boolean" && typeof c?.detail === "string") &&
    Array.isArray(r.advice) && r.advice.every(a => typeof a === "string");
}

/** No request is made unless an endpoint has explicitly been configured. */
export async function optionalScan(endpoint: string | undefined, payload: unknown, fallback: () => ScanResult): Promise<ScanResponse> {
  if (!endpoint) return { result: fallback(), source: "local" };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: controller.signal });
    if (!response.ok) throw new Error("Scan unavailable");
    const result: unknown = await response.json();
    if (!validResult(result)) throw new Error("Invalid scan response");
    return { result, source: "api" };
  } catch { return { result: fallback(), source: "local" }; }
  finally { clearTimeout(timeout); }
}

export function lookalikeDomain(host: string): boolean {
  const brands = ["paypal", "netflix", "google", "microsoft", "apple", "amazon", "facebook", "chase"];
  const normalized = host.toLowerCase().replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s");
  return brands.some(brand => {
    if (host === `${brand}.com` || host.endsWith(`.${brand}.com`)) return false;
    if (normalized.includes(brand)) return true;
    const label = normalized.split(".")[0]?.split("-")[0] ?? "";
    if (Math.abs(label.length - brand.length) > 1) return false;
    // One edit or adjacent transposition away from a protected brand.
    if (label.length === brand.length) {
      const differences = [...brand].filter((c, i) => c !== label[i]).length;
      if (differences === 1) return true;
      return [...brand].some((_, i) => label === brand.slice(0, i) + (brand[i + 1] ?? "") + brand[i] + brand.slice(i + 2));
    }
    const longer = label.length > brand.length ? label : brand;
    const shorter = label.length > brand.length ? brand : label;
    return [...longer].some((_, i) => longer.slice(0, i) + longer.slice(i + 1) === shorter);
  });
}