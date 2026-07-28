CREATE TABLE "UserProfile" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "displayName" TEXT,
  "title" TEXT,
  "department" TEXT,
  "avatarUrl" TEXT,
  "locale" TEXT NOT NULL DEFAULT 'en-US',
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserAuditEvent" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "actorId" TEXT,
  "targetId" TEXT,
  "action" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserAuditEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserProfile_tenantId_email_key" ON "UserProfile"("tenantId", "email");
CREATE INDEX "UserProfile_tenantId_idx" ON "UserProfile"("tenantId");
CREATE INDEX "UserAuditEvent_tenantId_idx" ON "UserAuditEvent"("tenantId");
CREATE INDEX "UserAuditEvent_actorId_idx" ON "UserAuditEvent"("actorId");
CREATE INDEX "UserAuditEvent_targetId_idx" ON "UserAuditEvent"("targetId");
