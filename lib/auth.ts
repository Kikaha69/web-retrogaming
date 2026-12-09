import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "retro_session";
const SESSION_DAYS = 30;

/** Le mot de passe unique est défini dans la variable d'environnement APP_PASSWORD. */
function getPassword(): string | null {
  const pw = process.env.APP_PASSWORD;
  return pw && pw.length >= 1 ? pw : null;
}

export const isAuthConfigured = () => getPassword() !== null;

function sign(payload: string, password: string): string {
  return createHmac("sha256", `retro-session:${password}`).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHmac("sha256", "cmp").update(a).digest();
  const hb = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(input: unknown): boolean {
  const pw = getPassword();
  return pw !== null && typeof input === "string" && safeEqual(input, pw);
}

/** Jeton "expiration.signature" : changer APP_PASSWORD invalide toutes les sessions. */
export function createSessionToken(): { token: string; maxAge: number } {
  const pw = getPassword();
  if (!pw) throw new Error("APP_PASSWORD manquant");
  const maxAge = SESSION_DAYS * 24 * 3600;
  const expires = String(Math.floor(Date.now() / 1000) + maxAge);
  return { token: `${expires}.${sign(expires, pw)}`, maxAge };
}

function verifyToken(token: string | undefined): boolean {
  const pw = getPassword();
  if (!pw || !token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  if (!safeEqual(signature, sign(expires, pw))) return false;
  return Number(expires) > Date.now() / 1000;
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});
