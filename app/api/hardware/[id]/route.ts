import { itemHandlers } from "@/lib/route-handlers";

export const dynamic = "force-dynamic";
export const { GET, PUT, DELETE } = itemHandlers("hardware");
