"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisConnection = void 0;
exports.getQueue = getQueue;
exports.createWorker = createWorker;
exports.defaultJobOptions = defaultJobOptions;
const bullmq_1 = require("bullmq");
const ioredis_1 = __importDefault(require("ioredis"));
const authorization_1 = require("../auth/authorization");
const audit_1 = require("../auth/audit");
const connection = new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
});
exports.redisConnection = connection;
const queues = new Map();
function getQueue(name) {
    if (queues.has(name))
        return queues.get(name);
    const q = new bullmq_1.Queue(name, { connection });
    queues.set(name, q);
    // attach events for monitoring
    const events = new bullmq_1.QueueEvents(name, { connection });
    events.on('failed', async ({ jobId, failedReason }) => {
        // move to dead-letter queue if job attempts exhausted is handled by worker options
        console.warn(`[queue:${name}] job ${jobId} failed: ${failedReason}`);
    });
    return q;
}
function createWorker(name, processor, opts = {}) {
    const worker = new bullmq_1.Worker(name, async (job) => {
        try {
            (0, authorization_1.assertJobAuth)(job);
            return await processor(job);
        }
        catch (err) {
            const e = err instanceof Error ? err : new Error(String(err));
            await (0, audit_1.auditEvent)('queue.job.failed', { jobId: String(job.id), queue: name, error: e.message });
            if (opts.onFailed)
                await opts.onFailed(String(job.id), e);
            throw e;
        }
    }, { connection, concurrency: opts.concurrency ?? 1 });
    worker.on('failed', async (job, err) => {
        const jobId = String(job?.id ?? 'unknown');
        console.warn(`[worker:${name}] job ${jobId} failed: ${err?.message}`);
        await (0, audit_1.auditEvent)('queue.job.failed', { jobId, queue: name, error: err?.message });
        if (opts.onFailed)
            await opts.onFailed(jobId, err);
    });
    return worker;
}
function defaultJobOptions() {
    return { attempts: 5, backoff: { type: 'exponential', delay: 1000 } };
}
