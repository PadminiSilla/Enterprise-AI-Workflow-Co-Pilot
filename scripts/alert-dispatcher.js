const fs = require('fs');
const path = require('path');
const { ROOT } = require('./platform-utils');
const { mapVerifierToAlert } = require('./alert-policy-mapping');

const RUNTIME_DIR = path.join(ROOT, 'runtime');
const ALERTS_LOG = path.join(RUNTIME_DIR, 'alerts.log');
const INCIDENTS_LOG = path.join(RUNTIME_DIR, 'incidents.log');
const WARNINGS_LOG = path.join(RUNTIME_DIR, 'warnings.log');
const METRICS_LOG = path.join(RUNTIME_DIR, 'metrics.log');
const WEBHOOK_STUB_LOG = path.join(RUNTIME_DIR, 'pagerduty-webhook-stub.log');
const DEFAULT_ROUTE_COOLDOWN_MS = 60000;

function now() {
  return new Date().toISOString();
}

function appendJsonLine(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(value)}\n`);
}

function latestFailureType(sample) {
  const results = sample && sample.classification && sample.classification.serviceResults;
  if (Array.isArray(results)) {
    const failed = results.find((result) => result.classification !== 'healthy');
    if (failed) return failed.classification;
  }
  const checks = sample && Array.isArray(sample.checks) ? sample.checks : [];
  const failedCheck = checks.find((check) => check.passed === false);
  return failedCheck ? failedCheck.code || failedCheck.error || 'probe_failure' : null;
}

function routeKey(alert) {
  const failedKinds = alert.correlation && Array.isArray(alert.correlation.failedAddressKinds)
    ? alert.correlation.failedAddressKinds.join(',')
    : 'none';
  return `${alert.severity}:${failedKinds}:${(alert.reasons || []).join('|')}`;
}

class AlertDispatcher {
  constructor(options = {}) {
    this.alertLog = options.alertLog || ALERTS_LOG;
    this.incidentLog = options.incidentLog || INCIDENTS_LOG;
    this.warningLog = options.warningLog || WARNINGS_LOG;
    this.metricsLog = options.metricsLog || METRICS_LOG;
    this.webhookStubLog = options.webhookStubLog || WEBHOOK_STUB_LOG;
    this.routeCooldownMs = options.routeCooldownMs || DEFAULT_ROUTE_COOLDOWN_MS;
    this.recentRoutes = new Map();
  }

  shouldRoute(alert, timestampMs = Date.now()) {
    if (alert.severity === 'SEV2' || alert.severity === 'SEV3') return true;
    const key = routeKey(alert);
    const last = this.recentRoutes.get(key) || 0;
    if (timestampMs - last < this.routeCooldownMs) return false;
    this.recentRoutes.set(key, timestampMs);
    return true;
  }

  dispatch(sample, history = [], options = {}) {
    const alert = mapVerifierToAlert(sample, history, options.policyOptions || {});
    const timestamp = options.timestamp || now();
    const timestampMs = options.timestampMs || Date.now();
    const routed = this.shouldRoute(alert, timestampMs);
    const event = {
      id: `${timestamp}-${Math.random().toString(16).slice(2)}`,
      timestamp,
      severity: alert.severity,
      label: alert.label,
      actions: alert.actions,
      page: alert.page,
      incident: alert.incident,
      routed,
      suppressed: alert.suppressed,
      suppressionReasons: alert.suppressionReasons,
      reasons: alert.reasons,
      latestFailureType: latestFailureType(sample),
      correlation: alert.correlation,
      temporal: alert.temporal,
    };

    appendJsonLine(this.alertLog, event);

    if (alert.severity === 'SEV0' && routed) {
      appendJsonLine(this.incidentLog, { ...event, route: 'incident_log' });
      appendJsonLine(this.webhookStubLog, {
        timestamp,
        route: 'pagerduty_webhook_stub',
        severity: alert.severity,
        summary: event.reasons.join('; '),
        dedupeKey: routeKey(alert),
      });
      console.error(`[SEV0] ${event.reasons.join('; ')}`);
    } else if (alert.severity === 'SEV1' && routed) {
      appendJsonLine(this.warningLog, { ...event, route: 'warning_channel' });
      console.warn(`[SEV1] ${event.reasons.join('; ')}`);
    } else if (alert.severity === 'SEV2') {
      appendJsonLine(this.metricsLog, {
        timestamp,
        metric: 'zero_trust_alert_severity',
        severity: alert.severity,
        suppressed: alert.suppressed,
        failedAddressKinds: alert.correlation.failedAddressKinds || [],
      });
    }

    return event;
  }
}

module.exports = {
  ALERTS_LOG,
  INCIDENTS_LOG,
  WARNINGS_LOG,
  METRICS_LOG,
  WEBHOOK_STUB_LOG,
  AlertDispatcher,
  appendJsonLine,
};
