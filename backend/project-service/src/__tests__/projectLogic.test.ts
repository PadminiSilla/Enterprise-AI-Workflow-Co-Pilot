import { describe, expect, it } from "vitest";
import { calculateProjectHealth, calculateProjectStatus } from "../projectLogic";

describe("project status tracking", () => {
  it("marks empty projects as planning", () => {
    expect(calculateProjectStatus([])).toBe("planning");
  });

  it("marks blocked projects when any task is blocked", () => {
    expect(calculateProjectStatus([{ status: "todo" }, { status: "blocked" }])).toBe("blocked");
    expect(calculateProjectHealth([{ status: "blocked" }])).toBe("red");
  });

  it("marks projects completed when every task is done", () => {
    expect(calculateProjectStatus([{ status: "done" }, { status: "done" }])).toBe("completed");
  });
});
