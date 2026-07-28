import type { ConnectorProvider } from "./connectors";

export type OAuthToken = {
  tenantId: string;
  provider: ConnectorProvider;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
};

export interface OAuthTokenStore {
  save(token: OAuthToken): Promise<void>;
  get(tenantId: string, provider: ConnectorProvider): Promise<OAuthToken | null>;
}

export class InMemoryOAuthTokenStore implements OAuthTokenStore {
  private tokens = new Map<string, OAuthToken>();

  async save(token: OAuthToken) {
    this.tokens.set(`${token.tenantId}:${token.provider}`, token);
  }

  async get(tenantId: string, provider: ConnectorProvider) {
    return this.tokens.get(`${tenantId}:${provider}`) || null;
  }
}
