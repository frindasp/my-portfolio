import { createHmac, timingSafeEqual } from "crypto";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

function sign(payload: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`portfolio_session:${payload}`).digest();
}

/** The cookie value: `<user id>.<expiry in ms>.<signature>`. */
export function createSessionToken(userId: string, now = Date.now()) {
  const payload = `${userId}.${now + SESSION_SECONDS * 1000}`;
  return `${payload}.${sign(payload).toString("base64url")}`;
}

/** The user id in the cookie, or undefined when it was not signed here or has expired. */
export function readSessionToken(token?: string, now = Date.now()) {
  const [userId, expires, signature, ...rest] = token?.split(".") ?? [];
  if (!userId || !expires || !signature || rest.length > 0) return undefined;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(`${userId}.${expires}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
  return Number(expires) > now ? userId : undefined;
}
