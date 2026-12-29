import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import styles from "../admin/admin.module.scss";

export const metadata: Metadata = {
  title: "Iniciar sesión | Moonie Kawaai",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const area = (await searchParams).area === "admin" ? "admin" : "pos";
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <section className={styles.panel}>
        <h1>{area === "admin" ? "Acceso al administrador del sitio" : "Acceso al POS"}</h1>
        <LoginForm area={area} />
      </section>
    </main>
  );
}
