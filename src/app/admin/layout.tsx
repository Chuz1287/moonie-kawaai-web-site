import type { Metadata } from "next";
import styles from "./admin.module.scss";
import AdminSidebar from "./AdminSidebar";

export const metadata: Metadata = {
  title: "Admin | Moonie Kawaai",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <AdminSidebar />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
