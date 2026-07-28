declare module 'body-parser' {
  const bodyParser: {
    json(options?: Record<string, unknown>): unknown;
  };

  export default bodyParser;
}

declare module 'uuid' {
  export function v4(): string;
}
