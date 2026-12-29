import type { Metadata } from "next";
import styles from "./admin.module.scss";
import AdminSidebar from "./AdminSidebar";
import { requireStaff } from "@/lib/auth-server";
import { signOut } from "@/login/actions";

export const metadata: Metadata = {
  title: "Admin | Moonie Kawaai",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaff(true);
  return (
    <div className={styles.shell}>
      <AdminSidebar />
      <main className={styles.main}>
        <form action={signOut} className="mb-4 flex justify-end">
          <button type="submit" className={styles.secondaryButton}>Cerrar sesión</button>
        </form>
        {children}
      </main>
    </div>
  );
}
