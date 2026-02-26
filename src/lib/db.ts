import sql from "mssql";

type Pool = Awaited<ReturnType<typeof sql.connect>>;
let pool: Pool | null = null;

export async function getPool(): Promise<Pool> {
  const connectionString = process.env.SQLSERVER_CONNECTION_STRING;
  if (!connectionString) {
    throw new Error("SQLSERVER_CONNECTION_STRING is not set in environment.");
  }

  if (pool) {
    return pool;
  }

  pool = await sql.connect(connectionString);
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.close();
    pool = null;
  }
}
