export type MemoryType =
  | "workflow"
  | "execution"
  | "user"
  | "organizational"
  | "agent"
  | "collaboration"
  | "conversation"
  | "episodic"
  | "long_term";

export interface MemoryRecord {
  id: string;
  tenantId: string;
  memoryType: MemoryType | string;
  subjectType?: string | null;
  subjectId?: string | null;
  workflowId?: string | null;
  executionId?: string | null;
  agentId?: string | null;
  collaborationRoomId?: string | null;
  title: string;
  content: string;
  summary?: string | null;
  importance: number;
  confidence: number;
  tags: string[];
  metadata: Record<string, unknown>;
  source: string;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MemorySearchRequest {
  tenantId: string;
  query: string;
  memoryTypes?: string[];
  workflowId?: string;
  executionId?: string;
  agentId?: string;
  tags?: string[];
  limit: number;
  minScore: number;
}

export interface MemorySearchResult {
  memory: MemoryRecord;
  score: number;
  reasons: string[];
}

export interface GraphRelationship {
  id: string;
  tenantId: string;
  sourceMemoryId: string;
  targetMemoryId: string;
  relationshipType: string;
  weight: number;
  evidence: Record<string, unknown>;
}

declare module "fastify" {
  interface FastifyRequest {
    actorId?: string;
    metricsEndTimer?: (labels?: Record<string, string>) => number;
  }
}
