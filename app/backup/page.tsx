import Link from "next/link";
import BackupPanel from "@/components/BackupPanel";
import { requirePageAuth } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function BackupPage() {
  await requirePageAuth("/backup");
  return (
    <main className="min-h-screen bg-slate-50 p-4 text-slate-900 md:p-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-bold text-indigo-600 hover:text-indigo-800">← Collection</Link>
          <h1 className="text-lg font-black uppercase tracking-tight">💾 Sauvegarde</h1>
        </div>
        <BackupPanel />
      </div>
    </main>
  );
}
