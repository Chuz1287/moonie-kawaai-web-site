"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import styles from "../admin/admin.module.scss";

export default function LoginForm({ area }: { area: "admin" | "pos" }) {
  const [message, action, pending] = useActionState(signIn, "");
  return (
    <form action={action} className={styles.group}>
      <input type="hidden" name="area" value={area} />
      <label className={styles.field}>
        Correo electrónico
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {message && <p className={styles.alert} role="alert">{message}</p>}
      <button className={styles.primaryButton} disabled={pending}>{pending ? "Ingresando…" : "Iniciar sesión"}</button>
    </form>
  );
}
