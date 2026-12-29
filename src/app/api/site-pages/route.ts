import { NextResponse } from "next/server";
import { denyUnauthorizedApi } from "@/lib/auth-server";
import { validatePageInput } from "@/services/site-blocks";
import { createSitePage, listSitePages } from "@/services/site-pages";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const denied = await denyUnauthorizedApi(true);
  if (denied) return denied;
  const result = await listSitePages();
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ pages: result.data }, { headers: NO_STORE });
}

export async function POST(request: Request) {
  const denied = await denyUnauthorizedApi(true);
  if (denied) return denied;
  const validation = validatePageInput(await request.json().catch(() => null));
  if (!validation.ok) {
    return NextResponse.json({ message: validation.message }, { status: 400 });
  }

  const result = await createSitePage(validation.value);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ page: result.data }, { status: 201 });
}
