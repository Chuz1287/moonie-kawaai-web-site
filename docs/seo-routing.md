# SEO y estructura de URLs del sitio público

Este documento registra las decisiones de SEO y navegación para la tienda pública. Las URLs se están definiendo antes del lanzamiento; aplicar estas convenciones al implementar el sitio y el panel de administración.

## Decisión de URL de producto

Cada producto tendrá una URL canónica independiente de su categoría y serie:

```text
/productos/figura-taiho-azur-lane-43cm
```

El slug (`figura-taiho-azur-lane-43cm`) se administra en el producto. La aplicación construye la ruta pública con el prefijo `/productos/`; no almacenar además una columna con la URL completa, para evitar dos fuentes de verdad.

No usar una ruta de producto como `/videojuegos/azur-lane/figura-taiho-azur-lane-43cm` como ruta canónica. La categoría o serie puede cambiar, y un producto puede pertenecer a más de una categoría. Incluir esa jerarquía en la ruta puede crear ambigüedad y forzar cambios de URL. Las categorías y series deben seguir siendo parte de la navegación, las páginas de listado y las migas de pan.

Rutas de navegación sugeridas:

```text
/categorias/videojuegos
/series/azur-lane
/productos/figura-taiho-azur-lane-43cm
```

Las rutas de categoría y serie son sugerencias de estructura; definir sus nombres finales con la taxonomía y el diseño del catálogo. Cada producto debe tener una sola URL canónica, aunque aparezca enlazado desde varias categorías o series.

## Reglas para los slugs administrados

- Usar minúsculas, palabras descriptivas en español, caracteres ASCII simples y guiones; evitar acentos, espacios, parámetros y relleno de palabras clave.
- Validar que el slug sea único antes de guardar. Si hay colisión, pedir al administrador que elija otro o agregar un identificador estable, por ejemplo un código de producto.
- Permitir editarlo desde el administrador, pero no volver a generarlo cada vez que cambia el nombre del producto.
- Antes de publicar, el administrador puede ajustar el slug libremente. Después de publicar, cualquier cambio debe guardar la ruta anterior y redirigirla permanentemente a la nueva.
- No crear variantes de URL para el mismo producto por categoría, orden, filtros u otros parámetros. Enlazar siempre a la URL canónica.

## Requisitos para indexación

- Renderizar en el servidor el contenido principal del producto, incluyendo nombre, descripción, precio y disponibilidad. No depender exclusivamente de una carga posterior en el navegador para mostrar ese contenido.
- Generar metadatos únicos por producto (título y descripción) y declarar su URL canónica.
- Incluir las URLs canónicas publicadas en el sitemap y mantenerlas iguales en enlaces internos y etiquetas canónicas.
- Crear enlaces HTML rastreables desde categorías, series y productos relacionados; usar texto de enlace descriptivo y migas de pan.
- Usar datos estructurados de producto y migas de pan solo con información real y visible de la página.
- Configurar el idioma del sitio público según su contenido (`es-MX` para la tienda en español de México).
- Mantener páginas útiles de categoría y serie; no indexar páginas vacías o combinaciones de filtros sin contenido único.

La URL legible ayuda a personas y buscadores a comprender el contenido, pero por sí sola no garantiza indexación ni posicionamiento. El contenido útil, la arquitectura enlazada, la respuesta rastreable y la coherencia de las URLs canónicas son parte esencial de la implementación.

## Estado actual del proyecto

- La ruta existente de detalle es `/product/[slug]`; la futura ruta pública acordada es `/productos/[slug]`. Como el sitio aún está en definición, aplicar el cambio antes de publicar URLs. Si una ruta antigua llega a publicarse o indexarse, redirigirla permanentemente en vez de mantener dos páginas duplicadas.
- `src/app/services/catalog.ts` normaliza slugs al mapear productos, pero el slug administrado debe persistirse como un valor estable y validarse por unicidad.
- El detalle actual carga el producto en el cliente después del montaje. Al implementar las páginas SEO, mover la carga y los metadatos al servidor de acuerdo con las convenciones de la versión de Next.js instalada.
- Revisar también el idioma HTML y la generación de sitemap/robots al cerrar la implementación pública.

## Contenido editorial

- Aplicar [la migración de páginas](../supabase/migrations/20261231_add_site_pages.sql) y después [la de permisos](../supabase/migrations/20270101_grant_site_pages_service_role.sql) en el proyecto Supabase que usa la aplicación. El editor de `/admin` guarda el contenido en `site_pages` a través de `/api/site-pages`; la llave de servicio se configura solo en el servidor.
- Para la portada, el bloque de imagen y texto o la imagen para compartir, usar **Elegir de Cloudinary**. El selector reutiliza la biblioteca de productos y solo guarda la URL de entrega. Busca entre las imágenes cargadas; **Cargar más imágenes** consulta la siguiente página.
- En `/admin/pages`, las páginas se agrupan en **Publicadas** y **Borradores** y se pueden buscar por título o URL. En `/admin/blocks`, los tipos del editor se agrupan en **Contenido editorial**, **Catálogo** y **Conversión**.
- Tras aplicar [la migración de colecciones](../supabase/migrations/20270102_add_site_page_collection.sql), cada página puede tener una colección opcional. En **General y SEO**, elige una colección existente o escribe un nombre nuevo y guarda. El filtro **Colección** se combina con el estado y la búsqueda. La colección solo clasifica contenido editorial: no cambia la URL ni las categorías del catálogo.
- El panel y su API requieren el rol `admin`. Antes de exponer el CMS, sigue la [activación del acceso](./staff-access.md), incluida la migración de permisos.

## Referencias

- [Google Search Central: estructura de URLs](https://developers.google.com/search/docs/crawling-indexing/url-structure)
- [Google Search Central: estructura de URLs para ecommerce](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites)
