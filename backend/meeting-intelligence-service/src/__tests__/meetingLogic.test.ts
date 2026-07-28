import { describe, expect, it } from "vitest";
import { extractActionItems, identifySpeakers } from "../meetingLogic";

describe("meeting intelligence logic", () => {
  it("identifies speakers from transcript lines", () => {
    expect(identifySpeakers("Alex: I will follow up\nPriya: Schedule review")[0].speaker).toBe("Alex");
  });

  it("extracts action items", () => {
    expect(extractActionItems("Alex will follow up. Priya should schedule review.")).toHaveLength(2);
  });
});
