"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AuthButton() {
  const router = useRouter();
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAuthed(Boolean(d.authenticated)))
      .catch(() => setAuthed(false));
  }, []);

  if (authed === null) return null;

  if (!authed) {
    return <Link href="/login" className="whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600">🔒 Connexion</Link>;
  }
  return (
    <>
      <Link href="/backup" className="whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-600">💾 Sauvegarde</Link>
      <button
        onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); setAuthed(false); router.refresh(); }}
        className="whitespace-nowrap text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-red-500">
        Déconnexion
      </button>
    </>
  );
}
