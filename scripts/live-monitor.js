const fs = require('fs');
const http = require('http');
const path = require('path');
const { ROOT } = require('./platform-utils');
const { checkConnectivity } = require('./zero-trust-localhost-verification');
const { AlertDispatcher } = require('./alert-dispatcher');

const DEFAULT_INTERVAL_MS = Number(process.env.LIVE_MONITOR_INTERVAL_MS || 5000);
const DEFAULT_HISTORY_LIMIT = Number(process.env.LIVE_MONITOR_HISTORY_LIMIT || 20);
const DEFAULT_EVENT_LIMIT = Number(process.env.LIVE_MONITOR_EVENT_LIMIT || 50);
const DEFAULT_PORT = Number(process.env.LIVE_MONITOR_PORT || 9095);
const RUNTIME_DIR = path.join(ROOT, 'runtime');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function jsonResponse(res, status, body) {
  const text = JSON.stringify(body, null, 2);
  res.writeHead(status, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(text),
  });
  res.end(text);
}

function summarizeState(lastEvent, lastSample, startedAt) {
  return {
    currentSeverity: lastEvent ? lastEvent.severity : 'SEV3',
    lastFailureType: lastEvent ? lastEvent.latestFailureType : null,
    uptimeState: lastSample && lastSample.passed === false ? 'degraded' : 'reachable',
    degraded: Boolean(lastSample && lastSample.degraded),
    checkedAt: lastSample && lastSample.checkedAt,
    monitorStartedAt: startedAt,
  };
}

class LiveMonitor {
  constructor(options = {}) {
    this.intervalMs = options.intervalMs || DEFAULT_INTERVAL_MS;
    this.historyLimit = options.historyLimit || DEFAULT_HISTORY_LIMIT;
    this.eventLimit = options.eventLimit || DEFAULT_EVENT_LIMIT;
    this.port = options.port || DEFAULT_PORT;
    this.dispatcher = options.dispatcher || new AlertDispatcher(options.dispatcherOptions || {});
    this.history = [];
    this.events = [];
    this.startedAt = new Date().toISOString();
    this.stopped = false;
    this.server = null;
  }

  recordEvent(event) {
    this.events.push(event);
    if (this.events.length > this.eventLimit) {
      this.events.splice(0, this.events.length - this.eventLimit);
    }
  }

  async collectOnce() {
    const sample = await checkConnectivity();
    const event = this.dispatcher.dispatch(sample, this.history, {
      policyOptions: { historyWindow: this.historyLimit },
    });
    this.history.push(sample);
    if (this.history.length > this.historyLimit) {
      this.history.splice(0, this.history.length - this.historyLimit);
    }
    this.recordEvent(event);
    return { sample, event };
  }

  startDashboard() {
    this.server = http.createServer((req, res) => {
      if (req.url === '/alerts') {
        jsonResponse(res, 200, {
          events: this.events.slice(-this.eventLimit),
        });
        return;
      }
      if (req.url === '/health/summary') {
        jsonResponse(res, 200, summarizeState(
          this.events[this.events.length - 1],
          this.history[this.history.length - 1],
          this.startedAt,
        ));
        return;
      }
      jsonResponse(res, 404, { error: 'not_found' });
    });
    this.server.listen(this.port, '127.0.0.1', () => {
      console.log(`Live monitor dashboard: http://127.0.0.1:${this.port}`);
    });
  }

  async start() {
    fs.mkdirSync(RUNTIME_DIR, { recursive: true });
    this.startDashboard();
    while (!this.stopped) {
      try {
        const { event } = await this.collectOnce();
        console.log(JSON.stringify({
          timestamp: event.timestamp,
          severity: event.severity,
          routed: event.routed,
          suppressed: event.suppressed,
          latestFailureType: event.latestFailureType,
        }));
      } catch (error) {
        const event = this.dispatcher.dispatch({
          checkedAt: new Date().toISOString(),
          classification: {
            serviceResults: [{
              service: 'monitor',
              classification: 'monitor_error',
              platformFailure: false,
            }],
          },
          checks: [{
            service: 'monitor',
            addressKind: 'self',
            passed: false,
            error: error.message,
          }],
          browser: { passed: true, skipped: true },
        }, this.history, {
          policyOptions: { historyWindow: this.historyLimit },
        });
        this.recordEvent(event);
        console.error(error.stack || error.message);
      }
      await sleep(this.intervalMs);
    }
  }

  async stop() {
    this.stopped = true;
    if (this.server) {
      await new Promise((resolve) => this.server.close(resolve));
    }
  }
}

if (require.main === module) {
  const monitor = new LiveMonitor();
  process.on('SIGINT', async () => {
    await monitor.stop();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await monitor.stop();
    process.exit(0);
  });
  monitor.start().catch((error) => {
    console.error(error.stack || error.message);
    process.exit(1);
  });
}

module.exports = {
  DEFAULT_INTERVAL_MS,
  DEFAULT_HISTORY_LIMIT,
  DEFAULT_EVENT_LIMIT,
  DEFAULT_PORT,
  LiveMonitor,
  summarizeState,
};
