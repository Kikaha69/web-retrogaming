import ItemForm from "@/components/ItemForm";
import { requirePageAuth } from "@/lib/guard";

export const dynamic = "force-dynamic";

export default async function EditHardwarePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePageAuth(`/hardware/${id}/edit`);
  return <ItemForm kind="hardware" id={Number(id)} />;
}
