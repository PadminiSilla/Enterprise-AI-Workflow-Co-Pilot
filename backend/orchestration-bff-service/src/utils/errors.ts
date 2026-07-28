export class BffError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 500,
    public readonly code = "BFF_ERROR",
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "BffError";
  }
}

export class DownstreamError extends BffError {
  constructor(service: string, details?: unknown) {
    super(`Downstream service unavailable: ${service}`, 502, "DOWNSTREAM_UNAVAILABLE", details);
    this.name = "DownstreamError";
  }
}
