import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

const connectionString = process.env.PG_CONNECTION_STRING;
if (!connectionString) {
  throw new Error("Missing PG_CONNECTION_STRING in backend/.env");
}

const pool = new Pool({ connectionString });

const sqlPath = path.resolve("sql/init.sql");

try {
  const sql = await fs.readFile(sqlPath, "utf8");
  await pool.query(sql);
  console.log("Migration completed successfully.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exit(1);
} finally {
  await pool.end();
}
