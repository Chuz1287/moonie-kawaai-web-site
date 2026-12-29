import Link from "next/link";
import { appRole } from "@/lib/auth-config";
import { requireStaff } from "@/lib/auth-server";
import { staffUserAdmin } from "@/services/staff-users";
import UserForm from "./UserForm";
import styles from "../../admin/admin.module.scss";

export default async function StaffUsersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireStaff(true);
  const rawPage = Number((await searchParams).page);
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const { data, error } = await staffUserAdmin().listUsers({ page, perPage: 25 });
  if (error) console.error("No se pudieron consultar los usuarios:", error.code);
  return (
    <main className={`${styles.panel} mx-auto w-full max-w-3xl p-4`}>
      <h1>Usuarios</h1>
      <UserForm />
      {error ? <p className={styles.alert} role="alert">No se pudieron consultar los usuarios.</p> : (
        <ul className={styles.list}>
          {data.users.map((user) => {
            const role = appRole(user.app_metadata.app_role);
            return (
              <li key={user.id} className={styles.listItem}>
                <span>{user.email ?? "Sin correo"}</span>
                <span>{role === "admin" ? "Administrador" : role === "operator" ? "Operador" : "Sin acceso al POS"}</span>
              </li>
            );
          })}
        </ul>
      )}
      {!error && <nav aria-label="Paginación de usuarios" className={styles.row}>
        {page > 1 && <Link href={`/pos/users?page=${page - 1}`}>Anterior</Link>}
        {data.nextPage && <Link href={`/pos/users?page=${data.nextPage}`}>Siguiente</Link>}
      </nav>}
    </main>
  );
}
