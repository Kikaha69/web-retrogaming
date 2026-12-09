import { redirect } from "next/navigation";

// Ancienne liste des jeux : remplacée par l'onglet "Jeux vidéo" de l'accueil.
export default function GamesRedirect() {
  redirect("/?tab=games");
}
