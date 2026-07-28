import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { config } from '../config';
import logger from '../utils/logger';

let sdk: NodeSDK | null = null;

export async function initOpenTelemetry() {
  if (!config.OTEL_ENABLED) {
    logger.info('OpenTelemetry is disabled');
    return;
  }

  try {
    const resource = Resource.default().merge(
      new Resource({
        [SemanticResourceAttributes.SERVICE_NAME]: 'api-gateway',
        [SemanticResourceAttributes.SERVICE_VERSION]: '0.1.0',
        environment: config.NODE_ENV,
      })
    );

    sdk = new NodeSDK({
      resource,
      traceExporter: new OTLPTraceExporter({
        url: config.OTEL_COLLECTOR_URL,
      }),
      instrumentations: [getNodeAutoInstrumentations()],
    });

    await sdk.start();
    logger.info('OpenTelemetry initialized successfully');

    process.on('SIGTERM', async () => {
      logger.info('Shutting down OpenTelemetry');
      await sdk?.shutdown();
    });
  } catch (err) {
    logger.error({ error: err }, 'Failed to initialize OpenTelemetry');
  }
}

export async function shutdownOpenTelemetry() {
  if (sdk) {
    await sdk.shutdown();
  }
}
