import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { closeNeo4j, getNeo4jDriver } from "../repositories/Neo4jClient";
import { closePostgres, pool } from "../repositories/PostgresClient";
import { config } from "../config";

async function main() {
  const sql = await readFile(join(process.cwd(), "migrations", "0001_ai_memory.sql"), "utf8");
  await pool.query(sql);

  const cypher = await readFile(join(process.cwd(), "migrations", "0002_neo4j_schema.cypher"), "utf8");
  const session = getNeo4jDriver().session({ database: config.NEO4J_DATABASE });
  try {
    for (const statement of cypher.split(";").map((value) => value.trim()).filter(Boolean)) {
      await session.run(statement);
    }
  } finally {
    await session.close();
  }

  await closeNeo4j();
  await closePostgres();
}

void main().catch(async (error) => {
  console.error(error);
  await closeNeo4j();
  await closePostgres();
  process.exit(1);
});
