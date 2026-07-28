const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");

const requiredFiles = [
  "backend/api-gateway/src/index.ts",
  "backend/auth-service/src/index.ts",
  "backend/auth-service/prisma/schema.prisma",
  "backend/user-service/src/index.ts",
  "backend/user-service/prisma/schema.prisma",
  "backend/tenant-service/src/index.js",
  "backend/workflow-service/src/index.js",
  "backend/orchestration-engine/src/index.ts",
  "backend/agents/src/index.ts",
  "backend/agents/src/queue.ts",
  "backend/rag-service/src/index.js",
  "backend/project-service/src/index.ts",
  "backend/email-intelligence-service/src/index.ts",
  "backend/meeting-intelligence-service/src/index.ts",
  "backend/analytics-service/src/index.ts",
  "backend/integration-service/src/index.ts",
  "backend/shared/src/server.ts",
  "backend/shared/src/errors.ts",
  "frontend/apps/enterprise-console/app/page.tsx",
  "frontend/libs/auth/src/index.ts",
  "orchestration/templates/enterprise-workflow.json",
  "docs/architecture/security-and-tenancy.md",
  "infra/pipelines/azure-devops.yml"
];

const missing = requiredFiles.filter((file) => !fs.existsSync(path.join(root, file)));

if (missing.length > 0) {
  console.error("Missing scaffold files:");
  for (const file of missing) {
    console.error(`- ${file}`);
  }
  process.exit(1);
}

console.log(`Smoke test passed: ${requiredFiles.length} scaffold files found.`);
