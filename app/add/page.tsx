import Link from "next/link";
import ItemForm from "@/components/ItemForm";
import { requirePageAuth } from "@/lib/guard";
import type { ItemKind } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const kind: ItemKind = type === "games" ? "games" : "hardware";
  await requirePageAuth(`/add?type=${kind}`);

  const tab = (k: ItemKind, label: string) => (
    <Link
      href={`/add?type=${k}`}
      replace
      className={`rounded-xl px-6 py-3 font-black transition-all ${
        kind === k ? "bg-white text-indigo-600 shadow-md" : "text-slate-500"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <div className="bg-slate-50 px-4 pt-4 md:px-10">
        <div className="mx-auto flex w-fit gap-1 rounded-2xl bg-slate-200 p-1.5">
          {tab("hardware", "🕹️ MATÉRIEL")}
          {tab("games", "💿 JEU VIDÉO")}
        </div>
      </div>
      <ItemForm key={kind} kind={kind} />
    </>
  );
}
