import type { AuthorizationRequest, PolicyRecord } from "../types";

export interface PolicyMatch {
  matched: boolean;
  reason: string;
}

export class PolicyEvaluator {
  evaluate(policy: PolicyRecord, request: AuthorizationRequest): PolicyMatch {
    if (!policy.enabled) return { matched: false, reason: "policy_disabled" };
    if (!matches(policy.resources, request.resource.type)) return { matched: false, reason: "resource_not_matched" };
    if (!matches(policy.actions, request.action)) return { matched: false, reason: "action_not_matched" };
    if (!this.subjectMatches(policy.subjects, request)) return { matched: false, reason: "subject_not_matched" };
    return this.conditionsMatch(policy.conditions, request);
  }

  private subjectMatches(subjects: string[], request: AuthorizationRequest) {
    if (subjects.includes("*")) return true;
    return subjects.includes(request.subject.id) || request.subject.roles.some((role) => subjects.includes(`role:${role}`));
  }

  private conditionsMatch(conditions: Record<string, unknown>, request: AuthorizationRequest): PolicyMatch {
    const now = request.context?.now ? new Date(request.context.now) : new Date();

    const timeWindow = conditions.timeWindow as { start?: string; end?: string } | undefined;
    if (timeWindow?.start && now < todayAt(timeWindow.start, now)) return { matched: false, reason: "before_time_window" };
    if (timeWindow?.end && now > todayAt(timeWindow.end, now)) return { matched: false, reason: "after_time_window" };

    if (conditions.ownerOnly === true && request.resource.ownerId !== request.subject.id) {
      return { matched: false, reason: "owner_required" };
    }

    const workflowIds = conditions.workflowIds as string[] | undefined;
    if (workflowIds?.length && (!request.resource.workflowId || !workflowIds.includes(request.resource.workflowId))) {
      return { matched: false, reason: "workflow_scope_mismatch" };
    }

    const agentIds = conditions.agentIds as string[] | undefined;
    if (agentIds?.length && request.resource.type === "agents" && request.resource.id && !agentIds.includes(request.resource.id)) {
      return { matched: false, reason: "agent_scope_mismatch" };
    }

    const attributes = conditions.attributes as Record<string, unknown> | undefined;
    if (attributes) {
      for (const [path, expected] of Object.entries(attributes)) {
        const actual = lookup({ subject: request.subject, resource: request.resource, context: request.context ?? {} }, path);
        if (actual !== expected) return { matched: false, reason: `attribute_mismatch:${path}` };
      }
    }

    return { matched: true, reason: "policy_matched" };
  }
}

function matches(patterns: string[], value: string) {
  return patterns.includes("*") || patterns.includes(value);
}

function todayAt(time: string, now: Date) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(now);
  date.setHours(hours, minutes ?? 0, 0, 0);
  return date;
}

function lookup(source: Record<string, any>, path: string) {
  return path.split(".").reduce((current, key) => current?.[key], source);
}
