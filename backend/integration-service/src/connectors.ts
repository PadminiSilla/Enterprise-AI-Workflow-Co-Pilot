export type ConnectorProvider = "slack" | "notion" | "github";

export type ConnectorEvent = {
  provider: ConnectorProvider;
  type: string;
  payload: unknown;
};

export interface Connector {
  provider: ConnectorProvider;
  buildOAuthUrl(tenantId: string): string;
  handleWebhook(event: ConnectorEvent): Promise<{ accepted: boolean; message: string }>;
}

export class SlackConnector implements Connector {
  provider = "slack" as const;
  buildOAuthUrl(tenantId: string) {
    return `https://slack.com/oauth/v2/authorize?state=${encodeURIComponent(tenantId)}`;
  }
  async handleWebhook(event: ConnectorEvent) {
    return { accepted: true, message: `Slack event accepted: ${event.type}` };
  }
}

export class NotionConnector implements Connector {
  provider = "notion" as const;
  buildOAuthUrl(tenantId: string) {
    return `https://api.notion.com/v1/oauth/authorize?state=${encodeURIComponent(tenantId)}`;
  }
  async handleWebhook(event: ConnectorEvent) {
    return { accepted: true, message: `Notion event accepted: ${event.type}` };
  }
}

export class GitHubConnector implements Connector {
  provider = "github" as const;
  buildOAuthUrl(tenantId: string) {
    return `https://github.com/login/oauth/authorize?state=${encodeURIComponent(tenantId)}`;
  }
  async handleWebhook(event: ConnectorEvent) {
    return { accepted: true, message: `GitHub event accepted: ${event.type}` };
  }
}
