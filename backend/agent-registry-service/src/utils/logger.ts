import pino from "pino";
import { config } from "../config";

const logger = pino({
  name: "agent-registry-service",
  level: config.LOG_LEVEL
});

export default logger;
