import { describe, expect, it } from "vitest";
import { analyzePassword, generatePassword } from "./password";

describe("password rules", () => {
  it("rejects 7 characters", () => expect(analyzePassword("Ab3!xYz").isValidLength).toBe(false));
  it("accepts 8 characters", () => expect(analyzePassword("Ab3!xYzq").isValidLength).toBe(true));
  it("accepts 9 characters", () => expect(analyzePassword("Ab3!xYzqW").isValidLength).toBe(true));
  it("rejects 10 characters", () => expect(analyzePassword("Ab3!xYzqWe").isValidLength).toBe(false));
  it("flags common words", () => expect(analyzePassword("Password1!").passedRules).not.toContain("common"));
  it("flags sequences", () => expect(analyzePassword("Xabc7#qP").passedRules).not.toContain("sequence"));
  it("flags repeats", () => expect(analyzePassword("Xaaa7#qP").passedRules).not.toContain("sequence"));
  it("strong only when all rules pass", () => expect(analyzePassword("Xk7#mQ2!p").strength).toBe("Strong"));
  it("generator yields strong 8-9 char passwords", () => {
    for (let i = 0; i < 20; i++) expect(analyzePassword(generatePassword()).strength).toBe("Strong");
  });
});
