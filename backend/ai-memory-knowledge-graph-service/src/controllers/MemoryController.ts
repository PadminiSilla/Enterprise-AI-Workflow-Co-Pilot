import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { KnowledgeGraphManager } from "../graph/KnowledgeGraphManager";
import { MemoryManager } from "../memory/MemoryManager";
import {
  connectGraphSchema,
  graphRelationshipsQuerySchema,
  parseBody,
  searchMemorySchema,
  storeMemorySchema,
  summarizeMemorySchema
} from "../schemas/memorySchemas";

export class MemoryController {
  constructor(private readonly manager = new MemoryManager(), private readonly graph = new KnowledgeGraphManager()) {}

  register(app: FastifyInstance) {
    app.post("/memory/store", this.store.bind(this));
    app.post("/memory/search", this.search.bind(this));
    app.post("/memory/summarize", this.summarize.bind(this));
    app.get("/memory/:id", this.get.bind(this));
    app.get("/graph/relationships", this.relationships.bind(this));
    app.post("/graph/connect", this.connect.bind(this));
  }

  async store(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(storeMemorySchema, request.body);
    const memory = await this.manager.store({ ...body, createdBy: request.actorId });
    reply.status(201).send({ success: true, data: { memory } });
  }

  async search(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(searchMemorySchema, request.body);
    reply.send({ success: true, data: await this.manager.search(body, request.actorId) });
  }

  async summarize(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(summarizeMemorySchema, request.body);
    reply.send({ success: true, data: await this.manager.summarize(body, request.actorId) });
  }

  async get(request: FastifyRequest, reply: FastifyReply) {
    const tenantId = String(request.headers["x-tenant-id"] ?? "");
    const queryTenantId = (request.query as { tenantId?: string }).tenantId;
    if (!tenantId) return reply.status(400).send({ success: false, error: { code: "MISSING_TENANT", message: "Missing x-tenant-id header" } });
    if (queryTenantId && queryTenantId !== tenantId) {
      return reply.status(403).send({ success: false, error: { code: "TENANT_MISMATCH", message: "Query tenant does not match request tenant" } });
    }
    const memory = await this.manager.get(tenantId, (request.params as { id: string }).id, request.actorId);
    if (!memory) return reply.status(404).send({ success: false, error: { code: "MEMORY_NOT_FOUND", message: "Memory not found" } });
    reply.send({ success: true, data: { memory } });
  }

  async relationships(request: FastifyRequest, reply: FastifyReply) {
    const query = parseBody(graphRelationshipsQuerySchema, request.query);
    reply.send({ success: true, data: { relationships: await this.graph.relationships(query) } });
  }

  async connect(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(connectGraphSchema, request.body);
    const relationship = await this.graph.connect(body);
    reply.status(201).send({ success: true, data: { relationship } });
  }
}
