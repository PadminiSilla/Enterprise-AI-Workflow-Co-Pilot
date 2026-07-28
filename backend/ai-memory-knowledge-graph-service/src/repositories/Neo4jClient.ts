import neo4j, { type Driver } from "neo4j-driver";
import { config } from "../config";

let driver: Driver | null = null;

export function getNeo4jDriver() {
  if (!config.NEO4J_PASSWORD) throw new Error("NEO4J_PASSWORD is required to initialize Neo4j driver");
  if (!driver) driver = neo4j.driver(config.NEO4J_URI, neo4j.auth.basic(config.NEO4J_USERNAME, config.NEO4J_PASSWORD));
  return driver;
}

export async function closeNeo4j() {
  if (!driver) return;
  await driver.close();
  driver = null;
}
