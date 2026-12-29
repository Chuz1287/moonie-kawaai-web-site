"use server";

import { redirect } from "next/navigation";
import { appRole } from "@/lib/auth-config";
import { authClient } from "@/lib/auth-server";

export async function signIn(_previous: string, form: FormData) {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return "Escribe tu correo y contraseña.";
  }
  const supabase = await authClient(true);
  if (!supabase) return "El acceso no está configurado.";
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.status && error.status >= 500) console.error("No se pudo iniciar sesión:", error.code);
    return error.status === 429 ? "Demasiados intentos. Espera un momento y vuelve a intentar." : "No se pudo iniciar sesión con esos datos.";
  }
  const role = appRole(data.user?.app_metadata.app_role);
  if (!role) {
    const result = await supabase.auth.signOut({ scope: "local" });
    if (result.error) console.error("No se pudo cerrar la sesión sin permisos:", result.error.code);
    return "No se pudo iniciar sesión con esos datos.";
  }
  redirect(role === "admin" && form.get("area") === "admin" ? "/admin" : "/pos");
}

export async function signOut() {
  const supabase = await authClient(true);
  if (!supabase) throw new Error("El acceso no está configurado.");
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.error("No se pudo cerrar la sesión:", error.code);
    throw new Error("No se pudo cerrar la sesión. Intenta de nuevo.");
  }
  redirect("/login");
}
