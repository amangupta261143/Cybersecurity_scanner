import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, Clock, Copy, Eye, EyeOff, Lightbulb, Link2, Mail, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { analyzePassword, generatePassword, maskPassword, RULES, type Strength } from "@/services/passwordService";
import { Button } from "@/components/ui/button";
import { analyzeRemote } from "@/lib/api";
import { addHistory } from "@/lib/history";

type Search = { pw?: string };

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): Search => (typeof s["pw"] === "string" ? { pw: s["pw"] } : {}),
  head: () => ({
    meta: [
      { title: "Password Analyzer — CyberShield Analyst" },
      { name: "description", content: "Check password strength instantly: rule checklist, entropy score, crack-time estimate and actionable tips." },
      { property: "og:title", content: "CyberShield Analyst Password Analyzer" },
      { property: "og:description", content: "Real-time password strength analysis with crack-time estimates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

export const strengthStyle: Record<Strength, { bar: string; text: string }> = {
  "Very Weak": { bar: "bg-s-very-weak", text: "text-s-very-weak" },
  Weak: { bar: "bg-s-weak", text: "text-s-weak" },
  Moderate: { bar: "bg-s-moderate", text: "text-s-moderate" },
  Strong: { bar: "bg-s-strong", text: "text-s-strong" },
};

function Home() {
  const { pw: initial } = Route.useSearch();
  const [pw, setPw] = useState(initial ?? "");
  const [show, setShow] = useState(false);
  const [source, setSource] = useState<"api" | "local" | null>(null);
  const result = useMemo(() => analyzePassword(pw), [pw]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (initial) setPw(initial);
  }, [initial]);

  // Debounced server verification + history logging
  useEffect(() => {
    clearTimeout(timer.current);
    let cancelled = false;
    if (!pw) return setSource(null);
    timer.current = setTimeout(async () => {
      const { result: r, source } = await analyzeRemote(pw);
      if (cancelled) return;
      setSource(source);
      addHistory({ password: pw, masked: maskPassword(pw), result: r });
    }, 900);
    return () => { cancelled = true; clearTimeout(timer.current); };
  }, [pw]);

  const copy = async () => {
    if (!pw) return;
    try { await navigator.clipboard.writeText(pw); toast.success("Copied to clipboard"); }
    catch { toast.error("Clipboard unavailable. Select and copy the password manually."); }
  };
  const gen = () => {
    setPw(generatePassword());
    setShow(true);
    toast.success("Strong password generated");
  };

  const s = strengthStyle[result.strength];
  const passed = new Set(result.passedRules);

  return (
    <div className="space-y-10">
      <section className="mx-auto max-w-2xl text-center">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-primary">Real-time security audit</p>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">CyberShield Analyst</h1>
        <p className="mt-4 text-muted-foreground">Advanced Password Analyzer · 9–11 characters</p>
        <p className="mt-2 text-xs text-muted-foreground">Local checks by default. Audit history never retains the full password.</p>
      </section>

      <section className="glass mx-auto max-w-3xl rounded-2xl p-5 sm:p-8">
        <label htmlFor="pw" className="mb-2 block text-sm font-medium">Password</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <input
              id="pw"
              type={show ? "text" : "password"}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="Enter a password…"
              className="h-12 w-full rounded-lg border border-input bg-background/60 px-4 pr-12 font-mono text-lg tracking-wide outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/40"
            />
            <Button variant="ghost" size="icon" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} title={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={copy} disabled={!pw} aria-label="Copy to Clipboard" className="h-12 flex-1 sm:flex-none">
              <Copy className="h-4 w-4" /> Copy
            </Button>
            <Button onClick={gen} aria-label="Generate Strong Password" title="Generate Strong Password" className="h-12 flex-1 sm:flex-none">
              <Sparkles className="h-4 w-4" /> Generate
            </Button>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className={`font-display text-lg font-bold ${pw ? s.text : "text-muted-foreground"}`}>{pw ? result.strength : "Awaiting input"}</span>
            <span className="font-mono text-muted-foreground">
              {result.length} chars · entropy {result.score}%
              {source && <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-xs">{source === "api" ? "server verified" : "offline mode"}</span>}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={result.score} aria-valuemin={0} aria-valuemax={100} aria-label="Password strength">
            <div className={`h-full rounded-full transition-all duration-500 ease-out ${s.bar}`} style={{ width: `${result.score}%` }} />
          </div>
        </div>
        {result.leakedPattern && <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="h-5 w-5 shrink-0" />Leaked credential simulation: this common pattern resembles widely leaked passwords. No breach database was queried.</p>}
      </section>

      <section className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2" aria-label="Security scanners">
        <Button asChild variant="outline" className="h-auto justify-between whitespace-normal p-5"><Link to="/link-checker"><span className="flex items-center gap-3"><Link2 className="text-primary" /><span className="text-left"><span className="block font-display text-lg font-bold">Link Checker</span><span className="text-xs text-muted-foreground">Domains, redirects & phishing risks</span></span></span><ArrowUpRight /></Link></Button>
        <Button asChild variant="outline" className="h-auto justify-between whitespace-normal p-5"><Link to="/email-checker"><span className="flex items-center gap-3"><Mail className="text-primary" /><span className="text-left"><span className="block font-display text-lg font-bold">Email Checker</span><span className="text-xs text-muted-foreground">Senders, messages & attachments</span></span></span><ArrowUpRight /></Link></Button>
      </section>

      <section className="mx-auto grid max-w-3xl gap-6 md:grid-cols-5">
        <div className="glass rounded-2xl p-6 md:col-span-3">
          <h2 className="mb-4 font-display text-lg font-bold">Rule checklist</h2>
          <ul className="space-y-3" aria-live="polite">
            {RULES.map((r) => {
              const ok = pw.length > 0 && passed.has(r.id);
              const bad = pw.length > 0 && !ok;
              return (
                <li key={r.id} className="flex items-center gap-3 text-sm">
                  <span key={String(ok)} className={`animate-pop flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${ok ? "bg-s-strong/20 text-s-strong" : bad ? "bg-destructive/15 text-destructive" : "bg-secondary text-muted-foreground"}`}>
                    {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  </span>
                  <span className={ok ? "" : bad ? "text-foreground" : "text-muted-foreground"}>
                    {r.label}
                    {r.id === "symbols" && <code className="ml-1 font-mono text-xs text-muted-foreground">!@#$%…</code>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="glass flex flex-col justify-center rounded-2xl p-6 md:col-span-2">
          <Clock className="mb-3 h-6 w-6 text-primary" />
          <p className="text-sm text-muted-foreground">Estimated time to crack</p>
          <p className={`mt-1 font-display text-3xl font-bold ${pw ? s.text : ""}`}>{result.crackTime}</p>
          <p className="mt-3 text-xs text-muted-foreground">Offline brute-force at 10 billion guesses/sec. Common words and patterns drastically reduce this.</p>
        </div>
      </section>

      {pw && (
        <section className="glass mx-auto max-w-3xl rounded-2xl p-6">
          {result.errors.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h2 className="mb-3 flex items-center gap-2 font-display font-bold text-destructive"><AlertTriangle className="h-5 w-5" /> Errors</h2>
                <ul className="space-y-2 text-sm">{result.errors.map((e) => <li key={e} className="rounded-md bg-destructive/10 px-3 py-2">{e}</li>)}</ul>
              </div>
              <div>
                <h2 className="mb-3 flex items-center gap-2 font-display font-bold text-primary"><Lightbulb className="h-5 w-5" /> How to fix</h2>
                <ul className="space-y-2 text-sm">{result.suggestions.map((t) => <li key={t} className="rounded-md bg-accent/50 px-3 py-2">{t}</li>)}</ul>
              </div>
            </div>
          ) : (
            <p className="flex items-center gap-2 font-medium text-s-strong"><Check className="h-5 w-5" /> Password meets all strict criteria.</p>
          )}
        </section>
      )}
    </div>
  );
}
