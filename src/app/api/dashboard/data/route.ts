import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";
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
  const program = searchParams.get("program") ?? null;
  const regional = searchParams.get("regional") ?? null;
  const local = searchParams.get("local") ?? null;
  const from = searchParams.get("from") ?? null;
  const to = searchParams.get("to") ?? null;
  const filters = {
    program: program || null,
    regional: regional || null,
    local: local || null,
    from: from || null,
    to: to || null,
  };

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
    getRegionalOptions(program),
    getLocalOptions(program, regional),
    getStatusCounts(filters),
    getTotalFamilies(filters),
    getDistinctLocalCouncilsCount(filters),
    getIntakeYearCounts(filters),
    getRegionalCouncilCounts(filters),
    getLocalCouncilCounts(filters),
    getFdpApprovedByYear(filters),
  ]);

  const fdpApprovedByYear = fdpApprovedByYearRaw.map((r) => ({
    year: r.Year,
    familyCount: r.FamilyCount,
  }));

  return NextResponse.json({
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
  });
}
