export type ApiClientOptions = {
  baseUrl: string;
  tenantId: string;
  token: string;
};

export function createHeaders(options: ApiClientOptions) {
  return {
    authorization: `Bearer ${options.token}`,
    "content-type": "application/json",
    "x-tenant-id": options.tenantId
  };
}
