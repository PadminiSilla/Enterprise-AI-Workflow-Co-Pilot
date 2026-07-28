import pino from "pino";
import { config } from "../config";

export default pino({
  level: config.LOG_LEVEL,
  base: { service: "autonomous-planning-optimization-engine" },
  redact: ["req.headers.authorization", "password", "token", "*.password", "*.token"]
});
