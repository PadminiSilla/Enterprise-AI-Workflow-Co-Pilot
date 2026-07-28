import pino from "pino";
import { config } from "../config";

export default pino({
  level: config.LOG_LEVEL,
  base: { service: "ai-memory-knowledge-graph-service", environment: config.NODE_ENV },
  serializers: { err: pino.stdSerializers.err, req: pino.stdSerializers.req, res: pino.stdSerializers.res }
});
