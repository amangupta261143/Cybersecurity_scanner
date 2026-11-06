import { useEffect, useState, useCallback } from "react";
import type { AnalysisResult } from "./password";
import { analyzePassword, maskPassword } from "./password";
import type { ScanResult, ThreatLevel } from "@/services/scanService";

export type AuditType = "password" | "link" | "email";
export interface HistoryEntry {
  id: string;
  timestamp: number;
  type: AuditType;
  masked: string;
  result: AnalysisResult | ScanResult;
  level: ThreatLevel;
  verdict: string;
  safetyScore: number;
}
const KEY = "cybershield-audit";
const LEGACY = "spa-history";
const EVT = "spa-history-change";

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    const list = Array.isArray(stored) ? stored.filter((h): h is HistoryEntry => !!h && typeof h === "object" && ["password", "link", "email"].includes(h.type) && typeof h.id === "string" && typeof h.timestamp === "number" && typeof h.masked === "string" && typeof h.safetyScore === "number" && !!h.result && typeof h.verdict === "string" && ["Safe", "Warning", "Malicious"].includes(h.level)) : [];
    const old: unknown = JSON.parse(localStorage.getItem(LEGACY) || "[]");
    if (Array.isArray(old) && old.length) {
      for (const entry of old) {
        if (typeof entry?.password !== "string" || typeof entry?.id !== "string" || list.some(h => h.id === entry.id)) continue;
        const result = analyzePassword(entry.password);
        list.push({ id: entry.id, timestamp: typeof entry.timestamp === "number" ? entry.timestamp : Date.now(), type: "password", masked: maskPassword(entry.password), result, verdict: result.strength, level: passwordLevel(result), safetyScore: result.score });
      }
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
    }
    localStorage.removeItem(LEGACY);
    return list.sort((a, b) => b.timestamp - a.timestamp).slice(0, 200);
  } catch { return []; }
}
function passwordLevel(result: AnalysisResult): ThreatLevel { return result.strength === "Strong" ? "Safe" : result.strength === "Moderate" ? "Warning" : "Malicious"; }
function write(list: HistoryEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
  window.dispatchEvent(new Event(EVT));
}
export function addHistory(entry: { password: string; masked: string; result: AnalysisResult }) {
  const list = readHistory();
  const last = list[0];
  if (last?.type === "password" && last.masked === entry.masked && JSON.stringify(last.result) === JSON.stringify(entry.result)) return;
  write([{ id: crypto.randomUUID(), timestamp: Date.now(), type: "password", masked: entry.masked, result: entry.result, level: passwordLevel(entry.result), verdict: entry.result.strength, safetyScore: entry.result.score }, ...list]);
}
export function addScanHistory(type: "link" | "email", masked: string, result: ScanResult) {
  write([{ id: crypto.randomUUID(), timestamp: Date.now(), type, masked, result, level: result.level, verdict: result.verdict, safetyScore: 100 - result.score }, ...readHistory()]);
}
export function removeHistory(id: string) { write(readHistory().filter(h => h.id !== id)); }
export function clearHistory() { localStorage.removeItem(LEGACY); write([]); }
export function useHistory() {
  const [list, setList] = useState<HistoryEntry[]>([]);
  const refresh = useCallback(() => setList(readHistory()), []);
  useEffect(() => {
    refresh(); window.addEventListener(EVT, refresh); window.addEventListener("storage", refresh);
    return () => { window.removeEventListener(EVT, refresh); window.removeEventListener("storage", refresh); };
  }, [refresh]);
  return list;
}