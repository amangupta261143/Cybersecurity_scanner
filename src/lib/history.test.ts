import { beforeEach, expect, it } from "vitest";
import { addHistory, addScanHistory, clearHistory, readHistory } from "./history";
import { analyzePassword } from "./password";
import { analyzeLink } from "@/services/linkService";
beforeEach(() => localStorage.clear());
it("combines password and link audits without storing plaintext passwords", () => {
  const password = "Xk7#mQ2!p";
  addHistory({ password, masked: "X***p", result: analyzePassword(password) });
  addScanHistory("link", "example.com", analyzeLink("https://example.com"));
  expect(readHistory().map(h => h.type)).toContain("password");
  expect(readHistory().map(h => h.type)).toContain("link");
  expect(localStorage.getItem("cybershield-audit")).not.toContain(password);
});
it("clears all audit types", () => {
  addScanHistory("link", "example.com", analyzeLink("https://example.com"));
  addScanHistory("email", "email", { ...analyzeLink("https://example.com"), verdict: "Legitimate / Clean" });
  clearHistory(); expect(readHistory()).toEqual([]);
});
it("migrates and purges legacy passwords", () => {
  localStorage.setItem("spa-history", JSON.stringify([{ id: "old", timestamp: 1, password: "Xk7#mQ2!", masked: "X***!" }]));
  expect(readHistory()[0]?.verdict).not.toBe("Strong");
  expect(localStorage.getItem("spa-history")).toBeNull();
  expect(localStorage.getItem("cybershield-audit")).not.toContain("Xk7#mQ2!");
});