import type { Metadata } from "next";
import packageJson from "../../../package.json";
import Navigation from "@/components/Navigation";
import SideMenu from "@/components/SideMenu";
import ScrollToTop from "@/components/ScrollToTop";
import AppVersion from "@/components/AppVersion";
import Link from "next/link";
import { requireStaff } from "@/lib/auth-server";
import { signOut } from "@/login/actions";

export const metadata: Metadata = {
  title: "Monie Kawaai POS",
  description: "Punto de venta y panel de ventas de Monie Kawaai",
};

export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireStaff();
  return (
    <>
      <div className="flex items-center justify-end gap-4 px-4 py-2 text-sm">
        {role === "admin" && <Link href="/pos/users">Usuarios</Link>}
        <form action={signOut}><button type="submit">Cerrar sesión</button></form>
      </div>
      <div className="flex flex-1 min-h-0">
        <SideMenu />
        <ScrollToTop>{children}</ScrollToTop>
      </div>
      <Navigation />
      <AppVersion version={packageJson.version} className="md:hidden" />
    </>
  );
}
