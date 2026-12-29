import { NextResponse } from "next/server";
import { denyUnauthorizedApi } from "@/lib/auth-server";
import { validatePageInput } from "@/services/site-blocks";
import { deleteSitePage, getSitePageById, updateSitePage } from "@/services/site-pages";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const denied = await denyUnauthorizedApi(true);
  if (denied) return denied;
  const { id } = await params;
  const result = await getSitePageById(id);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ page: result.data }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}

export async function PUT(request: Request, { params }: Context) {
  const denied = await denyUnauthorizedApi(true);
  if (denied) return denied;
  const { id } = await params;
  const validation = validatePageInput(await request.json().catch(() => null));
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: 400 });
  }

  const result = await updateSitePage(id, validation.value);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ page: result.data });
}

export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnauthorizedApi(true);
  if (denied) return denied;
  const { id } = await params;
  const result = await deleteSitePage(id);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
