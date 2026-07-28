import pino from "pino";
import { config } from "../config";

const logger = pino({
  name: "workflow-runtime-engine",
  level: config.LOG_LEVEL
});

export default logger;
