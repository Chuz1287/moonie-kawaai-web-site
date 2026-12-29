import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { denyUnauthorizedApi } from "@/lib/auth-server";
import { createClient } from "@supabase/supabase-js";
import { getProductCloudinaryFolder } from "@/lib/cloudinary";
import {
  fetchCloudinaryResources,
  normalizeFolderPath,
  type CloudinaryResource,
} from "@/lib/cloudinary-search";
import { fetchAllProductRows, mapSupabaseProduct } from "@/services/catalog";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const IMAGE_SIZE_PX = 100;
const ROW_HEIGHT_PT = 78;
const DOWNLOAD_CONCURRENCY = 8;

function toCellValue(value: unknown): string | number | boolean | Date | null {
  if (value === null || value === undefined) return null;
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value instanceof Date
  ) {
    return value;
  }
  return JSON.stringify(value);
}

function isCover(resource: CloudinaryResource): boolean {
  return resource.public_id.split("/").at(-1)?.toLocaleLowerCase() === "cover";
}

function resourceFolder(resource: CloudinaryResource): string {
  return resource.asset_folder ?? resource.public_id.split("/").slice(0, -1).join("/");
}

// Miniatura cuadrada en JPG para mantener el Excel ligero (se entrega desde res.cloudinary.com, no es Admin API).
function toThumbnailUrl(url: string): string {
  return url.replace("/upload/", "/upload/c_pad,w_240,h_240,b_white,f_jpg,q_70/");
}

async function downloadImage(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(toThumbnailUrl(url), {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function GET() {
  const denied = await denyUnauthorizedApi();
  if (denied) return denied;
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ message: "Supabase no está configurado." }, { status: 500 });
  }

  try {
    const client = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const allRows = await fetchAllProductRows(client);
    const rows = allRows.filter((row) => Number(row.stock) > 0);
    if (rows.length === 0) {
      return NextResponse.json({ message: "No hay productos con inventario para exportar." }, { status: 404 });
    }

    const resources = await fetchCloudinaryResources();
    const coversByFolder = new Map<string, string>();
    const coversByCode = new Map<string, string[]>();
    for (const resource of resources) {
      if (!isCover(resource) || !resource.secure_url) continue;
      const folder = normalizeFolderPath(resourceFolder(resource));
      coversByFolder.set(folder, resource.secure_url);
      const code = folder.split("/").at(-1) ?? "";
      coversByCode.set(code, [...(coversByCode.get(code) ?? []), resource.secure_url]);
    }

    const coverUrls = rows.map((row) => {
      const product = mapSupabaseProduct(row);
      const folder = getProductCloudinaryFolder({
        code: product.code ?? "",
        category: product.category,
        series: product.series,
      });
      const exact = folder ? coversByFolder.get(normalizeFolderPath(folder)) : undefined;
      if (exact) return exact;
      const byCode = coversByCode.get(normalizeFolderPath(product.code ?? ""));
      return byCode?.length === 1 ? byCode[0] : null;
    });

    const images = await mapWithConcurrency(coverUrls, DOWNLOAD_CONCURRENCY, (url) =>
      url ? downloadImage(url) : Promise.resolve(null)
    );

    const dataHeaders = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Productos");

    worksheet.columns = [
      { header: "Portada", key: "__cover", width: 16 },
      ...dataHeaders.map((header) => ({
        header,
        key: header,
        width: Math.min(Math.max(header.length + 2, 14), 36),
      })),
      { header: "URL portada", key: "__coverUrl", width: 40 },
    ];

    rows.forEach((row, index) => {
      const excelRow = worksheet.addRow({
        __cover: images[index] ? "" : "Sin portada",
        ...Object.fromEntries(dataHeaders.map((header) => [header, toCellValue(row[header])])),
        __coverUrl: coverUrls[index] ?? "",
      });
      excelRow.height = ROW_HEIGHT_PT;
      excelRow.alignment = { vertical: "middle", wrapText: false };

      const image = images[index];
      if (image) {
        const imageId = workbook.addImage({
          buffer: image as unknown as ExcelJS.Buffer,
          extension: "jpeg",
        });
        worksheet.addImage(imageId, {
          tl: { col: 0.1, row: index + 1.1 },
          ext: { width: IMAGE_SIZE_PX, height: IMAGE_SIZE_PX },
        });
      }
    });

    worksheet.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: rows.length + 1, column: dataHeaders.length + 2 },
    };
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.alignment = { vertical: "middle" };

    const file = await workbook.xlsx.writeBuffer();
    const date = new Date().toISOString().slice(0, 10);

    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="productos-con-portada-${date}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Export with covers error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "No se pudo generar el Excel con portadas.",
      },
      { status: 500 }
    );
  }
}
