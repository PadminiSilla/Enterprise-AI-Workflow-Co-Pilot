import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { closePostgres, pool } from "../repositories/PostgresClient";

async function main() {
  const migration = await readFile(join(process.cwd(), "migrations", "0001_realtime_collaboration.sql"), "utf8");
  await pool.query(migration);
  await closePostgres();
}

void main().catch(async (error) => {
  console.error(error);
  await closePostgres();
  process.exit(1);
});
