import { NextResponse } from "next/server";
import { ValidationError } from "./items";

export function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Réponse d'erreur uniforme : le détail technique reste dans les logs serveur. */
export function handleError(error: unknown, context: string) {
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(`[api] ${context}:`, error);
  return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
}

export const notFound = () => NextResponse.json({ error: "Introuvable" }, { status: 404 });
export const badId = () => NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });

import { isAuthConfigured, isAuthenticated } from "./auth";

/** À appeler en tête de chaque route qui écrit. Renvoie une réponse d'erreur, ou null si tout est OK. */
export async function requireAuth(): Promise<NextResponse | null> {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Écriture désactivée : la variable APP_PASSWORD n'est pas définie sur le serveur." },
      { status: 503 }
    );
  }
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }
  return null;
}
