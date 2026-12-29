---
name: marketplace-sync
description: "Use when implementing or modifying the Mercado Libre / TikTok Shop (or Amazon) integration: channel listings, OAuth connections, sync queue, webhooks, reconciliation cron, per-channel pricing and margin rules, or the Excel/CSV template fallback."
---

# Skill: sincronización con marketplaces

Fuente de verdad: `docs/marketplace-integration.md`. Léelo antes de escribir código y mantenlo actualizado si cambia el diseño.

## Reglas obligatorias
1. `products` en Supabase es la única fuente de verdad. No crear BD paralela ni duplicar catálogo.
2. Flujo local → externo: trigger SQL en `products` → `sync_queue` → worker → API del canal. Nunca llamar APIs externas dentro de un trigger ni del checkout (`POST /api/sales`).
3. Flujo externo → local: webhook verificado → descuento idempotente por (`channel`, `external_order_id`) → el cambio se marca con `source` para no rebotar al canal de origen.
4. Cron de reconciliación cada 15–30 min: compara stock, reintenta cola, renueva tokens.
5. Stock y precio sincronizan de inmediato; título/descripción/imágenes solo manual o cron diario.
6. Tres precios por producto: `precio` (POS), `precio_ml`, `precio_tik_tok`. Modo `auto` (fórmula con `channel_pricing_rules`) o `manual`. Respetar el piso de margen. Requiere `costo`.
7. Tokens y secretos solo en servidor; nunca en componentes cliente ni en el repositorio.
8. Imágenes: URLs de Cloudinary con transformación fija; no hacer llamadas extra a la Admin API (límite de 500 operaciones/día).
9. Plan B (plantilla + cron) solo si la API no está disponible; nunca scraping/RPA.

## Estructura sugerida
- Migración en `supabase/migrations/` (tablas `channel_listings`, `channel_connections`, `sync_queue`, `channel_pricing_rules`, `stock_movements`; columnas de canal en `sales`).
- Servicios en `src/app/services/marketplaces/` (un módulo por canal con la misma interfaz) y helpers en `src/app/lib/` (el alias `@/*` apunta a `src/app/*`).
- Rutas: `src/app/api/integrations/[channel]/webhook`, `.../oauth`, `src/app/api/cron/sync`, cada una autenticada (firma del canal o `CRON_SECRET`).
- Esquema real de `products` en español (`Codigo`, `personaje`, `precio`, `costo`, `stock`); `supabase/schema.sql` está desactualizado. El stock se escribe desde varias rutas y desde el navegador (página de inventario), así que el trigger va en la BD.
- Tokens cifrados con `encryptValue`/`decryptValue` de `src/app/lib/security.ts` y `SECRET_ENCRYPTION_KEY` real.
- Si se crea un módulo UI, seguir la estructura `index.ts(x)` + `[Modulo].logic.ts` + `[Modulo].module.scss` en `src/app/components/`, `src/app/pos/<modulo>/` (POS) o `src/app/(web)/` (sitio público).
- Antes de escribir código Next.js, leer la guía relevante en `node_modules/next/dist/docs/`.

## Validación
Probar idempotencia de webhooks, reintentos de la cola, que un fallo del canal no afecte una venta del POS y que el stock local y el del canal converjan tras la reconciliación.
