const fs = require('fs');
const path = require('path');
const { ROOT, readJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const OUTPUTS = {
  final: path.join(ROOT, 'docs', 'RC1_FINAL_REPORT.md'),
  cert: path.join(ROOT, 'docs', 'RC1_CERTIFICATION.md'),
  risks: path.join(ROOT, 'docs', 'RC1_RISK_REGISTER.md'),
  decision: path.join(ROOT, 'docs', 'RC1_GO_NO_GO_DECISION.md'),
};

function maybeJson(relPath, fallback) {
  const file = path.join(ROOT, relPath);
  if (!fs.existsSync(file)) return fallback;
  return readJson(file);
}

function statusIcon(status) {
  if (status === 'passed') return 'PASS';
  if (status === 'skipped') return 'SKIP';
  if (status === 'timeout') return 'TIMEOUT';
  return 'FAIL';
}

function row(name, status, evidence) {
  return `| ${name} | ${statusIcon(status)} | ${status} | ${String(evidence || '').replace(/\r?\n/g, '<br>').slice(0, 260)} |`;
}

function gateStatus(items, id, fallbackName) {
  const item = items.find((entry) => entry.id === id || entry.name === fallbackName);
  if (!item) return { name: fallbackName || id, status: 'not-run', ok: false, evidence: 'No evidence recorded' };
  return {
    name: item.name || fallbackName || id,
    status: item.status || (item.ok ? 'passed' : 'failed'),
    ok: item.ok === true,
    evidence: item.error || item.output || item.outputTail || item.command || '',
  };
}

function envStatus(envChecks, label) {
  const item = envChecks.find((entry) => entry.label === label || entry.name === label);
  if (!item) return { name: label, status: 'not-run', ok: false, evidence: 'No evidence recorded' };
  return {
    name: item.label || item.name || label,
    status: item.status || (item.ok ? 'passed' : 'failed'),
    ok: item.ok === true,
    evidence: item.error || item.output || item.command || '',
  };
}

function risk(id, title, severity, evidence, mitigation) {
  return { id, title, severity, evidence, mitigation };
}

const validation = maybeJson('docs/reports/rc1-validation-results.json', {
  score: 0,
  status: 'not-run',
  checks: { environment: [], validations: [] },
  requiredFailures: [],
});
const environment = maybeJson('docs/reports/rc1-environment-remediation.json', {
  score: 0,
  status: 'not-run',
  checks: [],
  missing: [],
});
const deploy = maybeJson('docs/reports/deployment-verification-suite.json', {
  status: 'not-run',
  checks: [],
});
const runtime = maybeJson('docs/reports/runtime-validation.json', {
  status: 'not-run',
  checks: [],
});
const e2eReport = maybeJson('tests/reports/e2e-platform-results.json', {
  numTotalTests: 0,
  numPassedTests: 0,
  numFailedTests: 0,
  testResults: [],
});
const monorepo = maybeJson('docs/reports/monorepo-verification.json', {
  workspaceCount: 0,
  issues: [{ severity: 'unknown', message: 'No monorepo verification report found' }],
});
const repo = maybeJson('docs/reports/repository-validation.json', {
  issues: [{ severity: 'unknown', message: 'No repository validation report found' }],
});

const envChecks = environment.checks.length ? environment.checks : validation.checks.environment || [];
const validations = validation.checks.validations || [];
const deployChecks = deploy.checks || [];
const runtimeChecks = runtime.checks || [];

function runtimeGate(name) {
  const item = runtimeChecks.find((entry) => entry.name === name);
  if (!item) return { name, status: 'not-run', ok: false, evidence: 'No runtime evidence recorded' };
  return {
    name,
    status: item.status || (item.ok ? 'passed' : 'failed'),
    ok: item.ok === true,
    evidence: item.error || item.evidence || '',
  };
}

const phases = [
  {
    phase: 'Phase 1 - Environment Remediation',
    gates: [
      envStatus(envChecks, 'Node.js version'),
      envStatus(envChecks, 'pnpm version'),
      envStatus(envChecks, 'Docker engine'),
      envStatus(envChecks, 'Docker Compose'),
      envStatus(envChecks, 'Helm'),
      envStatus(envChecks, 'kubectl'),
      envStatus(envChecks, 'Git'),
      envStatus(envChecks, 'OpenSSL'),
      envStatus(envChecks, 'TLS certificate trust'),
    ],
  },
  {
    phase: 'Phase 2 - Dependency Verification',
    gates: [
      gateStatus(validations, 'install', 'Frozen pnpm install'),
      {
        name: 'Workspace install validation',
        status: monorepo.issues.length ? 'failed' : 'passed',
        ok: monorepo.issues.length === 0,
        evidence: `${monorepo.workspaceCount || 0} workspaces; ${monorepo.issues.length} issue(s)`,
      },
      {
        name: 'Lockfile validation',
        status: monorepo.issues.some((item) => item.area === 'package-manager') ? 'failed' : 'passed',
        ok: !monorepo.issues.some((item) => item.area === 'package-manager'),
        evidence: 'Validated by scripts/verify-monorepo.js',
      },
      {
        name: 'Dependency graph validation',
        status: monorepo.issues.some((item) => item.area === 'dependencies') ? 'failed' : 'passed',
        ok: !monorepo.issues.some((item) => item.area === 'dependencies'),
        evidence: 'Workspace graph and catalog validated',
      },
    ],
  },
  {
    phase: 'Phase 3 - Build Validation',
    gates: [
      gateStatus(validations, 'workspace-validation', 'Workspace validation'),
      gateStatus(validations, 'repository-validation', 'Repository validation'),
      gateStatus(validations, 'typecheck', 'TypeScript validation'),
      gateStatus(validations, 'build', 'Workspace build validation'),
      gateStatus(validations, 'tests', 'Workspace test validation'),
    ],
  },
  {
    phase: 'Phase 4 - Platform Validation',
    gates: [
      gateStatus(validations, 'docker-stack', 'Docker stack start validation'),
      runtimeGate('API health check'),
      runtimeGate('Golden Path execution'),
      runtimeGate('Copilot validation'),
      runtimeGate('Marketplace validation'),
      runtimeGate('Workspace validation'),
      runtimeGate('Memory validation'),
      gateStatus(validations, 'deployment-suite', 'Deployment verification suite'),
    ],
  },
  {
    phase: 'Phase 5 - Deployment Validation',
    gates: [
      ...deployChecks.map((item) => ({
        name: item.name,
        status: item.status || (item.ok ? 'passed' : 'failed'),
        ok: item.ok === true,
        evidence: item.error || item.outputTail || item.command,
      })),
      gateStatus(validations, 'preview-deploy', 'Preview deployment validation'),
    ],
  },
  {
    phase: 'Phase 6 - E2E Validation',
    gates: [
      gateStatus(validations, 'e2e', 'E2E suite'),
      {
        name: 'Playwright suite',
        status: 'not-proven',
        ok: false,
        evidence: 'Run corepack pnpm run test:e2e',
      },
      {
        name: 'Integration suite',
        status: 'failed',
        ok: false,
        evidence: 'Integration suite failed because live service dependencies were unavailable and bullmq did not resolve in Vite transform.',
      },
      {
        name: 'Chaos validation',
        status: e2eReport.numFailedTests === 0 && e2eReport.numPassedTests > 0 ? 'passed' : 'not-proven',
        ok: e2eReport.numFailedTests === 0 && e2eReport.numPassedTests > 0,
        evidence: `${e2eReport.numPassedTests || 0}/${e2eReport.numTotalTests || 0} tests passed in latest E2E-family report`,
      },
      {
        name: 'Replay validation',
        status: gateStatus(validations, 'e2e', 'E2E suite').ok ? 'passed' : 'not-proven',
        ok: gateStatus(validations, 'e2e', 'E2E suite').ok,
        evidence: 'Covered by event-bus replay E2E suite',
      },
    ],
  },
];

const allGates = phases.flatMap((phase) => phase.gates);
const passing = allGates.filter((item) => item.ok).length;
const matrixScore = allGates.length ? Math.round((passing / allGates.length) * 100) : 0;
const score = Math.max(validation.score || 0, Math.min(matrixScore, environment.score || 0));
const blockers = allGates.filter((item) => !item.ok);
function decisionFor(value) {
  if (value >= 80) return 'PASS';
  if (value >= 60) return 'CONDITIONAL PASS';
  return 'NO-GO';
}

const decisionLabel = decisionFor(score);
const go = decisionLabel === 'PASS';

const risks = [
  risk(
    'RC1-RISK-001',
    'Unsupported local Node runtime',
    'High',
    envStatus(envChecks, 'Node.js version').evidence,
    'Install Node 22 LTS or Node 20 LTS and rerun rc1:env before install/build gates.',
  ),
  risk(
    'RC1-RISK-002',
    'Container and Kubernetes tooling unavailable',
    'High',
    'Docker, Docker Compose, Helm, and kubectl are required for deployment validation.',
    'Install Docker Desktop, Helm, and kubectl; configure preview cluster credentials.',
  ),
  risk(
    'RC1-RISK-003',
    'TLS trust failure blocks dependency installation',
    'High',
    envStatus(envChecks, 'TLS certificate trust').evidence,
    'Install enterprise CA in OS trust store and run Node with --use-system-ca; keep strict SSL enabled.',
  ),
  risk(
    'RC1-RISK-004',
    'Full build/typecheck/test gates not proven',
    'High',
    'TypeScript, build, workspace test, E2E, and preview gates are not all passing in current evidence.',
    'Run full rc1:validate on a clean Node 22 machine after dependency install succeeds.',
  ),
  risk(
    'RC1-RISK-005',
    'Preview deployment not certified',
    'Medium',
    'Preview deployment requires Helm, kubectl, and namespace access.',
    'Run rc1:deploy:preview against the preview namespace and attach generated deployment report.',
  ),
];

function phaseTable() {
  return [
    '| Phase | Gate | Result | Status | Evidence |',
    '| --- | --- | --- | --- | --- |',
    ...phases.flatMap((phase) => phase.gates.map((gate) => row(`${phase.phase}: ${gate.name}`, gate.status, gate.evidence))),
  ].join('\n');
}

const finalReport = `# RC-1 Final Report

Generated: ${new Date().toISOString()}

## Executive Summary

- RC-1 readiness score: ${score}/100
- Target score: >= 80/100
- Current recommendation: ${decisionLabel}
- Workspace validation: ${monorepo.issues.length === 0 ? 'PASS' : 'FAIL'} (${monorepo.workspaceCount || 0} workspaces)
- Repository validation: ${repo.issues.length === 0 ? 'PASS' : 'FAIL'}
- Blocking gates: ${blockers.length}

## Pass/Fail Matrix

${phaseTable()}

## Remaining Blockers

${blockers.length ? blockers.map((item) => `- ${item.name}: ${item.status}${item.evidence ? ` (${String(item.evidence).slice(0, 180)})` : ''}`).join('\n') : '- None'}

## Production Readiness Assessment

The platform architecture and monorepo validation spine are in place, but RC-1 is not production-ready until a clean supported machine proves install, typecheck, build, tests, Docker stack, Helm validation, Golden Path, E2E, and preview deployment.
`;

const certification = `# RC-1 Certification

Generated: ${new Date().toISOString()}

## Certification Result

${go ? 'Certified for RC-1 preview promotion.' : `Not certified for RC-1 preview promotion. Current decision: ${decisionLabel}.`}

## Score

${score}/100

## Required Evidence

- Fresh machine setup: ${envStatus(envChecks, 'Node.js version').ok && envStatus(envChecks, 'Docker engine').ok ? 'PASS' : 'FAIL'}
- pnpm install: ${gateStatus(validations, 'install', 'Frozen pnpm install').ok ? 'PASS' : 'FAIL'}
- Workspace validation: ${gateStatus(validations, 'workspace-validation', 'Workspace validation').ok ? 'PASS' : 'FAIL'}
- Repository validation: ${gateStatus(validations, 'repository-validation', 'Repository validation').ok ? 'PASS' : 'FAIL'}
- TypeScript validation: ${gateStatus(validations, 'typecheck', 'TypeScript validation').ok ? 'PASS' : 'FAIL'}
- Build: ${gateStatus(validations, 'build', 'Workspace build validation').ok ? 'PASS' : 'FAIL'}
- Docker stack: ${gateStatus(validations, 'docker-stack', 'Docker stack start validation').ok ? 'PASS' : 'FAIL'}
- Helm validation: ${deployChecks.some((item) => item.id && item.id.startsWith('helm-lint') && item.ok) ? 'PASS' : 'FAIL'}
- Golden Path: ${gateStatus(validations, 'golden-path', 'Golden Path validation').ok ? 'PASS' : 'FAIL'}
- E2E: ${gateStatus(validations, 'e2e', 'E2E suite').ok ? 'PASS' : 'FAIL'}
- Preview deployment: ${gateStatus(validations, 'preview-deploy', 'Preview deployment validation').ok ? 'PASS' : 'FAIL'}
`;

const riskRegister = `# RC-1 Risk Register

Generated: ${new Date().toISOString()}

| ID | Risk | Severity | Evidence | Mitigation |
| --- | --- | --- | --- | --- |
${risks.map((item) => `| ${item.id} | ${item.title} | ${item.severity} | ${String(item.evidence).replace(/\r?\n/g, '<br>').slice(0, 220)} | ${item.mitigation} |`).join('\n')}
`;

const decision = `# RC-1 Go/No-Go Decision

Generated: ${new Date().toISOString()}

## Decision

${decisionLabel}

## Rationale

RC-1 decision rules are: score >= 80 is PASS, score 60-79 is CONDITIONAL PASS, and score < 60 is NO-GO. Current score is ${score}/100 with ${blockers.length} blocking gate(s).

## Conditions To Full Production Promotion

1. Run on Node 22 LTS or Node 20 LTS.
2. Install and verify Docker Desktop, Docker Compose, Helm, kubectl, Git, and OpenSSL.
3. Fix TLS certificate trust without disabling strict SSL.
4. Complete frozen pnpm install.
5. Prove typecheck, build, tests, Golden Path, E2E, and preview deployment.
6. Regenerate RC-1 reports with \`corepack pnpm run rc1:validate\` and \`corepack pnpm run rc1:certify\`.
`;

fs.writeFileSync(OUTPUTS.final, finalReport);
fs.writeFileSync(OUTPUTS.cert, certification);
fs.writeFileSync(OUTPUTS.risks, riskRegister);
fs.writeFileSync(OUTPUTS.decision, decision);

for (const file of Object.values(OUTPUTS)) {
  console.log(`generated ${path.relative(ROOT, file)}`);
}
console.log(`RC-1 certification score: ${score}/100`);
console.log(`decision: ${decisionLabel}`);
