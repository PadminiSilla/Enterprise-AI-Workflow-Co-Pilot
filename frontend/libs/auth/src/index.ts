export type Role = "platform-admin" | "workflow-owner" | "viewer";

export type SessionContext = {
  userId: string;
  tenantId: string;
  roles: Role[];
};

export function canInvokeAgent(session: SessionContext) {
  return session.roles.includes("platform-admin") || session.roles.includes("workflow-owner");
}
