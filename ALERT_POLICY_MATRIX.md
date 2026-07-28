# Severity Definitions

## SEV0: Critical / Paging Incident

Immediate human response is required.

Triggers:

- Verifier classification is `service_outage`.
- Consecutive hard failures are correlated across multiple loopback endpoints and browser validation fails.
- The platform is unreachable: all loopback paths fail and there is no reachable service evidence.

Actions:

- PAGE ON-CALL
- OPEN INCIDENT
- LOG AS SEV0

## SEV1: High / Degraded Service

Urgent attention is required, but this is not an immediate paging incident unless it persists beyond the configured threshold window.

Triggers:

- 3 consecutive `monitor_error` samples.
- Repeated monitor errors plus partial degradation signals.
- One loopback path fails consistently while other paths work intermittently.
- Elevated verifier error rate in uptime samples while at least one service path remains reachable.

Actions:

- ALERT DASHBOARD
- CREATE TICKET
- NO PAGE unless persistent beyond the production escalation window.

## SEV2: Warning / Noise or Degraded Signal

Non-urgent observability signal.

Triggers:

- `monitor_error` only.
- Single transient probe failure, such as `socket hang up`.
- No failure correlation across independent endpoints.
- Browser validation remains healthy.

Actions:

- LOG ONLY
- METRICS INCREMENT
- NO USER ALERT

## SEV3: Info

Informational diagnostic state.

Triggers:

- `healthy` verifier state.
- Startup success logs.
- Routine verifier runs.

Actions:

- LOG ONLY

# Mapping Rules

The policy layer is implemented by:

```js
const { mapVerifierToAlert } = require('./scripts/alert-policy-mapping');
```

Contract:

```js
const alert = mapVerifierToAlert(sample, history);
```

Inputs:

- `sample`: current verifier sample, including `classification.serviceResults`, `checks`, `listeners`, and optional `browser`.
- `history`: previous verifier samples. The mapper considers the last 10 samples by default.

Output:

```js
{
  severity: 'SEV2',
  label: 'Warning / Noise or Degraded Signal',
  actions: ['LOG_ONLY', 'METRICS_INCREMENT'],
  page: false,
  incident: false,
  reasons: ['Transient or isolated verifier degradation'],
  suppressed: true,
  suppressionReasons: ['Only localhost failed while IPv4 loopback and browser evidence remained healthy'],
  correlation: {
    failedAddressKinds: ['localhost'],
    successfulAddressKinds: ['ipv4'],
    allLoopbacksFail: false,
    browserFailed: false,
    listenerChanged: false,
    reachable: true,
    correlatedEndpointFailure: false
  },
  temporal: {
    historyWindow: 10,
    trailingMonitorErrors: 1,
    trailingServiceOutages: 0,
    trailingHardCorrelatedFailures: 0,
    monitorErrorThreshold: 3,
    serviceOutageThreshold: 3
  }
}
```

Primary mapping:

| Verifier / evidence state | Severity | Action |
| --- | --- | --- |
| Current `service_outage` | SEV0 | Page, open incident, log critical |
| All loopbacks fail, browser fails, no reachability | SEV0 | Page, open incident, log critical |
| 3 consecutive hard correlated failures with browser failure | SEV0 | Page, open incident, log critical |
| 3 consecutive `monitor_error` samples | SEV1 | Dashboard alert, ticket |
| Correlated partial degradation while service remains reachable | SEV1 | Dashboard alert, ticket |
| Single `monitor_error` | SEV2 | Log and increment metrics |
| Single transient probe failure | SEV2 | Log and increment metrics |
| Healthy sample | SEV3 | Log only |

# Escalation Logic

The policy is intentionally conservative.

- One failing probe becomes SEV2.
- Three consecutive `monitor_error` samples become SEV1.
- Current verifier-confirmed `service_outage` becomes SEV0.
- Three consecutive hard correlated failures with browser failure become SEV0.
- Mixed failures must show correlation before escalation.

Correlation signals:

- Multiple loopback kinds fail in the same sample.
- `localhost`, `127.0.0.1`, and `::1` all fail.
- Browser validation fails with endpoint failures.
- Listener or PID evidence changes while probes fail.
- Multiple services degrade in the same window.

# Suppression Rules

Suppress paging when the failure is likely verifier noise rather than user-facing outage:

- Only `localhost` fails while `127.0.0.1` succeeds.
- Browser validation remains healthy.
- Failure is isolated to a single probe type.
- No PID or listener changes are detected.
- At least one alternate loopback path remains reachable.

Suppression does not drop evidence. Suppressed events still emit logs and metrics.

Suppression output should include:

- Failed address kinds.
- Successful address kinds.
- Browser result.
- Listener/PID change status.
- Trailing sample counts.

# Temporal Behavior

Default policy window:

```text
historyWindow=10
```

Default thresholds:

```text
monitorErrorThreshold=3
serviceOutageThreshold=3
```

Temporal matrix:

| Pattern | Severity | Reason |
| --- | --- | --- |
| 1 transient failure | SEV2 | Single sample is not enough for urgent alerting |
| 1 `monitor_error` | SEV2 | Monitor path degraded, service still reachable |
| 3 consecutive `monitor_error` samples | SEV1 | Persistent monitor degradation requires investigation |
| 1 verifier-confirmed `service_outage` | SEV0 | Verifier has already classified platform failure |
| 3 consecutive hard correlated failures with browser failure | SEV0 | Independent signals corroborate outage |
| Healthy after previous failures | SEV3 | Recovery sample closes the active alert condition |

# Example Scenarios

## Transient Socket Hang Up

Evidence:

- `frontend-localhost` fails with `socket hang up`.
- `frontend-ipv4` returns `200`.
- Listener on port `3000` remains active.
- Browser evidence is healthy.

Verifier classification:

```text
monitor_error
```

Severity:

```text
SEV2
```

Action:

```text
LOG ONLY
METRICS INCREMENT
NO USER ALERT
```

Reason:

The failure is isolated to `localhost`, alternate loopback succeeds, and browser evidence remains healthy.

## Real Service Crash

Evidence:

- Frontend probes fail.
- Listener for port `3000` disappears or PID changes unexpectedly.
- Browser validation fails.
- Verifier emits `service_outage`.

Verifier classification:

```text
service_outage
```

Severity:

```text
SEV0
```

Action:

```text
PAGE ON-CALL
OPEN INCIDENT
LOG AS SEV0
```

Reason:

The verifier has confirmed a service outage with corroborating listener and browser evidence.

## DNS Mismatch: localhost vs 127.0.0.1

Evidence:

- `localhost` fails.
- `127.0.0.1` succeeds.
- Browser validation succeeds.
- Listener remains stable.

Verifier classification:

```text
monitor_error
```

Severity:

```text
SEV2 for the first occurrence
SEV1 after 3 consecutive monitor_error samples
```

Action:

```text
SEV2: LOG ONLY, METRICS INCREMENT
SEV1: ALERT DASHBOARD, CREATE TICKET
```

Reason:

This is a degraded verifier or resolver path, not proven platform outage. Persistence upgrades it to investigation, not paging.

## Partial Degradation: API Up, Frontend Down

Evidence:

- API loopback checks pass.
- Frontend loopback checks fail or browser validation fails.
- At least one service remains reachable.

Verifier classification:

```text
monitor_error or service_outage, depending on frontend failure persistence and correlation
```

Severity:

```text
SEV1 if reachable but correlated partial degradation persists
SEV0 if verifier emits service_outage
```

Action:

```text
SEV1: ALERT DASHBOARD, CREATE TICKET
SEV0: PAGE ON-CALL, OPEN INCIDENT, LOG AS SEV0
```

Reason:

Partial degradation needs urgent triage. It becomes paging only when the verifier confirms service outage or independent failure signals fully correlate.

## Full Outage: No Listeners

Evidence:

- `localhost`, `127.0.0.1`, and `::1` fail.
- Browser validation fails.
- No active listeners are present for required ports.
- No alternate path succeeds.

Verifier classification:

```text
service_outage
```

Severity:

```text
SEV0
```

Action:

```text
PAGE ON-CALL
OPEN INCIDENT
LOG AS SEV0
```

Reason:

All independent reachability signals indicate platform outage.

# Edge Cases

## IPv6 Fails but IPv4 Succeeds

Severity should remain SEV2 unless the failure is persistent or browser evidence also fails.

## Browser Fails but API Health Succeeds

Severity should be SEV1 if the frontend path is degraded and the API remains reachable. Escalate to SEV0 only after verifier-confirmed `service_outage` or hard correlated failures.

## Listener Exists but All HTTP Probes Fail

Treat as suspicious. If browser also fails and failures persist or the verifier emits `service_outage`, escalate to SEV0.

## PID Changes During Startup

Do not page on PID change alone. Combine it with failed probes and browser failure before escalation.

## Missing Browser Evidence

Do not assume browser failure. Missing browser evidence should prevent monitor noise from paging unless endpoint correlation independently proves outage.

# Recommended Production Integrations (PagerDuty / Grafana / Prometheus style)

## Prometheus Metrics

Recommended counters and gauges:

```text
zero_trust_alert_severity{severity="SEV0|SEV1|SEV2|SEV3"}
zero_trust_monitor_errors_total{service, addressKind}
zero_trust_service_outages_total{service}
zero_trust_suppressed_pages_total{reason}
zero_trust_failed_probe_total{service, addressKind, code}
zero_trust_listener_changes_total{service, port}
zero_trust_browser_failures_total{service}
```

## Grafana Panels

Recommended panels:

- Current severity by service.
- Trailing monitor error count.
- Trailing service outage count.
- Failed endpoint kind heatmap.
- Suppressed page count by reason.
- Listener/PID changes over time.

## PagerDuty Routing

Recommended routing:

- SEV0: trigger PagerDuty incident immediately.
- SEV1: create ticket and dashboard annotation. Page only if external SLO burn or production-defined persistence window also fires.
- SEV2: no PagerDuty event. Log and metric only.
- SEV3: no alert. Routine diagnostic log only.

## Alertmanager Rules

Example policy intent:

```text
page when zero_trust_alert_severity{severity="SEV0"} > 0
ticket when zero_trust_alert_severity{severity="SEV1"} > 0 for 10m
record only when zero_trust_alert_severity{severity="SEV2"} > 0
```

Final guardrail:

```text
A single transient error must never trigger SEV0 or SEV1 unless corroborated by multiple independent failure signals.
```
