import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { config } from '../config';
import logger from '../utils/logger';

let sdk: NodeSDK | undefined;

export async function startTelemetry() {
  if (!config.OTEL_ENABLED) return;

  sdk = new NodeSDK({
    resource: new Resource({
      [SemanticResourceAttributes.SERVICE_NAME]: 'auth-service',
      [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: config.NODE_ENV,
    }),
    traceExporter: new OTLPTraceExporter({ url: `${config.OTEL_COLLECTOR_URL}/v1/traces` }),
    instrumentations: [getNodeAutoInstrumentations()],
  });

  await sdk.start();
  logger.info('OpenTelemetry started');
}

export async function stopTelemetry() {
  await sdk?.shutdown();
}
