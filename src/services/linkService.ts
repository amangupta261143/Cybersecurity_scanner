import { lookalikeDomain, optionalScan, type ScanResult } from "./scanService";

export const cleanUrl = (input: string) => input.replace(/\s/g, "");
export function analyzeLink(input: string): ScanResult {
  const cleaned = cleanUrl(input);
  let url: URL;
  try { url = new URL(cleaned); } catch { throw new Error("Enter a complete URL, including https://."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS links can be checked.");
  const host = url.hostname;
  const findings: ScanResult["findings"] = [];
  let malicious = false;
  const flag = (title: string, snippet: string, severe = false) => { findings.push({ title, snippet }); malicious ||= severe; };
  const https = url.protocol === "https:";
  const spoof = host.includes("xn--") || /[^\x00-\x7f]/.test(cleaned.split("/")[2] ?? "") || lookalikeDomain(host);
  const ip = /^(?:\d+\.){3}\d+$/.test(host) || host.startsWith("[");
  const complex = cleaned.length > 150 || host.split(".").length > 4;
  const short = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "rebrand.ly"].some(d => host === d || host.endsWith(`.${d}`));
  const redirect = [...url.searchParams.keys()].some(k => /^(url|redirect|redirect_uri|next|target|destination)$/i.test(k));
  if (!https) flag("Unencrypted connection", url.protocol, true);
  if (spoof) flag("Possible domain spoofing / punycode", host, true);
  if (ip) flag("IP-based destination", host);
  if (!host.includes(".") && !ip) flag("Unrecognized domain structure", host);
  if (complex) flag("Excessive URL complexity", host.split(".").length > 4 ? host : `${cleaned.length} characters`);
  if (short || redirect) flag("Shortened / Redirect Risk", short ? host : url.search);
  if (url.username || url.password || /%[0-9a-f]{2}/i.test(url.pathname)) flag("Obfuscated URL", url.username ? "Credentials before hostname" : url.pathname);
  if (url.port) flag("Non-standard port", url.port, true);
  const keyword = cleaned.match(/login-verify|bank-update|free-gift/i)?.[0];
  if (keyword) flag("Phishing keyword", keyword, true);
  const file = url.pathname.match(/\.(exe|scr|bat|apk)(?:$|\/)/i)?.[0];
  if (file) flag("Potentially dangerous download", file, true);
  const level = malicious ? "Malicious" : findings.length ? "Warning" : "Safe";
  return {
    level, verdict: malicious ? "Malware / Phishing Indicators" : short || redirect ? "Shortened / Redirect Risk" : findings.length ? "Suspicious / Modified / Punycode" : "Genuine / Safe",
    score: malicious ? Math.min(100, 70 + findings.length * 5) : Math.min(65, findings.length * 20), findings,
    checks: [
      { label: "Protocol check", passed: https, detail: url.protocol.replace(":", "").toUpperCase() },
      { label: "Domain legitimacy", passed: !spoof && !ip && host.includes("."), detail: host },
      { label: "Length & complexity", passed: !complex, detail: `${cleaned.length} characters` },
      { label: "Obfuscation check", passed: !short && !redirect && !spoof && !url.username && !url.password && !/%[0-9a-f]{2}/i.test(url.pathname), detail: short ? "Hidden destination" : redirect ? "Redirect parameter" : "Domain and path inspected" },
    ],
    advice: findings.length ? ["Do not click until you verify the destination.", "Visit the official website directly; never enter credentials through this link."] : ["No common risk indicators found. This is not a guarantee of safety.", "Confirm the domain before entering sensitive information."],
  };
}
export const scanLink = (url: string) => optionalScan(import.meta.env["VITE_LINK_API_URL"], { url: cleanUrl(url) }, () => analyzeLink(url));