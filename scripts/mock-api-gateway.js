const http = require('http');
const { URL } = require('url');

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';

const platformSnapshot = {
  tenant: {
    id: 'tenant-acme',
    name: 'Acme Enterprise',
    plan: 'regulated',
    region: 'us-east-1',
    rbacProfile: 'Platform Administrator',
  },
  workflows: {
    activeRuns: 42,
    successRate: 0.982,
    costToday: 1842.38,
    p95LatencyMs: 8420,
    nodes: [
      { id: 'trigger', label: 'Customer Event', kind: 'trigger', owner: 'event-bus', status: 'running', latencyMs: 120, cost: 0, risk: 'low', capabilities: ['webhook'] },
      { id: 'classify', label: 'Intent Classifier', kind: 'agent', owner: 'agent-registry', status: 'running', latencyMs: 920, cost: 0.08, risk: 'low', capabilities: ['nlp', 'routing'] },
      { id: 'memory', label: 'Retrieve Policy Memory', kind: 'memory', owner: 'knowledge-graph', status: 'running', latencyMs: 480, cost: 0.02, risk: 'medium', capabilities: ['semantic-search'] },
      { id: 'approval', label: 'High-Risk Approval', kind: 'approval', owner: 'governance', status: 'waiting', latencyMs: 3000, cost: 0, risk: 'high', capabilities: ['rbac', 'audit'] },
      { id: 'execute', label: 'Execute Resolution', kind: 'tool', owner: 'runtime', status: 'queued', latencyMs: 1500, cost: 0.12, risk: 'medium', capabilities: ['action'] },
      { id: 'publish', label: 'Publish Event', kind: 'event', owner: 'event-bus', status: 'queued', latencyMs: 160, cost: 0.01, risk: 'low', capabilities: ['stream'] },
    ],
    edges: [
      { id: 'e1', source: 'trigger', target: 'classify' },
      { id: 'e2', source: 'classify', target: 'memory' },
      { id: 'e3', source: 'memory', target: 'approval' },
      { id: 'e4', source: 'approval', target: 'execute' },
      { id: 'e5', source: 'execute', target: 'publish' },
    ],
  },
  agents: [
    { id: 'agent-router', name: 'Routing Strategist', type: 'planner', status: 'online', successRate: 0.991, p95LatencyMs: 980, queueDepth: 7, costPerRun: 0.06, capabilities: ['planning', 'routing'] },
    { id: 'agent-repair', name: 'Workflow Repair', type: 'optimizer', status: 'online', successRate: 0.974, p95LatencyMs: 1280, queueDepth: 3, costPerRun: 0.09, capabilities: ['repair', 'simulation'] },
    { id: 'agent-compliance', name: 'Compliance Reviewer', type: 'governance', status: 'degraded', successRate: 0.943, p95LatencyMs: 2400, queueDepth: 19, costPerRun: 0.11, capabilities: ['policy', 'approval'] },
  ],
  memories: [
    { id: 'mem-1', title: 'SOC2 data handling policy', source: 'knowledge-graph', semanticScore: 0.94, updatedAt: '2026-05-27T18:30:00Z', entities: ['SOC2', 'PII', 'retention'], summary: 'Use regional processors and approval gates for sensitive customer records.' },
    { id: 'mem-2', title: 'Q2 escalation playbook', source: 'workspace', semanticScore: 0.89, updatedAt: '2026-05-26T11:20:00Z', entities: ['support', 'priority', 'sla'], summary: 'Priority-one escalations require manager approval before external actions.' },
    { id: 'mem-3', title: 'Agent cost benchmarks', source: 'observability', semanticScore: 0.86, updatedAt: '2026-05-25T07:45:00Z', entities: ['cost', 'latency', 'agents'], summary: 'Classifier models are cheapest when batched across branch fan-out.' },
  ],
  marketplace: [
    { id: 'tpl-incident', name: 'Incident Response Automation', category: 'IT Ops', description: 'Triage, enrich, approve, and resolve production incidents.', installs: 1284, rating: 4.8, governance: 'medium', estimatedSavings: '18h/week' },
    { id: 'tpl-vendor', name: 'Vendor Risk Review', category: 'GRC', description: 'Collect evidence, score risk, and route approvals.', installs: 744, rating: 4.7, governance: 'high', estimatedSavings: '$42k/qtr' },
    { id: 'tpl-research', name: 'Market Research Briefing', category: 'Strategy', description: 'Research, synthesize, cite, and publish executive briefs.', installs: 2031, rating: 4.9, governance: 'low', estimatedSavings: '9h/report' },
  ],
  recommendations: [],
  approvals: [],
  governance: [],
  traces: [
    { id: 'trace-1', step: 'classify', observation: 'Customer intent matched refund policy with 0.91 confidence.', decision: 'Route to financial approval branch.', confidence: 0.91, timestamp: '10:24:12' },
  ],
};

const runtimeSnapshot = {
  generatedAt: new Date().toISOString(),
  services: [
    { id: 'orchestration-bff', name: 'orchestration-bff-service', url: 'http://localhost:8080', status: 'healthy', latencyMs: 42, version: '0.1.0-local', dependencies: ['auth-service', 'workflow-runtime-engine', 'universal-event-bus-service'] },
    { id: 'auth', name: 'auth-service', url: 'http://localhost:8101', status: 'healthy', latencyMs: 38, version: '0.1.0-local', dependencies: ['postgres', 'redis'] },
    { id: 'authorization', name: 'authorization-service', url: 'http://localhost:8102', status: 'healthy', latencyMs: 44, version: '0.1.0-local', dependencies: ['auth-service'] },
    { id: 'runtime', name: 'workflow-runtime-engine', url: 'http://localhost:8120', status: 'healthy', latencyMs: 118, version: '0.1.0-local', dependencies: ['redis', 'event-bus'] },
    { id: 'event-bus', name: 'universal-event-bus-service', url: 'http://localhost:8110', status: 'healthy', latencyMs: 21, version: '0.1.0-local', dependencies: ['redis', 'nats'] },
    { id: 'memory', name: 'ai-memory-knowledge-graph-service', url: 'http://localhost:8130', status: 'healthy', latencyMs: 96, version: '0.1.0-local', dependencies: ['postgres', 'opensearch'] },
    { id: 'planning', name: 'autonomous-planning-optimization-engine', url: 'http://localhost:8140', status: 'healthy', latencyMs: 132, version: '0.1.0-local', dependencies: ['workflow-runtime-engine', 'agent-registry-service'] },
  ],
  events: [
    { id: 'evt-1', stream: 'workflow.executions', type: 'workflow.started', service: 'workflow-runtime-engine', timestamp: '10:24:12', severity: 'info', payload: 'customer-resolution started for tenant-acme' },
    { id: 'evt-2', stream: 'agent.activity', type: 'agent.degraded', service: 'agent-registry-service', timestamp: '10:24:19', severity: 'warning', payload: 'Compliance Reviewer queue depth crossed threshold' },
    { id: 'evt-3', stream: 'memory.graph', type: 'memory.retrieved', service: 'ai-memory-knowledge-graph-service', timestamp: '10:24:22', severity: 'info', payload: '3 policy memories attached to execution trace' },
  ],
  workloads: [
    { name: 'enterprise-console', namespace: 'enterprise-ai', kind: 'Deployment', ready: '3/3', restarts: 0, image: 'frontend:local', health: 'healthy' },
    { name: 'orchestration-bff-service', namespace: 'enterprise-ai', kind: 'Deployment', ready: '2/2', restarts: 0, image: 'orchestration-bff-service:local', health: 'healthy' },
    { name: 'workflow-runtime-engine', namespace: 'enterprise-ai', kind: 'Deployment', ready: '2/2', restarts: 1, image: 'workflow-runtime-engine:local', health: 'healthy' },
  ],
  deployments: [
    { environment: 'local', url: 'http://platform.local', revision: 'workspace', status: 'ready', namespace: 'enterprise-local' },
    { environment: 'preview', url: 'https://pr-142.platform.company.ai', revision: 'pr-142', status: 'progressing', namespace: 'preview-pr-142' },
  ],
  observability: {
    grafanaUrl: 'http://localhost:3001',
    prometheusUrl: 'http://localhost:9090',
    tracesPerMinute: 1840,
    errorBudgetRemaining: 92.4,
    p95LatencyMs: 8420,
  },
};

const goldenPathBaseSteps = [
  { id: 'authenticate', label: 'User authenticates', surface: 'Auth Service', detail: 'Platform admin signs in with tenant-aware RBAC context.' },
  { id: 'open-copilot', label: 'Open Copilot Workspace', surface: 'Enterprise Shell', detail: 'Navigation opens the AI operations workspace with context loaded.' },
  { id: 'generate-workflow', label: 'Create workflow from natural language', surface: 'Copilot + Compiler', detail: 'Copilot turns the prompt into a governed workflow definition.' },
  { id: 'load-builder', label: 'Workflow Builder loads generated graph', surface: 'Workflow Studio', detail: 'Generated nodes and edges are loaded into the visual builder.' },
  { id: 'save-workflow', label: 'Workflow saved to workspace', surface: 'Workspace Service', detail: 'Draft is persisted with tenant, owner, and audit metadata.' },
  { id: 'publish-marketplace', label: 'Publish to Marketplace', surface: 'Marketplace', detail: 'Template is versioned, classified, and governance-tagged.' },
  { id: 'execute-workflow', label: 'Execute workflow', surface: 'Runtime Engine', detail: 'Execution run is started with a correlation id.' },
  { id: 'runtime-processing', label: 'Runtime processes execution', surface: 'Runtime Engine', detail: 'Runtime schedules agent, memory, approval, and tool steps.' },
  { id: 'event-bus', label: 'Lifecycle events emitted', surface: 'Universal Event Bus', detail: 'Event Bus publishes workflow, agent, memory, and marketplace lifecycle events.' },
  { id: 'observability', label: 'Observability displays execution', surface: 'Observability UI', detail: 'Metrics and distributed traces become visible in the console.' },
  { id: 'memory', label: 'Memory stores execution context', surface: 'Memory Graph', detail: 'Execution summary and policy decisions are written to semantic memory.' },
  { id: 'planning', label: 'Planning generates recommendations', surface: 'Autonomous Planning Engine', detail: 'Planner identifies latency, cost, and reliability optimization opportunities.' },
  { id: 'copilot-summary', label: 'Copilot summarizes outcome', surface: 'Copilot Workspace', detail: 'Copilot produces executive summary and recommended next actions.' },
];

let workspaceSnapshot = {
  organization: {
    id: 'org-acme',
    name: 'Acme Enterprise',
    plan: 'Regulated Enterprise',
    region: 'us-east-1',
    tenantId: 'tenant-acme',
    compliance: ['SOC2', 'HIPAA-ready', 'PII controls', 'Regional residency'],
  },
  settings: {
    defaultRole: 'Developer',
    auditRetentionDays: 365,
    requireSso: true,
    requireApprovalForProduction: true,
    allowedDomains: ['acme.example', 'contractors.acme.example'],
  },
  members: [
    { id: 'mem-1', name: 'Ari Chen', email: 'ari.chen@acme.example', role: 'Owner', team: 'Platform Engineering', status: 'active' },
    { id: 'mem-2', name: 'Maya Patel', email: 'maya.patel@acme.example', role: 'SRE', team: 'Reliability', status: 'active' },
    { id: 'mem-3', name: 'Jon Bell', email: 'jon.bell@acme.example', role: 'Developer', team: 'Workflow Automation', status: 'active' },
    { id: 'mem-4', name: 'Nora Lim', email: 'nora.lim@acme.example', role: 'Auditor', team: 'Governance', status: 'invited' },
  ],
  teams: [
    { id: 'team-platform', name: 'Platform Engineering', description: 'Owns shell, BFF, runtime integrations, and developer experience.', members: 12, owners: ['Ari Chen'], scopes: ['workspace:admin', 'environments:promote', 'api-keys:manage'] },
    { id: 'team-sre', name: 'Reliability', description: 'Owns observability, incident workflows, and production controls.', members: 8, owners: ['Maya Patel'], scopes: ['runtime:operate', 'audit:read', 'environments:lock'] },
    { id: 'team-automation', name: 'Workflow Automation', description: 'Builds governed automation templates and agent workflows.', members: 16, owners: ['Jon Bell'], scopes: ['workflows:write', 'marketplace:publish'] },
    { id: 'team-governance', name: 'Governance', description: 'Reviews approvals, audit trails, and policy exceptions.', members: 5, owners: ['Nora Lim'], scopes: ['audit:read', 'authorization:review'] },
  ],
  projects: [
    { id: 'proj-incident', name: 'Incident Response Automation', description: 'Golden path remediation workflows for production incidents.', ownerTeam: 'Reliability', environment: 'staging', health: 'green', services: ['workflow-runtime-engine', 'event-bus', 'observability'], workflows: 9, lastActivity: '12 min ago' },
    { id: 'proj-marketplace', name: 'Workflow Marketplace', description: 'Internal template lifecycle and publishing controls.', ownerTeam: 'Workflow Automation', environment: 'production', health: 'yellow', services: ['orchestration-bff-service', 'authorization-service'], workflows: 24, lastActivity: '31 min ago' },
    { id: 'proj-memory', name: 'Memory Governance', description: 'Tenant memory graph controls, retention, and semantic search policy.', ownerTeam: 'Governance', environment: 'development', health: 'green', services: ['ai-memory-knowledge-graph-service'], workflows: 6, lastActivity: '1h ago' },
  ],
  environments: [
    { id: 'env-dev', name: 'Development', stage: 'development', status: 'healthy', region: 'us-east-1', version: 'dev-20260529.4', promotionTarget: 'staging', approvalsRequired: 0 },
    { id: 'env-staging', name: 'Staging', stage: 'staging', status: 'healthy', region: 'us-east-1', version: 'staging-20260529.2', promotionTarget: 'production', approvalsRequired: 1 },
    { id: 'env-prod', name: 'Production', stage: 'production', status: 'locked', region: 'us-east-1', version: 'prod-20260528.9', approvalsRequired: 2, lockedBy: 'Change window freeze' },
  ],
  auditEvents: [
    { id: 'audit-1', timestamp: '10:42:18', actor: 'ari.chen@acme.example', action: 'role.assigned', resource: 'Maya Patel -> SRE', severity: 'info' },
    { id: 'audit-2', timestamp: '10:34:02', actor: 'maya.patel@acme.example', action: 'environment.promotion.requested', resource: 'Incident Response Automation staging -> production', severity: 'warning' },
    { id: 'audit-3', timestamp: '09:58:44', actor: 'service-account/runtime-deployer', action: 'api-key.rotated', resource: 'Runtime deploy key', severity: 'info' },
    { id: 'audit-4', timestamp: '09:30:21', actor: 'nora.lim@acme.example', action: 'policy.exception.reviewed', resource: 'Marketplace publish exception', severity: 'critical' },
  ],
  apiKeys: [
    { id: 'key-runtime', name: 'Runtime deploy key', owner: 'Platform Engineering', scopes: ['runtime:deploy', 'events:publish'], lastUsed: '7 min ago', expiresAt: '2026-07-01' },
    { id: 'key-marketplace', name: 'Marketplace publisher', owner: 'Workflow Automation', scopes: ['marketplace:publish'], lastUsed: '2h ago', expiresAt: '2026-06-15' },
  ],
  serviceAccounts: [
    { id: 'sa-runtime-deployer', name: 'runtime-deployer', ownerTeam: 'Platform Engineering', scopes: ['deployments:write', 'secrets:read'], rotationDue: '2026-06-12' },
    { id: 'sa-observability-reader', name: 'observability-reader', ownerTeam: 'Reliability', scopes: ['metrics:read', 'traces:read'], rotationDue: '2026-07-04' },
  ],
  activityFeed: [
    { id: 'act-1', timestamp: '10:48', title: 'Golden Path workflow promoted to staging', detail: 'Incident Response Automation passed policy checks.', actor: 'Maya Patel' },
    { id: 'act-2', timestamp: '10:31', title: 'Nora Lim invited', detail: 'Auditor access pending SSO acceptance.', actor: 'Ari Chen' },
    { id: 'act-3', timestamp: '09:58', title: 'Runtime deploy key rotated', detail: 'Rotation completed by service account.', actor: 'runtime-deployer' },
  ],
};

let goldenPathIndex = 0;

function goldenPathDataset() {
  const steps = goldenPathBaseSteps.map((step, index) => ({
    ...step,
    status: index < goldenPathIndex ? 'complete' : index === goldenPathIndex ? 'running' : 'pending',
  }));
  if (goldenPathIndex >= goldenPathBaseSteps.length) {
    steps[steps.length - 1].status = 'complete';
  }
  const completed = Math.min(goldenPathIndex, goldenPathBaseSteps.length);
  const executionStatus = completed >= 13 ? 'succeeded' : completed >= 7 ? 'running' : 'queued';
  return {
    demoId: 'golden-path-incident-response',
    prompt: 'Create a governed incident response workflow that classifies production alerts, retrieves service context, requests approval for customer-impacting actions, executes remediation, publishes lifecycle events, and summarizes optimization opportunities.',
    actor: {
      email: 'platform.admin@local',
      role: 'Platform Administrator',
      tenant: 'Acme Enterprise',
    },
    steps,
    workflow: {
      id: 'wf-golden-incident-response',
      name: 'Governed Incident Response Automation',
      description: 'Classify, enrich, approve, remediate, publish, observe, remember, and optimize production incidents.',
      nodes: [
        { id: 'trigger-alert', label: 'Production Alert', kind: 'trigger', status: completed >= 3 ? 'succeeded' : 'queued', owner: 'universal-event-bus-service' },
        { id: 'classify-impact', label: 'Classify Impact', kind: 'agent', status: completed >= 3 ? 'succeeded' : 'queued', owner: 'agent-registry-service' },
        { id: 'retrieve-context', label: 'Retrieve Service Context', kind: 'memory', status: completed >= 8 ? 'succeeded' : 'queued', owner: 'ai-memory-knowledge-graph-service' },
        { id: 'approval-gate', label: 'Customer Impact Approval', kind: 'approval', status: completed >= 8 ? 'succeeded' : 'waiting', owner: 'authorization-service' },
        { id: 'execute-remediation', label: 'Execute Remediation', kind: 'tool', status: completed >= 8 ? 'running' : 'queued', owner: 'workflow-runtime-engine' },
        { id: 'publish-events', label: 'Publish Lifecycle Events', kind: 'event', status: completed >= 9 ? 'succeeded' : 'queued', owner: 'universal-event-bus-service' },
      ],
      edges: [
        { source: 'trigger-alert', target: 'classify-impact' },
        { source: 'classify-impact', target: 'retrieve-context' },
        { source: 'retrieve-context', target: 'approval-gate' },
        { source: 'approval-gate', target: 'execute-remediation' },
        { source: 'execute-remediation', target: 'publish-events' },
      ],
    },
    marketplace: {
      listingId: 'tpl-governed-incident-response',
      category: 'SRE Operations',
      governance: 'high',
      version: '1.0.0-demo',
    },
    execution: {
      id: 'exec-golden-20260529-001',
      status: executionStatus,
      startedAt: '2026-05-29T09:30:00.000Z',
      durationMs: completed >= 13 ? 8420 : completed * 620,
      metrics: {
        p95LatencyMs: 8420,
        agentCalls: completed >= 8 ? 4 : 1,
        memoryWrites: completed >= 11 ? 3 : 0,
        eventsEmitted: Math.max(1, completed * 2),
        costUsd: completed >= 13 ? 0.42 : Number((completed * 0.03).toFixed(2)),
      },
    },
    events: [
      { id: 'evt-auth', timestamp: '10:00:01', type: 'user.authenticated', service: 'auth-service', payload: 'platform.admin@local authenticated for tenant-acme' },
      { id: 'evt-generated', timestamp: '10:00:08', type: 'workflow.generated', service: 'workflow-compiler-service', payload: 'Governed incident response graph generated from natural language' },
      { id: 'evt-published', timestamp: '10:00:17', type: 'marketplace.asset.published', service: 'workflow-marketplace', payload: 'Template tpl-governed-incident-response published as v1.0.0-demo' },
      { id: 'evt-started', timestamp: '10:00:24', type: 'workflow.execution.started', service: 'workflow-runtime-engine', payload: 'exec-golden-20260529-001 started with correlation demo-corr-001' },
      { id: 'evt-memory', timestamp: '10:00:31', type: 'memory.context.stored', service: 'ai-memory-knowledge-graph-service', payload: 'Incident context, approval decision, and remediation result stored' },
      { id: 'evt-summary', timestamp: '10:00:37', type: 'copilot.summary.ready', service: 'orchestration-bff-service', payload: 'Optimization summary ready for operator review' },
    ].slice(0, Math.max(1, Math.min(6, completed))),
    traces: [
      { id: 'span-auth', service: 'auth-service', operation: 'POST /auth/login', durationMs: 38, status: 'ok' },
      { id: 'span-generate', service: 'workflow-compiler-service', operation: 'Generate workflow graph', durationMs: 1180, status: completed >= 3 ? 'ok' : 'pending' },
      { id: 'span-runtime', service: 'workflow-runtime-engine', operation: 'Execute workflow run', durationMs: 2440, status: completed >= 8 ? 'ok' : 'pending' },
      { id: 'span-event', service: 'universal-event-bus-service', operation: 'Publish lifecycle events', durationMs: 88, status: completed >= 9 ? 'ok' : 'pending' },
      { id: 'span-memory', service: 'ai-memory-knowledge-graph-service', operation: 'Write execution context', durationMs: 420, status: completed >= 11 ? 'ok' : 'pending' },
      { id: 'span-plan', service: 'autonomous-planning-optimization-engine', operation: 'Aggregate recommendations', durationMs: 960, status: completed >= 12 ? 'ok' : 'pending' },
    ],
    memories: [
      { id: 'mem-exec-context', title: 'Incident execution context', summary: 'Alert classification, impacted services, approvals, and remediation actions were stored for future retrieval.', entities: ['incident', 'service-context', 'approval'] },
      { id: 'mem-policy', title: 'Customer-impact approval decision', summary: 'Approval policy matched customer-impacting remediation and required SRE lead approval.', entities: ['rbac', 'customer-impact', 'audit'] },
      { id: 'mem-optimization', title: 'Optimization opportunity', summary: 'Classifier and context retrieval can run in parallel to reduce p95 latency.', entities: ['latency', 'parallelization', 'planner'] },
    ].slice(0, completed >= 11 ? 3 : 1),
    recommendations: [
      { id: 'rec-parallel', title: 'Parallelize impact classification and memory retrieval', severity: 'high', expectedImpact: 'Expected latency reduction: 1.4s p95 without increasing risk.' },
      { id: 'rec-agent', title: 'Route high-severity alerts to the specialist remediation agent', severity: 'medium', expectedImpact: 'Expected reliability gain: +1.8% successful automated remediations.' },
      { id: 'rec-marketplace', title: 'Publish a lower-risk variant for non-customer-impacting alerts', severity: 'low', expectedImpact: 'Expected operator toil reduction: 6h/week.' },
    ].slice(0, completed >= 12 ? 3 : 1),
    summary: completed >= 13
      ? 'The golden path completed successfully. The operator authenticated, generated a governed incident response workflow from natural language, loaded it into Workflow Studio, saved and published it to Marketplace, executed it through the Runtime Engine, emitted lifecycle events, observed traces and metrics, stored execution memory, and received autonomous planning recommendations. Top optimization: parallelize impact classification with memory retrieval to reduce p95 latency by approximately 1.4 seconds.'
      : 'Copilot is collecting workflow execution, event, memory, and observability signals. The final summary will be generated after runtime, memory, and planning stages complete.',
  };
}

function json(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization,content-type,x-tenant-id',
    'access-control-allow-methods': 'GET,POST,PUT,OPTIONS',
  });
  res.end(JSON.stringify(payload));
}

function metrics() {
  return [
    '# HELP platform_mock_gateway_up Local platform API gateway status',
    '# TYPE platform_mock_gateway_up gauge',
    'platform_mock_gateway_up 1',
    '# HELP platform_workflow_active_runs Active workflow runs',
    '# TYPE platform_workflow_active_runs gauge',
    `platform_workflow_active_runs ${platformSnapshot.workflows.activeRuns}`,
    '',
  ].join('\n');
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (url.pathname === '/health') return json(res, 200, { status: 'ok', service: 'local-api-gateway' });
  if (url.pathname === '/metrics') {
    res.writeHead(200, { 'content-type': 'text/plain; version=0.0.4' });
    return res.end(metrics());
  }
  if (url.pathname === '/api/v1/platform/snapshot') return json(res, 200, platformSnapshot);
  if (url.pathname === '/api/v1/platform/runtime') return json(res, 200, runtimeSnapshot);
  if (url.pathname === '/api/v1/workspace' && req.method === 'GET') return json(res, 200, workspaceSnapshot);
  if (url.pathname === '/api/v1/workspace/invitations' && req.method === 'POST') {
    const invited = { id: `mem-${Date.now()}`, name: 'Invited Member', email: 'new.member@acme.example', role: 'Developer', team: 'Platform Engineering', status: 'invited' };
    workspaceSnapshot = {
      ...workspaceSnapshot,
      members: [invited, ...workspaceSnapshot.members],
      auditEvents: [{ id: `audit-${Date.now()}`, timestamp: new Date().toLocaleTimeString(), actor: 'platform.admin@local', action: 'member.invited', resource: invited.email, severity: 'info' }, ...workspaceSnapshot.auditEvents],
      activityFeed: [{ id: `act-${Date.now()}`, timestamp: new Date().toLocaleTimeString(), title: 'Member invited', detail: `${invited.email} was invited as ${invited.role}.`, actor: 'platform.admin@local' }, ...workspaceSnapshot.activityFeed],
    };
    return json(res, 200, workspaceSnapshot);
  }
  if (url.pathname === '/api/v1/workspace/promotions' && req.method === 'POST') {
    workspaceSnapshot = {
      ...workspaceSnapshot,
      auditEvents: [{ id: `audit-${Date.now()}`, timestamp: new Date().toLocaleTimeString(), actor: 'platform.admin@local', action: 'environment.promotion.requested', resource: 'proj-incident staging -> production', severity: 'warning' }, ...workspaceSnapshot.auditEvents],
      activityFeed: [{ id: `act-${Date.now()}`, timestamp: new Date().toLocaleTimeString(), title: 'Promotion requested', detail: 'Incident Response Automation promotion requires approval.', actor: 'platform.admin@local' }, ...workspaceSnapshot.activityFeed],
    };
    return json(res, 200, workspaceSnapshot);
  }
  if (url.pathname === '/api/v1/workspace/api-keys/rotate' && req.method === 'POST') {
    workspaceSnapshot = {
      ...workspaceSnapshot,
      apiKeys: workspaceSnapshot.apiKeys.map((key) => key.id === 'key-runtime' ? { ...key, lastUsed: 'rotated just now', expiresAt: '2026-08-01' } : key),
      auditEvents: [{ id: `audit-${Date.now()}`, timestamp: new Date().toLocaleTimeString(), actor: 'platform.admin@local', action: 'api-key.rotated', resource: 'Runtime deploy key', severity: 'info' }, ...workspaceSnapshot.auditEvents],
    };
    return json(res, 200, workspaceSnapshot);
  }
  if (url.pathname === '/api/v1/demo/golden-path' && req.method === 'GET') return json(res, 200, goldenPathDataset());
  if (url.pathname.startsWith('/api/v1/demo/golden-path/') && req.method === 'POST') {
    const action = url.pathname.split('/').pop();
    if (action === 'authenticate') goldenPathIndex = 1;
    else {
      const index = goldenPathBaseSteps.findIndex((step) => step.id === action);
      if (index >= 0) goldenPathIndex = Math.max(goldenPathIndex, index + 1);
    }
    return json(res, 200, goldenPathDataset());
  }
  if (url.pathname === '/api/v1/users/me') {
    return json(res, 200, { id: 'local-admin', email: 'platform.admin@local', roles: ['Platform Administrator', 'SRE', 'Developer'] });
  }
  if (url.pathname === '/api/v1/auth/login' || url.pathname === '/api/v1/auth/register') {
    return json(res, 200, { accessToken: 'local-dev-token', tenant: { id: 'tenant-acme', name: 'Acme Enterprise' } });
  }
  return json(res, 404, { error: 'not_found', path: url.pathname });
});

server.listen(port, host, () => {
  console.log(`Local API gateway ready on http://${host}:${port} (browser URL: http://localhost:${port})`);
});
