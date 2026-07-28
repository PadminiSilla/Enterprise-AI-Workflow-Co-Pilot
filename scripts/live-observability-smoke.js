const path = require('path');
const { ROOT } = require('./platform-utils');
const { AlertDispatcher } = require('./alert-dispatcher');

function monitorErrorSample(reason = 'socket hang up') {
  return {
    checkedAt: new Date().toISOString(),
    classification: {
      passed: true,
      degraded: true,
      serviceResults: [{
        service: 'frontend',
        port: 3000,
        classification: 'monitor_error',
        platformFailure: false,
        listenerActive: true,
        listenerOwners: [12345],
        alternateLoopbackSucceeded: true,
        browserFunctional: true,
      }],
    },
    checks: [
      {
        service: 'frontend',
        addressKind: 'localhost',
        name: 'frontend-localhost',
        passed: false,
        error: reason,
        code: 'ECONNRESET',
        port: 3000,
      },
      {
        service: 'frontend',
        addressKind: 'ipv4',
        name: 'frontend-ipv4',
        passed: true,
        status: 200,
        port: 3000,
      },
    ],
    listeners: [{
      LocalPort: 3000,
      State: 2,
      OwningProcess: 12345,
    }],
    browser: { passed: true },
  };
}

function outageSample() {
  return {
    checkedAt: new Date().toISOString(),
    classification: {
      passed: false,
      degraded: true,
      serviceResults: [{
        service: 'frontend',
        port: 3000,
        classification: 'service_outage',
        platformFailure: true,
        listenerActive: false,
        listenerOwners: [],
        alternateLoopbackSucceeded: false,
        browserFunctional: false,
      }],
    },
    checks: [
      {
        service: 'frontend',
        addressKind: 'localhost',
        name: 'frontend-localhost',
        passed: false,
        error: 'connect ECONNREFUSED localhost:3000',
        code: 'ECONNREFUSED',
        port: 3000,
      },
      {
        service: 'frontend',
        addressKind: 'ipv4',
        name: 'frontend-ipv4',
        passed: false,
        error: 'connect ECONNREFUSED 127.0.0.1:3000',
        code: 'ECONNREFUSED',
        port: 3000,
      },
      {
        service: 'frontend',
        addressKind: 'ipv6',
        name: 'frontend-ipv6',
        passed: false,
        error: 'connect ECONNREFUSED ::1:3000',
        code: 'ECONNREFUSED',
        port: 3000,
      },
    ],
    listeners: [],
    browser: { passed: false },
  };
}

function runSmoke() {
  const dispatcher = new AlertDispatcher({
    routeCooldownMs: 300000,
  });
  const history = [];
  const events = [];
  const scenarios = [
    { name: 'transient_socket_hang_up', sample: monitorErrorSample() },
    { name: 'repeated_monitor_error_1', sample: monitorErrorSample('repeated localhost reset') },
    { name: 'repeated_monitor_error_2', sample: monitorErrorSample('repeated localhost reset') },
    { name: 'repeated_monitor_error_3_no_flood', sample: monitorErrorSample('repeated localhost reset') },
    { name: 'forced_outage', sample: outageSample() },
  ];

  for (const scenario of scenarios) {
    const event = dispatcher.dispatch(scenario.sample, history, {
      timestamp: new Date().toISOString(),
    });
    events.push({
      scenario: scenario.name,
      severity: event.severity,
      routed: event.routed,
      suppressed: event.suppressed,
      actions: event.actions,
      suppressionReasons: event.suppressionReasons,
      latestFailureType: event.latestFailureType,
    });
    history.push(scenario.sample);
  }

  const alertLog = path.relative(ROOT, dispatcher.alertLog);
  console.log(JSON.stringify({
    alertLog,
    events,
    expected: {
      transient_socket_hang_up: 'SEV2',
      repeated_monitor_error_2: 'SEV1',
      repeated_monitor_error_3_no_flood: 'SEV1 routed=false',
      forced_outage: 'SEV0',
    },
  }, null, 2));
}

if (require.main === module) {
  runSmoke();
}

module.exports = {
  monitorErrorSample,
  outageSample,
  runSmoke,
};
