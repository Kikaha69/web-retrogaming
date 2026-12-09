"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // N'accepte qu'un chemin interne (évite les redirections vers un autre site)
  const raw = params.get("next") ?? "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      router.push(next);
      router.refresh();
      return;
    }
    const json = await res.json().catch(() => ({}));
    setError(json.error ?? "Erreur de connexion");
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5 rounded-3xl bg-white p-8 shadow-lg">
        <div className="text-center">
          <div className="text-4xl">🔒</div>
          <h1 className="mt-2 text-xl font-black text-slate-900">Accès propriétaire</h1>
          <p className="text-sm text-slate-500">Nécessaire pour ajouter ou modifier des fiches.</p>
        </div>
        <input
          type="password" autoFocus required autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          className="w-full rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {error && <p role="alert" className="text-center text-sm font-bold text-red-600">{error}</p>}
        <button type="submit" disabled={busy}
          className="w-full rounded-2xl bg-indigo-600 py-3 font-black uppercase tracking-widest text-white disabled:opacity-50">
          {busy ? "…" : "Se connecter"}
        </button>
        <Link href="/" className="block text-center text-sm font-bold text-slate-400 hover:text-indigo-600">← Retour à la collection</Link>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
