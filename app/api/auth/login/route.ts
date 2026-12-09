import { NextResponse } from "next/server";
import { SESSION_COOKIE, checkPassword, createSessionToken, isAuthConfigured, sessionCookieOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: "APP_PASSWORD n'est pas défini sur le serveur." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  if (!checkPassword(body?.password)) {
    await new Promise((r) => setTimeout(r, 800)); // freine les essais en rafale
    return NextResponse.json({ error: "Mot de passe incorrect" }, { status: 401 });
  }
  const { token, maxAge } = createSessionToken();
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge));
  return res;
}
