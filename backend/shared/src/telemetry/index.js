"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initTelemetry = initTelemetry;
exports.getMetricsRegistry = getMetricsRegistry;
exports.createHistogram = createHistogram;
exports.createCounter = createCounter;
const sdk_node_1 = require("@opentelemetry/sdk-node");
const auto_instrumentations_node_1 = require("@opentelemetry/auto-instrumentations-node");
const exporter_trace_otlp_http_1 = require("@opentelemetry/exporter-trace-otlp-http");
const api_1 = require("@opentelemetry/api");
const prom_client_1 = __importDefault(require("prom-client"));
api_1.diag.setLogger(new api_1.DiagConsoleLogger(), api_1.DiagLogLevel.INFO);
let sdk = null;
async function initTelemetry(serviceName = 'agent-service') {
    if (sdk)
        return sdk;
    const exporter = new exporter_trace_otlp_http_1.OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT });
    sdk = new sdk_node_1.NodeSDK({
        traceExporter: exporter,
        instrumentations: [(0, auto_instrumentations_node_1.getNodeAutoInstrumentations)()],
        serviceName,
    });
    await sdk.start();
    return sdk;
}
function getMetricsRegistry() {
    return prom_client_1.default.register;
}
function createHistogram(name, help, labels = []) {
    return new prom_client_1.default.Histogram({ name, help, labelNames: labels });
}
function createCounter(name, help, labels = []) {
    return new prom_client_1.default.Counter({ name, help, labelNames: labels });
}
