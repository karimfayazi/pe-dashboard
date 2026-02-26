import sql from "mssql";
import { getPool } from "./db";

type Pool = Awaited<ReturnType<typeof getPool>>;
type SqlRequest = ReturnType<Pool["request"]>;

const TABLE = "dbo.PE_Family_Profile";

export interface FamilyProfileFilters {
  program?: string | null;
  regionalCouncil?: string | null;
  localCouncil?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
  page?: number;
  pageSize?: number;
}

export interface FamilyProfileRow {
  FAMILY_ID: string | null;
  PROGRAM: string | null;
  AREA: string | null;
  REGIONAL_COUNCIL: string | null;
  LOCAL_COUNCIL: string | null;
  HEAD_NAME: string | null;
  AGE: number | null;
  AREA_TYPE: string | null;
  FAMILY_PROGRESS_STATUS: string | null;
  MENTOR: string | null;
  FDP_APPROVED_DATE: Date | null;
  FAMILY_INTAKE_YEAR: number | null;
  CRC_APPROVAL_FAMILY_INCOME: number | null;
  TOTAL_MEMBERS: number | null;
  PER_CAPITA_INCOME: number | null;
  PER_CAPITA: number | null;
  POVERTY_LINE_PERCENT: number | null;
  POVERTY_LEVEL_2025: string | null;
}

export interface StatusCount {
  Status: string;
  Families: number;
}

const DEFAULT_PAGE_SIZE = 15;

function addFilterParams(
  request: SqlRequest,
  filters: FamilyProfileFilters
): void {
  request.input("program", sql.VarChar, filters.program || null);
  request.input("regional", sql.VarChar, filters.regionalCouncil || null);
  request.input("local", sql.VarChar, filters.localCouncil || null);
  request.input("dateFrom", sql.Date, filters.dateFrom ? new Date(filters.dateFrom) : null);
  request.input("dateTo", sql.Date, filters.dateTo ? new Date(filters.dateTo) : null);
}

const WHERE_CLAUSE = `
  WHERE 1=1
    AND (@program IS NULL OR PROGRAM = @program)
    AND (@regional IS NULL OR REGIONAL_COUNCIL = @regional)
    AND (@local IS NULL OR LOCAL_COUNCIL = @local)
    AND (@dateFrom IS NULL OR FDP_APPROVED_DATE >= @dateFrom)
    AND (@dateTo IS NULL OR FDP_APPROVED_DATE <= @dateTo)
`;

export async function getPrograms(): Promise<string[]> {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT DISTINCT PROGRAM
    FROM ${TABLE}
    WHERE PROGRAM IS NOT NULL
    ORDER BY PROGRAM
  `);
  const rows = result.recordset as Array<{ PROGRAM: string }>;
  return rows.map((r) => r.PROGRAM);
}

export async function getRegionalCouncils(
  program?: string | null
): Promise<string[]> {
  const pool = await getPool();
  const request = pool.request();
  request.input("program", sql.VarChar, program || null);
  const result = await request.query(`
    SELECT DISTINCT REGIONAL_COUNCIL
    FROM ${TABLE}
    WHERE REGIONAL_COUNCIL IS NOT NULL
      AND (@program IS NULL OR PROGRAM = @program)
    ORDER BY REGIONAL_COUNCIL
  `);
  const rows = result.recordset as Array<{ REGIONAL_COUNCIL: string }>;
  return rows.map((r) => r.REGIONAL_COUNCIL);
}

export async function getLocalCouncils(
  program?: string | null,
  regional?: string | null
): Promise<string[]> {
  const pool = await getPool();
  const request = pool.request();
  request.input("program", sql.VarChar, program || null);
  request.input("regional", sql.VarChar, regional || null);
  const result = await request.query(`
    SELECT DISTINCT LOCAL_COUNCIL
    FROM ${TABLE}
    WHERE LOCAL_COUNCIL IS NOT NULL
      AND (@program IS NULL OR PROGRAM = @program)
      AND (@regional IS NULL OR REGIONAL_COUNCIL = @regional)
    ORDER BY LOCAL_COUNCIL
  `);
  const rows = result.recordset as Array<{ LOCAL_COUNCIL: string }>;
  return rows.map((r) => r.LOCAL_COUNCIL);
}

export async function getFamilyProfileTotalCount(
  filters: FamilyProfileFilters
): Promise<number> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT COUNT(*) AS Total
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const row = (result.recordset as Array<{ Total: number }>)[0];
  return row?.Total ?? 0;
}

export async function getFamilyProfilePage(
  filters: FamilyProfileFilters
): Promise<FamilyProfileRow[]> {
  const pool = await getPool();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? DEFAULT_PAGE_SIZE));
  const offset = (page - 1) * pageSize;

  const request = pool.request();
  addFilterParams(request, filters);
  request.input("offset", sql.Int, offset);
  request.input("pageSize", sql.Int, pageSize);

  const result = await request.query(`
    SELECT
      FAMILY_ID, PROGRAM, AREA, REGIONAL_COUNCIL, LOCAL_COUNCIL, HEAD_NAME, AGE, AREA_TYPE,
      FAMILY_PROGRESS_STATUS, MENTOR, FDP_APPROVED_DATE, FAMILY_INTAKE_YEAR,
      CRC_APPROVAL_FAMILY_INCOME, TOTAL_MEMBERS, PER_CAPITA_INCOME, PER_CAPITA,
      POVERTY_LINE_PERCENT, POVERTY_LEVEL_2025
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    ORDER BY FDP_APPROVED_DATE DESC, FAMILY_ID
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
  `);

  return result.recordset as FamilyProfileRow[];
}

export async function getStatusCounts(
  filters: FamilyProfileFilters
): Promise<StatusCount[]> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);

  const result = await request.query(`
    SELECT
      ISNULL(NULLIF(LTRIM(RTRIM(FAMILY_PROGRESS_STATUS)), ''), 'Unknown') AS Status,
      COUNT(*) AS Families
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY ISNULL(NULLIF(LTRIM(RTRIM(FAMILY_PROGRESS_STATUS)), ''), 'Unknown')
    ORDER BY Families DESC
  `);

  return result.recordset as StatusCount[];
}

export function getDefaultPageSize(): number {
  return DEFAULT_PAGE_SIZE;
}
