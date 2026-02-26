"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionCookieName } from "@/lib/jwt-node";

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(getSessionCookieName());
  redirect("/login");
}
