import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <p className="text-6xl">🕵️</p>
      <h1 className="text-xl font-black text-slate-800">Fiche introuvable</h1>
      <Link href="/" className="rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white">Retour à la collection</Link>
    </main>
  );
}
