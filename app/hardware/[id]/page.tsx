import ItemDetail from "@/components/detail/ItemDetail";

export const dynamic = "force-dynamic";

export default async function HardwareDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItemDetail kind="hardware" id={id} />;
}
