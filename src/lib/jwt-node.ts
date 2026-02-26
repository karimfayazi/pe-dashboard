import jwt from "jsonwebtoken";
import type { AuthUser } from "./auth";
import { getSecret } from "./jwt";
import type { TokenPayload } from "./jwt";

export type { TokenPayload } from "./jwt";
export { getSessionCookieName } from "./jwt";

/** Sign token (Node only). Use in server actions. */
export function signToken(user: AuthUser): string {
  return jwt.sign(
    { id: user.id, regionId: user.regionId, regionName: user.regionName },
    getSecret(),
    { expiresIn: "1d" }
  );
}

/** Verify token (Node only). Use in server components. */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, getSecret()) as TokenPayload;
    return decoded;
  } catch {
    return null;
  }
}
