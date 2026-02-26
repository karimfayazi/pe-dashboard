import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getSessionCookieName, verifyToken } from "@/lib/jwt-node";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (token) {
    const payload = await verifyToken(token);
    if (payload) redirect("/dashboard");
  }
  redirect("/login");
}
