"use client";

import { useActionState } from "react";
import { createStaffUser } from "./actions";
import styles from "../../admin/admin.module.scss";

export default function UserForm() {
  const [state, action, pending] = useActionState(createStaffUser, { error: false, message: "" });
  return (
    <form action={action} className={styles.group}>
      <h2>Nuevo usuario</h2>
      <label className={styles.field}>
        Correo electrónico
        <input name="email" type="email" autoComplete="off" required />
      </label>
      <label className={styles.field}>
        Contraseña inicial
        <input name="password" type="password" minLength={12} autoComplete="new-password" required />
      </label>
      <label className={styles.field}>
        Rol
        <select name="role" defaultValue="operator">
          <option value="operator">Operador</option>
          <option value="admin">Administrador</option>
        </select>
      </label>
      {state.message && <p className={state.error ? styles.alert : styles.success} role={state.error ? "alert" : "status"}>{state.message}</p>}
      <button className={styles.primaryButton} disabled={pending}>{pending ? "Creando…" : "Crear usuario"}</button>
    </form>
  );
}
