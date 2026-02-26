import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";
import { getManagementIndicatorsRows } from "@/lib/managementIndicatorsRepo";

export const runtime = "nodejs";

function parseNum(value: string | null): number | null {
  if (value == null || value === "") return null;
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? null : n;
}

type Row = Record<string, unknown>;

function num(r: Row, key: string): number {
  const v = r[key];
  if (v == null) return 0;
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

function str(r: Row, key: string): string {
  const v = r[key];
  if (v == null) return "";
  return String(v).trim() || "";
}

function filterRows(
  rows: Row[],
  filters: {
    year: number | null;
    quarterNo: number | null;
    monthNo: number | null;
    regionalCouncil: string | null;
    localCouncil: string | null;
    povertyCategory: number | null;
  }
): Row[] {
  return rows.filter((r) => {
    if (filters.year != null && num(r, "Year") !== filters.year) return false;
    if (filters.quarterNo != null && num(r, "QuarterNo") !== filters.quarterNo)
      return false;
    if (filters.monthNo != null && num(r, "MonthNo") !== filters.monthNo)
      return false;
    if (
      filters.regionalCouncil != null &&
      str(r, "RegionalCouncil") !== filters.regionalCouncil
    )
      return false;
    if (
      filters.localCouncil != null &&
      str(r, "LocalCouncil") !== filters.localCouncil
    )
      return false;
    if (
      filters.povertyCategory != null &&
      num(r, "PovertyCategory") !== filters.povertyCategory
    )
      return false;
    return true;
  });
}

function deriveFromRows(
  allRows: Row[],
  filteredRows: Row[],
  periodType: "Quarterly" | "Monthly",
  sortBy: string,
  sortOrder: "asc" | "desc",
  page: number,
  pageSize: number
) {
  const useQuarter = periodType !== "Monthly";

  const filterOptions = {
    years: [...new Set(allRows.map((r) => num(r, "Year")).filter(Boolean))].sort(
      (a, b) => a - b
    ),
    regionalCouncils: [
      ...new Set(
        allRows.map((r) => str(r, "RegionalCouncil")).filter((s) => s)
      ),
    ].sort(),
    localCouncils: [
      ...new Set(allRows.map((r) => str(r, "LocalCouncil")).filter((s) => s)),
    ].sort(),
    localByRegion: (() => {
      const map: Record<string, string[]> = {};
      for (const r of allRows) {
        const rc = str(r, "RegionalCouncil");
        const lc = str(r, "LocalCouncil");
        if (!rc || !lc) continue;
        if (!map[rc]) map[rc] = [];
        if (!map[rc].includes(lc)) map[rc].push(lc);
      }
      for (const k of Object.keys(map)) map[k].sort();
      return map;
    })(),
  };

  let totalIntakes = 0;
  let targetIntakes = 0;
  let totalRag = 0;
  let stalledFamilies = 0;
  let dropoutFamilies = 0;
  let selfSufficientCount = 0;
  let agriculture = 0;
  let livestock = 0;
  let business = 0;
  let skillsVocational = 0;
  let employmentSupport = 0;
  let unengagedTotal = 0;
  let unengagedMale = 0;
  let unengagedFemale = 0;
  let age02_17_SchoolYes = 0;
  let age02_17_SchoolNo = 0;
  let age18_24_StudyingYes = 0;
  let age18_24_StudyingNo = 0;

  for (const r of filteredRows) {
    totalIntakes += num(r, "Actual_Intakes");
    targetIntakes += num(r, "Target_Intakes");
    totalRag +=
      num(r, "Green_Families") + num(r, "Yellow_Families") + num(r, "Red_Families");
    stalledFamilies += num(r, "Stalled_Families");
    dropoutFamilies += num(r, "Dropout_Families");
    selfSufficientCount += num(r, "Self_Suffeicnt");
    agriculture += num(r, "Interv_Agriculture");
    livestock += num(r, "Interv_Livestock");
    business += num(r, "Interv_Business");
    skillsVocational += num(r, "Interv_SkillsVocational");
    employmentSupport += num(r, "Interv_EmploymentSupport");
    unengagedTotal += num(r, "Unengaged_Employable_Total");
    unengagedMale += num(r, "Unengaged_Employable_Male");
    unengagedFemale += num(r, "Unengaged_Employable_Female");
    age02_17_SchoolYes += num(r, "Age_02_17_SchoolYes");
    age02_17_SchoolNo += num(r, "Age_02_17_SchoolNo");
    age18_24_StudyingYes += num(r, "Age_18_24_StudyingYes");
    age18_24_StudyingNo += num(r, "Age_18_24_StudyingNo");
  }

  const kpis = {
    totalIntakes,
    targetIntakes,
    achievementPct: targetIntakes > 0 ? (totalIntakes / targetIntakes) * 100 : 0,
    totalRagFamilies: totalRag,
    selfSufficientPct: totalIntakes > 0 ? (selfSufficientCount / totalIntakes) * 100 : 0,
    stalledPct: totalRag > 0 ? (stalledFamilies / totalRag) * 100 : 0,
    dropoutPct: totalRag > 0 ? (dropoutFamilies / totalRag) * 100 : 0,
    stalledFamilies,
    dropoutFamilies,
  };

  const periodKey = (r: Row) =>
    useQuarter
      ? `${num(r, "Year")}-${num(r, "QuarterNo")}`
      : `${num(r, "Year")}-${num(r, "MonthNo")}`;

  const intakeMap = new Map<
    string,
    { year: number; quarterNo?: number; monthNo?: number; target: number; actual: number; stalled: number; dropout: number; selfSufficient: number; totalRag: number }
  >();
  const ragMap = new Map<
    string,
    {
      year: number;
      quarterNo?: number;
      monthNo?: number;
      green: number;
      yellow: number;
      red: number;
    }
  >();
  const socialMap = new Map<
    string,
    {
      year: number;
      quarterNo?: number;
      monthNo?: number;
      regular: number;
    }
  >();

  for (const r of filteredRows) {
    const key = periodKey(r);
    const y = num(r, "Year");
    const q = num(r, "QuarterNo");
    const m = num(r, "MonthNo");
    if (!intakeMap.has(key)) {
      intakeMap.set(key, {
        year: y,
        quarterNo: useQuarter ? q : undefined,
        monthNo: useQuarter ? undefined : m,
        target: 0,
        actual: 0,
        stalled: 0,
        dropout: 0,
        selfSufficient: 0,
        totalRag: 0,
      });
    }
    const iv = intakeMap.get(key)!;
    iv.target += num(r, "Target_Intakes");
    iv.actual += num(r, "Actual_Intakes");
    iv.stalled += num(r, "Stalled_Families");
    iv.dropout += num(r, "Dropout_Families");
    iv.selfSufficient += num(r, "Self_Suffeicnt");
    iv.totalRag += num(r, "Green_Families") + num(r, "Yellow_Families") + num(r, "Red_Families");

    if (!ragMap.has(key)) {
      ragMap.set(key, {
        year: y,
        quarterNo: useQuarter ? q : undefined,
        monthNo: useQuarter ? undefined : m,
        green: 0,
        yellow: 0,
        red: 0,
      });
    }
    const rv = ragMap.get(key)!;
    rv.green += num(r, "Green_Families");
    rv.yellow += num(r, "Yellow_Families");
    rv.red += num(r, "Red_Families");

    if (!socialMap.has(key)) {
      socialMap.set(key, {
        year: y,
        quarterNo: useQuarter ? q : undefined,
        monthNo: useQuarter ? undefined : m,
        regular: 0,
      });
    }
    const sv = socialMap.get(key)!;
    sv.regular += num(r, "Regular_SocialSupport_Families");
  }

  const intakeVsTargetTrend = [...intakeMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => {
      const [y, rest] = k.split("-");
      const periodLabel = useQuarter
        ? `${y}-Q${rest}`
        : `${y}-M${rest}`;
      const achievementPct = v.target > 0 ? (v.actual / v.target) * 100 : 0;
      const selfSufficientPct = v.actual > 0 ? (v.selfSufficient / v.actual) * 100 : 0;
      const stalledPct = v.totalRag > 0 ? (v.stalled / v.totalRag) * 100 : 0;
      const dropoutPct = v.totalRag > 0 ? (v.dropout / v.totalRag) * 100 : 0;
      return {
        periodLabel,
        year: v.year,
        quarterNo: v.quarterNo,
        monthNo: v.monthNo,
        targetIntakes: v.target,
        actualIntakes: v.actual,
        achievementPct,
        selfSufficientPct,
        stalledPct,
        dropoutPct,
      };
    });

  const ragTrend = [...ragMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => {
      const [y, rest] = k.split("-");
      const periodLabel = useQuarter
        ? `${y}-Q${rest}`
        : `${y}-M${rest}`;
      return {
        periodLabel,
        year: v.year,
        quarterNo: v.quarterNo,
        monthNo: v.monthNo,
        greenFamilies: v.green,
        yellowFamilies: v.yellow,
        redFamilies: v.red,
      };
    });

  const rcMap = new Map<string, { target: number; actual: number; total: number; stalled: number; dropout: number; selfSufficient: number }>();
  for (const r of filteredRows) {
    const rc = str(r, "RegionalCouncil") || "Unknown";
    if (!rcMap.has(rc)) rcMap.set(rc, { target: 0, actual: 0, total: 0, stalled: 0, dropout: 0, selfSufficient: 0 });
    const v = rcMap.get(rc)!;
    v.target += num(r, "Target_Intakes");
    v.actual += num(r, "Actual_Intakes");
    v.total +=
      num(r, "Green_Families") + num(r, "Yellow_Families") + num(r, "Red_Families");
    v.stalled += num(r, "Stalled_Families");
    v.dropout += num(r, "Dropout_Families");
    v.selfSufficient += num(r, "Self_Suffeicnt");
  }
  const rcComparison = [...rcMap.entries()]
    .map(([regionalCouncil, v]) => {
      const selfSufficientPct = v.actual > 0 ? (v.selfSufficient / v.actual) * 100 : 0;
      const stalledPct = v.total > 0 ? (v.stalled / v.total) * 100 : 0;
      const dropoutPct = v.total > 0 ? (v.dropout / v.total) * 100 : 0;
      return {
        regionalCouncil,
        targetIntakes: v.target,
        actualIntakes: v.actual,
        totalFamilies: v.total,
        stalledFamilies: v.stalled,
        dropoutFamilies: v.dropout,
        selfSufficientCount: v.selfSufficient,
        achievementPct: null as number | null,
        selfSufficientPct,
        stalledPct,
        dropoutPct,
      };
    })
    .sort((a, b) => b.targetIntakes - a.targetIntakes);

  const lcMap = new Map<
    string,
    { rc: string; lc: string; target: number; actual: number; total: number; stalled: number; dropout: number; selfSufficient: number }
  >();
  for (const r of filteredRows) {
    const lc = str(r, "LocalCouncil") || "Unknown";
    const rc = str(r, "RegionalCouncil") || "Unknown";
    const key = `${rc}\t${lc}`;
    if (!lcMap.has(key))
      lcMap.set(key, { rc, lc, target: 0, actual: 0, total: 0, stalled: 0, dropout: 0, selfSufficient: 0 });
    const v = lcMap.get(key)!;
    v.target += num(r, "Target_Intakes");
    v.actual += num(r, "Actual_Intakes");
    v.total +=
      num(r, "Green_Families") + num(r, "Yellow_Families") + num(r, "Red_Families");
    v.stalled += num(r, "Stalled_Families");
    v.dropout += num(r, "Dropout_Families");
    v.selfSufficient += num(r, "Self_Suffeicnt");
  }
  const lcComparison = [...lcMap.values()]
    .map((v) => {
      const selfSufficientPct = v.actual > 0 ? (v.selfSufficient / v.actual) * 100 : 0;
      const stalledPct = v.total > 0 ? (v.stalled / v.total) * 100 : 0;
      const dropoutPct = v.total > 0 ? (v.dropout / v.total) * 100 : 0;
      return {
        localCouncil: v.lc,
        regionalCouncil: v.rc,
        targetIntakes: v.target,
        actualIntakes: v.actual,
        totalFamilies: v.total,
        stalledFamilies: v.stalled,
        dropoutFamilies: v.dropout,
        selfSufficientCount: v.selfSufficient,
        achievementPct: null as number | null,
        selfSufficientPct,
        stalledPct,
        dropoutPct,
      };
    })
    .sort((a, b) => b.targetIntakes - a.targetIntakes);

  const portfolioMix = {
    agriculture,
    livestock,
    business,
    skillsVocational,
    employmentSupport,
  };

  const employableMetrics = {
    unengagedTotal,
    unengagedMale,
    unengagedFemale,
  };

  const educationMetrics = {
    age02_17_SchoolYes,
    age02_17_SchoolNo,
    age18_24_StudyingYes,
    age18_24_StudyingNo,
  };

  const socialSupportTrend = [...socialMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => {
      const [y, rest] = k.split("-");
      const periodLabel = useQuarter
        ? `${y}-Q${rest}`
        : `${y}-M${rest}`;
      return {
        periodLabel,
        year: v.year,
        quarterNo: v.quarterNo,
        monthNo: v.monthNo,
        regularSocialSupportFamilies: v.regular,
      };
    });

  const tableGroups = new Map<
    string,
    {
      year: number;
      quarterNo: number;
      monthNo: number;
      regionalCouncil: string;
      localCouncil: string;
      targetIntakes: number;
      actualIntakes: number;
      greenFamilies: number;
      yellowFamilies: number;
      redFamilies: number;
      stalledFamilies: number;
      dropoutFamilies: number;
      selfSufficientFamilies: number;
      regularSocialSupportFamilies: number;
      stalledReasonsSummary: string;
      dropoutReasonsSummary: string;
    }
  >();
  for (const r of filteredRows) {
    const key = `${num(r, "Year")}\t${num(r, "QuarterNo")}\t${num(r, "MonthNo")}\t${str(r, "RegionalCouncil")}\t${str(r, "LocalCouncil")}`;
    if (!tableGroups.has(key)) {
      tableGroups.set(key, {
        year: num(r, "Year"),
        quarterNo: num(r, "QuarterNo"),
        monthNo: num(r, "MonthNo"),
        regionalCouncil: str(r, "RegionalCouncil"),
        localCouncil: str(r, "LocalCouncil"),
        targetIntakes: 0,
        actualIntakes: 0,
        greenFamilies: 0,
        yellowFamilies: 0,
        redFamilies: 0,
        stalledFamilies: 0,
        dropoutFamilies: 0,
        selfSufficientFamilies: 0,
        regularSocialSupportFamilies: 0,
        stalledReasonsSummary: "",
        dropoutReasonsSummary: "",
      });
    }
    const g = tableGroups.get(key)!;
    g.targetIntakes += num(r, "Target_Intakes");
    g.actualIntakes += num(r, "Actual_Intakes");
    g.greenFamilies += num(r, "Green_Families");
    g.yellowFamilies += num(r, "Yellow_Families");
    g.redFamilies += num(r, "Red_Families");
    g.stalledFamilies += num(r, "Stalled_Families");
    g.dropoutFamilies += num(r, "Dropout_Families");
    g.selfSufficientFamilies += num(r, "Self_Suffeicnt");
    g.regularSocialSupportFamilies += num(r, "Regular_SocialSupport_Families");
    if (str(r, "Stalled_Reasons_Summary"))
      g.stalledReasonsSummary = (g.stalledReasonsSummary
        ? g.stalledReasonsSummary + "; "
        : "") + str(r, "Stalled_Reasons_Summary");
    if (str(r, "Dropout_Reasons_Summary"))
      g.dropoutReasonsSummary = (g.dropoutReasonsSummary
        ? g.dropoutReasonsSummary + "; "
        : "") + str(r, "Dropout_Reasons_Summary");
  }
  let tableRows = [...tableGroups.values()];
  const totalCount = tableRows.length;
  tableRows = tableRows.sort((a, b) => {
    if (sortBy === "actualIntakes") {
      return sortOrder === "desc"
        ? b.actualIntakes - a.actualIntakes
        : a.actualIntakes - b.actualIntakes;
    }
    const cmp =
      a.year !== b.year
        ? a.year - b.year
        : a.quarterNo !== b.quarterNo
          ? a.quarterNo - b.quarterNo
          : a.monthNo - b.monthNo;
    return sortOrder === "desc" ? -cmp : cmp;
  });
  const start = (page - 1) * pageSize;
  tableRows = tableRows.slice(start, start + pageSize);

  const tableData = { rows: tableRows, totalCount };

  return {
    filterOptions,
    kpis,
    intakeVsTargetTrend,
    ragTrend,
    rcComparison,
    lcComparison,
    portfolioMix,
    employableMetrics,
    educationMetrics,
    socialSupportTrend,
    tableData,
  };
}

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const payload = await verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const periodType: "Quarterly" | "Monthly" =
    (searchParams.get("periodType") as "Quarterly" | "Monthly") || "Quarterly";
  const year = parseNum(searchParams.get("year"));
  const quarterNo = parseNum(searchParams.get("quarterNo"));
  const monthNo = parseNum(searchParams.get("monthNo"));
  const regionalCouncil = searchParams.get("regionalCouncil") || null;
  const localCouncil = searchParams.get("localCouncil") || null;
  const povertyCategory = parseNum(searchParams.get("povertyCategory"));
  const sortBy = searchParams.get("sortBy") || "year";
  const sortOrder =
    (searchParams.get("sortOrder") as "asc" | "desc") || "asc";
  const page = Math.max(1, parseNum(searchParams.get("page")) ?? 1);
  const pageSize = Math.min(
    100,
    Math.max(10, parseNum(searchParams.get("pageSize")) ?? 10)
  );

  try {
    const rows = await getManagementIndicatorsRows();
    const filtered = filterRows(rows, {
      year,
      quarterNo,
      monthNo,
      regionalCouncil,
      localCouncil,
      povertyCategory,
    });
    const derived = deriveFromRows(
      rows,
      filtered,
      periodType,
      sortBy,
      sortOrder,
      page,
      pageSize
    );
    return NextResponse.json({
      ok: true,
      rows: filtered,
      meta: { count: filtered.length },
      ...derived,
    });
  } catch (err) {
    console.error("dashboard-v1 indicators error", err);
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json(
      {
        ok: false,
        rows: [],
        meta: { count: 0 },
        message,
        filterOptions: {
          years: [],
          regionalCouncils: [],
          localCouncils: [],
          localByRegion: {},
        },
        kpis: {
          totalIntakes: 0,
          targetIntakes: 0,
          achievementPct: 0,
          totalRagFamilies: 0,
          selfSufficientPct: 0,
          stalledPct: 0,
          dropoutPct: 0,
          stalledFamilies: 0,
          dropoutFamilies: 0,
        },
        intakeVsTargetTrend: [],
        ragTrend: [],
        rcComparison: [],
        lcComparison: [],
        portfolioMix: {
          agriculture: 0,
          livestock: 0,
          business: 0,
          skillsVocational: 0,
          employmentSupport: 0,
        },
        employableMetrics: {
          unengagedTotal: 0,
          unengagedMale: 0,
          unengagedFemale: 0,
        },
        educationMetrics: {
          age02_17_SchoolYes: 0,
          age02_17_SchoolNo: 0,
          age18_24_StudyingYes: 0,
          age18_24_StudyingNo: 0,
        },
        socialSupportTrend: [],
        tableData: { rows: [], totalCount: 0 },
      },
      { status: 500 }
    );
  }
}
