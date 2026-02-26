import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";
import Link from "next/link";
import {
  getProgramOptions,
  getRegionalOptions,
  getLocalOptions,
  getStatusCounts,
  getTotalFamilies,
  getDistinctLocalCouncilsCount,
  getIntakeYearCounts,
  getRegionalCouncilCounts,
  getLocalCouncilCounts,
  getFdpApprovedByYear,
} from "@/lib/peFamilyRepo";
import LogoutButton from "./LogoutButton";
import DashboardContent from "./DashboardContent";

const emptyFilters = {
  program: null as string | null,
  regional: null as string | null,
  local: null as string | null,
  from: null as string | null,
  to: null as string | null,
};

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;

  if (!token) {
    redirect("/login");
  }

  const payload = await verifyToken(token);
  if (!payload) {
    redirect("/login");
  }

  const [
    programs,
    regionalOptions,
    localOptions,
    statusCounts,
    totalFamilies,
    distinctLocalCouncils,
    intakeYearCounts,
    regionalCouncilCounts,
    localCouncilCounts,
    fdpApprovedByYearRaw,
  ] = await Promise.all([
    getProgramOptions(),
    getRegionalOptions(null),
    getLocalOptions(null, null),
    getStatusCounts(emptyFilters),
    getTotalFamilies(emptyFilters),
    getDistinctLocalCouncilsCount(emptyFilters),
    getIntakeYearCounts(emptyFilters),
    getRegionalCouncilCounts(emptyFilters),
    getLocalCouncilCounts(emptyFilters),
    getFdpApprovedByYear(emptyFilters),
  ]);

  const fdpApprovedByYear = fdpApprovedByYearRaw.map((r) => ({
    year: r.Year,
    familyCount: r.FamilyCount,
  }));

  const initialData = {
    programs,
    regionalOptions,
    localOptions,
    statusCounts,
    totalFamilies,
    distinctLocalCouncils,
    intakeYearCounts,
    regionalCouncilCounts,
    localCouncilCounts,
    fdpApprovedByYear,
  };

  return (
    <div className="dashboard-layout">
      <header className="dashboard-header">
        <h1 className="dashboard-header-title">
          Poverty Elimination Program [PE] - Dashboard
        </h1>
        <div className="dashboard-header-user">
          <Link href="/dashboard-v1" className="dashboard-header-link">
            Dashboard v1
          </Link>
          <span className="dashboard-header-region">
            {payload.regionName || payload.regionId}
          </span>
          <span className="dashboard-header-id">({payload.regionId})</span>
        </div>
      </header>

      <main className="dashboard-main">
        <DashboardContent initialData={initialData} />
      </main>

      <footer className="login-footer dashboard-footer">
        Copyright (c) - Silver Jubilee Development Agency -{" "}
        {new Date().getFullYear()}
      </footer>
      <LogoutButton />
    </div>
  );
}
