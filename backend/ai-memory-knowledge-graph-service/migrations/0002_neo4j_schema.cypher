CREATE CONSTRAINT tenant_id IF NOT EXISTS FOR (t:Tenant) REQUIRE t.id IS UNIQUE;
CREATE CONSTRAINT memory_id IF NOT EXISTS FOR (m:Memory) REQUIRE m.id IS UNIQUE;
CREATE INDEX memory_tenant IF NOT EXISTS FOR (m:Memory) ON (m.tenantId);
CREATE INDEX workflow_id IF NOT EXISTS FOR (w:Workflow) ON (w.id);
CREATE INDEX execution_id IF NOT EXISTS FOR (e:Execution) ON (e.id);
CREATE INDEX agent_id IF NOT EXISTS FOR (a:Agent) ON (a.id);
