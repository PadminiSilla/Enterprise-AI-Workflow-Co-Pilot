export class RegistryError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode = 500,
    public readonly details: Record<string, unknown> = {}
  ) {
    super(message);
    this.name = "RegistryError";
  }
}
