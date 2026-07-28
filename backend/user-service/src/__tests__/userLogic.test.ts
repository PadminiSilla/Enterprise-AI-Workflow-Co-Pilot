import { describe, expect, it } from "vitest";
import { canEditProfile, isAdminRole } from "../userLogic";

describe("user service authorization", () => {
  it("recognizes admin role", () => {
    expect(isAdminRole(["platform-admin"])).toBe(true);
  });

  it("allows users to edit themselves", () => {
    expect(canEditProfile("user-1", "user-1", [])).toBe(true);
  });

  it("blocks editing another profile without admin", () => {
    expect(canEditProfile("user-1", "user-2", ["viewer"])).toBe(false);
  });
});
