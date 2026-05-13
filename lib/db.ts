import { createClient } from "@libsql/client";

// On récupère les variables du fichier .env.local
const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

// Petite sécurité pour t'avertir si les clés sont manquantes
if (!url || !authToken) {
  console.warn("⚠️ Attention : Les variables TURSO_DATABASE_URL ou TURSO_AUTH_TOKEN sont manquantes dans .env.local");
}

export const db = createClient({
  url: url || "",
  authToken: authToken || "",
});
