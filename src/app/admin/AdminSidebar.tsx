"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Blocks, ExternalLink } from "lucide-react";
import styles from "./admin.module.scss";

const items = [
  { href: "/admin", label: "Panel", icon: LayoutDashboard, exact: true },
  { href: "/admin/pages", label: "Páginas", icon: FileText },
  { href: "/admin/blocks", label: "Biblioteca de bloques", icon: Blocks },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <Link href="/admin" className={styles.brand}>
        Moonie Kawaai
        <small>Admin del sitio</small>
      </Link>
      <nav className={styles.sidebarNav}>
        {items.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={active ? styles.navActive : styles.navItem}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
      <Link href="/pos" className={styles.navItem}>
        <ExternalLink size={18} aria-hidden="true" />
        Ir al POS
      </Link>
    </aside>
  );
}
