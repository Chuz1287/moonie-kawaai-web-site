---

## ⚡ 5. SKILL: GENERADOR AUTOMÁTICO DE MÓDULOS Y ESTRUCTURA BASE

Cuando el usuario te pida **"Ejecutar Skill de Inicialización"** o **"Generar Módulo [Nombre]"**, debes crear de forma autónoma la siguiente estructura y archivos sin omitting código ni dejar placeholders:

### Comandos de Ejecución Automática:
1. **Persistencia y backend**:
   - El POS existente usa Supabase mediante las rutas API del proyecto. No crear una base de datos cliente paralela ni duplicar el catálogo.
2. **Inicialización de Cliente Supabase**:
   - Crear `src/lib/supabase.ts` para la conexión y sincronización remota.
3. **Estructura Modular Estricta (Estilo Angular)**:
   Al solicitar un nuevo módulo (ej. `pos`, `catalog`, `erp`), debes generar dentro de `src/components/[modulo]/`:
   - `index.tsx`: Componente principal UI (JSX limpio).
   - `[modulo].logic.ts`: Hook o lógica de negocio conectado a los servicios y tipos existentes.
   - `[modulo].module.scss`: Estilos encapsulados con SASS.

---

### Ejemplo de Prompt para Activar el Skill:
`@copilot Ejecuta el Skill de Inicialización para conectar el módulo POS con el catálogo y las rutas API existentes`

## ⚡ 5. SKILL: GENERADOR AUTOMÁTICO DE MÓDULOS Y ESTRUCTURA BASE

Cuando el usuario te pida **"Ejecutar Skill de Inicialización"** o **"Generar Módulo [Nombre]"**, debes crear de forma autónoma la siguiente estructura y archivos sin omitting código ni dejar placeholders:

### Comandos de Ejecución Automática:
1. **Persistencia y backend**:
   - El POS existente usa Supabase mediante las rutas API del proyecto. No crear una base de datos cliente paralela ni duplicar el catálogo.
2. **Inicialización de Cliente Supabase**:
   - Crear `src/lib/supabase.ts` para la conexión y sincronización remota.
3. **Estructura Modular Estricta (Estilo Angular)**:
   Al solicitar un nuevo módulo (ej. `pos`, `catalog`, `erp`), debes generar dentro de `src/components/[modulo]/`:
   - `index.tsx`: Componente principal UI (JSX limpio).
   - `[modulo].logic.ts`: Hook o lógica de negocio conectado a los servicios y tipos existentes.
   - `[modulo].module.scss`: Estilos encapsulados con SASS.

---

### Ejemplo de Prompt para Activar el Skill:
`@copilot Ejecuta el Skill de Inicialización para conectar el módulo POS con el catálogo y las rutas API existentes`

## 📸 6. SKILL: CONFIGURACIÓN Y SERVICIO DE MEDIA (CLOUDINARY)

Cuando el usuario te pida **"Ejecutar Skill de Cloudinary"** o **"Configurar Upload de Cloudinary"**, debes implementar de forma autónoma los siguientes componentes sin dejar placeholders:

### Comandos de Ejecución Automática:
1. **Servicio de Carga (`src/lib/cloudinary.ts`)**:
   - Implementar función `uploadImage(file: File)` utilizando la API Unsigned Upload Presets para guardar imágenes en la carpeta `moonie-kawaii/products`.
   - Implementar helper `getOptimizedImageUrl(publicId: string, options)` para redimensionar fotos de figuras al vuelo.

2. **Componente de Carga UI (`src/components/common/ImageUploader/`)**:
   - `index.tsx`: Input con dropzone o captura por cámara.
   - `ImageUploader.logic.ts`: Manejo de estados de carga, preview local (Blob URL) y envío a Cloudinary.
   - `ImageUploader.module.scss`: Estilos encapsulados con respuesta visual para carga activa.

## 🧭 ESTADO ACTUAL DEL PROYECTO (leer antes de generar código)

- Stack: Next.js 16 (App Router) + React 19 + TypeScript estricto + SCSS modules + Supabase + Cloudinary. Scripts: `npm run dev | lint | build`; no hay tests ni autenticación (las rutas API están abiertas y usan la service-role key en el servidor).
- **Rutas reales:** todo el código vive en `src/app/` y el alias `@/*` apunta a `src/app/*`. No existe `src/components` ni `src/lib` en la raíz: los skills 5 y 6 deben aplicarse con `src/app/components/[Modulo]/` (`[Modulo].tsx`, `[Modulo].logic.ts`, `[Modulo].module.scss`, `index.ts`), `src/app/lib/supabase.ts` y `src/app/lib/cloudinary.ts`, que **ya existen**; no los recrees ni dupliques.
- Estructura por apartados (ambos viven en el mismo dominio): **POS** en `src/app/pos/` (ruta `/pos`, con layout propio: SideMenu/Navigation) con `/pos` (`pos/dashboard`), `/pos/events`, `/pos/sales`, `/pos/inventory`, `/pos/calculator`, `/pos/media`, `/pos/catalog`; **sitio web público** en `src/app/(web)/` (route group, ruta `/`, vistas en `(web)/_views/`) para home, productos, buscador, blog, etc. `/cart`, `/product`, `/about` son demos heredados dentro de `(web)`. `api/`, `components/`, `services/`, `lib/` y `types/` son compartidos. Los módulos de página usan `src/app/pos/<modulo>/` (`index.tsx`, `<modulo>.logic.ts`, `<modulo>.module.scss`); los estilos SCSS importan `../../../design-system/_variables`.
- Lógica: `src/app/services/` (`pos.ts` carrito, `catalog.ts` mapeo de productos, `sales.ts` historial y RPC, `card-fees.ts` comisiones Clip/MSI, `catalogTemplates.ts` precios por catálogo), tipos en `src/app/types/`.
- **Esquema real de `products` (español heredado):** `Codigo`, `personaje`, `serie`, `tipo`, `categorias[]`, `stock`, `precio`, `costo`, `precio_ml`, `precio_tik_tok`, `titulo_publicaciones`, `Descripcion`, `marca`, `Altura`, `caja`, `sale_mode`. `supabase/schema.sql` está desactualizado; la fuente real son las rutas `src/app/api/products/*` y `supabase/migrations/`. Las migraciones se ejecutan a mano en el SQL Editor de Supabase.
- `sales`: `id` texto, `items` jsonb (`productId`, `quantity`, `unitPrice`, `costo_unitario`, `note`), `event_id`, `payment_method` (cash/card), `card_fee`, `installments`. Descontar/restaurar stock usa las RPC `update_sale_with_inventory` y `delete_sale_with_inventory`.
- Cobro: efectivo o tarjeta con MSI (3–24 meses, mínimo $300); comisión Clip en `card-fees.ts`, configuración en `localStorage` y validada en el servidor. IVA del carrito = 0; la comisión solo afecta la utilidad.
- El stock se modifica desde varios puntos (checkout, `PATCH /api/products/stock`, página de inventario directo con el cliente anon, importación Excel, RPC). Ninguno es atómico.
- Cloudinary: límite de 500 operaciones Admin/día; `GET /api/products` y `/api/catalog` ya consumen 1 búsqueda por carga. No añadir llamadas Admin extra.
- Seguridad: `.env.example` (ignorado por git) contiene llaves que parecen reales; no copiarlas y recomendar rotarlas. Nunca poner secretos en archivos versionados.
- Idioma: la UI y la documentación están en español.

## SEO y URLs del sitio público

Antes de cambiar rutas públicas, slugs, categorías, series o metadatos, leer `docs/seo-routing.md`. Decisiones vigentes:
- La URL canónica del producto será `/productos/[slug]`; categorías y series organizan la navegación, no forman parte de la URL canónica del producto.
- El slug se administra en el producto, debe ser único y estable; no regenerarlo automáticamente al cambiar el nombre. Si cambia un slug ya publicado, conservar una redirección permanente desde la URL anterior.
- Las páginas de categoría y serie deben tener rutas propias y enlazar a los productos; mantener una sola URL canónica por página.
- Las páginas dinámicas de producto deben entregar su contenido principal y metadatos desde el servidor, con enlaces canónicos y sitemap coherentes. El sitio público está en español (`es-MX`).

## 🛒 7. SKILL: CONEXIÓN CON MARKETPLACES (MERCADO LIBRE / TIKTOK SHOP)

Cuando el usuario pida conectar tiendas externas, sincronizar inventario o precios por canal, usa el skill `.github/skills/marketplace-sync/SKILL.md` y el diseño completo en `docs/marketplace-integration.md` (léelo antes de programar).

Reglas clave:
- `products` en Supabase es la única fuente de verdad; no duplicar catálogo.
- Sincronización local → externo por trigger SQL → `sync_queue` → worker → API del canal. Nunca llamar APIs externas dentro del checkout ni de un trigger.
- Externo → local por webhook idempotente (`channel` + `external_order_id`), sin rebotar el cambio al canal de origen.
- Cron de reconciliación cada 15–30 min como red de seguridad. Plantilla Excel/CSV solo como plan B; nunca scraping.
- Tres precios por producto: `precio` (POS), `precio_ml`, `precio_tik_tok`, con modo `auto` (comisión, envío, impuestos, margen) o `manual`, y piso de margen.
- Tokens solo en servidor. Fotos desde Cloudinary sin llamadas extra a la Admin API.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
