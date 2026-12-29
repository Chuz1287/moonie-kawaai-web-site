"use server";

import { revalidatePath } from "next/cache";
import { appRole } from "@/lib/auth-config";
import { requireStaff } from "@/lib/auth-server";
import { staffUserAdmin } from "@/services/staff-users";

export async function createStaffUser(_previous: { error: boolean; message: string }, form: FormData) {
  await requireStaff(true);
  const email = form.get("email");
  const password = form.get("password");
  const role = appRole(form.get("role"));
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" ||
      password.length < 12 || new TextEncoder().encode(password).length > 72 || !role) {
    return { error: true, message: "Indica un correo, un rol y una contraseña de al menos 12 caracteres y máximo 72 bytes." };
  }
  const { error } = await staffUserAdmin().createUser({
    email: email.trim(),
    password,
    email_confirm: true,
    app_metadata: { app_role: role },
  });
  if (error) {
    console.error("No se pudo crear el usuario del POS:", error.code);
    return {
      error: true,
      message: error.code === "email_exists" ? "Ya existe una cuenta con ese correo." : "No se pudo crear el usuario. Revisa los datos e intenta de nuevo.",
    };
  }
  revalidatePath("/pos/users");
  return { error: false, message: "Usuario creado." };
}
