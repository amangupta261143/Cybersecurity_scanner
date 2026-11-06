import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, Download, Gauge, MailWarning, ShieldAlert, Trash2 } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { clearHistory, removeHistory, useHistory, type AuditType } from "@/lib/history";
import { Button } from "@/components/ui/button";
import { threatStyle } from "@/components/ScanResultPanel";

export const Route = createFileRoute("/dashboard")({ head: () => ({ meta: [
  { title: "Security Dashboard — CyberShield Analyst" }, { name: "description", content: "Unified local audit history for passwords, links and emails with filters and JSON export." },
  { property: "og:title", content: "CyberShield Analyst Security Dashboard" }, { property: "og:description", content: "Review password strength, suspicious links and phishing email assessments." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: Dashboard });
function Dashboard() {
  const history = useHistory();
  const [filter, setFilter] = useState<AuditType | "all">("all");
  const total = history.length;
  const index = total ? Math.round(history.reduce((sum, h) => sum + h.safetyScore, 0) / total) : 0;
  const metrics = [
    { icon: Activity, label: "Passwords Checked", value: history.filter(h => h.type === "password").length },
    { icon: ShieldAlert, label: "Suspicious Links Blocked", value: history.filter(h => h.type === "link" && h.level !== "Safe").length, note: "Flagged for avoidance; no network blocking" },
    { icon: MailWarning, label: "Phishing Emails Flagged", value: history.filter(h => h.type === "email" && h.verdict === "Likely Phishing").length },
    { icon: Gauge, label: "Overall Safety Index", value: total ? `${index}%` : "—", note: "Average audit safety score" },
  ];
  const distribution = [
    { name: "Safe / Strong", value: history.filter(h => h.level === "Safe").length, color: "var(--s-strong)" },
    { name: "Warning", value: history.filter(h => h.level === "Warning").length, color: "var(--s-weak)" },
    { name: "High risk", value: history.filter(h => h.level === "Malicious").length, color: "var(--destructive)" },
  ];
  const filtered = history.filter(h => filter === "all" || h.type === filter);
  function exportLog() {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `cybershield-audit-${Date.now()}.json`; anchor.click(); URL.revokeObjectURL(url);
  }
  return <div className="space-y-8">
    <header><h1 className="font-display text-3xl font-bold">Security Dashboard</h1><p className="mt-2 text-sm text-muted-foreground">Device-only audit history · latest 200 assessments</p></header>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{metrics.map(m => <div key={m.label} className="glass rounded-lg p-5"><m.icon className="mb-3 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{m.label}</p><p className="mt-1 font-display text-3xl font-bold">{m.value}</p>{m.note && <p className="mt-2 text-xs text-muted-foreground">{m.note}</p>}</div>)}</div>
    <section className="grid items-center gap-6 border-y border-border py-6 md:grid-cols-2"><div><h2 className="font-display text-xl font-bold">Audit risk distribution</h2><ul className="mt-4 space-y-3">{distribution.map(d => <li key={d.name} className="flex items-center gap-2 text-sm"><span className="h-3 w-3 rounded-full" style={{ background: d.color }} />{d.name}<span className="ml-auto font-mono">{d.value}</span></li>)}</ul></div><div className="h-52 min-w-0">{total ? <ResponsiveContainer><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">{distribution.map(d => <Cell key={d.name} fill={d.color} />)}</Pie><Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", color: "var(--foreground)" }} /></PieChart></ResponsiveContainer> : <p className="py-20 text-center text-sm text-muted-foreground">No assessments yet</p>}</div></section>
    <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl font-bold">Audit log</h2><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!total} onClick={exportLog}><Download />Export Audit Log (JSON)</Button><Button variant="destructive" disabled={!total} onClick={() => { if (confirm("Clear all password, link and email audit data from this device?")) clearHistory(); }}><Trash2 />Clear All Data</Button></div></div>
      <div role="tablist" aria-label="Audit type" className="flex flex-wrap gap-2">{([['all', 'All'], ['password', 'Passwords'], ['link', 'Links'], ['email', 'Emails']] as const).map(([type, label]) => <Button key={type} role="tab" aria-selected={filter === type} aria-controls="audit-panel" variant={filter === type ? "secondary" : "ghost"} onClick={() => setFilter(type)}>{label}</Button>)}</div>
      <div id="audit-panel" role="tabpanel" className="overflow-x-auto">{filtered.length ? <table className="w-full min-w-[650px] text-left text-sm"><thead className="border-b border-border text-muted-foreground"><tr><th className="py-3 pr-4">Time</th><th className="pr-4">Type</th><th className="pr-4">Identifier</th><th className="pr-4">Verdict</th><th className="pr-4">Safety</th><th><span className="sr-only">Delete</span></th></tr></thead><tbody>{filtered.map(h => <tr key={h.id} className="border-b border-border/50"><td className="whitespace-nowrap py-3 pr-4 text-xs text-muted-foreground">{new Date(h.timestamp).toLocaleString()}</td><td className="pr-4 capitalize">{h.type}</td><td className="max-w-48 break-all pr-4 font-mono text-xs">{h.masked}</td><td className="pr-4"><span className={`inline-block rounded-md px-2 py-1 text-xs ${threatStyle[h.level]}`}>{h.verdict}</span></td><td className="pr-4 font-mono">{h.safetyScore}%</td><td><Button variant="ghost" size="icon" aria-label="Delete audit" title="Delete audit" onClick={() => removeHistory(h.id)}><Trash2 className="text-destructive" /></Button></td></tr>)}</tbody></table> : <p className="py-12 text-center text-sm text-muted-foreground">No {filter === "all" ? "security" : filter} audits yet.</p>}</div>
    </section>
  </div>;
}
