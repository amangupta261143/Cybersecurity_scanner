import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Link2, ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScanResultPanel } from "@/components/ScanResultPanel";
import { analyzeLink, cleanUrl, scanLink } from "@/services/linkService";
import type { ScanResponse } from "@/services/scanService";
import { addScanHistory } from "@/lib/history";

export const Route = createFileRoute("/link-checker")({
  head: () => ({ meta: [
    { title: "Link Checker — CyberShield Analyst" },
    { name: "description", content: "Inspect URLs for spoofed domains, redirect risks, suspicious downloads and phishing indicators." },
    { property: "og:title", content: "CyberShield Analyst Link Checker" },
    { property: "og:description", content: "Local URL security assessments with detailed warning signals." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: LinkChecker,
});
function LinkChecker() {
  const [url, setUrl] = useState("");
  const [scan, setScan] = useState<ScanResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setScan(null); setBusy(true);
    try {
      const cleaned = cleanUrl(url); setUrl(cleaned); analyzeLink(cleaned);
      const response = await scanLink(cleaned); setScan(response);
      addScanHistory("link", new URL(cleaned).hostname, response.result);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to scan this link."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-3xl space-y-8">
    <header><Link2 className="mb-3 h-8 w-8 text-primary" /><h1 className="font-display text-3xl font-bold">Link Checker</h1><p className="mt-2 text-sm text-muted-foreground">Inspect a destination without opening it.</p></header>
    <form onSubmit={submit} className="space-y-4"><label htmlFor="scan-url" className="block text-sm font-medium">URL</label><textarea id="scan-url" value={url} disabled={busy} onChange={e => { setUrl(cleanUrl(e.target.value)); setScan(null); setError(""); }} placeholder="https://example.com" rows={3} className="w-full resize-y rounded-lg border border-input bg-background/60 p-4 font-mono text-sm outline-none focus:ring-2 focus:ring-ring" />
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">No destination is visited by the local scanner.</p><Button type="submit" disabled={busy || !url.trim()}><ScanLine />{busy ? "Scanning…" : "Scan Link"}</Button></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
    {scan && <ScanResultPanel scan={scan} />}
  </div>;
}