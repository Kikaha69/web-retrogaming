import { NextResponse } from "next/server";
import { createItem, deleteItem, getItem, listItems, updateItem } from "./items";
import { badId, handleError, notFound, parseId, requireAuth } from "./http";
import type { ItemKind } from "./types";

type Ctx = { params: Promise<{ id: string }> };

export function collectionHandlers(kind: ItemKind) {
  return {
    GET: async () => {
      try {
        return NextResponse.json(await listItems(kind));
      } catch (e) {
        return handleError(e, `${kind} GET`);
      }
    },
    POST: async (req: Request) => {
      const denied = await requireAuth();
      if (denied) return denied;
      try {
        const id = await createItem(kind, await req.json());
        return NextResponse.json(await getItem(kind, id), { status: 201 });
      } catch (e) {
        return handleError(e, `${kind} POST`);
      }
    },
  };
}

export function itemHandlers(kind: ItemKind) {
  return {
    GET: async (_req: Request, { params }: Ctx) => {
      try {
        const id = parseId((await params).id);
        if (!id) return badId();
        const item = await getItem(kind, id);
        return item ? NextResponse.json(item) : notFound();
      } catch (e) {
        return handleError(e, `${kind} GET id`);
      }
    },
    PUT: async (req: Request, { params }: Ctx) => {
      const denied = await requireAuth();
      if (denied) return denied;
      try {
        const id = parseId((await params).id);
        if (!id) return badId();
        const ok = await updateItem(kind, id, await req.json());
        return ok ? NextResponse.json({ success: true }) : notFound();
      } catch (e) {
        return handleError(e, `${kind} PUT`);
      }
    },
    DELETE: async (_req: Request, { params }: Ctx) => {
      const denied = await requireAuth();
      if (denied) return denied;
      try {
        const id = parseId((await params).id);
        if (!id) return badId();
        const ok = await deleteItem(kind, id);
        return ok ? NextResponse.json({ success: true }) : notFound();
      } catch (e) {
        return handleError(e, `${kind} DELETE`);
      }
    },
  };
}
