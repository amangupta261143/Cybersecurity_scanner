import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Activity, Download, Gauge, RotateCcw, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { clearHistory, removeHistory, useHistory } from "@/lib/history";
import { RULES, type Strength } from "@/lib/password";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Smart Password Analyst" },
      { name: "description", content: "Password health analytics: strength distribution, rule failure rates and your analysis history." },
      { property: "og:title", content: "Password Health Dashboard" },
      { property: "og:description", content: "Analytics on every password you've tested, stored privately on your device." },
    ],
  }),
  component: Dashboard,
});

const badge: Record<Strength, string> = {
  "Very Weak": "bg-s-very-weak/15 text-s-very-weak",
  Weak: "bg-s-weak/15 text-s-weak",
  Moderate: "bg-s-moderate/15 text-s-moderate",
  Strong: "bg-s-strong/15 text-s-strong",
};

function Dashboard() {
  const history = useHistory();
  const navigate = useNavigate();
  const total = history.length;
  const avg = total ? Math.round(history.reduce((a, h) => a + h.result.score, 0) / total) : 0;
  const secure = history.filter((h) => h.result.strength === "Strong").length;
  const securePct = total ? Math.round((secure / total) * 100) : 0;

  const failures = RULES.map((r) => ({
    name: r.error.replace("Missing ", "").replace("Contains a ", ""),
    full: r.error,
    rate: total ? Math.round((history.filter((h) => !h.result.passedRules.includes(r.id)).length / total) * 100) : 0,
  }));
  const top = [...failures].sort((a, b) => b.rate - a.rate)[0];

  const dist = [
    { name: "Weak", value: history.filter((h) => h.result.strength === "Weak" || h.result.strength === "Very Weak").length, color: "var(--chart-1)" },
    { name: "Medium", value: history.filter((h) => h.result.strength === "Moderate").length, color: "var(--chart-2)" },
    { name: "Strong", value: secure, color: "var(--chart-3)" },
  ];

  const exportJson = () => {
    const data = history.map(({ password: _p, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `password-history-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const metrics = [
    { icon: Activity, label: "Passwords checked", value: total },
    { icon: Gauge, label: "Average strength", value: `${avg}%` },
    { icon: ShieldAlert, label: "Top vulnerability", value: total && top && top.rate ? top.full : "—", small: true },
    { icon: ShieldCheck, label: "Secure vs insecure", value: `${securePct}% / ${total ? 100 - securePct : 0}%` },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Password health</h1>
        <p className="mt-1 text-muted-foreground">Everything here lives only in this browser.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="glass rounded-2xl p-5">
            <m.icon className="mb-3 h-5 w-5 text-primary" />
            <p className="text-sm text-muted-foreground">{m.label}</p>
            <p className={`mt-1 font-display font-bold ${m.small ? "text-lg" : "text-3xl"}`}>{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <h2 className="mb-4 font-display font-bold">Strength distribution</h2>
          {total ? (
            <div className="h-56">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={dist} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
                    {dist.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--foreground)" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty />}
          <div className="mt-2 flex justify-center gap-4 text-sm">
            {dist.map((d) => <span key={d.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</span>)}
          </div>
        </div>
        <div className="glass rounded-2xl p-6 lg:col-span-3">
          <h2 className="mb-4 font-display font-bold">Failure rate by rule</h2>
          {total ? (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={failures} layout="vertical" margin={{ left: 10 }}>
                  <XAxis type="number" domain={[0, 100]} unit="%" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis type="category" dataKey="name" width={150} stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip cursor={{ fill: "var(--secondary)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--foreground)" }} />
                  <Bar dataKey="rate" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty />}
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold">Recent analysis</h2>
          <div className="flex gap-2">
            <button onClick={exportJson} disabled={!total} className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-sm hover:bg-accent disabled:opacity-40"><Download className="h-4 w-4" /> Export JSON</button>
            <button onClick={() => confirm("Clear all history?") && clearHistory()} disabled={!total} className="inline-flex items-center gap-2 rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive hover:bg-destructive/25 disabled:opacity-40"><Trash2 className="h-4 w-4" /> Clear</button>
          </div>
        </div>
        {total ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-2 pr-4 font-medium">Time</th><th className="py-2 pr-4 font-medium">Length</th><th className="py-2 pr-4 font-medium">Password</th><th className="py-2 pr-4 font-medium">Strength</th><th className="py-2 pr-4 font-medium">Errors</th><th className="py-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 50).map((h) => (
                  <tr key={h.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">{new Date(h.timestamp).toLocaleString()}</td>
                    <td className="py-3 pr-4 font-mono">{h.result.length}</td>
                    <td className="py-3 pr-4 font-mono">{h.masked}</td>
                    <td className="py-3 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge[h.result.strength]}`}>{h.result.strength}</span></td>
                    <td className="py-3 pr-4 text-muted-foreground">{h.result.errors.length ? h.result.errors.join(", ") : "None"}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button aria-label="Re-test" onClick={() => navigate({ to: "/", search: { pw: h.password } })} className="rounded-md p-2 hover:bg-secondary"><RotateCcw className="h-4 w-4" /></button>
                      <button aria-label="Delete" onClick={() => removeHistory(h.id)} className="rounded-md p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty />}
      </div>
    </div>
  );
}

function Empty() {
  return <p className="py-10 text-center text-sm text-muted-foreground">No passwords analyzed yet. Try one on the Home page.</p>;
}
