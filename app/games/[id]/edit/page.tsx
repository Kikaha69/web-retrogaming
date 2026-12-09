import ItemForm from "@/components/ItemForm";
import { requirePageAuth } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function EditGamesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageAuth(`/games/${id}/edit`);
  return <ItemForm kind="games" id={Number(id)} />;
}
