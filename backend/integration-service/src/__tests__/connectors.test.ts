import { describe, expect, it } from "vitest";
import { GitHubConnector, NotionConnector, SlackConnector } from "../connectors";

describe("connector OAuth URLs", () => {
  it("builds provider OAuth URLs with tenant state", () => {
    expect(new SlackConnector().buildOAuthUrl("tenant-demo")).toContain("state=tenant-demo");
    expect(new NotionConnector().buildOAuthUrl("tenant-demo")).toContain("state=tenant-demo");
    expect(new GitHubConnector().buildOAuthUrl("tenant-demo")).toContain("state=tenant-demo");
  });
});
