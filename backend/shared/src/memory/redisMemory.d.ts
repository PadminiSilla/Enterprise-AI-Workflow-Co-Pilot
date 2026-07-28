import IORedis from 'ioredis';
declare const redis: IORedis;
export declare function setContext(key: string, obj: any): Promise<void>;
export declare function getContext<T = any>(key: string): Promise<T | null>;
export declare function appendMemory(key: string, item: any): Promise<void>;
export { redis };
//# sourceMappingURL=redisMemory.d.ts.map