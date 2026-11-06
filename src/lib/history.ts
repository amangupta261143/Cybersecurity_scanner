import { useEffect, useState, useCallback } from "react";
import type { AnalysisResult } from "./password";

export interface HistoryEntry {
  id: string;
  timestamp: number;
  masked: string;
  password: string;
  result: AnalysisResult;
}

const KEY = "spa-history";
const EVT = "spa-history-change";

export function readHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

function write(list: HistoryEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
  window.dispatchEvent(new Event(EVT));
}

export function addHistory(e: Omit<HistoryEntry, "id" | "timestamp">) {
  const list = readHistory();
  if (list[0]?.password === e.password) return;
  write([{ ...e, id: crypto.randomUUID(), timestamp: Date.now() }, ...list]);
}
export function removeHistory(id: string) {
  write(readHistory().filter((h) => h.id !== id));
}
export function clearHistory() {
  write([]);
}

export function useHistory() {
  const [list, setList] = useState<HistoryEntry[]>([]);
  const refresh = useCallback(() => setList(readHistory()), []);
  useEffect(() => {
    refresh();
    window.addEventListener(EVT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);
  return list;
}
