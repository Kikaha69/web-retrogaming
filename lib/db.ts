import { createClient, type Client } from "@libsql/client";

let client: Client | null = null;

/**
 * Client Turso créé à la demande : l'import du module ne plante pas
 * si les variables d'environnement manquent (ex. pendant le build).
 */
export function getDb(): Client {
  if (client) return client;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    throw new Error(
      "Variables TURSO_DATABASE_URL / TURSO_AUTH_TOKEN manquantes (voir .env.example)."
    );
  }

  client = createClient({ url, authToken });
  return client;
}
