import sql from "mssql";
import { getPool } from "./db";

type Pool = Awaited<ReturnType<typeof getPool>>;
type SqlRequest = ReturnType<Pool["request"]>;

const TABLE = "dbo.PE_Family_Profile";

export interface PEFamilyFilters {
  program?: string | null;
  regional?: string | null;
  local?: string | null;
  from?: string | null;
  to?: string | null;
}

export interface StatusCountRow {
  Status: string;
  Families: number;
}

export interface IntakeYearCountRow {
  Year: number;
  Families: number;
}

export interface RegionalCouncilCountRow {
  RegionalCouncil: string;
  Families: number;
}

export interface LocalCouncilCountRow {
  LocalCouncil: string;
  Families: number;
}

export interface FdpApprovedByYearRow {
  Year: number;
  FamilyCount: number;
}

function addFilterParams(request: SqlRequest, filters: PEFamilyFilters): void {
  request.input("program", sql.VarChar, filters.program ?? null);
  request.input("regional", sql.VarChar, filters.regional ?? null);
  request.input("local", sql.VarChar, filters.local ?? null);
  request.input(
    "fromDate",
    sql.Date,
    filters.from ? new Date(filters.from) : null
  );
  request.input("toDate", sql.Date, filters.to ? new Date(filters.to) : null);
}

const WHERE_CLAUSE = `
  WHERE 1=1
    AND (@program IS NULL OR PROGRAM = @program)
    AND (@regional IS NULL OR REGIONAL_COUNCIL = @regional)
    AND (@local IS NULL OR LOCAL_COUNCIL = @local)
    AND (@fromDate IS NULL OR FDP_APPROVED_DATE >= @fromDate)
    AND (@toDate IS NULL OR FDP_APPROVED_DATE <= @toDate)
`;

export async function getProgramOptions(): Promise<string[]> {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT DISTINCT PROGRAM
    FROM ${TABLE}
    WHERE PROGRAM IS NOT NULL AND LTRIM(RTRIM(PROGRAM)) <> ''
    ORDER BY PROGRAM
  `);
  const rows = result.recordset as Array<{ PROGRAM: string }>;
  return rows.map((r) => r.PROGRAM);
}

export async function getRegionalOptions(
  program: string | null
): Promise<string[]> {
  const pool = await getPool();
  const request = pool.request();
  request.input("program", sql.VarChar, program ?? null);
  const result = await request.query(`
    SELECT DISTINCT REGIONAL_COUNCIL
    FROM ${TABLE}
    WHERE REGIONAL_COUNCIL IS NOT NULL AND LTRIM(RTRIM(REGIONAL_COUNCIL)) <> ''
      AND (@program IS NULL OR PROGRAM = @program)
    ORDER BY REGIONAL_COUNCIL
  `);
  const rows = result.recordset as Array<{ REGIONAL_COUNCIL: string }>;
  return rows.map((r) => r.REGIONAL_COUNCIL);
}

export async function getLocalOptions(
  program: string | null,
  regional: string | null
): Promise<string[]> {
  const pool = await getPool();
  const request = pool.request();
  request.input("program", sql.VarChar, program ?? null);
  request.input("regional", sql.VarChar, regional ?? null);
  const result = await request.query(`
    SELECT DISTINCT LOCAL_COUNCIL
    FROM ${TABLE}
    WHERE LOCAL_COUNCIL IS NOT NULL AND LTRIM(RTRIM(LOCAL_COUNCIL)) <> ''
      AND (@program IS NULL OR PROGRAM = @program)
      AND (@regional IS NULL OR REGIONAL_COUNCIL = @regional)
    ORDER BY LOCAL_COUNCIL
  `);
  const rows = result.recordset as Array<{ LOCAL_COUNCIL: string }>;
  return rows.map((r) => r.LOCAL_COUNCIL);
}

export async function getStatusCounts(
  filters: PEFamilyFilters
): Promise<StatusCountRow[]> {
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
  return result.recordset as StatusCountRow[];
}

export async function getTotalFamilies(
  filters: PEFamilyFilters
): Promise<number> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT COUNT(*) AS TotalFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const row = (result.recordset as Array<{ TotalFamilies: number }>)[0];
  return row?.TotalFamilies ?? 0;
}

export async function getDistinctLocalCouncilsCount(
  filters: PEFamilyFilters
): Promise<number> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT COUNT(DISTINCT LOCAL_COUNCIL) AS Cnt
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const row = (result.recordset as Array<{ Cnt: number }>)[0];
  return row?.Cnt ?? 0;
}

export async function getIntakeYearCounts(
  filters: PEFamilyFilters
): Promise<IntakeYearCountRow[]> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      COALESCE(YEAR(FDP_APPROVED_DATE), 0) AS Year,
      COUNT(*) AS Families
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY COALESCE(YEAR(FDP_APPROVED_DATE), 0)
    ORDER BY Year ASC
  `);
  return result.recordset as IntakeYearCountRow[];
}

export async function getRegionalCouncilCounts(
  filters: PEFamilyFilters
): Promise<RegionalCouncilCountRow[]> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(NULLIF(LTRIM(RTRIM(REGIONAL_COUNCIL)), ''), 'Unknown') AS RegionalCouncil,
      COUNT(*) AS Families
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY ISNULL(NULLIF(LTRIM(RTRIM(REGIONAL_COUNCIL)), ''), 'Unknown')
    ORDER BY Families DESC
  `);
  return result.recordset as RegionalCouncilCountRow[];
}

export async function getLocalCouncilCounts(
  filters: PEFamilyFilters
): Promise<LocalCouncilCountRow[]> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(NULLIF(LTRIM(RTRIM(LOCAL_COUNCIL)), ''), 'Unknown') AS LocalCouncil,
      COUNT(*) AS Families
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY ISNULL(NULLIF(LTRIM(RTRIM(LOCAL_COUNCIL)), ''), 'Unknown')
    ORDER BY Families DESC
  `);
  return result.recordset as LocalCouncilCountRow[];
}

export async function getFdpApprovedByYear(
  filters: PEFamilyFilters
): Promise<FdpApprovedByYearRow[]> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      YEAR(FDP_APPROVED_DATE) AS [Year],
      COUNT(*) AS FamilyCount
    FROM ${TABLE}
    WHERE FDP_APPROVED_DATE IS NOT NULL
      AND (@program IS NULL OR PROGRAM = @program)
      AND (@regional IS NULL OR REGIONAL_COUNCIL = @regional)
      AND (@local IS NULL OR LOCAL_COUNCIL = @local)
      AND (@fromDate IS NULL OR FDP_APPROVED_DATE >= @fromDate)
      AND (@toDate IS NULL OR FDP_APPROVED_DATE <= @toDate)
    GROUP BY YEAR(FDP_APPROVED_DATE)
    ORDER BY [Year] ASC
  `);
  return result.recordset as FdpApprovedByYearRow[];
}
