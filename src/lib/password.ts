export type RuleId = "length" | "uppercase" | "lowercase" | "numbers" | "symbols" | "common" | "sequence";
export type Strength = "Very Weak" | "Weak" | "Moderate" | "Strong";

export interface AnalysisResult {
  length: number;
  isValidLength: boolean;
  score: number;
  strength: Strength;
  crackTime: string;
  passedRules: RuleId[];
  errors: string[];
  suggestions: string[];
  leakedPattern: boolean;
}

export const MIN_LEN = 9;
export const MAX_LEN = 11;
export const SYMBOLS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export const RULES: { id: RuleId; label: string; error: string; tip: string }[] = [
  { id: "length", label: "Between 9 and 11 characters", error: "Length out of range", tip: "Keep the password between 9 and 11 characters long." },
  { id: "uppercase", label: "At least one uppercase letter (A-Z)", error: "Missing uppercase letter", tip: "Swap one letter for a capital, e.g. 'k' → 'K'." },
  { id: "lowercase", label: "At least one lowercase letter (a-z)", error: "Missing lowercase letter", tip: "Include at least one lowercase letter." },
  { id: "numbers", label: "At least one digit (0-9)", error: "Missing digit", tip: "Replace a character with a digit, e.g. 'o' → '0'." },
  { id: "symbols", label: "At least one special symbol", error: "Missing special character", tip: "Add a symbol like ! # % or & in the middle, not at the end." },
  { id: "common", label: "No common words or patterns", error: "Contains a common word", tip: "Avoid dictionary words like 'password', 'admin' or 'qwerty'." },
  { id: "sequence", label: "No sequential or repeated characters", error: "Sequential or repeated characters", tip: "Break runs like 'abc', '123' or 'aaa' with random characters." },
];

const COMMON = ["password", "passw0rd", "12345678", "123456789", "admin", "qwerty", "letmein", "welcome", "iloveyou", "monkey", "dragon", "abc123", "111111", "login", "master", "sunshine", "football"];

function hasSequence(pw: string): boolean {
  const s = pw.toLowerCase();
  for (let i = 0; i < s.length - 2; i++) {
    const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2);
    if (a === b && b === c) return true;
    if (b - a === 1 && c - b === 1) return true;
    if (a - b === 1 && b - c === 1) return true;
  }
  return false;
}

function poolSize(pw: string): number {
  let p = 0;
  if (/[a-z]/.test(pw)) p += 26;
  if (/[A-Z]/.test(pw)) p += 26;
  if (/[0-9]/.test(pw)) p += 10;
  if ([...pw].some((c) => SYMBOLS.includes(c))) p += SYMBOLS.length;
  return p;
}

export function formatDuration(seconds: number): string {
  if (seconds < 1) return "Instant";
  const units: [string, number][] = [["century", 3153600000], ["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
  if (seconds > 3153600000 * 1000) return "Millennia";
  for (const [name, s] of units) {
    if (seconds >= s) {
      const n = Math.floor(seconds / s);
      const plural = name === "century" ? "centuries" : `${name}s`;
      return `${n} ${n === 1 ? name : plural}`;
    }
  }
  return "Instant";
}

/** Offline brute force at 10 billion guesses/sec. */
export function crackSeconds(pw: string, weakened: boolean): number {
  if (!pw) return 0;
  const entropy = pw.length * Math.log2(poolSize(pw) || 1);
  const effective = weakened ? entropy / 2.5 : entropy;
  return Math.pow(2, effective) / 2 / 1e10;
}

export function analyzePassword(pw: string): AnalysisResult {
  const lower = pw.toLowerCase();
  const checks: Record<RuleId, boolean> = {
    length: pw.length >= MIN_LEN && pw.length <= MAX_LEN,
    uppercase: /[A-Z]/.test(pw),
    lowercase: /[a-z]/.test(pw),
    numbers: /[0-9]/.test(pw),
    symbols: [...pw].some((c) => SYMBOLS.includes(c)),
    common: pw.length > 0 && !COMMON.some((w) => lower.includes(w)),
    sequence: pw.length > 0 && !hasSequence(pw),
  };
  const passedRules = RULES.filter((r) => checks[r.id]).map((r) => r.id);
  const failed = RULES.filter((r) => !checks[r.id]);

  const entropy = pw.length * Math.log2(poolSize(pw) || 1);
  const maxEntropy = MAX_LEN * Math.log2(62 + SYMBOLS.length);
  let score = pw ? Math.min(100, Math.round((entropy / maxEntropy) * 60 + (passedRules.length / RULES.length) * 40)) : 0;
  if (!checks.common) score = Math.min(score, 20);
  if (!checks.length) score = Math.min(score, 45);
  if (!checks.sequence) score = Math.min(score, 60);

  const strength: Strength =
    score >= 80 && failed.length === 0 ? "Strong" : score >= 55 ? "Moderate" : score >= 30 ? "Weak" : "Very Weak";

  const errors = pw
    ? failed.map((r) =>
        r.id === "length"
          ? pw.length < MIN_LEN
            ? `Too short: ${pw.length} characters (minimum ${MIN_LEN})`
            : `Too long: ${pw.length} characters (maximum ${MAX_LEN})`
          : r.error,
      )
    : [];
  const suggestions = pw
    ? failed.length
      ? failed.map((r) => r.tip)
      : ["Password meets all strict criteria."]
    : [];

  return {
    length: pw.length,
    isValidLength: checks.length,
    score,
    strength,
    crackTime: pw ? formatDuration(crackSeconds(pw, !checks.common || !checks.sequence)) : "—",
    passedRules,
    errors,
    suggestions,
    leakedPattern: pw.length > 0 && COMMON.some((word) => lower.includes(word)),
  };
}

export function generatePassword(): string {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "!@#$%^&*?+-="];
  const all = sets.join("");
  const rnd = (n: number): number => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return (a[0] ?? 0) % n;
  };
  for (let attempt = 0; attempt < 50; attempt++) {
    const chars: string[] = sets.map((s) => s.charAt(rnd(s.length)));
    const len = MIN_LEN + rnd(MAX_LEN - MIN_LEN + 1);
    while (chars.length < len) chars.push(all.charAt(rnd(all.length)));
    for (let i = chars.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      const a = chars[i], b = chars[j];
      if (a === undefined || b === undefined) continue;
      chars[i] = b; chars[j] = a;
    }
    const pw = chars.join("");
    if (analyzePassword(pw).strength === "Strong") return pw;
  }
  return "Xk7#mQ2!p";
}

export function maskPassword(pw: string): string {
  if (pw.length <= 2) return "*".repeat(pw.length);
  return `${pw[0]}${"*".repeat(Math.min(3, pw.length - 2))}${pw[pw.length - 1]}`;
}
