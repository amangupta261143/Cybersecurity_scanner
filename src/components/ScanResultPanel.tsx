import { AlertTriangle, Check, ShieldCheck, X } from "lucide-react";
import type { ScanResponse, ThreatLevel } from "@/services/scanService";

export const threatStyle: Record<ThreatLevel, string> = {
  Safe: "bg-s-strong/15 text-s-strong",
  Warning: "bg-s-weak/15 text-s-weak",
  Malicious: "bg-destructive/15 text-destructive",
};

export function ScanResultPanel({ scan }: { scan: ScanResponse }) {
  const { result, source } = scan;
  return <section className="space-y-6 border-t border-border pt-6" aria-live="polite">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><span className={`inline-flex items-center gap-2 rounded-md px-3 py-1 text-sm font-semibold ${threatStyle[result.level]}`}>{result.level === "Safe" ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}{result.level}</span>
        <h2 className="mt-3 font-display text-2xl font-bold">{result.verdict}</h2>
        <p className="mt-1 text-xs text-muted-foreground">{source === "local" ? "Local heuristic assessment · not a live reputation check" : "Configured service assessment"}</p>
      </div>
      <div className="text-right"><p className="font-mono text-3xl font-semibold">{result.score}<span className="text-sm text-muted-foreground">/100</span></p><p className="text-xs text-muted-foreground">Risk score</p></div>
    </div>
    {!!result.checks.length && <div className="grid gap-4 sm:grid-cols-2">{result.checks.map(c => <div key={c.label} className="flex min-w-0 gap-3 border-l-2 border-border pl-3">{c.passed ? <Check className="h-5 w-5 shrink-0 text-s-strong" /> : <X className="h-5 w-5 shrink-0 text-destructive" />}<div className="min-w-0"><p className="text-sm font-medium">{c.label}</p><p className="break-all text-xs text-muted-foreground">{c.detail}</p></div></div>)}</div>}
    {!!result.findings.length && <div><h3 className="mb-3 font-display font-bold">Red flags</h3><ul className="space-y-3">{result.findings.map((f, i) => <li key={`${f.title}-${i}`} className="border-l-2 border-destructive pl-3 text-sm"><p className="font-medium">{f.title}</p><mark className="break-all bg-destructive/15 text-destructive">{f.snippet}</mark></li>)}</ul></div>}
    <div className="border-t border-border pt-4"><h3 className="mb-2 font-display font-bold">Safety advice</h3><ul className="list-inside list-disc space-y-2 text-sm text-muted-foreground">{result.advice.map(a => <li key={a}>{a}</li>)}</ul></div>
  </section>;
}