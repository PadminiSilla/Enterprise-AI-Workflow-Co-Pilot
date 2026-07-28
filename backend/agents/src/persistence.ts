import IORedis from "ioredis";
import * as fs from "node:fs";
import type { WorkspaceMemory } from "./types";

export class RedisContextStore {
  private redis: IORedis;

  constructor(redisUrl: string) {
    this.redis = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  }

  private key(workflowRunId: string) {
    return `workspace:memory:${workflowRunId}`;
  }

  async get(workflowRunId: string): Promise<WorkspaceMemory> {
    const raw = await this.redis.get(this.key(workflowRunId));
    if (raw) return JSON.parse(raw) as WorkspaceMemory;
    const created: WorkspaceMemory = { facts: [], decisions: [], artifacts: {} };
    await this.redis.set(this.key(workflowRunId), JSON.stringify(created));
    return created;
  }

  async appendFact(workflowRunId: string, fact: string) {
    const mem = await this.get(workflowRunId);
    if (fact && !mem.facts.includes(fact)) mem.facts.push(fact);
    await this.redis.set(this.key(workflowRunId), JSON.stringify(mem));
    return mem;
  }

  async appendDecision(workflowRunId: string, decision: string) {
    const mem = await this.get(workflowRunId);
    if (decision && !mem.decisions.includes(decision)) mem.decisions.push(decision);
    await this.redis.set(this.key(workflowRunId), JSON.stringify(mem));
    return mem;
  }

  async mergeArtifacts(workflowRunId: string, artifacts: Record<string, unknown>) {
    const mem = await this.get(workflowRunId);
    mem.artifacts = { ...mem.artifacts, ...artifacts };
    await this.redis.set(this.key(workflowRunId), JSON.stringify(mem));
    return mem;
  }
}

export class AuditLogger {
  private file: string;

  constructor(file = "./logs/agent-audit.log") {
    this.file = file;
    try {
      fs.mkdirSync("./logs", { recursive: true });
    } catch {
      // ignore
    }
  }

  async audit(event: Record<string, unknown>) {
    const line = JSON.stringify({ ts: new Date().toISOString(), ...event }) + "\n";
    await fs.promises.appendFile(this.file, line);
  }

  read() {
    try {
      return fs.readFileSync(this.file, "utf-8");
    } catch {
      return "";
    }
  }
}
