import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';
import client, { Registry } from 'prom-client';

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.INFO);

let sdk: NodeSDK | null = null;

export async function initTelemetry(serviceName = 'agent-service') {
  if (sdk) return sdk;
  const exporter = new OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT });
  sdk = new NodeSDK({
    traceExporter: exporter,
    instrumentations: [getNodeAutoInstrumentations()],
    serviceName,
  } as any);
  await sdk.start();
  return sdk;
}

export function getMetricsRegistry(): Registry {
  return client.register;
}

export function createHistogram(name: string, help: string, labels: string[] = []) {
  return new client.Histogram({ name, help, labelNames: labels });
}

export function createCounter(name: string, help: string, labels: string[] = []) {
  return new client.Counter({ name, help, labelNames: labels });
}
