"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Calculator, ShoppingCart, TrendingUp, Package, Images, Menu, Moon, Sun, Download } from "lucide-react";
import styles from "./Navigation.module.scss";

const themeChangeEvent = "moonie-theme-change";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function subscribeToMount() {
  return () => {};
}

function subscribeToTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(themeChangeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(themeChangeEvent, callback);
  };
}

function subscribeToInstallStatus(callback: () => void) {
  const displayMode = window.matchMedia("(display-mode: standalone)");
  displayMode.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    displayMode.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function readInstallStatus() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && navigator.standalone === true)
  );
}

function readTheme(): "light" | "dark" {
  return localStorage.getItem("theme") === "light" ? "light" : "dark";
}

export default function Navigation() {
  const pathname = usePathname();
  const theme = useSyncExternalStore(subscribeToTheme, readTheme, () => "dark");
  const mounted = useSyncExternalStore(subscribeToMount, () => true, () => false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedFromEvent, setInstalledFromEvent] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const isRunningAsInstalledApp = useSyncExternalStore(
    subscribeToInstallStatus,
    readInstallStatus,
    () => false
  );
  const isInstalled = installedFromEvent || isRunningAsInstalledApp;

  useEffect(() => {
    const htmlElement = document.documentElement;
    htmlElement.classList.remove("light", "dark");
    htmlElement.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstalledFromEvent(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", newTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstallHelp((show) => !show);
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") {
        setInstalledFromEvent(true);
        setShowInstallHelp(false);
      } else {
        setShowInstallHelp(true);
      }
    } catch (error) {
      console.error("No se pudo abrir la instalación de la PWA", error);
      setInstallPrompt(null);
      setShowInstallHelp(true);
    }
  };

  const isIosDevice =
    typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);

  const isSecondaryActive = pathname.startsWith("/pos/calculator") || pathname.startsWith("/pos/media");

  useEffect(() => {
    if (!isMoreOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMoreOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMoreOpen]);

  if (!mounted) return null;

  return (
    <footer className={styles.bottomNav}>
      <Link
        href="/pos"
        className={`${styles.navItem} ${pathname === "/pos" ? styles.active : ""}`}
        aria-current={pathname === "/pos" ? "page" : undefined}
      >
        <ShoppingCart size={24} />
        <span className={styles.label}>POS</span>
      </Link>

      <Link
        href="/pos/events"
        className={`${styles.navItem} ${pathname.startsWith("/pos/events") ? styles.active : ""}`}
        aria-current={pathname.startsWith("/pos/events") ? "page" : undefined}
      >
        <CalendarDays size={24} />
        <span className={styles.label}>Eventos</span>
      </Link>

      <Link
        href="/pos/sales"
        className={`${styles.navItem} ${pathname.startsWith("/pos/sales") ? styles.active : ""}`}
        aria-current={pathname.startsWith("/pos/sales") ? "page" : undefined}
      >
        <TrendingUp size={24} />
        <span className={styles.label}>Ventas</span>
      </Link>

      <Link
        href="/pos/inventory"
        className={`${styles.navItem} ${pathname.startsWith("/pos/inventory") ? styles.active : ""}`}
        aria-current={pathname.startsWith("/pos/inventory") ? "page" : undefined}
      >
        <Package size={24} />
        <span className={styles.label}>Inventario</span>
      </Link>

      <div className={styles.moreWrapper} ref={moreRef}>
        <button
          type="button"
          onClick={() => setIsMoreOpen((open) => !open)}
          className={`${styles.navItem} ${isMoreOpen || isSecondaryActive ? styles.active : ""}`}
          aria-label="Más opciones"
          aria-haspopup="menu"
          aria-expanded={isMoreOpen}
        >
          <Menu size={24} />
          <span className={styles.label}>Más</span>
        </button>

        {isMoreOpen && (
          <div className={styles.moreMenu} role="menu" onClick={() => setIsMoreOpen(false)}>
            <Link
              href="/pos/calculator"
              role="menuitem"
              className={`${styles.moreItem} ${pathname.startsWith("/pos/calculator") ? styles.moreItemActive : ""}`}
              aria-current={pathname.startsWith("/pos/calculator") ? "page" : undefined}
            >
              <Calculator size={20} />
              Calculadora
            </Link>
            <Link
              href="/pos/media"
              role="menuitem"
              className={`${styles.moreItem} ${pathname.startsWith("/pos/media") ? styles.moreItemActive : ""}`}
              aria-current={pathname.startsWith("/pos/media") ? "page" : undefined}
            >
              <Images size={20} />
              Imágenes
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={toggleTheme}
              className={styles.moreItem}
              aria-label={`Cambiar a tema ${theme === "dark" ? "claro" : "oscuro"}`}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
              {theme === "dark" ? "Tema claro" : "Tema oscuro"}
            </button>
            {!isInstalled && (
              <button
                type="button"
                role="menuitem"
                onClick={(event) => {
                  event.stopPropagation();
                  void handleInstall();
                }}
                className={styles.moreItem}
              >
                <Download size={20} />
                Instalar aplicación
              </button>
            )}
            {showInstallHelp && !isInstalled && (
              <p className={styles.installHelp} role="status">
                {isIosDevice
                  ? "En Safari, toca Compartir y elige “Agregar a pantalla de inicio”."
                  : "Abre el menú del navegador (⋮) y elige “Instalar aplicación” o “Agregar a pantalla de inicio”."}
              </p>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
