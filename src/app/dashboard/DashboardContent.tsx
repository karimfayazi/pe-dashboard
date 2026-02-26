"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import FamilyStatusChart from "./FamilyStatusChart";
import IntakeYearChart from "./IntakeYearChart";
import RegionalCouncilChart from "./RegionalCouncilChart";
import LocalCouncilChart from "./LocalCouncilChart";
import FdpApprovedByYearChart from "./FdpApprovedByYearChart";

export interface DashboardData {
  programs: string[];
  regionalOptions: string[];
  localOptions: string[];
  statusCounts: Array<{ Status: string; Families: number }>;
  totalFamilies: number;
  distinctLocalCouncils: number;
  intakeYearCounts: Array<{ Year: number; Families: number }>;
  regionalCouncilCounts: Array<{ RegionalCouncil: string; Families: number }>;
  localCouncilCounts: Array<{ LocalCouncil: string; Families: number }>;
  fdpApprovedByYear: Array<{ year: number; familyCount: number }>;
}

const emptyFilters = {
  program: "",
  regional: "",
  local: "",
  from: "",
  to: "",
};

export type ActiveChartFilters = {
  year: number | null;
  region: string | null;
  local: string | null;
};

const emptyActiveFilters: ActiveChartFilters = {
  year: null,
  region: null,
  local: null,
};

function buildQuery(f: typeof emptyFilters): string {
  const p = new URLSearchParams();
  if (f.program) p.set("program", f.program);
  if (f.regional) p.set("regional", f.regional);
  if (f.local) p.set("local", f.local);
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  return p.toString();
}

function mergeFilters(
  formFilters: typeof emptyFilters,
  active: ActiveChartFilters
): typeof emptyFilters {
  return {
    program: formFilters.program,
    regional: active.region ?? formFilters.regional,
    local: active.local ?? formFilters.local,
    from:
      active.year != null
        ? `${active.year}-01-01`
        : formFilters.from,
    to:
      active.year != null
        ? `${active.year}-12-31`
        : formFilters.to,
  };
}

export default function DashboardContent({
  initialData,
}: {
  initialData: DashboardData;
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [activeFilters, setActiveFilters] =
    useState<ActiveChartFilters>(emptyActiveFilters);
  const [data, setData] = useState<DashboardData>(initialData);
  const [loading, setLoading] = useState(false);
  const activeFiltersInitialized = useRef(false);

  const fetchData = useCallback(async (query: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/data${query ? `?${query}` : ""}`);
      if (!res.ok) return;
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeFiltersInitialized.current) {
      activeFiltersInitialized.current = true;
      return;
    }
    const merged = mergeFilters(filters, activeFilters);
    fetchData(buildQuery(merged));
  }, [activeFilters, fetchData]);

  const handleChartFilter = useCallback(
    (key: keyof ActiveChartFilters, value: number | string | null) => {
      setActiveFilters((prev) => {
        const current = prev[key];
        const next =
          value !== null && current === value ? null : (value as never);
        return { ...prev, [key]: next };
      });
    },
    []
  );

  const clearChartFilters = useCallback(() => {
    setActiveFilters({ ...emptyActiveFilters });
  }, []);

  const handleApply = (e: React.MouseEvent) => {
    e.preventDefault();
    fetchData(buildQuery(mergeFilters(filters, activeFilters)));
  };

  const handleReset = (e: React.MouseEvent) => {
    e.preventDefault();
    setFilters({ ...emptyFilters });
    setActiveFilters({ ...emptyActiveFilters });
    fetchData("");
  };

  return (
    <>
      <section className="dashboard-filter-card">
        <h3 className="dashboard-filter-title">Filters</h3>
        <form
          className="dashboard-filter-form"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="dashboard-filter-grid">
            <div className="dashboard-filter-field">
              <label htmlFor="dash-program" className="dashboard-filter-label">
                PROGRAM
              </label>
              <select
                id="dash-program"
                className="dashboard-filter-select"
                value={filters.program}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, program: e.target.value }))
                }
              >
                <option value="">All</option>
                {data.programs.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label htmlFor="dash-regional" className="dashboard-filter-label">
                REGIONAL_COUNCIL
              </label>
              <select
                id="dash-regional"
                className="dashboard-filter-select"
                value={filters.regional}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, regional: e.target.value }))
                }
              >
                <option value="">All</option>
                {data.regionalOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field">
              <label htmlFor="dash-local" className="dashboard-filter-label">
                LOCAL_COUNCIL
              </label>
              <select
                id="dash-local"
                className="dashboard-filter-select"
                value={filters.local}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, local: e.target.value }))
                }
              >
                <option value="">All</option>
                {data.localOptions.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="dashboard-filter-field dashboard-filter-field-daterange">
              <span className="dashboard-filter-label">FAMILY INTAKE YEAR</span>
              <div className="dashboard-filter-daterange">
                <input
                  id="dash-from"
                  type="date"
                  className="dashboard-filter-input"
                  aria-label="From date"
                  value={filters.from}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, from: e.target.value }))
                  }
                />
                <input
                  id="dash-to"
                  type="date"
                  className="dashboard-filter-input"
                  aria-label="To date"
                  value={filters.to}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, to: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <div className="dashboard-filter-actions">
            <button
              type="button"
              className="dashboard-filter-btn dashboard-filter-btn-primary"
              onClick={handleApply}
              disabled={loading}
            >
              {loading ? "Applying…" : "Apply"}
            </button>
            <button
              type="button"
              className="dashboard-filter-btn dashboard-filter-btn-secondary"
              onClick={handleReset}
              disabled={loading}
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="dashboard-kpi-row">
        <div className="dashboard-kpi-card">
          <span className="dashboard-kpi-title">Total Families</span>
          <span className="dashboard-kpi-value">
            {data.totalFamilies.toLocaleString()}
          </span>
        </div>
        <div className="dashboard-kpi-card">
          <span className="dashboard-kpi-title">Local Councils</span>
          <span className="dashboard-kpi-value">
            {data.distinctLocalCouncils.toLocaleString()}
          </span>
        </div>
      </section>

      {(activeFilters.year != null ||
        activeFilters.region != null ||
        activeFilters.local != null) && (
        <div className="dashboard-filter-actions" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className="dashboard-filter-btn dashboard-filter-btn-secondary"
            onClick={clearChartFilters}
            disabled={loading}
          >
            Clear chart filters
          </button>
        </div>
      )}

      <section className="dashboard-charts-row">
        <div className="dashboard-chart-card">
          {data.statusCounts.length > 0 ? (
            <FamilyStatusChart
              data={data.statusCounts}
              title="Families by Progress Status"
              subheading="Filtered results"
            />
          ) : (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                Families by Progress Status
              </h3>
              <p className="dashboard-chart-empty">
                No data for the selected filters.
              </p>
            </div>
          )}
        </div>
        <div className="dashboard-chart-card">
          {data.intakeYearCounts.length > 0 ? (
            <IntakeYearChart
              data={data.intakeYearCounts}
              title="Families by Family Intake Year"
              subheading="Filtered results"
              selectedYear={activeFilters.year}
              onFilterChange={(year) => handleChartFilter("year", year)}
            />
          ) : (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                Families by Family Intake Year
              </h3>
              <p className="dashboard-chart-empty">
                No data for the selected filters.
              </p>
            </div>
          )}
        </div>
        <div className="dashboard-chart-card">
          {data.regionalCouncilCounts.length > 0 ? (
            <RegionalCouncilChart
              data={data.regionalCouncilCounts}
              title="Families by Regional Council"
              subheading="Filtered results"
              selectedRegion={activeFilters.region}
              onFilterChange={(region) => handleChartFilter("region", region)}
            />
          ) : (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                Families by Regional Council
              </h3>
              <p className="dashboard-chart-empty">
                No data for the selected filters.
              </p>
            </div>
          )}
        </div>
        <div className="dashboard-chart-card">
          {data.localCouncilCounts.length > 0 ? (
            <LocalCouncilChart
              data={data.localCouncilCounts}
              title="Families by Local Council"
              subheading={
                filters.regional || activeFilters.region
                  ? "Showing local councils in selected region"
                  : "Filtered results"
              }
              selectedLocal={activeFilters.local}
              onFilterChange={(local) => handleChartFilter("local", local)}
            />
          ) : (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                Families by Local Council
              </h3>
              <p className="dashboard-chart-empty">
                {filters.regional
                  ? "No local councils in selected region."
                  : "No data for the selected filters."}
              </p>
            </div>
          )}
        </div>
        <div className="dashboard-chart-card">
          {loading ? (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                FDP Approved Families by Year
              </h3>
              <p className="dashboard-chart-subheading">
                Based on FDP_APPROVED_DATE
              </p>
              <p className="dashboard-chart-empty" style={{ marginTop: 8 }}>
                Loading…
              </p>
            </div>
          ) : (data.fdpApprovedByYear ?? []).length > 0 ? (
            <FdpApprovedByYearChart
              data={data.fdpApprovedByYear ?? []}
              title="FDP Approved Families by Year"
              subheading="Based on FDP_APPROVED_DATE"
              selectedYear={activeFilters.year}
              onFilterChange={(year) => handleChartFilter("year", year)}
            />
          ) : (
            <div className="dashboard-chart-card-inner">
              <h3 className="dashboard-chart-title">
                FDP Approved Families by Year
              </h3>
              <p className="dashboard-chart-subheading">
                Based on FDP_APPROVED_DATE
              </p>
              <p className="dashboard-chart-empty">
                No FDP approvals found.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
