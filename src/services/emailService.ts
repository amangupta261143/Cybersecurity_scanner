import { lookalikeDomain, optionalScan, type ScanResult } from "./scanService";
export interface EmailInput { mode: "sender" | "body"; sender: string; body: string; attachments: string }
export function analyzeEmail(input: EmailInput): ScanResult {
  const findings: ScanResult["findings"] = [];
  let severe = false;
  const flag = (title: string, snippet: string, high = false) => { findings.push({ title, snippet }); severe ||= high; };
  if (input.mode === "sender") {
    const sender = input.sender.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender)) throw new Error("Enter a valid sender email address.");
    const [local = "", domain = ""] = sender.toLowerCase().split("@");
    if (lookalikeDomain(domain) || domain.includes("xn--") || /[^\x00-\x7f]/.test(domain)) flag("Possible sender domain spoofing", domain, true);
    if (["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "aol.com"].includes(domain) && /paypal|netflix|bank|microsoft|amazon|apple|google/i.test(local)) flag("Corporate identity using free webmail", sender, true);
  } else {
    if (!input.body.trim() && !input.attachments.trim()) throw new Error("Paste email text or enter an attachment filename.");
    const phrases = [/account suspended(?: within 24 hours)?/ig, /immediate verification required/ig, /wire transfer/ig, /tax refund/ig, /urgent/ig, /verify (?:your )?account/ig, /within 24 hours/ig];
    for (const phrase of phrases) for (const match of input.body.matchAll(phrase)) flag("Phishing language", match[0]);
    const combined = `${input.body}\n${input.attachments}`;
    for (const match of combined.matchAll(/[^\s,;]*\.(?:exe|iso|vbs|js|scr|bat|apk)\b/ig)) flag("High-risk attachment", match[0], true);
    if (/\.zip\b/i.test(combined) && /password[- ]?(?:protected|protection)|password\s*[:=]|(?:zip|archive).{0,40}password/is.test(combined)) flag("Password-protected ZIP archive", combined.match(/[^\s,;]*\.zip\b/i)?.[0] ?? ".zip", true);
    else if (/\.zip\b/i.test(combined)) flag("Archive attachment needs inspection", combined.match(/[^\s,;]*\.zip\b/i)?.[0] ?? ".zip");
    if (/https?:\/\/\S+/i.test(input.body)) {
      for (const match of input.body.matchAll(/https?:\/\/[^\s<>]+/ig)) {
        try { const host = new URL(match[0]).hostname; if (lookalikeDomain(host) || host.includes("xn--") || /login-verify|bank-update|free-gift/i.test(match[0])) flag("Suspicious link in message", match[0], true); } catch { flag("Malformed message link", match[0]); }
      }
    }
  }
  const phishing = severe || findings.length >= 2;
  return { level: phishing ? "Malicious" : findings.length ? "Warning" : "Safe", verdict: phishing ? "Likely Phishing" : findings.length ? "Potential Spam" : "Legitimate / Clean", score: phishing ? Math.min(100, 70 + findings.length * 5) : findings.length ? 35 : 0, findings, checks: [], advice: findings.length ? ["Do not open attachments or reply with sensitive information.", "Verify via the official website directly.", "Mark as spam if the sender cannot be verified."] : ["No common phishing indicators found; authenticity is not confirmed.", "Sender-address checks cannot verify email headers, SPF, DKIM, or attachments themselves."] };
}
export const scanEmail = (input: EmailInput) => optionalScan(import.meta.env["VITE_EMAIL_API_URL"], input, () => analyzeEmail(input));