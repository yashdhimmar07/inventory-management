import { SignJWT } from "jose";
import { env } from "../../config/env.ts";

const jwtkey = new TextEncoder().encode(env.JWT_SECRET);

export function createAccessToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(jwtkey);
}