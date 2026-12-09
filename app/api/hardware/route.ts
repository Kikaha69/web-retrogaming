import { collectionHandlers } from "@/lib/route-handlers";

export const dynamic = "force-dynamic";
export const { GET, POST } = collectionHandlers("hardware");
