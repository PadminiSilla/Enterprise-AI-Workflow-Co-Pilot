const DEFAULT_HISTORY_WINDOW = 10;
const DEFAULT_MONITOR_ERROR_THRESHOLD = 3;
const DEFAULT_SERVICE_OUTAGE_THRESHOLD = 3;

const SEVERITIES = {
  SEV0: {
    severity: 'SEV0',
    label: 'Critical / Paging Incident',
    actions: ['PAGE_ON_CALL', 'OPEN_INCIDENT', 'LOG_AS_SEV0'],
    page: true,
    incident: true,
  },
  SEV1: {
    severity: 'SEV1',
    label: 'High / Degraded Service',
    actions: ['ALERT_DASHBOARD', 'CREATE_TICKET'],
    page: false,
    incident: false,
  },
  SEV2: {
    severity: 'SEV2',
    label: 'Warning / Noise or Degraded Signal',
    actions: ['LOG_ONLY', 'METRICS_INCREMENT'],
    page: false,
    incident: false,
  },
  SEV3: {
    severity: 'SEV3',
    label: 'Info',
    actions: ['LOG_ONLY'],
    page: false,
    incident: false,
  },
};

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function serviceResults(sample) {
  return asArray(sample && sample.classification && sample.classification.serviceResults)
    .concat(asArray(sample && sample.serviceResults));
}

function checks(sample) {
  return asArray(sample && sample.checks)
    .concat(asArray(sample && sample.attempts));
}

function listeners(sample) {
  return asArray(sample && sample.listeners)
    .concat(asArray(sample && sample.listenerEvidence));
}

function browserPassed(sample) {
  if (!sample || !sample.browser) return true;
  return sample.browser.passed !== false;
}

function isListenerActive(entry) {
  return String(entry.State).toLowerCase() === 'listen' || Number(entry.State) === 2;
}

function listenerPids(sample) {
  return listeners(sample)
    .filter(isListenerActive)
    .map((entry) => entry.OwningProcess || entry.pid || entry.ProcessId)
    .filter(Boolean)
    .map(String)
    .sort();
}

function listenerChanged(current, previous) {
  if (!previous) return false;
  const currentPids = listenerPids(current);
  const previousPids = listenerPids(previous);
  if (currentPids.length !== previousPids.length) return true;
  return currentPids.some((pid, index) => pid !== previousPids[index]);
}

function failedAddressKinds(sample) {
  return [...new Set(checks(sample)
    .filter((check) => check && check.passed === false)
    .map((check) => check.addressKind)
    .filter(Boolean))];
}

function successfulAddressKinds(sample) {
  return [...new Set(checks(sample)
    .filter((check) => check && check.passed === true)
    .map((check) => check.addressKind)
    .filter(Boolean))];
}

function allLoopbacksFail(sample) {
  const kinds = ['localhost', 'ipv4', 'ipv6'];
  const seen = new Set(checks(sample).map((check) => check.addressKind).filter(Boolean));
  const successes = new Set(successfulAddressKinds(sample));
  return kinds.every((kind) => seen.has(kind) && !successes.has(kind));
}

function hasAnyReachability(sample) {
  return checks(sample).some((check) => check && check.passed === true)
    || serviceResults(sample).some((result) => result && result.alternateLoopbackSucceeded);
}

function hasMonitorError(sample) {
  return serviceResults(sample).some((result) => result && result.classification === 'monitor_error');
}

function hasServiceOutage(sample) {
  return serviceResults(sample).some((result) => result
    && (result.classification === 'service_outage' || result.platformFailure === true));
}

function hasPartialDegradation(sample) {
  const results = serviceResults(sample);
  return results.some((result) => result && result.classification !== 'healthy')
    && results.some((result) => result && result.classification === 'healthy');
}

function onlyIsolatedLocalhostFailure(sample) {
  const failed = failedAddressKinds(sample);
  const succeeded = successfulAddressKinds(sample);
  return failed.length === 1
    && failed[0] === 'localhost'
    && succeeded.includes('ipv4')
    && browserPassed(sample);
}

function correlatedEndpointFailure(sample) {
  const failed = failedAddressKinds(sample);
  return failed.length >= 2 || allLoopbacksFail(sample);
}

function countTrailing(samples, predicate) {
  let count = 0;
  for (let index = samples.length - 1; index >= 0; index -= 1) {
    if (!predicate(samples[index])) break;
    count += 1;
  }
  return count;
}

function selectSeverity(severity, reasons, extra = {}) {
  return {
    ...SEVERITIES[severity],
    reasons,
    suppressed: Boolean(extra.suppressed),
    suppressionReasons: extra.suppressionReasons || [],
    correlation: extra.correlation || {},
    temporal: extra.temporal || {},
  };
}

function mapVerifierToAlert(sample, history = [], options = {}) {
  const historyWindow = options.historyWindow || DEFAULT_HISTORY_WINDOW;
  const monitorErrorThreshold = options.monitorErrorThreshold || DEFAULT_MONITOR_ERROR_THRESHOLD;
  const serviceOutageThreshold = options.serviceOutageThreshold || DEFAULT_SERVICE_OUTAGE_THRESHOLD;
  const previous = asArray(history).slice(-historyWindow);
  const samples = previous.concat(sample).slice(-historyWindow);
  const lastSample = previous[previous.length - 1];
  const monitorErrors = countTrailing(samples, hasMonitorError);
  const serviceOutages = countTrailing(samples, hasServiceOutage);
  const hardCorrelatedFailures = countTrailing(samples, (entry) => (
    hasServiceOutage(entry)
    && correlatedEndpointFailure(entry)
    && browserPassed(entry) === false
  ));
  const currentAllLoopbacksFail = allLoopbacksFail(sample);
  const currentBrowserFailed = browserPassed(sample) === false;
  const currentListenerChanged = listenerChanged(sample, lastSample);
  const currentHasReachability = hasAnyReachability(sample);
  const currentHasMonitorError = hasMonitorError(sample);
  const currentHasServiceOutage = hasServiceOutage(sample);
  const isolatedLocalhost = onlyIsolatedLocalhostFailure(sample);
  const correlatedFailure = correlatedEndpointFailure(sample);

  const correlation = {
    failedAddressKinds: failedAddressKinds(sample),
    successfulAddressKinds: successfulAddressKinds(sample),
    allLoopbacksFail: currentAllLoopbacksFail,
    browserFailed: currentBrowserFailed,
    listenerChanged: currentListenerChanged,
    reachable: currentHasReachability,
    correlatedEndpointFailure: correlatedFailure,
  };
  const temporal = {
    historyWindow,
    trailingMonitorErrors: monitorErrors,
    trailingServiceOutages: serviceOutages,
    trailingHardCorrelatedFailures: hardCorrelatedFailures,
    monitorErrorThreshold,
    serviceOutageThreshold,
  };

  if (
    currentHasServiceOutage
    || serviceOutages >= serviceOutageThreshold
    || hardCorrelatedFailures >= serviceOutageThreshold
    || (currentAllLoopbacksFail && currentBrowserFailed && !currentHasReachability)
  ) {
    return selectSeverity('SEV0', ['Verifier-confirmed or fully correlated platform outage evidence'], {
      correlation,
      temporal,
    });
  }

  if (monitorErrors >= monitorErrorThreshold || (hasPartialDegradation(sample) && correlatedFailure)) {
    return selectSeverity('SEV1', ['Persistent monitor error or correlated partial degradation'], {
      correlation,
      temporal,
    });
  }

  if (currentHasMonitorError || checks(sample).some((check) => check && check.passed === false)) {
    const suppressionReasons = [];
    if (isolatedLocalhost) suppressionReasons.push('Only localhost failed while IPv4 loopback and browser evidence remained healthy');
    if (!currentListenerChanged) suppressionReasons.push('No listener or PID change detected');
    if (!correlatedFailure) suppressionReasons.push('Failure was isolated to a single probe type');
    return selectSeverity('SEV2', ['Transient or isolated verifier degradation'], {
      suppressed: suppressionReasons.length > 0,
      suppressionReasons,
      correlation,
      temporal,
    });
  }

  return selectSeverity('SEV3', ['Healthy verifier state or routine diagnostic signal'], {
    correlation,
    temporal,
  });
}

module.exports = {
  DEFAULT_HISTORY_WINDOW,
  DEFAULT_MONITOR_ERROR_THRESHOLD,
  DEFAULT_SERVICE_OUTAGE_THRESHOLD,
  SEVERITIES,
  mapVerifierToAlert,
};
