import { Queue, Worker, QueueEvents, type JobsOptions } from 'bullmq';
import IORedis from 'ioredis';
import { assertJobAuth } from '../auth/authorization';
import { auditEvent } from '../auth/audit';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
const queues = new Map<string, Queue>();

export function getQueue(name: string): Queue {
  if (queues.has(name)) return queues.get(name)!;
  const q = new Queue(name, { connection });
  queues.set(name, q);
  // attach events for monitoring
  const events = new QueueEvents(name, { connection });
  events.on('failed', async ({ jobId, failedReason }) => {
    // move to dead-letter queue if job attempts exhausted is handled by worker options
    console.warn(`[queue:${name}] job ${jobId} failed: ${failedReason}`);
  });
  return q;
}

export interface WorkerOptions {
  concurrency?: number;
  attempts?: number;
  backoff?: { type: 'exponential' | 'fixed'; delay: number } | number;
  onFailed?: (jobId: string, err: Error) => Promise<void> | void;
}

export function createWorker(name: string, processor: (job: any) => Promise<any>, opts: WorkerOptions = {}) {
  const worker = new Worker(name, async (job) => {
    try {
      assertJobAuth(job);
      return await processor(job);
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      await auditEvent('queue.job.failed', { jobId: String(job.id), queue: name, error: e.message });
      if (opts.onFailed) await opts.onFailed(String(job.id), e);
      throw e;
    }
  }, { connection, concurrency: opts.concurrency ?? 1 });

  worker.on('failed', async (job, err) => {
    const jobId = String(job?.id ?? 'unknown');
    console.warn(`[worker:${name}] job ${jobId} failed: ${err?.message}`);
    await auditEvent('queue.job.failed', { jobId, queue: name, error: err?.message });
    if (opts.onFailed) await opts.onFailed(jobId, err as Error);
  });

  return worker;
}

export function defaultJobOptions(): JobsOptions {
  return { attempts: 5, backoff: { type: 'exponential', delay: 1000 } };
}

export { connection as redisConnection };
