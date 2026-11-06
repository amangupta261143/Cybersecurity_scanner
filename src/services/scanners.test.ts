import { describe, expect, it, vi, afterEach } from "vitest";
import { analyzeLink, cleanUrl } from "./linkService";
import { analyzeEmail } from "./emailService";
import { optionalScan } from "./scanService";
describe("link heuristics", () => {
  it("cleans pasted whitespace", () => expect(cleanUrl(" https://example.com / \n")).toBe("https://example.com/"));
  it("accepts ordinary HTTPS", () => expect(analyzeLink("https://example.com").level).toBe("Safe"));
  it("flags Cyrillic homographs", () => expect(analyzeLink("https://pаypal.com").level).toBe("Malicious"));
  it("flags excessive subdomains", () => expect(analyzeLink("https://a.b.c.d.example.com").level).toBe("Warning"));
  it("flags IP links", () => expect(analyzeLink("http://192.168.1.1/login").findings.some(f => f.title === "IP-based destination")).toBe(true));
  it.each(["bit.ly", "tinyurl.com"])("flags shortened %s", host => expect(analyzeLink(`https://${host}/x`).verdict).toBe("Shortened / Redirect Risk"));
  it.each(["login-verify", "bank-update", "free-gift"])("flags %s", path => expect(analyzeLink(`https://example.com/${path}`).level).toBe("Malicious"));
  it("flags missing SSL", () => expect(analyzeLink("http://example.com").level).toBe("Malicious"));
  it("flags port 8080", () => expect(analyzeLink("https://example.com:8080").level).toBe("Malicious"));
  it.each(["exe", "scr", "bat", "apk"])("flags .%s", ext => expect(analyzeLink(`https://example.com/file.${ext}`).level).toBe("Malicious"));
});
const email = (body: string, attachments = "") => analyzeEmail({ mode: "body", sender: "", body, attachments });
describe("email heuristics", () => {
  it("flags numeric lookalikes", () => expect(analyzeEmail({ mode: "sender", sender: "support@paypa1-security.com", body: "", attachments: "" }).verdict).toBe("Likely Phishing"));
  it("flags corporate webmail", () => expect(analyzeEmail({ mode: "sender", sender: "netflix-support@gmail.com", body: "", attachments: "" }).verdict).toBe("Likely Phishing"));
  it.each(["Account suspended within 24 hours", "Immediate verification required", "Wire transfer", "Tax refund"])("flags %s", text => expect(email(text).findings.length).toBeGreaterThan(0));
  it.each(["exe", "iso", "vbs", "js", "scr"])("flags .%s attachments", ext => expect(email("Invoice", `invoice.${ext}`).verdict).toBe("Likely Phishing"));
  it("flags password protected zip", () => expect(email("password-protected", "invoice.zip").verdict).toBe("Likely Phishing"));
  it("gives clean heuristic verdict without indicators", () => expect(email("Meeting agenda for Monday", "agenda.pdf").verdict).toBe("Legitimate / Clean"));
});
afterEach(() => vi.unstubAllGlobals());
it("falls back on invalid configured API results", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ bogus: true }) }));
  const response = await optionalScan("/api/check-link", {}, () => analyzeLink("https://example.com"));
  expect(response.source).toBe("local"); expect(response.result.level).toBe("Safe");
});