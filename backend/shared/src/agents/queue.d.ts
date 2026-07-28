import { Queue, Worker, type JobsOptions } from 'bullmq';
import IORedis from 'ioredis';
declare const connection: IORedis;
export declare function getQueue(name: string): Queue;
export interface WorkerOptions {
    concurrency?: number;
    attempts?: number;
    backoff?: {
        type: 'exponential' | 'fixed';
        delay: number;
    } | number;
    onFailed?: (jobId: string, err: Error) => Promise<void> | void;
}
export declare function createWorker(name: string, processor: (job: any) => Promise<any>, opts?: WorkerOptions): Worker<any, any, string>;
export declare function defaultJobOptions(): JobsOptions;
export { connection as redisConnection };
//# sourceMappingURL=queue.d.ts.map