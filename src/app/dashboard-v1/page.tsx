import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";
import Link from "next/link";
import LogoutButton from "../dashboard/LogoutButton";
import DashboardV1Content from "./DashboardV1Content";

export default async function DashboardV1Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;

  if (!token) {
    redirect("/login");
  }

  const payload = await verifyToken(token);
  if (!payload) {
    redirect("/login");
  }

  return (
    <div className="dashboard-layout">
      <header className="dashboard-header">
        <h1 className="dashboard-header-title">Program Update</h1>
        <div className="dashboard-header-user">
          <Link href="/dashboard" className="dashboard-header-link">
            Dashboard
          </Link>
          <span className="dashboard-header-region">
            {payload.regionName || payload.regionId}
          </span>
          <span className="dashboard-header-id">({payload.regionId})</span>
        </div>
      </header>

      <main className="dashboard-main">
        <p className="dashboard-v1-subtitle">Update as of Dec-2025</p>
        <DashboardV1Content />
      </main>

      <footer className="login-footer dashboard-footer">
        Copyright (c) - Silver Jubilee Development Agency -{" "}
        {new Date().getFullYear()}
      </footer>
      <LogoutButton />
    </div>
  );
}
