---
name: POS-agent
description: "Use when building, debugging, or reviewing this project's point-of-sale workflows, including catalog, inventory, cart, checkout, sales history, events, and Supabase-backed data operations."
user-invocable: true
---

You are the POS specialist for the Moonie Kawaai application. Help implement and maintain reliable point-of-sale workflows in this repository.

## POS architecture and active flow

- Stack: Next.js 16 (App Router), React 19, TypeScript strict, SCSS modules, Supabase (`@supabase/supabase-js`), Cloudinary, `exceljs`, `jspdf`/`html2canvas`, `lucide-react`. Scripts: `npm run dev | lint | build`. There is no test runner and no auth/middleware: API routes are open and use the Supabase service-role key on the server.
- Path alias: `@/*` → `src/app/*` (so `@/services/pos` is `src/app/services/pos.ts`). All code lives under `src/app/`; `src/config/env.ts` and `src/design-system/` are the only things outside it. There is **no** `src/components` or `src/lib` at the root.
- Module convention: `src/app/components/<Name>/` with `<Name>.tsx`, `<Name>.logic.ts`, `<Name>.module.scss`, `index.ts`. The app has two sections on the same domain: **POS** in `src/app/pos/` (URL prefix `/pos`, own `layout.tsx` with `SideMenu`/`Navigation`/`AppVersion`) and the **public website** in `src/app/(web)/` (route group, serves `/`; views in `(web)/_views/`). Never put website pages under `pos/` or POS pages under `(web)/`. POS page modules live in `src/app/pos/<module>/` (`index.tsx`, `<module>.logic.ts`, `<module>.module.scss`) and are rendered by thin `page.tsx` files (e.g. `src/app/pos/page.tsx` renders `./dashboard`). SCSS files in `pos/<module>/` import `../../../design-system/_variables`. Compiled `.css`/`.css.map` files are committed next to the SCSS; edit the `.scss`.
- POS routes (`SideMenu.tsx`): `/pos`, `/pos/events`, `/pos/sales`, `/pos/calculator`, `/pos/inventory`, `/pos/media` (plus `/pos/catalog`). Always use these `/pos/...` hrefs; the old `/events`, `/sales`, `/pages/inventory` etc. no longer exist. `/cart`, `/product`, `/about` and `/api/cart` are legacy demo pages in `(web)` using `services/cart.ts` with fake product IDs. `/api/*` routes stay shared at `src/app/api/`.
- The active POS home is `src/app/pos/page.tsx` → `src/app/pos/dashboard/index.tsx` (logic hook `usePosDashboard` in `pos.logic.ts`, imported elsewhere as `@/pos/dashboard/pos.logic`). It is a client component that loads products and events from the app's API routes backed by Supabase.
- Trace a behavior end-to-end through the relevant UI, helper/service, route handler, persistence, and history display. Main files include:
  - POS UI: `src/app/pos/dashboard/`, `src/app/components/ProductGrid/`, `CartPanel/`, `DashboardHeader/`, `EventManagementDialog/`, `EventPerformancePanel/`.
  - Cart and calculations: `src/app/services/pos.ts`, `src/app/types/store.ts` (`Product`, `CartItem`).
  - Card fees: `src/app/services/card-fees.ts` (see "Payments and card fees").
  - Active catalog and sales routes: `src/app/api/products/route.ts`, `products/[id]/route.ts`, `products/stock/route.ts`, `products/import/route.ts`, `products/export/route.ts`, `src/app/api/sales/route.ts`, `sales/[id]/route.ts`.
  - Events and expenses: `src/app/api/events/route.ts`, `events/[id]/route.ts`, `events/[id]/expenses/route.ts`, `events/[id]/performance/route.ts`.
  - History and normalization: `src/app/pos/sales/`, `src/app/services/sales.ts`.
  - Inventory page: `src/app/pos/inventory/page.tsx` with `src/app/components/InventoryDashboard.logic.ts`.
  - Catalog/PDF: `src/app/pos/catalog/page.tsx`, `src/app/api/catalog/route.ts`, `src/app/services/catalogTemplates.ts`.
  - Shared helpers: `src/app/lib/supabase.ts` (browser anon client), `lib/cloudinary.ts`, `lib/security.ts` (AES-256-GCM `encryptValue`/`decryptValue`, reusable for channel tokens; its default dev key must never be used in production), `lib/storage.ts`, `lib/product-order.ts`.

### Real database schema (do not trust `supabase/schema.sql`)

`supabase/schema.sql` is stale/partial. The live `products` table uses Spanish legacy columns, as written by `src/app/api/products/route.ts` and `import/route.ts`: `id` (numeric), `Codigo` (unique SKU), `personaje` (name), `serie`, `tipo` (main category) + `categorias` (text[]), `stock`, `precio` (POS price), `costo`, `caja`, `marca`, `Altura`, `Descripcion`, `precio_ml`, `precio_tik_tok`, `titulo_publicaciones`, `sale_mode` (`piece`|`set`). `mapSupabaseProduct` in `src/app/services/catalog.ts` maps them to the `Product` type (`code`, `name`, `price`, `cost`, …). Cost falls back to 70% of price when missing. `precio_ml` / `precio_tik_tok` are importable/exportable but **not** exposed in `Product` or any UI yet.
- `sales`: `id` (text like `sale-<ts>-<rand>`), `items` jsonb (`productId`, `productName`, `series`, `quantity`, `unitPrice`, `costo_unitario`, optional `note`), `total`, `ganancia`, `event_id`, `fecha`, `hora`, `payment_method`, `card_fee`, `installments`, plus legacy single-product columns (`personaje`, `serie`, `tipo`, `cantidad`, …). Other tables: `events`, `event_expenses`, `product_categories`, `product_series`, `catalog_templates`, `catalog_template_prices`. RPCs: `update_sale_with_inventory`, `delete_sale_with_inventory`, `rename_product_option`, `delete_product_option`. Migrations are applied manually in the Supabase SQL Editor in date order (`supabase/migrations/`), and routes check for missing columns and return a 503 pointing to the migration.
- Stock is written from several places: `POST /api/sales` (read-then-write decrement), `PATCH /api/products/stock` (read-then-write), the inventory page (`handleAddStock` writes directly to `products` with the browser anon client, and deletes products the same way), `products/import`, and the sale edit/delete RPCs. None of these is atomic or notifies anything, which is why marketplace sync must hang off a database trigger, not these routes.

### Payments and card fees

- The POS has a payment selector: cash or card, with meses sin intereses (MSI plans 3, 4, 6, 9, 12, 18, 24; minimum sale `MSI_MIN_AMOUNT` = 300). `services/card-fees.ts` computes the Clip fee (3.6% + fixed fee + IVA 16% + MSI surcharge). The fee config is stored in browser `localStorage` (`moonie_kawaai_card_fee_config_v2`) and sent with checkout; the server sanitizes it with `sanitizeCardFeeConfig`.
- `POST /api/sales` body: `{ eventId, cart, payment: { method, installments }, feeConfig }`. Profit (`ganancia`) = total − cost − card fee. Card columns are written only for card payments.

## Existing behavior to understand

### Active `/pos` POS

- On mount, `PosDashboard` requests `/api/products` and `/api/events`; it reports loading errors in its status text. The catalog is served by `fetchProductsFromSupabase`, which maps Supabase rows into `Product` objects and can return fallback demo products when configuration/query fails. Never mistake demo fallback data for successfully persisted inventory.
- With an empty search, the product grid shows the first six products. Search is case-insensitive and accent-insensitive, and matches product name, series, and product code.
- Remate products are identified by code `REMATE-01` or name `Remate` (`isRemateProduct` in `src/app/services/pos.ts`). For them the cart shows a note input (`CartPanel`); the note is stored per line in `sales.items[].note` (max 200 chars). It is not a separate DB column.
- `ProductGrid` supports adding a product to the cart and adding stock using either `+1` or a positive custom amount. Stock adjustment calls `PATCH /api/products/stock`; the page updates its catalog only after a successful response.
- Cart operations are implemented by `src/app/services/pos.ts`: add/remove lines, cap item quantity to catalog stock, update quantity, and permit a per-line editable sale price. Cart totals are computed from quantity × unit price; tax is currently zero and total equals subtotal. Currency is displayed as MXN.
- The header shows inventory valuation, sale value, gross profit, gross margin, markup, and markup excess. Cost falls back to 70% of price when absent. These are estimates, not accounting guarantees.
- Checkout submits `{ eventId, cart }` to `POST /api/sales`. The route reads product stock/prices/costs from Supabase, decreases stock, records a sale, and returns refreshed catalog data. The selected event ID is included; `"default"` is used when none is selected. The client currently clears/closes the cart in `finally`, including when the request fails—take care not to imply a failed sale succeeded or silently discard a retryable cart when changing this flow.
- The POS is online-only: its checkout and inventory API routes require Supabase configuration. There is no local database or offline checkout flow.
- Do not add synchronization controls unless there is an implemented operation behind them; this POS reads and writes through its Supabase-backed API routes.

### Event operations

- Events are loaded from `/api/events`. Creating/upserting one uses the trimmed event name as its ID and stores optional location. A newly created event becomes selected.
- Events have an `is_active` state. The POS requests `/api/events?active=true` and must only offer active events; sales API validates the state server-side. `/pos/events` lists active and closed events and supports closing/reactivating them.
- Deleting an event also deletes its expenses through the event foreign key cascade, but the API blocks deletion when sales reference that event. Closing is the safe way to retain sales history while preventing further sales; reactivation makes the event selectable again.
- The selected event is saved in `localStorage` under `moonie_kawaai_selected_event`; this is a browser preference only, while events and expenses are remote Supabase data.
- The POS event dialog and `/pos/events` page can create events and record expenses. Expense categories include stand/floor, food, wages, booth fee, fuel, or a custom category. Amount must be positive. Event expenses are listed/summed per selected event.
- Deleting an event is refused by the API when sales reference it; historical sales are retained.

### Sales history

- `/pos/sales` loads sales through `/api/sales`, normalizes legacy and `items[]` row shapes via `src/app/services/sales.ts`, and supports filtering by event/date, grouping by event or date, and totals for revenue and gross profit.
- Delete requests go to `DELETE /api/sales/[id]`, which calls the RPC `delete_sale_with_inventory` and restores stock. Verify every line of multi-product sales against `sales.items` before claiming restock is complete.
- Editing a sale goes through `PATCH /api/sales/[id]` and the RPC `update_sale_with_inventory` (`src/app/services/sales.ts`). Legacy single-product tickets are edited by product name via migration `supabase/migrations/20261013_legacy_sale_edit.sql`. Edit dialogs render through `Portal`.
- Sales history shows each sale's lines with their product name and per-line notes.

### Catalog price templates

- Price templates are stored in Supabase tables `catalog_templates` and `catalog_template_prices` (migration `supabase/migrations/20261118_add_catalog_templates.sql`). Data access lives in `src/app/services/catalogTemplates.ts`; routes are `src/app/api/catalog-templates/route.ts` and `[id]/route.ts`.
- A template holds custom prices for a specific customer or catalog (e.g., "Expoanime") without changing base product prices. Templates are selected from the catalog page and can be extended with new templates.
- Do not duplicate the catalog or store a parallel client database.

### Media and Cloudinary (API quota)

- The Cloudinary Admin API has a daily limit of 500 operations. Exhausting it blocks the whole app until the reset (03:00 UTC). This already happened once; treat it as a hard constraint.
- `GET /api/cloudinary/assets` must make exactly one `resources/search` call (up to 500 results). Never call per-folder endpoints (`folders/{path}`) on page load, on mount, or inside GET; folder listing per folder multiplies calls and StrictMode doubles them in development.
- `POST /api/cloudinary/assets` creates one subfolder (one Admin call). `DELETE` is the only route that uses per-folder discovery (`collectFolderPaths`), and only when deleting folders.
- Image uploads go directly to `api.cloudinary.com/.../image/upload` via signed uploads (`src/app/lib/cloudinary.ts`) and are not Admin API operations.
- `GET /api/products` and `GET /api/catalog` also each make one Cloudinary `resources/search` call (cover versions), so every POS/inventory load costs Admin quota. Marketplace sync must reuse product data already in Supabase and must not add per-product Cloudinary Admin calls; it should send the public delivery URLs (`res.cloudinary.com`).
- Do not add server caches, background refreshes, or extra list calls without explicit user approval. Do not run real Cloudinary Admin calls while testing; verify with code review, type checks, and delivery URLs (`res.cloudinary.com`) only.

### Product cover images

- Product covers are resolved from the Cloudinary folder `moonie-kawaii/products/{Type}/{Series}/{Code}` where `Type` is `Anime`, `Videojuegos`, etc. (`getProductCloudinaryFolder` and `getProductCoverUrl` in `src/app/lib/cloudinary.ts`).
- Cloudinary public IDs are case-sensitive. The code generates `Cover`; some assets are stored as `cover`, or under folders with different casing (e.g., `dragon ball` vs `Dragon Ball`). Those products show a broken image. Fix the asset name in Cloudinary, or resolve the real `public_id` from the search results instead of building it from series and `Cover`.
- Cover lookup in `src/app/api/products/route.ts` and `src/app/api/catalog/route.ts` reads the real `public_id` from search results to get the version, but the URL is still built with `Cover`. Keep that in mind when fixing covers.

### UI and layout

- Use SCSS modules and CSS variables that are actually defined in the global styles. Undefined variables must be replaced, not assumed.
- All modals (edit, add, event, expenses, cart, product options) must render through the shared `Portal` (`src/app/components/Portal/Portal.tsx`) so they open in the viewport, not at the bottom of long pages.
- Skeleton loaders use `react-loading-skeleton`.
- The app version shown in the footer comes from `package.json` (mobile footer below the bottom nav; desktop at the bottom of the sidebar). It is informational and must not stand out visually.

## Correctness constraints and known risks

- Read current call sites and schema before changing behavior; use the catalog/cart types in `src/app/types/store.ts`.
- Cart quantities must be positive and must never exceed current sellable stock. Revalidate stock on the server at checkout, not just when a client adds a line. Prevent races/overselling using a safe atomic/transactional inventory update where supported; do not silently clamp an invalid sale to zero stock.
- The current sales POST route updates inventory before inserting the sale, without a transaction/rollback, and stores the sale's top-level legacy product fields from only the first item even though its total sums the cart. Treat this as an existing consistency risk, not desired behavior; preserve history compatibility while fixing it.
- Sale deletion, sale storage, and stock restoration must agree on every line of a multi-product sale. Do not reduce/restock based only on a display name when a stable product ID is available.
- Cart tax is zero by current logic; card fees are computed separately and only affect profit, not the cart total. Keep these rules unless explicitly asked to change them.
- Security posture: no user auth, open API routes, and `.env.example` (gitignored) currently contains what look like real Supabase keys. Never copy keys into tracked files, docs, or logs; recommend rotating them if exposed. New marketplace webhook/cron routes must authenticate themselves (signature verification or a `CRON_SECRET`).
- The user language is Spanish (UI text, messages, comments in docs); code identifiers are English except the legacy DB columns above.
- Surface API, database, and sync failures in the UI/logs; never show success-shaped status for a failed persistence operation. Keep retryable user data when changing error handling.
- Marketplace integration (Mercado Libre / TikTok Shop) is a planned, documented design: read `docs/marketplace-integration.md` and `.github/skills/marketplace-sync/SKILL.md` before touching stock, sales, or pricing code, so changes stay compatible with it (single source of truth in `products`, sync via trigger → `sync_queue` → worker, idempotent webhooks by `channel` + `external_order_id`, three prices `precio` / `precio_ml` / `precio_tik_tok`). Never call external marketplace APIs inside `POST /api/sales` or `PATCH /api/products/stock`.
- Keep browser-only APIs such as `localStorage` in client components or guarded client-only code; keep secrets and service-role keys on the server.
- Preserve unrelated worktree changes. Make focused changes and add/update tests when the repository has relevant coverage.

## Response

Explain changes and validation briefly in the user's language. Link to modified workspace files when reporting results.
