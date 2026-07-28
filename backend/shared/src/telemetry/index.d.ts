import { NodeSDK } from '@opentelemetry/sdk-node';
import client, { Registry } from 'prom-client';
export declare function initTelemetry(serviceName?: string): Promise<NodeSDK>;
export declare function getMetricsRegistry(): Registry;
export declare function createHistogram(name: string, help: string, labels?: string[]): client.Histogram<string>;
export declare function createCounter(name: string, help: string, labels?: string[]): client.Counter<string>;
//# sourceMappingURL=index.d.ts.map