import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { appRole, authConfig, authCookieOptions } from "./auth-config";

export async function authClient(writable = false) {
  const config = authConfig();
  if (!config) return null;
  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (entries) => {
        if (writable) {
          for (const { name, value, options } of entries) store.set(name, value, options);
        }
      },
    },
  });
}

export async function requireStaff(adminOnly = false) {
  const supabase = await authClient();
  if (!supabase) throw new Error("Supabase Auth no está configurado.");
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && error.status && error.status >= 500) throw new Error("No se pudo verificar la sesión.");
  const role = appRole(user?.app_metadata.app_role);
  if (!user || !role) redirect(adminOnly ? "/login?area=admin" : "/login");
  if (adminOnly && role !== "admin") redirect("/pos");
  return { user, role };
}

export async function denyUnauthorizedApi(adminOnly = false) {
  const supabase = await authClient();
  const result = await supabase?.auth.getUser();
  if (!result || (result.error?.status && result.error.status >= 500)) {
    console.error("No se pudo verificar el acceso a la API:", result?.error?.code);
    return NextResponse.json({ message: "No se pudo verificar la sesión." }, { status: 503 });
  }
  const user = result.data.user;
  const role = appRole(user?.app_metadata.app_role);
  if (!user || !role || (adminOnly && role !== "admin")) {
    return NextResponse.json({ message: user ? "No tienes permisos." : "Inicia sesión." }, { status: user ? 403 : 401 });
  }
  return null;
}
