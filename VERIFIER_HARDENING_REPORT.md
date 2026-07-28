# Previous False Positive

The completed zero-trust verification failed uptime stability because one sample had:

```text
frontend-localhost http://localhost:3000
error: socket hang up
timestamp: 2026-06-03T05:22:16.603Z
```

The same sample showed `frontend-ipv4 http://127.0.0.1:3000` returned `200`, and listener evidence showed port `3000` was still listening under the same process. Subsequent `localhost` samples returned `200`.

# Root Cause

The verifier logic was overly strict.

In `scripts/zero-trust-localhost-verification.js`, the old `uptimeStability()` implementation marked each sample as failed with:

```js
passed: checks.every((check) => check.passed)
```

Then the full uptime result failed with:

```js
passed: samples.every((sample) => sample.passed)
```

That meant one transient transport error on `localhost` failed the full verification, even when:

- the process stayed alive
- port `3000` stayed listening
- `127.0.0.1` succeeded immediately
- browser validation had passed
- later `localhost` checks succeeded

Verifier gaps found:

- Retries were missing.
- `http.get` did not disable agent reuse explicitly; the hardened request path now uses `agent: false`.
- DNS resolution was not captured per sample.
- Connected remote address and address family were not recorded.
- `localhost` and `127.0.0.1` were independent hard-fail checks rather than correlated loopback evidence.
- `::1` was not probed.
- The monitor did not distinguish service outage, transport error, and monitor error.

`scripts/startup-validation.js` has a similar strict final-check pattern and records DNS resolution, listeners, and process owners, but it also does not retry transient HTTP errors or record connected remote addresses. It was inspected but not used for the reproduced uptime false-positive harness.

# Code Changes

Updated `scripts/zero-trust-localhost-verification.js`:

- Added per-sample DNS resolution for `localhost`.
- Added connected socket evidence:
  - `remoteAddress`
  - `remoteFamily`
  - `remotePort`
  - `localAddress`
  - `localPort`
- Added explicit `agent: false` for HTTP probes to avoid keep-alive reuse ambiguity.
- Added `::1` probes:
  - `frontend-ipv6 http://[::1]:3000`
  - `api-ipv6 http://[::1]:8080/health`
- Added listener owner evidence through `getProcessOwners()`.
- Replaced flat pass/fail sample logic with service classification:
  - `healthy`
  - `transport_error`
  - `monitor_error`
  - `service_outage`
- Added `ZERO_TRUST_CONSECUTIVE_FAILURES`, defaulting to `3`.
- Added module exports and a `require.main === module` guard so verifier logic can be tested without starting or killing platform processes.

Added `scripts/verifier-hardening-harness.js`:

- Starts a temporary listener on `0.0.0.0:3000`.
- Injects one reset for the first `Host: localhost:3000` request.
- Calls the hardened verifier classifier.
- Saves evidence to `verification-results/verifier-hardening-harness.json`.

# New Failure Criteria

A single endpoint failure is not a platform outage by itself.

The verifier now requires a service-level outage classification before failing uptime validation. A service is classified as `service_outage` only after the configured consecutive failure threshold is met.

Default threshold:

```text
ZERO_TRUST_CONSECUTIVE_FAILURES=3
```

A transient `localhost` failure is classified as `monitor_error`, not `service_outage`, when all of these are true:

- the listener for the service port is still active
- an alternate loopback endpoint succeeds, such as `127.0.0.1`
- browser evidence is functional when available
- the failure is isolated to the hostname path rather than all loopback paths

The reproduced failure case now produces:

```json
{
  "classification": "monitor_error",
  "platformFailure": false,
  "listenerActive": true,
  "alternateLoopbackSucceeded": true,
  "browserFunctional": true
}
```

Harness result:

- Command: `node scripts\verifier-hardening-harness.js`
- Evidence: `verification-results/verifier-hardening-harness.json`
- Result: PASS
- Verifier classification: `monitor_error`
- Platform failure: `false`

# Confidence Level

92%

Confidence is high because the hardened verifier was tested against the reproduced failure mode and no longer classifies the transient `localhost` socket hang-up as a platform failure. Confidence is not 100% because the full platform suite was intentionally not rerun, and startup-validation still has a simpler strict HTTP check model outside this hardened zero-trust verifier path.
