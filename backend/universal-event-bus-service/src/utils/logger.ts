import pino from "pino";
import { config } from "../config";

const logger = pino({
  name: "universal-event-bus-service",
  level: config.LOG_LEVEL
});

export default logger;
