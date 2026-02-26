import sql from "mssql";
import { getPool } from "./db";

type Pool = Awaited<ReturnType<typeof getPool>>;
type SqlRequest = ReturnType<Pool["request"]>;

const TABLE =
  process.env.MANAGEMENT_INDICATORS_TABLE ||
  "[_rifiiorg_db].[dbo].[PE_Management_Dashboard_Indicators]";

const INDICATORS_TOP = 1000;

/** Runs exact SELECT TOP (1000) for dashboard-v1. No filters. */
export async function getManagementIndicatorsRows(): Promise<any[]> {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT TOP (${INDICATORS_TOP})
      [IndicatorID],[PeriodType],[Year],[MonthNo],[QuarterNo],[RegionalCouncil],[LocalCouncil],
      [Target_Intakes],[Actual_Intakes],[PovertyCategory],
      [Green_Families],[Yellow_Families],[Red_Families],
      [Stalled_Families],[Dropout_Families],
      [Self_Suffeicnt],
      [Stalled_Reasons_Summary],[Dropout_Reasons_Summary],
      [Interv_Agriculture],[Interv_Livestock],[Interv_Business],[Interv_SkillsVocational],[Interv_EmploymentSupport],
      [Unengaged_Employable_Total],[Unengaged_Employable_Male],[Unengaged_Employable_Female],
      [Members_Male],[Members_Female],
      [Age_02_17_Total],[Age_18_24_Total],[Age_24_40_Total],[Age_40_60_Total],[Age_60Plus_Total],
      [Age_02_17_SchoolYes],[Age_02_17_SchoolNo],[SchoolCategory_Summary],
      [Age_18_24_StudyingYes],[Age_18_24_StudyingNo],[Age_18_24_NotStudyingReason_Summary],
      [Regular_SocialSupport_Families],[CreatedAt],[CreatedBy]
    FROM [_rifiiorg_db].[dbo].[PE_Management_Dashboard_Indicators]
  `);
  return result.recordset ?? [];
}

export interface ManagementIndicatorsFilters {
  periodType?: "Quarterly" | "Monthly" | null;
  year?: number | null;
  quarterNo?: number | null;
  monthNo?: number | null;
  regionalCouncil?: string | null;
  localCouncil?: string | null;
  povertyCategory?: number | null;
}

function addFilterParams(
  request: SqlRequest,
  filters: ManagementIndicatorsFilters
): void {
  request.input("periodType", sql.VarChar, filters.periodType ?? null);
  request.input("year", sql.Int, filters.year ?? null);
  request.input("quarterNo", sql.Int, filters.quarterNo ?? null);
  request.input("monthNo", sql.Int, filters.monthNo ?? null);
  request.input("regionalCouncil", sql.VarChar, filters.regionalCouncil ?? null);
  request.input("localCouncil", sql.VarChar, filters.localCouncil ?? null);
  request.input("povertyCategory", sql.Int, filters.povertyCategory ?? null);
}

const WHERE_CLAUSE = `
  WHERE 1=1
  AND (@year IS NULL OR [Year] = @year)
  AND (@quarterNo IS NULL OR QuarterNo = @quarterNo)
  AND (@monthNo IS NULL OR MonthNo = @monthNo)
  AND (@regionalCouncil IS NULL OR RegionalCouncil = @regionalCouncil)
  AND (@localCouncil IS NULL OR LocalCouncil = @localCouncil)
  AND (@povertyCategory IS NULL OR PovertyCategory = @povertyCategory)
`;

export async function getFilterOptions(): Promise<{
  years: number[];
  regionalCouncils: string[];
  localCouncils: string[];
  localByRegion: Record<string, string[]>;
}> {
  const pool = await getPool();
  const [yearsRes, rcRes, localRes] = await Promise.all([
    pool.request().query(`
      SELECT DISTINCT [Year] AS y FROM ${TABLE} WHERE [Year] IS NOT NULL ORDER BY [Year] ASC
    `),
    pool.request().query(`
      SELECT DISTINCT RegionalCouncil AS r FROM ${TABLE} WHERE RegionalCouncil IS NOT NULL AND LTRIM(RTRIM(RegionalCouncil)) <> '' ORDER BY RegionalCouncil
    `),
    pool.request().query(`
      SELECT RegionalCouncil AS rc, LocalCouncil AS lc FROM ${TABLE} WHERE LocalCouncil IS NOT NULL AND LTRIM(RTRIM(LocalCouncil)) <> '' AND RegionalCouncil IS NOT NULL
    `),
  ]);
  const years = (yearsRes.recordset as Array<{ y: number }>).map((r) => r.y);
  const regionalCouncils = (rcRes.recordset as Array<{ r: string }>).map(
    (r) => r.r
  );
  const localRows = localRes.recordset as Array<{ rc: string; lc: string }>;
  const localSet = new Set<string>();
  const localByRegion: Record<string, string[]> = {};
  for (const row of localRows) {
    localSet.add(row.lc);
    if (!localByRegion[row.rc]) localByRegion[row.rc] = [];
    if (!localByRegion[row.rc].includes(row.lc))
      localByRegion[row.rc].push(row.lc);
  }
  for (const k of Object.keys(localByRegion)) {
    localByRegion[k].sort();
  }
  return {
    years,
    regionalCouncils,
    localCouncils: Array.from(localSet).sort(),
    localByRegion,
  };
}

export async function getKpis(
  filters: ManagementIndicatorsFilters
): Promise<{
  totalIntakes: number;
  targetIntakes: number;
  achievementPct: number;
  totalRagFamilies: number;
  stalledPct: number;
  dropoutPct: number;
  stalledFamilies: number;
  dropoutFamilies: number;
}> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(SUM(ISNULL(Actual_Intakes, 0)), 0) AS TotalIntakes,
      ISNULL(SUM(ISNULL(Target_Intakes, 0)), 0) AS TargetIntakes,
      ISNULL(SUM(ISNULL(Green_Families, 0) + ISNULL(Yellow_Families, 0) + ISNULL(Red_Families, 0)), 0) AS TotalRag,
      ISNULL(SUM(ISNULL(Stalled_Families, 0)), 0) AS StalledFamilies,
      ISNULL(SUM(ISNULL(Dropout_Families, 0)), 0) AS DropoutFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const r = (result.recordset as any[])[0];
  const totalIntakes = Number(r?.TotalIntakes ?? 0);
  const targetIntakes = Number(r?.TargetIntakes ?? 0);
  const totalRag = Number(r?.TotalRag ?? 0);
  const stalledFamilies = Number(r?.StalledFamilies ?? 0);
  const dropoutFamilies = Number(r?.DropoutFamilies ?? 0);
  const achievementPct =
    targetIntakes > 0 ? (totalIntakes / targetIntakes) * 100 : 0;
  const stalledPct = totalRag > 0 ? (stalledFamilies / totalRag) * 100 : 0;
  const dropoutPct = totalRag > 0 ? (dropoutFamilies / totalRag) * 100 : 0;
  return {
    totalIntakes,
    targetIntakes,
    achievementPct,
    totalRagFamilies: totalRag,
    stalledPct,
    dropoutPct,
    stalledFamilies,
    dropoutFamilies,
  };
}

export async function getIntakeVsTargetTrend(
  filters: ManagementIndicatorsFilters
): Promise<Array<{ periodLabel: string; year: number; quarterNo?: number; monthNo?: number; targetIntakes: number; actualIntakes: number }>> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const useQuarter = filters.periodType !== "Monthly";
  const result = await request.query(`
    SELECT
      [Year] AS year,
      QuarterNo AS quarterNo,
      MonthNo AS monthNo,
      ISNULL(SUM(ISNULL(Target_Intakes, 0)), 0) AS targetIntakes,
      ISNULL(SUM(ISNULL(Actual_Intakes, 0)), 0) AS actualIntakes
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY [Year], QuarterNo, MonthNo
    ORDER BY [Year] ASC, QuarterNo ASC, MonthNo ASC
  `);
  const rows = result.recordset as any[];
  return rows.map((r) => ({
    periodLabel: useQuarter
      ? `${r.year}-Q${r.quarterNo ?? ""}`
      : `${r.year}-M${r.monthNo ?? ""}`,
    year: r.year,
    quarterNo: r.quarterNo,
    monthNo: r.monthNo,
    targetIntakes: Number(r.targetIntakes ?? 0),
    actualIntakes: Number(r.actualIntakes ?? 0),
  }));
}

export async function getRagTrend(
  filters: ManagementIndicatorsFilters
): Promise<
  Array<{
    periodLabel: string;
    year: number;
    quarterNo?: number;
    monthNo?: number;
    greenFamilies: number;
    yellowFamilies: number;
    redFamilies: number;
  }>
> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const useQuarter = filters.periodType !== "Monthly";
  const result = await request.query(`
    SELECT
      [Year] AS year,
      QuarterNo AS quarterNo,
      MonthNo AS monthNo,
      ISNULL(SUM(ISNULL(Green_Families, 0)), 0) AS greenFamilies,
      ISNULL(SUM(ISNULL(Yellow_Families, 0)), 0) AS yellowFamilies,
      ISNULL(SUM(ISNULL(Red_Families, 0)), 0) AS redFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY [Year], QuarterNo, MonthNo
    ORDER BY [Year] ASC, QuarterNo ASC, MonthNo ASC
  `);
  const rows = result.recordset as any[];
  return rows.map((r) => ({
    periodLabel: useQuarter
      ? `${r.year}-Q${r.quarterNo ?? ""}`
      : `${r.year}-M${r.monthNo ?? ""}`,
    year: r.year,
    quarterNo: r.quarterNo,
    monthNo: r.monthNo,
    greenFamilies: Number(r.greenFamilies ?? 0),
    yellowFamilies: Number(r.yellowFamilies ?? 0),
    redFamilies: Number(r.redFamilies ?? 0),
  }));
}

export async function getRcComparison(
  filters: ManagementIndicatorsFilters
): Promise<Array<{ regionalCouncil: string; actualIntakes: number; totalFamilies: number }>> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(NULLIF(LTRIM(RTRIM(RegionalCouncil)), ''), 'Unknown') AS regionalCouncil,
      ISNULL(SUM(ISNULL(Actual_Intakes, 0)), 0) AS actualIntakes,
      ISNULL(SUM(ISNULL(Green_Families, 0) + ISNULL(Yellow_Families, 0) + ISNULL(Red_Families, 0)), 0) AS totalFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY RegionalCouncil
    ORDER BY actualIntakes DESC
  `);
  return (result.recordset as any[]).map((r) => ({
    regionalCouncil: r.regionalCouncil,
    actualIntakes: Number(r.actualIntakes ?? 0),
    totalFamilies: Number(r.totalFamilies ?? 0),
  }));
}

export async function getLcComparison(
  filters: ManagementIndicatorsFilters
): Promise<Array<{ localCouncil: string; regionalCouncil: string; actualIntakes: number; totalFamilies: number }>> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(NULLIF(LTRIM(RTRIM(LocalCouncil)), ''), 'Unknown') AS localCouncil,
      ISNULL(NULLIF(LTRIM(RTRIM(RegionalCouncil)), ''), 'Unknown') AS regionalCouncil,
      ISNULL(SUM(ISNULL(Actual_Intakes, 0)), 0) AS actualIntakes,
      ISNULL(SUM(ISNULL(Green_Families, 0) + ISNULL(Yellow_Families, 0) + ISNULL(Red_Families, 0)), 0) AS totalFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY LocalCouncil, RegionalCouncil
    ORDER BY actualIntakes DESC
  `);
  return (result.recordset as any[]).map((r) => ({
    localCouncil: r.localCouncil,
    regionalCouncil: r.regionalCouncil,
    actualIntakes: Number(r.actualIntakes ?? 0),
    totalFamilies: Number(r.totalFamilies ?? 0),
  }));
}

export async function getPortfolioMix(
  filters: ManagementIndicatorsFilters
): Promise<{
  agriculture: number;
  livestock: number;
  business: number;
  skillsVocational: number;
  employmentSupport: number;
}> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(SUM(ISNULL(Interv_Agriculture, 0)), 0) AS agriculture,
      ISNULL(SUM(ISNULL(Interv_Livestock, 0)), 0) AS livestock,
      ISNULL(SUM(ISNULL(Interv_Business, 0)), 0) AS business,
      ISNULL(SUM(ISNULL(Interv_SkillsVocational, 0)), 0) AS skillsVocational,
      ISNULL(SUM(ISNULL(Interv_EmploymentSupport, 0)), 0) AS employmentSupport
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const r = (result.recordset as any[])[0];
  return {
    agriculture: Number(r?.agriculture ?? 0),
    livestock: Number(r?.livestock ?? 0),
    business: Number(r?.business ?? 0),
    skillsVocational: Number(r?.skillsVocational ?? 0),
    employmentSupport: Number(r?.employmentSupport ?? 0),
  };
}

export async function getEmployableMetrics(
  filters: ManagementIndicatorsFilters
): Promise<{
  unengagedTotal: number;
  unengagedMale: number;
  unengagedFemale: number;
}> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(SUM(ISNULL(Unengaged_Employable_Total, 0)), 0) AS unengagedTotal,
      ISNULL(SUM(ISNULL(Unengaged_Employable_Male, 0)), 0) AS unengagedMale,
      ISNULL(SUM(ISNULL(Unengaged_Employable_Female, 0)), 0) AS unengagedFemale
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const r = (result.recordset as any[])[0];
  return {
    unengagedTotal: Number(r?.unengagedTotal ?? 0),
    unengagedMale: Number(r?.unengagedMale ?? 0),
    unengagedFemale: Number(r?.unengagedFemale ?? 0),
  };
}

export async function getEducationMetrics(
  filters: ManagementIndicatorsFilters
): Promise<{
  age02_17_SchoolYes: number;
  age02_17_SchoolNo: number;
  age18_24_StudyingYes: number;
  age18_24_StudyingNo: number;
}> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const result = await request.query(`
    SELECT
      ISNULL(SUM(ISNULL(Age_02_17_SchoolYes, 0)), 0) AS age02_17_SchoolYes,
      ISNULL(SUM(ISNULL(Age_02_17_SchoolNo, 0)), 0) AS age02_17_SchoolNo,
      ISNULL(SUM(ISNULL(Age_18_24_StudyingYes, 0)), 0) AS age18_24_StudyingYes,
      ISNULL(SUM(ISNULL(Age_18_24_StudyingNo, 0)), 0) AS age18_24_StudyingNo
    FROM ${TABLE}
    ${WHERE_CLAUSE}
  `);
  const r = (result.recordset as any[])[0];
  return {
    age02_17_SchoolYes: Number(r?.age02_17_SchoolYes ?? 0),
    age02_17_SchoolNo: Number(r?.age02_17_SchoolNo ?? 0),
    age18_24_StudyingYes: Number(r?.age18_24_StudyingYes ?? 0),
    age18_24_StudyingNo: Number(r?.age18_24_StudyingNo ?? 0),
  };
}

export async function getSocialSupportTrend(
  filters: ManagementIndicatorsFilters
): Promise<
  Array<{
    periodLabel: string;
    year: number;
    quarterNo?: number;
    monthNo?: number;
    regularSocialSupportFamilies: number;
  }>
> {
  const pool = await getPool();
  const request = pool.request();
  addFilterParams(request, filters);
  const useQuarter = filters.periodType !== "Monthly";
  const result = await request.query(`
    SELECT
      [Year] AS year,
      QuarterNo AS quarterNo,
      MonthNo AS monthNo,
      ISNULL(SUM(ISNULL(Regular_SocialSupport_Families, 0)), 0) AS regularSocialSupportFamilies
    FROM ${TABLE}
    ${WHERE_CLAUSE}
    GROUP BY [Year], QuarterNo, MonthNo
    ORDER BY [Year] ASC, QuarterNo ASC, MonthNo ASC
  `);
  const rows = result.recordset as any[];
  return rows.map((r) => ({
    periodLabel: useQuarter
      ? `${r.year}-Q${r.quarterNo ?? ""}`
      : `${r.year}-M${r.monthNo ?? ""}`,
    year: r.year,
    quarterNo: r.quarterNo,
    monthNo: r.monthNo,
    regularSocialSupportFamilies: Number(r.regularSocialSupportFamilies ?? 0),
  }));
}

export async function getTableData(
  filters: ManagementIndicatorsFilters,
  sortBy: string,
  sortOrder: "asc" | "desc",
  page: number,
  pageSize: number
): Promise<{
  rows: any[];
  totalCount: number;
}> {
  const pool = await getPool();
  const orderCol =
    sortBy === "actualIntakes" ? "actualIntakes" : "year";
  const orderDir = sortOrder === "desc" ? "DESC" : "ASC";
  const orderBy =
    sortBy === "actualIntakes"
      ? `actualIntakes ${orderDir}`
      : `year ${orderDir}, quarterNo ASC, monthNo ASC`;
  const offset = (page - 1) * pageSize;

  const countRequest = pool.request();
  addFilterParams(countRequest, filters);
  const countResult = await countRequest.query(`
    SELECT COUNT(*) AS cnt FROM (
      SELECT [Year], QuarterNo, MonthNo, RegionalCouncil, LocalCouncil
      FROM ${TABLE}
      ${WHERE_CLAUSE}
      GROUP BY [Year], QuarterNo, MonthNo, RegionalCouncil, LocalCouncil
    ) AS t
  `);
  const totalCount = Number((countResult.recordset as any[])[0]?.cnt ?? 0);

  const dataRequest = pool.request();
  addFilterParams(dataRequest, filters);
  dataRequest.input("offset", sql.Int, offset);
  dataRequest.input("pageSize", sql.Int, pageSize);
  const dataResult = await dataRequest.query(`
    WITH g AS (
      SELECT
        [Year] AS year,
        QuarterNo AS quarterNo,
        MonthNo AS monthNo,
        RegionalCouncil AS regionalCouncil,
        LocalCouncil AS localCouncil,
        ISNULL(SUM(ISNULL(Target_Intakes, 0)), 0) AS targetIntakes,
        ISNULL(SUM(ISNULL(Actual_Intakes, 0)), 0) AS actualIntakes,
        ISNULL(SUM(ISNULL(Green_Families, 0)), 0) AS greenFamilies,
        ISNULL(SUM(ISNULL(Yellow_Families, 0)), 0) AS yellowFamilies,
        ISNULL(SUM(ISNULL(Red_Families, 0)), 0) AS redFamilies,
        ISNULL(SUM(ISNULL(Stalled_Families, 0)), 0) AS stalledFamilies,
        ISNULL(SUM(ISNULL(Dropout_Families, 0)), 0) AS dropoutFamilies,
        ISNULL(SUM(ISNULL(Regular_SocialSupport_Families, 0)), 0) AS regularSocialSupportFamilies,
        STRING_AGG(ISNULL(CAST(Stalled_Reasons_Summary AS NVARCHAR(MAX)), N''), N'; ') WITHIN GROUP (ORDER BY (SELECT NULL)) AS stalledReasonsSummary,
        STRING_AGG(ISNULL(CAST(Dropout_Reasons_Summary AS NVARCHAR(MAX)), N''), N'; ') WITHIN GROUP (ORDER BY (SELECT NULL)) AS dropoutReasonsSummary
      FROM ${TABLE}
      ${WHERE_CLAUSE}
      GROUP BY [Year], QuarterNo, MonthNo, RegionalCouncil, LocalCouncil
    )
    SELECT * FROM g
    ORDER BY ${orderBy}
    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY
  `);

  const rows = (dataResult.recordset as any[]).map((r) => ({
    year: r.year,
    quarterNo: r.quarterNo,
    monthNo: r.monthNo,
    regionalCouncil: r.regionalCouncil ?? "",
    localCouncil: r.localCouncil ?? "",
    targetIntakes: Number(r.targetIntakes ?? 0),
    actualIntakes: Number(r.actualIntakes ?? 0),
    greenFamilies: Number(r.greenFamilies ?? 0),
    yellowFamilies: Number(r.yellowFamilies ?? 0),
    redFamilies: Number(r.redFamilies ?? 0),
    stalledFamilies: Number(r.stalledFamilies ?? 0),
    dropoutFamilies: Number(r.dropoutFamilies ?? 0),
    regularSocialSupportFamilies: Number(r.regularSocialSupportFamilies ?? 0),
    stalledReasonsSummary: String(r.stalledReasonsSummary ?? "").trim(),
    dropoutReasonsSummary: String(r.dropoutReasonsSummary ?? "").trim(),
  }));

  return { rows, totalCount };
}
