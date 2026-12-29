import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { appRole, authConfig, authCookieOptions } from "@/lib/auth-config";

function under(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export async function proxy(request: NextRequest) {
  const { pathname, origin } = request.nextUrl;
  if (pathname === "/api/cart") return NextResponse.next();

  const api = under(pathname, "/api");
  const adminOnly = under(pathname, "/admin") || under(pathname, "/api/site-pages") || under(pathname, "/pos/users");
  const config = authConfig();
  if (!config) {
    console.error("Supabase Auth no está configurado.");
    return NextResponse.json({ message: "El acceso no está disponible." }, { status: 503 });
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(request.method) && request.headers.get("origin") !== origin) {
    return NextResponse.json({ message: "Origen de la solicitud no permitido." }, { status: 403 });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
      },
    },
  });
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && error.status && error.status >= 500) {
    console.error("Supabase Auth no pudo verificar la sesión:", error.code);
    return NextResponse.json({ message: "No se pudo verificar la sesión." }, { status: 503 });
  }
  const role = appRole(user?.app_metadata.app_role);
  if (!role || (adminOnly && role !== "admin")) {
    const login = new URL("/login", request.url);
    if (under(pathname, "/admin")) login.searchParams.set("area", "admin");
    const denied = api || !["GET", "HEAD"].includes(request.method)
      ? NextResponse.json({ message: user ? "No tienes permisos." : "Inicia sesión." }, { status: user ? 403 : 401 })
      : NextResponse.redirect(role === "operator" ? new URL("/pos", request.url) : login);
    for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
    response = denied;
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/pos/:path*", "/admin/:path*", "/api/:path*"],
};
