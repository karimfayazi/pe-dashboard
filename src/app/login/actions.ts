"use server";

import { redirect } from "next/navigation";
import { validateUser } from "@/lib/auth";
import { signToken, getSessionCookieName } from "@/lib/jwt-node";
import { cookies } from "next/headers";

export type LoginState = { ok: boolean; message?: string };

export async function loginAction(
  prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const regionId = (formData.get("regionId") as string)?.trim() ?? "";
  const password = (formData.get("password") as string) ?? "";

  if (!regionId) {
    return { ok: false, message: "Region ID is required." };
  }
  if (!password) {
    return { ok: false, message: "Password is required." };
  }

  let user;
  try {
    user = await validateUser(regionId, password);
  } catch (err) {
    console.error("Login DB error:", err);
    return { ok: false, message: "Invalid Region ID or Password" };
  }

  if (!user) {
    return { ok: false, message: "Invalid Region ID or Password" };
  }

  const token = signToken(user);
  const cookieStore = await cookies();
  cookieStore.set(getSessionCookieName(), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24, // 1 day
    path: "/",
  });

  redirect("/dashboard");
}
