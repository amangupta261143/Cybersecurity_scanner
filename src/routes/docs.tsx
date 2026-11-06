import { createFileRoute } from "@tanstack/react-router";
import { RULES } from "@/lib/password";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation — Smart Password Analyst" },
      { name: "description", content: "Validation rules, scoring method and the POST /api/analyze API contract." },
      { property: "og:title", content: "Smart Password Analyst Docs" },
      { property: "og:description", content: "Rules, scoring and API reference for the password analyzer." },
    ],
  }),
  component: Docs,
});

const req = `POST /api/analyze
Content-Type: application/json

{ "password": "samplePassword" }`;

const res = `{
  "length": 8,
  "isValidLength": true,
  "score": 85,
  "strength": "Strong",
  "crackTime": "4 months",
  "passedRules": ["uppercase", "lowercase", "numbers", "symbols", "length"],
  "errors": [],
  "suggestions": ["Password meets all strict criteria."]
}`;

function Docs() {
  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <h1 className="font-display text-3xl font-bold">Documentation</h1>
      <section className="glass rounded-2xl p-6">
        <h2 className="mb-3 font-display text-xl font-bold">Validation rules</h2>
        <ul className="space-y-2 text-sm">{RULES.map((r) => <li key={r.id}><code className="mr-2 font-mono text-primary">{r.id}</code>{r.label}</li>)}</ul>
      </section>
      <section className="glass rounded-2xl p-6 text-sm leading-relaxed">
        <h2 className="mb-3 font-display text-xl font-bold">Scoring</h2>
        <p>The score (0–100%) blends character-pool entropy (60%) with rules passed (40%). Common words cap it at 20, out-of-range length at 45, sequences at 60. Strength: <b>Strong</b> ≥ 80 with every rule passed, <b>Moderate</b> ≥ 55, <b>Weak</b> ≥ 30, otherwise <b>Very Weak</b>. Crack time assumes 10 billion guesses per second.</p>
      </section>
      <section className="glass rounded-2xl p-6">
        <h2 className="mb-3 font-display text-xl font-bold">API</h2>
        <p className="mb-3 text-sm text-muted-foreground">Base URL is set by <code className="font-mono">VITE_API_URL</code>, defaulting to <code className="font-mono">/api/analyze</code>. If the API is unreachable the app analyzes locally.</p>
        <pre className="mb-4 overflow-x-auto rounded-lg bg-background/70 p-4 font-mono text-xs">{req}</pre>
        <pre className="overflow-x-auto rounded-lg bg-background/70 p-4 font-mono text-xs">{res}</pre>
      </section>
    </article>
  );
}
