import { Suspense } from "react";
import Link from "next/link";
import AuthButton from "@/components/AuthButton";
import InstallButton from "@/components/InstallButton";
import ItemList from "@/components/ItemList";
import type { ItemKind } from "@/lib/types";

export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const kind: ItemKind = tab === "games" ? "games" : "hardware";

  const tabLink = (k: ItemKind, label: string) => (
    <Link href={`/?tab=${k}`} replace
      className={`flex-1 rounded-xl px-5 py-3 text-center font-bold transition-all md:flex-none md:px-8 ${
        kind === k ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
      {label}
    </Link>
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-2">
          <header className="flex items-start justify-between gap-4">
            <h1 className="text-2xl font-black tracking-tighter text-slate-900 md:text-4xl">Ma collection retrogaming</h1>
            <Link href={`/add?type=${kind}`}
              className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-transform hover:bg-indigo-700 active:scale-95 md:px-6">
              + {kind === "hardware" ? "Matériel" : "Jeu"}
            </Link>
          </header>
          {/* Liens secondaires sur toute la largeur : ils passent à la ligne proprement sur petit écran */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <Link href="/stats" className="whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600">📊 Statistiques</Link>
            <AuthButton />
            <InstallButton />
          </div>
        </div>

        <nav className="flex gap-1 rounded-2xl bg-slate-200/60 p-1.5 md:w-fit">
          {tabLink("hardware", "🕹️ Matériel")}
          {tabLink("games", "💿 Jeux vidéo")}
        </nav>

        <Suspense fallback={<p className="py-20 text-center font-bold text-indigo-600 animate-pulse">Chargement…</p>}>
          <ItemList key={kind} kind={kind} />
        </Suspense>
      </div>
    </main>
  );
}
