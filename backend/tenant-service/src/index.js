const http = require("http");

const port = process.env.PORT || 8102;
const internalServiceSecret = process.env.INTERNAL_SERVICE_SECRET;

const tenants = [
  {
    id: "tenant-demo",
    name: "Demo Enterprise",
    tier: "enterprise",
    region: "eastus",
    subscription: {
      plan: "Enterprise",
      pricePerMonthUsd: 2000,
      maxRuntimeExecutions: 1000,
      memoryQuota: 10000,
      storageQuotaGb: 100,
      supportLevel: "Premium"
    },
    governance: {
      defaultCostCeiling: 200,
      defaultExecutionQuota: 250
    },
    featureFlags: {
      rag: true,
      emailIntelligence: true,
      meetingIntelligence: true,
      humanApproval: true
    },
    compliance: {
      dataResidency: "us",
      auditRetentionDays: 365
    },
    members: ["user-admin", "user-builder", "user-viewer"]
  },
  {
    id: "tenant-sandbox",
    name: "Sandbox Tenant",
    tier: "developer",
    region: "centralus",
    subscription: {
      plan: "Developer",
      pricePerMonthUsd: 0,
      maxRuntimeExecutions: 50,
      memoryQuota: 250,
      storageQuotaGb: 10,
      supportLevel: "Community"
    },
    governance: {
      defaultCostCeiling: 50,
      defaultExecutionQuota: 25
    },
    featureFlags: {
      rag: true,
      emailIntelligence: false,
      meetingIntelligence: false,
      humanApproval: true
    },
    compliance: {
      dataResidency: "us",
      auditRetentionDays: 30
    },
    members: ["user-admin"]
  }
];

function publicTenant(tenant) {
  const { members, ...safeTenant } = tenant;
  return safeTenant;
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  if (req.url !== "/health" && internalServiceSecret && req.headers["x-internal-service-secret"] !== internalServiceSecret) {
    sendJson(res, 401, { error: "internal_service_unauthorized" });
    return;
  }

  if (req.url === "/health") {
    sendJson(res, 200, { status: "ok", service: "tenant-service" });
    return;
  }

  if (req.url === "/api/v1/tenants") {
    sendJson(res, 200, { tenants: tenants.map(publicTenant) });
    return;
  }

  if (req.url?.startsWith("/api/v1/tenants/")) {
    const parts = req.url.split("/");
    const tenantId = parts[4];
    const tenant = tenants.find((candidate) => candidate.id === tenantId);

    if (!tenant) {
      sendJson(res, 404, { error: "tenant_not_found" });
      return;
    }

    if (parts[5] === "memberships") {
      const userId = new URL(req.url, "http://localhost").searchParams.get("userId");
      sendJson(res, 200, {
        tenantId,
        userId,
        allowed: Boolean(userId && tenant.members.includes(userId))
      });
      return;
    }

    sendJson(res, 200, publicTenant(tenant));
    return;
  }

  sendJson(res, 404, { error: "not_found" });
});

server.listen(port, () => {
  console.log(`tenant-service listening on ${port}`);
});

