import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pool, closePostgres } from "../repositories/PostgresClient";

async function main() {
  const migration = await readFile(join(process.cwd(), "migrations", "0001_authorization.sql"), "utf8");
  await pool.query(migration);
  await closePostgres();
}

void main().catch(async (error) => {
  console.error(error);
  await closePostgres();
  process.exit(1);
});
