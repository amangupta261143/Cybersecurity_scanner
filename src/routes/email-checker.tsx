import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScanResultPanel } from "@/components/ScanResultPanel";
import { analyzeEmail, scanEmail, type EmailInput } from "@/services/emailService";
import type { ScanResponse } from "@/services/scanService";
import { addScanHistory } from "@/lib/history";

export const Route = createFileRoute("/email-checker")({ head: () => ({ meta: [
  { title: "Email Checker — CyberShield Analyst" }, { name: "description", content: "Check sender addresses, email text and attachment filenames for phishing warning signs." },
  { property: "og:title", content: "CyberShield Analyst Email Checker" }, { property: "og:description", content: "Spot sender impersonation, urgent requests and risky attachment names." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: EmailChecker });
function EmailChecker() {
  const [input, setInput] = useState<EmailInput>({ mode: "sender", sender: "", body: "", attachments: "" });
  const [scan, setScan] = useState<ScanResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function update(patch: Partial<EmailInput>) { setInput(prev => ({ ...prev, ...patch })); setScan(null); setError(""); }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setScan(null); setBusy(true);
    try { analyzeEmail(input); const response = await scanEmail(input); setScan(response); addScanHistory("email", input.mode === "sender" ? input.sender.trim().replace(/^[^@]+/, "•••") : "Email body / attachment names", response.result); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to scan this email."); }
    finally { setBusy(false); }
  }
  const field = "w-full rounded-lg border border-input bg-background/60 p-3 text-sm outline-none focus:ring-2 focus:ring-ring";
  return <div className="mx-auto max-w-3xl space-y-8">
    <header><Mail className="mb-3 h-8 w-8 text-primary" /><h1 className="font-display text-3xl font-bold">Email Checker</h1><p className="mt-2 text-sm text-muted-foreground">Inspect suspicious senders, messages, and attachment names.</p></header>
    <div role="tablist" aria-label="Email scan mode" className="flex flex-wrap gap-2 border-b border-border pb-3">
      <Button role="tab" id="sender-tab" aria-selected={input.mode === "sender"} aria-controls="email-panel" variant={input.mode === "sender" ? "secondary" : "ghost"} disabled={busy} onClick={() => update({ mode: "sender" })}>Sender & Header Check</Button>
      <Button role="tab" id="body-tab" aria-selected={input.mode === "body"} aria-controls="email-panel" variant={input.mode === "body" ? "secondary" : "ghost"} disabled={busy} onClick={() => update({ mode: "body" })}>Body & Attachments</Button>
    </div>
    <form onSubmit={submit} id="email-panel" role="tabpanel" aria-labelledby={input.mode === "sender" ? "sender-tab" : "body-tab"} className="space-y-4">
      {input.mode === "sender" ? <div className="space-y-2"><label htmlFor="sender" className="block text-sm font-medium">Sender email address</label><input id="sender" type="email" value={input.sender} disabled={busy} onChange={e => update({ sender: e.target.value })} placeholder="support@example.com" className={field} /><p className="text-xs text-muted-foreground">Address-only assessment. SPF, DKIM and full email headers are not verified.</p></div> : <>
        <div className="space-y-2"><label htmlFor="email-body" className="block text-sm font-medium">Email text</label><textarea id="email-body" rows={7} value={input.body} disabled={busy} onChange={e => update({ body: e.target.value })} placeholder="Paste the suspicious message…" className={field} /></div>
        <div className="space-y-2"><label htmlFor="attachments" className="block text-sm font-medium">Attachment filenames</label><input id="attachments" value={input.attachments} disabled={busy} onChange={e => update({ attachments: e.target.value })} placeholder="invoice.pdf, document.zip" className={field} /><p className="text-xs text-muted-foreground">Filenames only; file contents are not inspected.</p></div>
      </>}
      <div className="flex justify-end"><Button type="submit" disabled={busy || (input.mode === "sender" ? !input.sender.trim() : !input.body.trim() && !input.attachments.trim())}><ScanLine />{busy ? "Scanning…" : "Scan Email"}</Button></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
    {scan && <ScanResultPanel scan={scan} />}
  </div>;
}