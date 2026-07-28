"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redis = void 0;
exports.setContext = setContext;
exports.getContext = getContext;
exports.appendMemory = appendMemory;
const ioredis_1 = __importDefault(require("ioredis"));
const redis = new ioredis_1.default(process.env.REDIS_URL || 'redis://localhost:6379');
exports.redis = redis;
async function setContext(key, obj) {
    await redis.set(key, JSON.stringify(obj));
}
async function getContext(key) {
    const v = await redis.get(key);
    if (!v)
        return null;
    return JSON.parse(v);
}
async function appendMemory(key, item) {
    await redis.rpush(key, JSON.stringify(item));
}
