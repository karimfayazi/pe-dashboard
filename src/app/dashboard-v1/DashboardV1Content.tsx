"use client";

import { useState, useCallback, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  PieChart,
  Pie,
  ComposedChart,
} from "recharts";

const TOOLTIP_STYLE = {
  backgroundColor: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  fontSize: "12px",
};

/** Custom tooltip: Intake Target, Total Intake, Achievement %, Self Sufficient %, Stalled %, Dropout % */
function MetricsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload?: Record<string, unknown> }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const p = (payload[0]?.payload ?? {}) as Record<string, unknown>;
  const targetIntakes = p.targetIntakes != null ? Number(p.targetIntakes) : null;
  const actualIntakes = p.actualIntakes != null ? Number(p.actualIntakes) : null;
  const achievementPct = p.achievementPct != null ? Number(p.achievementPct) : null;
  const selfSufficientPct = p.selfSufficientPct != null ? Number(p.selfSufficientPct) : null;
  const stalledPct = p.stalledPct != null ? Number(p.stalledPct) : null;
  const dropoutPct = p.dropoutPct != null ? Number(p.dropoutPct) : null;
  const fmtPct = (v: number | null) =>
    v != null ? `${Number(v).toFixed(1)}%` : "—";
  const fmtNum = (v: number | null) =>
    v != null ? String(Number(v).toLocaleString()) : "—";
  const row = (labelText: string, value: React.ReactNode) => (
    <div key={labelText} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
      <span style={{ color: "#6b7280" }}>{labelText}</span>
      <span style={{ fontWeight: 500 }}>{value}</span>
    </div>
  );
  return (
    <div
      style={{
        ...TOOLTIP_STYLE,
        padding: "10px 14px",
        minWidth: 160,
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      }}
    >
      {label != null && (
        <div style={{ fontWeight: 600, marginBottom: 6, color: "#1a1a1a" }}>
          {label}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {row("Intake Target", fmtNum(targetIntakes))}
        {row("Total Intake", fmtNum(actualIntakes))}
        {row("Achievement %", fmtPct(achievementPct))}
        {row("Self Sufficient %", fmtPct(selfSufficientPct))}
        {row("Stalled %", fmtPct(stalledPct))}
        {row("Dropout %", fmtPct(dropoutPct))}
      </div>
    </div>
  );
}

const CHART_HEIGHT = 252;
const HIGHLIGHT_FILL = "#0f172a";

type IndicatorFilters = {
  year: string;
  quarterNo: string;
  monthNo: string;
  regionalCouncil: string;
  localCouncil: string;
  povertyCategory: string;
};

const emptyFilters: IndicatorFilters = {
  year: "",
  quarterNo: "",
  monthNo: "",
  regionalCouncil: "",
  localCouncil: "",
  povertyCategory: "",
};

function buildQuery(f: IndicatorFilters): string {
  const p = new URLSearchParams();
  if (f.year) p.set("year", f.year);
  if (f.quarterNo) p.set("quarterNo", f.quarterNo);
  if (f.monthNo) p.set("monthNo", f.monthNo);
  if (f.regionalCouncil) p.set("regionalCouncil", f.regionalCouncil);
  if (f.localCouncil) p.set("localCouncil", f.localCouncil);
  if (f.povertyCategory) p.set("povertyCategory", f.povertyCategory);
  return p.toString();
}

export default function DashboardV1Content() {
  const [filters, setFilters] = useState<IndicatorFilters>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [tablePage, setTablePage] = useState(1);
  const [tablePageSize, setTablePageSize] = useState(10);
  const [tableSortBy, setTableSortBy] = useState("year");
  const [tableSortOrder, setTableSortOrder] = useState<"asc" | "desc">("asc");

  const fetchData = useCallback(
    async (
      query: string,
      sortBy: string,
      sortOrder: string,
      page: number,
      pageSize: number
    ) => {
      setLoading(true);
      setFetchError(null);
      try {
        const res = await fetch(
          `/api/dashboard-v1/indicators?${query}&sortBy=${sortBy}&sortOrder=${sortOrder}&page=${page}&pageSize=${pageSize}`
        );
        const text = await res.text();
        let json: Record<string, unknown> = {};
        try {
          json = text ? JSON.parse(text) : {};
        } catch {
          // non-JSON response
        }
        if (!res.ok) {
          console.error("dashboard-v1 fetch failed", res.status, text);
          setFetchError(
            (json?.message as string) ||
              (json?.error as string) ||
              `Request failed (${res.status})`
          );
          setData({
            filterOptions: { years: [], regionalCouncils: [], localCouncils: [], localByRegion: {} },
            kpis: null,
            intakeVsTargetTrend: [],
            ragTrend: [],
            rcComparison: [],
            lcComparison: [],
            portfolioMix: null,
            employableMetrics: null,
            educationMetrics: null,
            socialSupportTrend: [],
            tableData: { rows: [], totalCount: 0 },
          });
          return;
        }
        if (json.ok === false) {
          setFetchError((json.message as string) || "Request failed");
          setData({
            filterOptions: { years: [], regionalCouncils: [], localCouncils: [], localByRegion: {} },
            kpis: null,
            intakeVsTargetTrend: [],
            ragTrend: [],
            rcComparison: [],
            lcComparison: [],
            portfolioMix: null,
            employableMetrics: null,
            educationMetrics: null,
            socialSupportTrend: [],
            tableData: { rows: [], totalCount: 0 },
          });
          return;
        }
        setData(json);
      } catch (e) {
        console.error("dashboard-v1 fetch error", e);
        setFetchError(e instanceof Error ? e.message : "Network or server error");
        setData({
          filterOptions: { years: [], regionalCouncils: [], localCouncils: [], localByRegion: {} },
          kpis: null,
          intakeVsTargetTrend: [],
          ragTrend: [],
          rcComparison: [],
          lcComparison: [],
          portfolioMix: null,
          employableMetrics: null,
          educationMetrics: null,
          socialSupportTrend: [],
          tableData: { rows: [], totalCount: 0 },
        });
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setTablePage(1);
  }, [
    filters.year,
    filters.quarterNo,
    filters.monthNo,
    filters.regionalCouncil,
    filters.localCouncil,
    filters.povertyCategory,
  ]);

  useEffect(() => {
    fetchData(
      buildQuery(filters),
      tableSortBy,
      tableSortOrder,
      tablePage,
      tablePageSize
    );
  }, [
    filters.year,
    filters.quarterNo,
    filters.monthNo,
    filters.regionalCouncil,
    filters.localCouncil,
    filters.povertyCategory,
    tableSortBy,
    tableSortOrder,
    tablePage,
    tablePageSize,
    fetchData,
  ]);

  const handleClearFilters = () => {
    setFilters({ ...emptyFilters });
  };

  const applyChartFilter = useCallback(
    (updates: Partial<IndicatorFilters>) => {
      setFilters((prev) => {
        if (
          updates.year !== undefined &&
          String(updates.year) === prev.year &&
          (updates.quarterNo ?? prev.quarterNo) === prev.quarterNo &&
          (updates.monthNo ?? prev.monthNo) === prev.monthNo
        ) {
          return { ...prev, year: "", quarterNo: "", monthNo: "" };
        }
        if (
          updates.regionalCouncil !== undefined &&
          updates.regionalCouncil === prev.regionalCouncil
        ) {
          return { ...prev, regionalCouncil: "", localCouncil: "" };
        }
        if (
          updates.localCouncil !== undefined &&
          updates.localCouncil === prev.localCouncil
        ) {
          return { ...prev, localCouncil: "" };
        }
        return { ...prev, ...updates };
      });
    },
    []
  );

  const options = data?.filterOptions ?? {};
  const years = options.years ?? [];
  const regionalCouncils = options.regionalCouncils ?? [];
  const localByRegion = options.localByRegion ?? {};
  const localCouncils = filters.regionalCouncil
    ? localByRegion[filters.regionalCouncil] ?? []
    : options.localCouncils ?? [];
  const povertyOptions = [-4, -3, -2, -1];

  const kpis = data?.kpis ?? null;
  const intakeTrend = data?.intakeVsTargetTrend ?? [];
  const ragTrend = data?.ragTrend ?? [];
  const rcComparison = data?.rcComparison ?? [];
  const lcComparison = data?.lcComparison ?? [];
  const portfolioMix = data?.portfolioMix ?? null;
  const employable = data?.employableMetrics ?? null;
  const education = data?.educationMetrics ?? null;
  const socialTrend = data?.socialSupportTrend ?? [];
  const tableData = data?.tableData ?? { rows: [], totalCount: 0 };
  const tableRows = tableData.rows ?? [];
  const totalCount = tableData.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / tablePageSize));

  const portfolioPieData = portfolioMix
    ? [
        { name: "Agriculture", value: portfolioMix.agriculture, fill: "#22c55e" },
        { name: "Livestock", value: portfolioMix.livestock, fill: "#eab308" },
        { name: "Business", value: portfolioMix.business, fill: "#3b82f6" },
        { name: "Skills/Vocational", value: portfolioMix.skillsVocational, fill: "#8b5cf6" },
        { name: "Employment Support", value: portfolioMix.employmentSupport, fill: "#ec4899" },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <>
      <section className="dashboard-filter-card" style={{ maxHeight: "none" }}>
        <h3 className="dashboard-filter-title">Filters</h3>
        <div className="dashboard-filter-form">
          <div
            className="dashboard-filter-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "72px 72px 80px minmax(100px, 1fr) minmax(220px, 2fr) minmax(90px, 1fr) auto",
              gap: "8px",
              alignItems: "end",
            }}
          >
            <div className="dashboard-filter-field">
              <label className="dashboard-filter-label">Year</label>
              <select
                className="dashboard-filter-select"
                value={filters.year}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, year: e.target.value }))
                }
              >
                <option value="">All</option>
                {years.map((y: number) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label className="dashboard-filter-label">Quarter</label>
              <select
                className="dashboard-filter-select"
                value={filters.quarterNo}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, quarterNo: e.target.value }))
                }
              >
                <option value="">All</option>
                {[1, 2, 3, 4].map((q) => (
                  <option key={q} value={String(q)}>
                    Q{q}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label className="dashboard-filter-label">Month</label>
              <select
                className="dashboard-filter-select"
                value={filters.monthNo}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, monthNo: e.target.value }))
                }
              >
                <option value="">All</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={String(m)}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label className="dashboard-filter-label">Regional Council</label>
              <select
                className="dashboard-filter-select"
                value={filters.regionalCouncil}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    regionalCouncil: e.target.value,
                    localCouncil: "",
                  }))
                }
              >
                <option value="">All</option>
                {regionalCouncils.map((r: string) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field" style={{ minWidth: 0 }}>
              <label className="dashboard-filter-label">Local Council</label>
              <select
                className="dashboard-filter-select"
                style={{ width: "100%", minWidth: 220 }}
                value={filters.localCouncil}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, localCouncil: e.target.value }))
                }
              >
                <option value="">All</option>
                {localCouncils.map((l: string) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label className="dashboard-filter-label">Poverty category</label>
              <select
                className="dashboard-filter-select"
                value={filters.povertyCategory}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, povertyCategory: e.target.value }))
                }
              >
                <option value="">All</option>
                {povertyOptions.map((p) => (
                  <option key={p} value={String(p)}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-actions" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className="dashboard-filter-btn dashboard-filter-btn-secondary"
                onClick={handleClearFilters}
                disabled={loading}
              >
                Clear filters
              </button>
            </div>
          </div>
        </div>
      </section>

      {loading && !data && (
        <p className="dashboard-chart-empty" style={{ marginBottom: 16 }}>
          Loading…
        </p>
      )}

      {(fetchError || data?.error) && (
        <div
          role="alert"
          style={{
            marginBottom: 16,
            padding: "12px 16px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            borderRadius: 8,
            color: "#b91c1c",
            fontSize: 14,
          }}
        >
          {fetchError || data?.error}
        </div>
      )}

      {!loading && data && !fetchError && !data?.error && (data?.rows?.length === 0 || data?.meta?.count === 0) && (
        <p className="dashboard-chart-empty" style={{ marginBottom: 16 }}>
          No indicators found for the selected filters.
        </p>
      )}

      {data && (
        <>
          <section className="dashboard-kpi-row">
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Total intakes</span>
              <span className="dashboard-kpi-value">
                {kpis?.totalIntakes?.toLocaleString() ?? "--"}
              </span>
            </div>
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Intake target</span>
              <span className="dashboard-kpi-value">
                {kpis?.targetIntakes?.toLocaleString() ?? "--"}
              </span>
            </div>
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Achievement %</span>
              <span className="dashboard-kpi-value">
                {kpis != null
                  ? `${Number(kpis.achievementPct).toFixed(1)}%`
                  : "--"}
              </span>
            </div>
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Self Sufficient %</span>
              <span className="dashboard-kpi-value">
                {kpis != null
                  ? `${Number(kpis.selfSufficientPct ?? 0).toFixed(1)}%`
                  : "--"}
              </span>
            </div>
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Stalled %</span>
              <span className="dashboard-kpi-value">
                {kpis != null
                  ? `${Number(kpis.stalledPct).toFixed(1)}%`
                  : "--"}
              </span>
            </div>
            <div className="dashboard-kpi-card">
              <span className="dashboard-kpi-title">Dropout %</span>
              <span className="dashboard-kpi-value">
                {kpis != null
                  ? `${Number(kpis.dropoutPct).toFixed(1)}%`
                  : "--"}
              </span>
            </div>
          </section>

          <section className="dashboard-charts-row">
            <div className="dashboard-chart-card">
              <div className="dashboard-chart-card-inner">
                <h3 className="dashboard-chart-title">Intake vs target</h3>
                <p className="dashboard-chart-subheading" style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>
                  Click bar or point to filter by period
                </p>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    <ComposedChart data={intakeTrend} margin={{ top: 12, right: 12, left: 8, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip content={<MetricsTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar
                        dataKey="targetIntakes"
                        name="Target"
                        fill="#94a3b8"
                        radius={[4, 4, 0, 0]}
                        onClick={(_: any, index: number) => {
                          const entry = intakeTrend[index];
                          if (entry?.year != null) {
                            applyChartFilter({
                              year: String(entry.year),
                              quarterNo: entry.quarterNo != null ? String(entry.quarterNo) : "",
                              monthNo: entry.monthNo != null ? String(entry.monthNo) : "",
                            });
                          }
                        }}
                        cursor="pointer"
                      >
                        {intakeTrend.map((entry: any, i: number) => (
                          <Cell
                            key={i}
                            fill={
                              filters.year === String(entry?.year) &&
                              (filters.quarterNo || "") === String(entry?.quarterNo ?? "") &&
                              (filters.monthNo || "") === String(entry?.monthNo ?? "")
                                ? HIGHLIGHT_FILL
                                : "#94a3b8"
                            }
                          />
                        ))}
                      </Bar>
                      <Line
                        type="monotone"
                        dataKey="actualIntakes"
                        name="Actual"
                        stroke="#0B3D2E"
                        strokeWidth={2}
                        dot={(props: any) => {
                          const { cx, cy, payload, index } = props;
                          const selected =
                            filters.year === String(payload?.year) &&
                            (filters.quarterNo || "") === String(payload?.quarterNo ?? "") &&
                            (filters.monthNo || "") === String(payload?.monthNo ?? "");
                          return (
                            <circle
                              key={`intake-dot-${index}`}
                              cx={cx}
                              cy={cy}
                              r={selected ? 5 : 3}
                              fill={selected ? HIGHLIGHT_FILL : "#0B3D2E"}
                              style={{ cursor: "pointer" }}
                              onClick={() =>
                                payload &&
                                applyChartFilter({
                                  year: String(payload.year),
                                  quarterNo: payload.quarterNo != null ? String(payload.quarterNo) : "",
                                  monthNo: payload.monthNo != null ? String(payload.monthNo) : "",
                                })
                              }
                            />
                          );
                        }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="dashboard-chart-card">
              <div className="dashboard-chart-card-inner">
                <h3 className="dashboard-chart-title">RAG trend</h3>
                <p className="dashboard-chart-subheading" style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>
                  Click segment to filter by period
                </p>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    <BarChart data={ragTrend} margin={{ top: 12, right: 12, left: 8, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar
                        dataKey="greenFamilies"
                        name="Green"
                        stackId="a"
                        fill="#22c55e"
                        radius={[0, 0, 0, 0]}
                        onClick={(_, index) => {
                          const entry = ragTrend[index];
                          if (entry)
                            applyChartFilter({
                              year: String(entry.year),
                              quarterNo: entry.quarterNo != null ? String(entry.quarterNo) : "",
                              monthNo: entry.monthNo != null ? String(entry.monthNo) : "",
                            });
                        }}
                        cursor="pointer"
                      />
                      <Bar
                        dataKey="yellowFamilies"
                        name="Yellow"
                        stackId="a"
                        fill="#eab308"
                        radius={[0, 0, 0, 0]}
                        onClick={(_, index) => {
                          const entry = ragTrend[index];
                          if (entry)
                            applyChartFilter({
                              year: String(entry.year),
                              quarterNo: entry.quarterNo != null ? String(entry.quarterNo) : "",
                              monthNo: entry.monthNo != null ? String(entry.monthNo) : "",
                            });
                        }}
                        cursor="pointer"
                      />
                      <Bar
                        dataKey="redFamilies"
                        name="Red"
                        stackId="a"
                        fill="#ef4444"
                        radius={[4, 4, 0, 0]}
                        onClick={(_, index) => {
                          const entry = ragTrend[index];
                          if (entry)
                            applyChartFilter({
                              year: String(entry.year),
                              quarterNo: entry.quarterNo != null ? String(entry.quarterNo) : "",
                              monthNo: entry.monthNo != null ? String(entry.monthNo) : "",
                            });
                        }}
                        cursor="pointer"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="dashboard-chart-card">
              <div className="dashboard-chart-card-inner">
                <h3 className="dashboard-chart-title">RC performance</h3>
                <p className="dashboard-chart-subheading" style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>
                  Click bar to filter by region
                </p>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    <BarChart data={rcComparison} layout="vertical" margin={{ left: 80, right: 12, top: 12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="regionalCouncil" width={75} tick={{ fontSize: 10 }} />
                      <Tooltip content={<MetricsTooltip />} />
                      <Bar
                        dataKey="targetIntakes"
                        name="Target intakes"
                        fill="#0B3D2E"
                        radius={[0, 4, 4, 0]}
                        onClick={(_: any, index: number) => {
                          const entry = rcComparison[index];
                          if (entry?.regionalCouncil != null)
                            applyChartFilter({ regionalCouncil: entry.regionalCouncil, localCouncil: "" });
                        }}
                        cursor="pointer"
                      >
                        {rcComparison.map((entry: any, i: number) => (
                          <Cell
                            key={i}
                            fill={
                              filters.regionalCouncil === entry?.regionalCouncil ? HIGHLIGHT_FILL : "#0B3D2E"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="dashboard-chart-card">
              <div className="dashboard-chart-card-inner">
                <h3 className="dashboard-chart-title">LC performance</h3>
                <p className="dashboard-chart-subheading" style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>
                  Click bar to filter by local council
                </p>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    <BarChart data={lcComparison} layout="vertical" margin={{ left: 80, right: 12, top: 12, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="localCouncil" width={75} tick={{ fontSize: 10 }} />
                      <Tooltip
                        content={(props) => (
                          <MetricsTooltip
                            {...props}
                            label={
                              props.payload?.[0]?.payload
                                ? `${(props.payload[0].payload as any).localCouncil ?? props.label} (${(props.payload[0].payload as any).regionalCouncil ?? ""})`
                                : props.label
                            }
                          />
                        )}
                      />
                      <Bar
                        dataKey="actualIntakes"
                        name="Actual intakes"
                        fill="#0B3D2E"
                        radius={[0, 4, 4, 0]}
                        onClick={(_: any, index: number) => {
                          const entry = lcComparison[index];
                          if (entry?.localCouncil != null)
                            applyChartFilter({
                              localCouncil: entry.localCouncil,
                              regionalCouncil: entry.regionalCouncil != null ? entry.regionalCouncil : filters.regionalCouncil,
                            });
                        }}
                        cursor="pointer"
                      >
                        {lcComparison.map((entry: any, i: number) => (
                          <Cell
                            key={i}
                            fill={
                              filters.localCouncil === entry?.localCouncil ? HIGHLIGHT_FILL : "#0B3D2E"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          <section className="dashboard-charts-row">
            <div className="dashboard-chart-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="dashboard-chart-card-inner" style={{ flex: 1 }}>
                <h3 className="dashboard-chart-title">Education (2–17 school / 18–24 studying)</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <p style={{ margin: 0, fontSize: 13 }}>
                    School (2–17): Yes {education?.age02_17_SchoolYes?.toLocaleString() ?? "--"} / No{" "}
                    {education?.age02_17_SchoolNo?.toLocaleString() ?? "--"}
                  </p>
                  <p style={{ margin: 0, fontSize: 13 }}>
                    Studying (18–24): Yes {education?.age18_24_StudyingYes?.toLocaleString() ?? "--"} / No{" "}
                    {education?.age18_24_StudyingNo?.toLocaleString() ?? "--"}
                  </p>
                </div>
              </div>
            </div>
            <div className="dashboard-chart-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="dashboard-chart-card-inner" style={{ flex: 1 }}>
                <h3 className="dashboard-chart-title">Employable unengaged</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div className="dashboard-kpi-row" style={{ marginBottom: 0 }}>
                    <div className="dashboard-kpi-card">
                      <span className="dashboard-kpi-title">Total</span>
                      <span className="dashboard-kpi-value">{employable?.unengagedTotal?.toLocaleString() ?? "--"}</span>
                    </div>
                    <div className="dashboard-kpi-card">
                      <span className="dashboard-kpi-title">Male</span>
                      <span className="dashboard-kpi-value">{employable?.unengagedMale?.toLocaleString() ?? "--"}</span>
                    </div>
                    <div className="dashboard-kpi-card">
                      <span className="dashboard-kpi-title">Female</span>
                      <span className="dashboard-kpi-value">{employable?.unengagedFemale?.toLocaleString() ?? "--"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="dashboard-charts-row">
            <div className="dashboard-chart-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="dashboard-chart-card-inner" style={{ flex: 1 }}>
                <h3 className="dashboard-chart-title">Intervention portfolio mix</h3>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    {portfolioPieData.length > 0 ? (
                      <PieChart>
                        <Pie
                          data={portfolioPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {portfolioPieData.map((e, i) => (
                            <Cell key={i} fill={e.fill} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                        <Legend />
                      </PieChart>
                    ) : (
                      <p className="dashboard-chart-empty">No data</p>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="dashboard-chart-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="dashboard-chart-card-inner" style={{ flex: 1 }}>
                <h3 className="dashboard-chart-title">Social support trend</h3>
                <p className="dashboard-chart-subheading" style={{ fontSize: 11, color: "#6b7280", margin: "0 0 4px" }}>
                  Click point to filter by period
                </p>
                <div className="dashboard-chart-wrap">
                  <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
                    <LineChart data={socialTrend} margin={{ top: 12, right: 12, left: 8, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Line
                        type="monotone"
                        dataKey="regularSocialSupportFamilies"
                        name="Regular social support"
                        stroke="#0B3D2E"
                        strokeWidth={2}
                        dot={(props: any) => {
                          const { cx, cy, payload, index } = props;
                          const selected =
                            filters.year === String(payload?.year) &&
                            (filters.quarterNo || "") === String(payload?.quarterNo ?? "") &&
                            (filters.monthNo || "") === String(payload?.monthNo ?? "");
                          return (
                            <circle
                              key={`social-dot-${index}`}
                              cx={cx}
                              cy={cy}
                              r={selected ? 5 : 3}
                              fill={selected ? HIGHLIGHT_FILL : "#0B3D2E"}
                              style={{ cursor: "pointer" }}
                              onClick={() =>
                                payload &&
                                applyChartFilter({
                                  year: String(payload.year),
                                  quarterNo: payload.quarterNo != null ? String(payload.quarterNo) : "",
                                  monthNo: payload.monthNo != null ? String(payload.monthNo) : "",
                                })
                              }
                            />
                          );
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          <section className="dashboard-filter-card" style={{ marginTop: 8 }}>
            <h3 className="dashboard-filter-title">Management grid</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid #e5e7eb" }}>
                    <th style={{ padding: "8px", textAlign: "left" }}>Year</th>
                    <th style={{ padding: "8px", textAlign: "left" }}>Q/M</th>
                    <th style={{ padding: "8px", textAlign: "left" }}>Regional Council</th>
                    <th style={{ padding: "8px", textAlign: "left" }}>Local Council</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>
                      <button
                        type="button"
                        className="dashboard-filter-btn dashboard-filter-btn-secondary"
                        style={{ padding: "2px 6px", fontSize: 11 }}
                        onClick={() => {
                          setTableSortBy("actualIntakes");
                          setTableSortOrder((o) => (o === "asc" ? "desc" : "asc"));
                        }}
                      >
                        Actual {tableSortBy === "actualIntakes" ? (tableSortOrder === "asc" ? "↑" : "↓") : ""}
                      </button>
                    </th>
                    <th style={{ padding: "8px", textAlign: "right" }}>Target</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>G / Y / R</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>Self Sufficient</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>Stalled</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>Dropout</th>
                    <th style={{ padding: "8px", textAlign: "left" }}>Stalled reasons</th>
                    <th style={{ padding: "8px", textAlign: "left" }}>Dropout reasons</th>
                    <th style={{ padding: "8px", textAlign: "right" }}>Social support</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row: any, i: number) => (
                    <tr key={i} style={{ borderBottom: "1px solid #f3f4f6" }}>
                      <td style={{ padding: "6px 8px" }}>{row.year}</td>
                      <td style={{ padding: "6px 8px" }}>
                        Q{row.quarterNo} / M{row.monthNo}
                      </td>
                      <td style={{ padding: "6px 8px" }}>{row.regionalCouncil}</td>
                      <td style={{ padding: "6px 8px" }}>{row.localCouncil}</td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.actualIntakes}</td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.targetIntakes}</td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>
                        {row.greenFamilies} / {row.yellowFamilies} / {row.redFamilies}
                      </td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.selfSufficientFamilies ?? "—"}</td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.stalledFamilies}</td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.dropoutFamilies}</td>
                      <td style={{ padding: "6px 8px", textAlign: "left", maxWidth: 200 }} title={row.stalledReasonsSummary}>
                        {row.stalledReasonsSummary || "—"}
                      </td>
                      <td style={{ padding: "6px 8px", textAlign: "left", maxWidth: 200 }} title={row.dropoutReasonsSummary}>
                        {row.dropoutReasonsSummary || "—"}
                      </td>
                      <td style={{ padding: "6px 8px", textAlign: "right" }}>{row.regularSocialSupportFamilies}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="dashboard-filter-actions" style={{ marginTop: 8 }}>
              <span style={{ fontSize: 12, color: "#6b7280" }}>
                Page {tablePage} of {totalPages} ({totalCount} rows)
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="dashboard-filter-btn dashboard-filter-btn-secondary"
                  disabled={tablePage <= 1}
                  onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="dashboard-filter-btn dashboard-filter-btn-secondary"
                  disabled={tablePage >= totalPages}
                  onClick={() => setTablePage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
