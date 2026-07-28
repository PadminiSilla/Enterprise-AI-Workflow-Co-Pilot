import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PolicyEvaluator } from "../policies/PolicyEvaluator";
import type { AuthorizationRequest, PolicyRecord } from "../types";

const request: AuthorizationRequest = {
  tenantId: "tenant-a",
  subject: { id: "user-1", type: "user", tenantId: "tenant-a", roles: ["operator"], attributes: { department: "ops" } },
  resource: { type: "workflows", id: "wf-1", tenantId: "tenant-a", ownerId: "user-1", workflowId: "wf-1" },
  action: "execute",
  context: { now: "2026-05-27T10:00:00.000Z" }
};

describe("PolicyEvaluator", () => {
  it("matches role-based owner and workflow conditions", () => {
    const policy: PolicyRecord = {
      id: "policy-1",
      tenantId: "tenant-a",
      name: "workflow operator",
      effect: "allow",
      priority: 10,
      resources: ["workflows"],
      actions: ["execute"],
      subjects: ["role:operator"],
      conditions: { ownerOnly: true, workflowIds: ["wf-1"] },
      enabled: true
    };

    assert.equal(new PolicyEvaluator().evaluate(policy, request).matched, true);
  });

  it("rejects attribute mismatches", () => {
    const policy: PolicyRecord = {
      id: "policy-2",
      tenantId: "tenant-a",
      name: "department scoped",
      effect: "allow",
      priority: 10,
      resources: ["workflows"],
      actions: ["execute"],
      subjects: ["*"],
      conditions: { attributes: { "subject.attributes.department": "finance" } },
      enabled: true
    };

    const result = new PolicyEvaluator().evaluate(policy, request);
    assert.equal(result.matched, false);
    assert.equal(result.reason, "attribute_mismatch:subject.attributes.department");
  });
});
