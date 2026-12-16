# Integración con marketplaces (Mercado Libre y TikTok Shop)

Estado: **diseño aprobado, aún sin implementar**. Este documento es la fuente de verdad para construir la conexión del inventario vivo con tiendas externas.

## 1. Principios

- El inventario de Supabase (`products`) es la **única fuente de verdad**. No se duplica el catálogo ni se crea una BD paralela.
- Las APIs oficiales son la vía principal. La plantilla Excel/CSV con cron es solo plan B (por ejemplo TikTok mientras no se apruebe la app).
- Nunca se automatiza con scraping o RPA sobre Seller Center: viola términos y es frágil.
- Los tokens y secretos viven solo en el servidor (service role, variables de entorno). Nunca en componentes cliente.
- Amazon (SP-API) se puede añadir después con el mismo modelo de "canales".

## 2. Qué existe hoy

`products` (esquema real, columnas heredadas en español; `supabase/schema.sql` está desactualizado): `id` numérico, `Codigo` (único, será el SKU), `personaje` (nombre), `serie`, `tipo` + `categorias`, `stock`, `precio` (POS), `costo`, `precio_ml`, `precio_tik_tok`, `titulo_publicaciones`, `Descripcion`, `marca`, `Altura`, `caja`, `sale_mode` (`piece` | `set`). `mapSupabaseProduct` (`src/app/services/catalog.ts`) los traduce al tipo `Product` (`code`, `name`, `price`, `cost`). `precio_ml` y `precio_tik_tok` ya se importan/exportan por Excel pero **no** están en el tipo `Product` ni en la UI. Imágenes en Cloudinary (carpeta `moonie-kawaii/products/{Tipo}/{Serie}/{Codigo}`).

Rutas que modifican stock hoy (todas deben quedar cubiertas por el trigger): `POST /api/sales` (descuento leer-y-escribir, sin transacción), `PATCH /api/products/stock`, la página de inventario (`handleAddStock` escribe directo a `products` con el cliente anon del navegador), `products/import` y las RPC `update_sale_with_inventory` / `delete_sale_with_inventory`. Por eso el trigger SQL es obligatorio: ninguna ruta sola ve todos los cambios.

Rutas relevantes: `src/app/api/products/stock/route.ts`, `src/app/api/sales/route.ts`, `src/app/api/products/import/route.ts`. Utilidades reutilizables: `src/app/lib/security.ts` (`encryptValue`/`decryptValue` AES-256-GCM para tokens; exigir `SECRET_ENCRYPTION_KEY` real, nunca la clave de desarrollo por defecto).

Seguridad: la app no tiene autenticación de usuarios y las rutas API están abiertas. Los endpoints nuevos (webhooks, cron, OAuth) deben autenticarse solos: verificación de firma del canal o `CRON_SECRET`.

## 3. Qué falta (migración pendiente)

| Faltante | Solución |
|---|---|
| ID de publicación por canal (`ml_item_id`, `tiktok_product_id`, `sku_id`) | Tabla `channel_listings` (product_id, channel, external_id, external_sku_id, last_synced_at) |
| Tokens OAuth por canal | Tabla `channel_connections` (solo servidor, cifrada, con `expires_at`) |
| Canal y orden externa en ventas | Columnas `channel`, `external_order_id`, `channel_commission`, `channel_shipping` en `sales` (el `id` es texto `sale-<ts>-<rand>`; `items` es jsonb con `productId`); índice único (`channel`, `external_order_id`) para idempotencia. Las ventas de canal deben reutilizar `items[]` para que historial, edición y borrado (RPC) sigan funcionando |
| Historial de stock | Tabla `stock_movements` (recomendada) |
| Cola de sincronización | Tabla `sync_queue` (product_id, channel, field, status, attempts, next_attempt_at, source) |
| Reglas de precio por canal | Tabla `channel_pricing_rules` |
| Datos para crear publicaciones nuevas (peso, dimensiones, GTIN, condición) | Columnas opcionales; no se requieren si solo se sincronizan publicaciones existentes |
| Equivalencia pieza/set | Definir antes de sincronizar productos con `sale_mode = 'set'` |

## 4. Flujo 1: sincronización de inventario

### Local → externo (evento)
1. Un trigger SQL `AFTER UPDATE` en `products` (cambios en `stock`, `precio`, `precio_ml`, `precio_tik_tok`) inserta eventos en `sync_queue`. Se prefiere el trigger sobre llamadas manuales en rutas porque cubre cualquier origen del cambio.
2. Un worker toma eventos pendientes, agrupa los del mismo producto/canal y hace `PUT` a la API del canal. Reintentos con espera creciente.
3. **Nunca** llamar a la API externa dentro del trigger ni dentro del checkout: un fallo externo no puede frenar una venta del POS.

### Externo → local (webhook)
- Mercado Libre: topic `orders_v2` (llega solo el ID; consultar `GET /orders/{id}`).
- TikTok Shop: webhooks de órdenes/productos; verificar firma. No son fuente única de verdad.
- La venta externa descuenta stock local de forma idempotente (`external_order_id`) y ese descuento dispara el flujo local → externo hacia el **otro** canal. Marcar el `source` del cambio para no rebotarlo al canal de origen.

### Reconciliación (cron)
- Cada 15–30 minutos compara stock local vs canal y corrige diferencias; procesa eventos atascados; renueva tokens próximos a vencer.
- Corre en Vercel Cron, Supabase Edge Function o `pg_cron` (por decidir).

### Contenido
- Stock y precio: sincronización inmediata.
- Título, descripción, imágenes: solo por acción manual o cron diario.
- Las imágenes se envían al crear/editar la publicación usando URLs de Cloudinary con transformación fija (respetar resolución mínima de ML y formato/tamaño de TikTok). No se envían en cada cambio de stock. Respetar el límite de la Admin API de Cloudinary (ver instrucciones del POS).

### Reglas anti sobreventa
- Stock de seguridad configurable por canal (publicar `stock - N`).
- Ventas del POS sin conexión quedan `pending` y se sincronizan después.
- Agrupar cambios para respetar rate limits.

## 5. Flujo 2: precios por canal

Cada producto tiene tres precios:

| Precio | Campo | Definición |
|---|---|---|
| POS / tienda | `precio` (tipo `price`) | Manual |
| Mercado Libre | `precio_ml` | Automático o manual |
| TikTok Shop | `precio_tik_tok` | Automático o manual |

Cada canal tiene modo `auto` (se calcula) o `manual` (override que el sistema no toca).

```
precio_canal = (costo + envío_absorbido + costo_fijo) / (1 - comisión% - margen% - impuestos%)
```

`channel_pricing_rules` por canal: `commission_pct` (varía por categoría y tipo de publicación en ML), `fixed_fee`, `shipping_cost`, `payment_fee_pct`, `tax_pct`, `target_margin_pct`, `rounding` (ej. terminar en 9).

- **Piso de margen:** un precio manual que deje menos de X% de utilidad avisa o bloquea el envío al canal.
- **Rentabilidad:** vista de costo, precio, comisión, envío y utilidad neta por canal.
- **Utilidad real:** al registrar una venta de canal se guardan comisión y envío reales para comparar esperado vs real.
- El cambio de `precio_ml` / `precio_tik_tok` entra a la misma `sync_queue`.
- Sin `costo` real no se puede calcular margen: hoy el sistema asume 70% del precio cuando falta; validar que esté capturado.
- Historial de precios por canal: por decidir.

## 6. Detalles de las APIs

### Mercado Libre
- App en developers.mercadolibre.com.mx, OAuth 2.0 con `access_token` y `refresh_token` (renovar).
- Stock/precio: `PUT /items/{item_id}` con `available_quantity` y `price`; por variación si hay variantes.
- Ventas: webhook `orders_v2` → `GET /orders/{id}`.

### TikTok Shop
- Partner Center, base `https://open-api.tiktokglobalshop.com`, app custom o pública autorizada por la tienda.
- Cada request firmado con HMAC-SHA256; la firma se rompe si el cliente HTTP re-serializa el body.
- Tokens de ~7 días; webhooks `UPCOMING_AUTHORIZATION_EXPIRATION` y `SELLER_DEAUTHORIZATION` (suscribirse a ambos; al segundo, dejar de llamar a esa tienda).
- Órdenes: `POST /order/202309/orders/search` (hasta 100 por página). Un pedido pagado queda `ON_HOLD` una hora: no surtir en ese lapso.
- La revisión de la app puede tardar semanas; confirmar disponibilidad para México.

## 7. Plan B: plantilla + cron
Ruta tipo `/api/sync/export?channel=ml|tiktok` que genera la plantilla oficial de carga masiva (SKU + stock + precio) desde el inventario. Subida manual o semiautomática. Para ventas, importar el reporte de órdenes en CSV y descontar stock de forma idempotente. Requiere descargar las plantillas oficiales para mapear columnas.

## 8. Fases
1. Migración (tablas y columnas de la sección 3) y vista de rentabilidad/reglas de precio.
2. Mercado Libre: OAuth, mapeo de publicaciones, worker de la cola, webhook, cron de reconciliación.
3. TikTok Shop vía API (o plan B mientras se aprueba).
4. Amazon, si se requiere.

## 9. Pendientes por definir
- ¿Ventas en eventos físicos sin internet? (define el manejo de stock `pending`).
- Stock de seguridad por canal.
- Dónde corre el worker: Vercel Cron, Edge Functions o `pg_cron`.
- Envío absorbido o cobrado al cliente.
- Margen objetivo único o por canal.
- Comisiones reales por categoría (figuras/coleccionables, México).
- Equivalencia pieza/set por canal.
