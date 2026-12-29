import { NextResponse } from "next/server";
import { denyUnauthorizedApi } from "@/lib/auth-server";
import {
  getProductCloudinaryFolder,
  getProductCoverUrl,
} from "@/lib/cloudinary";
import {
  fetchCloudinaryResources,
  normalizeFolderPath,
  type CloudinaryResource,
} from "@/lib/cloudinary-search";
import { fetchProductsFromSupabase } from "@/services/catalog";
import type { Product } from "@/types/store";

export const dynamic = "force-dynamic";

function mapImagesByProduct(
  products: Product[],
  resources: CloudinaryResource[]
): Record<string, string[]> {
  const productsByFolder = new Map<string, Product[]>();
  const productsByCode = new Map<string, Product[]>();

  for (const product of products) {
    const folder = getProductCloudinaryFolder({
      code: product.code ?? "",
      category: product.category,
      series: product.series,
    });
    if (folder) {
      const folderKey = normalizeFolderPath(folder);
      const folderProducts = productsByFolder.get(folderKey) ?? [];
      folderProducts.push(product);
      productsByFolder.set(folderKey, folderProducts);
    }

    const code = normalizeFolderPath(product.code ?? "");
    if (code) {
      const codeProducts = productsByCode.get(code) ?? [];
      codeProducts.push(product);
      productsByCode.set(code, codeProducts);
    }
  }

  const resourcesByProduct = new Map<string, CloudinaryResource[]>();
  for (const resource of resources) {
    const folder = resource.asset_folder ?? resource.public_id.split("/").slice(0, -1).join("/");
    if (
      !normalizeFolderPath(folder).startsWith("moonie-kawaii/products/") ||
      !resource.secure_url
    ) {
      continue;
    }

    const exactMatches = productsByFolder.get(normalizeFolderPath(folder));
    const folderCode = normalizeFolderPath(folder.split("/").at(-1) ?? "");
    const codeMatches = productsByCode.get(folderCode);
    const folderSeries = normalizeFolderPath(folder.split("/").at(-2) ?? "");
    const seriesMatches = codeMatches?.filter(
      (product) => normalizeFolderPath(product.series ?? "") === folderSeries
    );
    const matchingProducts = exactMatches ??
      (codeMatches?.length === 1
        ? codeMatches
        : seriesMatches?.length === 1
          ? seriesMatches
          : undefined);
    if (!matchingProducts) continue;

    for (const product of matchingProducts) {
      const productResources = resourcesByProduct.get(product.id) ?? [];
      productResources.push(resource);
      resourcesByProduct.set(product.id, productResources);
    }
  }

  const imagesByProduct: Record<string, string[]> = {};
  for (const product of products) {
    const productResources = resourcesByProduct.get(product.id) ?? [];
    productResources.sort((first, second) => {
      const firstIsCover = first.public_id.split("/").at(-1)?.toLocaleLowerCase() === "cover";
      const secondIsCover = second.public_id.split("/").at(-1)?.toLocaleLowerCase() === "cover";
      if (firstIsCover !== secondIsCover) return firstIsCover ? -1 : 1;
      return first.public_id.localeCompare(second.public_id, "es-MX");
    });
    const cloudinaryImages = [...new Set(productResources.map((resource) => resource.secure_url))];
    const databaseImages = product.gallery.filter(Boolean);
    const images = (cloudinaryImages.length > 0 ? cloudinaryImages : databaseImages).slice(0, 5);
    if (images.length > 0) {
      imagesByProduct[product.id] = images;
    }
  }

  return imagesByProduct;
}

export async function GET() {
  const denied = await denyUnauthorizedApi();
  if (denied) return denied;
  try {
    const products = await fetchProductsFromSupabase();
    const resources = await fetchCloudinaryResources();
    const coverResources = new Map<string, number>();
    for (const resource of resources) {
      const version = resource.version;
      if (
        resource.public_id.split("/").at(-1)?.toLocaleLowerCase() === "cover" &&
        typeof version === "number" &&
        Number.isSafeInteger(version)
      ) {
        coverResources.set(
          resource.public_id.split("/").slice(0, -1).join("/"),
          version
        );
      }
    }

    for (const product of products) {
      const folder = getProductCloudinaryFolder({
        code: product.code ?? "",
        category: product.category,
        series: product.series,
      });
      const version = folder ? coverResources.get(folder) : undefined;
      if (version) {
        product.coverImage = getProductCoverUrl(
          {
            code: product.code ?? "",
            category: product.category,
            series: product.series,
          },
          version
        ) ?? undefined;
      }
    }

    const allImagesByProduct = mapImagesByProduct(products, resources);
    const catalogProducts = products.filter(
      (product) =>
        product.stock > 0 &&
        (allImagesByProduct[product.id]?.length ?? 0) > 0
    );
    const catalogProductIds = new Set(catalogProducts.map((product) => product.id));
    const imagesByProduct = Object.fromEntries(
      Object.entries(allImagesByProduct).filter(([productId]) =>
        catalogProductIds.has(productId)
      )
    );

    return NextResponse.json({
      products: catalogProducts,
      imagesByProduct,
    }, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Catalog generation data error:", error);
    const message = error instanceof Error ? error.message : "No se pudo preparar el catálogo.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
