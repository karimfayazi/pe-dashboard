import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";
import {
  getPrograms,
  getRegionalCouncils,
  getLocalCouncils,
  getFamilyProfileTotalCount,
  getFamilyProfilePage,
  getStatusCounts,
  getDefaultPageSize,
} from "@/lib/familyProfileRepo";
import StatusChart from "./StatusChart";

const PAGE_SIZE = getDefaultPageSize();

export default async function FamilyProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) redirect("/login");
  const payload = await verifyToken(token);
  if (!payload) redirect("/login");

  const params = await searchParams;
  const program = typeof params.program === "string" ? params.program : undefined;
  const regional = typeof params.regional === "string" ? params.regional : undefined;
  const local = typeof params.local === "string" ? params.local : undefined;
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;
  const pageParam = typeof params.page === "string" ? params.page : undefined;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);

  const filters = {
    program: program || null,
    regionalCouncil: regional || null,
    localCouncil: local || null,
    dateFrom: from || null,
    dateTo: to || null,
    page,
    pageSize: PAGE_SIZE,
  };

  const [
    programs,
    regionalCouncils,
    localCouncils,
    totalCount,
    rows,
    statusCounts,
  ] = await Promise.all([
    getPrograms(),
    getRegionalCouncils(program),
    getLocalCouncils(program, regional),
    getFamilyProfileTotalCount(filters),
    getFamilyProfilePage(filters),
    getStatusCounts(filters),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const baseQuery = new URLSearchParams();
  if (program) baseQuery.set("program", program);
  if (regional) baseQuery.set("regional", regional);
  if (local) baseQuery.set("local", local);
  if (from) baseQuery.set("from", from);
  if (to) baseQuery.set("to", to);
  const queryStr = baseQuery.toString();
  const prevPage = page > 1 ? page - 1 : null;
  const nextPage = page < totalPages ? page + 1 : null;

  return (
    <div className="fp-layout">
      <header className="dashboard-header">
        <h1 className="dashboard-header-title">
          Poverty Elimination Program [PE] - Dashboard
        </h1>
        <div className="dashboard-header-user">
          <span className="dashboard-header-region">
            {payload.regionName || payload.regionId}
          </span>
          <span className="dashboard-header-id">({payload.regionId})</span>
        </div>
      </header>

      <main className="fp-main">
        <div className="fp-nav">
          <Link href="/dashboard" className="fp-nav-link">
            ← Dashboard
          </Link>
        </div>

        <h2 className="fp-title">Family Profile Dashboard</h2>

        {/* Filter panel */}
        <section className="fp-filter-card">
          <h3 className="fp-filter-title">Filters</h3>
          <form method="GET" action="/dashboard/family-profile" className="fp-filter-form">
            <div className="fp-filter-grid">
              <div className="fp-field">
                <label htmlFor="fp-program" className="fp-label">PROGRAM</label>
                <select
                  id="fp-program"
                  name="program"
                  className="fp-select"
                  defaultValue={program ?? ""}
                >
                  <option value="">All</option>
                  {programs.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fp-field">
                <label htmlFor="fp-regional" className="fp-label">REGIONAL_COUNCIL</label>
                <select
                  id="fp-regional"
                  name="regional"
                  className="fp-select"
                  defaultValue={regional ?? ""}
                >
                  <option value="">All</option>
                  {regionalCouncils.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fp-field">
                <label htmlFor="fp-local" className="fp-label">LOCAL_COUNCIL</label>
                <select
                  id="fp-local"
                  name="local"
                  className="fp-select"
                  defaultValue={local ?? ""}
                >
                  <option value="">All</option>
                  {localCouncils.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fp-field">
                <label htmlFor="fp-from" className="fp-label">FDP Approved From</label>
                <input
                  id="fp-from"
                  name="from"
                  type="date"
                  className="fp-input"
                  defaultValue={from ?? ""}
                />
              </div>
              <div className="fp-field">
                <label htmlFor="fp-to" className="fp-label">FDP Approved To</label>
                <input
                  id="fp-to"
                  name="to"
                  type="date"
                  className="fp-input"
                  defaultValue={to ?? ""}
                />
              </div>
            </div>
            <div className="fp-filter-actions">
              <button type="submit" className="fp-btn fp-btn-primary">
                Apply Filters
              </button>
              <Link href="/dashboard/family-profile" className="fp-btn fp-btn-secondary">
                Reset
              </Link>
            </div>
          </form>
        </section>

        {/* KPIs */}
        <section className="fp-kpis">
          <div className="fp-kpi-card">
            <span className="fp-kpi-title">Total Families</span>
            <span className="fp-kpi-value">{totalCount.toLocaleString()}</span>
          </div>
        </section>

        {/* Chart */}
        <section className="fp-chart-card">
          <h3 className="fp-card-title">Family Progress Status</h3>
          {statusCounts.length > 0 ? (
            <StatusChart data={statusCounts} />
          ) : (
            <p className="fp-empty">No data for the selected filters.</p>
          )}
        </section>

        {/* Table */}
        <section className="fp-table-card">
          <h3 className="fp-card-title">Family Profile Data</h3>
          <div className="fp-table-wrap">
            <table className="fp-table">
            <thead>
              <tr>
                <th>FAMILY_ID</th>
                <th>PROGRAM</th>
                <th>REGIONAL_COUNCIL</th>
                <th>LOCAL_COUNCIL</th>
                <th>HEAD_NAME</th>
                <th>FAMILY_PROGRESS_STATUS</th>
                <th>FDP_APPROVED_DATE</th>
                <th>TOTAL_MEMBERS</th>
                <th>PER_CAPITA_INCOME</th>
                <th>POVERTY_LEVEL_2025</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="fp-table-empty">
                    No records found.
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr key={row.FAMILY_ID ?? i}>
                    <td>{row.FAMILY_ID ?? "—"}</td>
                    <td>{row.PROGRAM ?? "—"}</td>
                    <td>{row.REGIONAL_COUNCIL ?? "—"}</td>
                    <td>{row.LOCAL_COUNCIL ?? "—"}</td>
                    <td>{row.HEAD_NAME ?? "—"}</td>
                    <td>{row.FAMILY_PROGRESS_STATUS ?? "—"}</td>
                    <td>
                      {row.FDP_APPROVED_DATE
                        ? new Date(row.FDP_APPROVED_DATE).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>{row.TOTAL_MEMBERS ?? "—"}</td>
                    <td>{row.PER_CAPITA_INCOME ?? "—"}</td>
                    <td>{row.POVERTY_LEVEL_2025 ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

          {/* Pagination */}
          {totalCount > 0 && (
            <div className="fp-pagination">
              <span className="fp-pagination-info">
                Page {page} of {totalPages} ({totalCount} total)
              </span>
              <div className="fp-pagination-btns">
                {prevPage !== null ? (
                  <Link
                    href={
                      queryStr
                        ? `/dashboard/family-profile?${queryStr}&page=${prevPage}`
                        : `/dashboard/family-profile?page=${prevPage}`
                    }
                    className="fp-btn fp-btn-sm"
                  >
                    ← Prev
                  </Link>
                ) : (
                  <span className="fp-btn fp-btn-sm fp-btn-disabled">← Prev</span>
                )}
                {nextPage !== null ? (
                  <Link
                    href={
                      queryStr
                        ? `/dashboard/family-profile?${queryStr}&page=${nextPage}`
                        : `/dashboard/family-profile?page=${nextPage}`
                    }
                    className="fp-btn fp-btn-sm"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="fp-btn fp-btn-sm fp-btn-disabled">Next →</span>
                )}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
