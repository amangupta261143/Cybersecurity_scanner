import { describe, expect, it } from "vitest";
import { analyzePassword, generatePassword } from "./password";

describe("password rules", () => {
  it("rejects 8 characters", () => expect(analyzePassword("Ab3!xYzq").isValidLength).toBe(false));
  it("accepts 9 characters", () => expect(analyzePassword("Ab3!xYzqW").isValidLength).toBe(true));
  it("accepts 10 characters", () => expect(analyzePassword("Ab3!xYzqWe").isValidLength).toBe(true));
  it("accepts 11 characters", () => expect(analyzePassword("Ab3!xYzqWeR").isValidLength).toBe(true));
  it("rejects 12 characters", () => expect(analyzePassword("Ab3!xYzqWeRt").isValidLength).toBe(false));
  it("warns for simulated leaked common credentials", () => expect(analyzePassword("Password1!").leakedPattern).toBe(true));
  it("requires the specified symbol set", () => expect(analyzePassword("Xk7 mQ2qp").passedRules).not.toContain("symbols"));
  it("flags common words", () => expect(analyzePassword("Password1!").passedRules).not.toContain("common"));
  it("flags sequences", () => expect(analyzePassword("Xabc7#qP").passedRules).not.toContain("sequence"));
  it("flags repeats", () => expect(analyzePassword("Xaaa7#qP").passedRules).not.toContain("sequence"));
  it("strong only when all rules pass", () => expect(analyzePassword("Xk7#mQ2!p").strength).toBe("Strong"));
  it("generator yields strong 9-11 char passwords", () => {
    for (let i = 0; i < 100; i++) {
      const password = generatePassword();
      expect(password.length).toBeGreaterThanOrEqual(9);
      expect(password.length).toBeLessThanOrEqual(11);
      expect(analyzePassword(password).strength).toBe("Strong");
    }
  });
});
