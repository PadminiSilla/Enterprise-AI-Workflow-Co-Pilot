import { NodeSDK } from "@opentelemetry/sdk-node";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express";
import { SemanticResourceAttributes } from "@opentelemetry/semantic-conventions";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";

export async function initializeTelemetry(serviceName: string, otlpEndpoint: string) {
  const sdk = new NodeSDK({
    resource: {
      attributes: {
        [SemanticResourceAttributes.SERVICE_NAME]: serviceName
      }
    } as any,
    traceExporter: new OTLPTraceExporter({ url: otlpEndpoint }),
    instrumentations: [new HttpInstrumentation(), new ExpressInstrumentation()]
  });

  await sdk.start();
}
