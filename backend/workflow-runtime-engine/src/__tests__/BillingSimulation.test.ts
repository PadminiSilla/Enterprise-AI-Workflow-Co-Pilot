import { describe, expect, it } from "vitest";

interface BillingPlan {
  name: string;
  pricePerMonthUsd: number;
  maxRuntimeExecutions: number;
  memoryQuota: number;
  storageQuotaGb: number;
}

const developerPlan: BillingPlan = {
  name: "Developer",
  pricePerMonthUsd: 0,
  maxRuntimeExecutions: 25,
  memoryQuota: 250,
  storageQuotaGb: 10
};

const enterprisePlan: BillingPlan = {
  name: "Enterprise",
  pricePerMonthUsd: 2000,
  maxRuntimeExecutions: 1000,
  memoryQuota: 10000,
  storageQuotaGb: 100
};

function applyUsage(executions: number, memoryRecords: number, storageGb: number, plan: BillingPlan) {
  return {
    isExecutionWithinQuota: executions <= plan.maxRuntimeExecutions,
    isMemoryWithinQuota: memoryRecords <= plan.memoryQuota,
    isStorageWithinQuota: storageGb <= plan.storageQuotaGb,
    estimatedMonthlyCost: executions * 2 + memoryRecords * 0.05 + storageGb * 0.5
  };
}

function planUpgrade(currentPlan: BillingPlan) {
  return currentPlan.name === "Developer" ? enterprisePlan : currentPlan;
}

function planDowngrade(currentPlan: BillingPlan) {
  return currentPlan.name === "Enterprise" ? developerPlan : currentPlan;
}

describe("Billing simulation and quota lifecycle", () => {
  it("accumulates usage and detects runtime quota exhaustion", () => {
    const usage = applyUsage(25, 200, 5, developerPlan);
    expect(usage.isExecutionWithinQuota).toBe(true);

    const overage = applyUsage(26, 200, 5, developerPlan);
    expect(overage.isExecutionWithinQuota).toBe(false);
  });

  it("detects memory and storage overage against plan limits", () => {
    const usage = applyUsage(10, 250, 10, developerPlan);
    expect(usage.isMemoryWithinQuota).toBe(true);
    expect(usage.isStorageWithinQuota).toBe(true);

    const memoryOver = applyUsage(10, 251, 10, developerPlan);
    const storageOver = applyUsage(10, 250, 11, developerPlan);
    expect(memoryOver.isMemoryWithinQuota).toBe(false);
    expect(storageOver.isStorageWithinQuota).toBe(false);
  });

  it("simulates plan upgrades expanding quota headroom", () => {
    const upgraded = planUpgrade(developerPlan);
    expect(upgraded.name).toBe("Enterprise");
    expect(upgraded.maxRuntimeExecutions).toBeGreaterThan(developerPlan.maxRuntimeExecutions);
    expect(upgraded.storageQuotaGb).toBeGreaterThan(developerPlan.storageQuotaGb);
  });

  it("simulates plan downgrades reducing available quota", () => {
    const downgraded = planDowngrade(enterprisePlan);
    expect(downgraded.name).toBe("Developer");
    expect(downgraded.maxRuntimeExecutions).toBeLessThan(enterprisePlan.maxRuntimeExecutions);
    expect(downgraded.storageQuotaGb).toBeLessThan(enterprisePlan.storageQuotaGb);
  });
});
