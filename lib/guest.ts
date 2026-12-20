import { createHash } from "crypto";

/** Holds the secret that proves which anonymous chat belongs to this browser. */
export const GUEST_COOKIE = "portfolio_guest";

/** The address an anonymous chat is stored under. It is a hash, so seeing it does not give access to the chat. */
export const guestEmail = (token: string) =>
  `anonymous-${createHash("sha256").update(token).digest("hex").slice(0, 12)}@guest.com`;
