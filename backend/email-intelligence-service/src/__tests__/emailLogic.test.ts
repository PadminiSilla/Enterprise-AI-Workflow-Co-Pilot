import { describe, expect, it } from "vitest";
import { classifyPriority, classifySentiment, recommendActions } from "../emailLogic";

describe("email intelligence logic", () => {
  it("detects urgent priority", () => {
    expect(classifyPriority("urgent contract risk approval needed asap")).toBe("urgent");
  });

  it("detects attention sentiment", () => {
    expect(classifySentiment("customer is blocked and escalated")).toBe("needs_attention");
  });

  it("recommends approval actions", () => {
    expect(recommendActions("please approve contract")).toContain("Request approval");
  });
});
