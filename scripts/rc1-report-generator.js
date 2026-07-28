const fs = require('fs');
const path = require('path');
const { ROOT, readJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const SOURCE = path.join(REPORT_DIR, 'rc1-validation-results.json');
const REPORT = path.join(ROOT, 'docs', 'RC1_RELEASE_REPORT.md');
const DASHBOARD = path.join(ROOT, 'docs', 'RC1_RELEASE_READINESS_DASHBOARD.md');

function loadReport() {
  if (!fs.existsSync(SOURCE)) {
    return {
      releaseCandidate: 'RC-1',
      generatedAt: new Date().toISOString(),
      status: 'not-run',
      score: 0,
      checks: { environment: [], validations: [] },
      requiredFailures: [{ name: 'RC-1 validation runner has not been executed', status: 'not-run' }],
    };
  }
  return readJson(SOURCE);
}

function rows(items) {
  if (!items.length) return '| No checks recorded | not-run | |\n| --- | --- | --- |';
  return [
    '| Check | Status | Evidence |',
    '| --- | --- | --- |',
    ...items.map((item) => {
      const evidence = item.error || item.output || item.outputTail || item.command || '';
      return `| ${item.name} | ${item.status || (item.ok ? 'passed' : 'failed')} | ${String(evidence).replace(/\r?\n/g, '<br>').slice(0, 300)} |`;
    }),
  ].join('\n');
}

function readinessBand(score) {
  if (score >= 90) return 'Release candidate ready';
  if (score >= 75) return 'Operationally close, blockers remain';
  if (score >= 50) return 'Validation incomplete';
  return 'Not release ready';
}

const report = loadReport();
const envChecks = report.checks.environment || [];
const validations = report.checks.validations || [];
const failures = report.requiredFailures || [];

const reportBody = `# RC-1 Release Report

Generated: ${new Date().toISOString()}

## Summary

- Release candidate: ${report.releaseCandidate || 'RC-1'}
- Status: ${report.status}
- Score: ${report.score}/100
- Readiness: ${readinessBand(report.score)}

## Environment Readiness

${rows(envChecks)}

## Validation Gates

${rows(validations)}

## Blocking Failures

${failures.length ? failures.map((item) => `- ${item.name}: ${item.status}${item.error ? ` (${item.error})` : ''}`).join('\n') : '- None'}

## Operational Decision

RC-1 can be promoted only when fresh install, workspace validation, TypeScript validation, workspace build, tests, Docker stack, Helm validation, Golden Path, E2E, and preview deployment are all passing on a clean supported machine.
`;

const dashboardBody = `# RC-1 Release Readiness Dashboard

Generated: ${new Date().toISOString()}

| Metric | Value |
| --- | --- |
| Release | ${report.releaseCandidate || 'RC-1'} |
| Status | ${report.status} |
| Score | ${report.score}/100 |
| Readiness band | ${readinessBand(report.score)} |
| Environment checks | ${envChecks.filter((item) => item.ok).length}/${envChecks.length} passing |
| Validation gates | ${validations.filter((item) => item.ok).length}/${validations.length} passing |
| Blocking failures | ${failures.length} |

## Gate Status

${rows([...envChecks, ...validations])}
`;

fs.writeFileSync(REPORT, reportBody);
fs.writeFileSync(DASHBOARD, dashboardBody);
console.log(`generated ${path.relative(ROOT, REPORT)}`);
console.log(`generated ${path.relative(ROOT, DASHBOARD)}`);
