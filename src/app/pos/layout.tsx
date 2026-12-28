import type { Metadata } from "next";
import packageJson from "../../../package.json";
import Navigation from "@/components/Navigation";
import SideMenu from "@/components/SideMenu";
import ScrollToTop from "@/components/ScrollToTop";
import AppVersion from "@/components/AppVersion";

export const metadata: Metadata = {
  title: "Monie Kawaai POS",
  description: "Punto de venta y panel de ventas de Monie Kawaai",
};

export default function PosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="flex flex-1 min-h-0">
        <SideMenu />
        <ScrollToTop>{children}</ScrollToTop>
      </div>
      <Navigation />
      <AppVersion version={packageJson.version} className="md:hidden" />
    </>
  );
}
