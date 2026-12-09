import { redirect } from "next/navigation";
import { isAuthenticated } from "./auth";

/** À appeler dans une page serveur : renvoie vers /login si on n'est pas connecté. */
export async function requirePageAuth(next: string) {
  if (!(await isAuthenticated())) redirect(`/login?next=${encodeURIComponent(next)}`);
}
