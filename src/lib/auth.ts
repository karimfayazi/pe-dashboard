import { getPool } from "./db";
import sql from "mssql";

export interface AuthUser {
  id: number;
  regionId: string;
  regionName: string | null;
}

/**
 * Validates RegionID and password against dbo.PE_Users.
 * Parameterized query only. Returns user on success, null otherwise.
 */
export async function validateUser(
  regionId: string,
  password: string
): Promise<AuthUser | null> {
  if (!regionId?.trim() || !password) {
    return null;
  }

  const pool = await getPool();
  const query = `
    SELECT TOP 1 [ID], [RegionID], [RegionName], [IsActive]
    FROM dbo.PE_Users
    WHERE [RegionID] = @regionId AND [Password] = @password AND [IsActive] = 1
  `;
  const request = pool.request();
  request.input("regionId", sql.VarChar, regionId.trim());
  request.input("password", sql.VarChar, password);

  const result = await request.query(query);
  const recordset = result.recordset as Array<{
    ID: number;
    RegionID: string;
    RegionName: string | null;
    IsActive: number;
  }>;
  const row = recordset[0];
  if (!row) {
    return null;
  }

  return {
    id: row.ID,
    regionId: row.RegionID,
    regionName: row.RegionName ?? null,
  };
}
