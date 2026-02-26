import { jwtVerify } from "jose";

const COOKIE_NAME = "pe_token";

export interface TokenPayload {
  id: number;
  regionId: string;
  regionName: string | null;
  exp?: number;
  iat?: number;
}

export function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set in environment.");
  }
  return secret;
}

/** Verify token on Edge (middleware). Uses jose for Edge compatibility. */
export async function verifyTokenEdge(token: string): Promise<TokenPayload | null> {
  try {
    const secret = new TextEncoder().encode(getSecret());
    const { payload } = await jwtVerify(token, secret);
    return {
      id: payload.id as number,
      regionId: payload.regionId as string,
      regionName: (payload.regionName as string) ?? null,
    };
  } catch {
    return null;
  }
}

export function getSessionCookieName(): string {
  return COOKIE_NAME;
}
