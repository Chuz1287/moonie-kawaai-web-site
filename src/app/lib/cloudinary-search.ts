import { getCloudinaryCloudName } from "@/lib/cloudinary";

export type CloudinaryResource = {
  asset_folder?: string;
  public_id: string;
  secure_url: string;
  version?: number;
};

type CloudinarySearchResponse = {
  resources?: CloudinaryResource[];
  next_cursor?: string;
  error?: { message?: string };
};

export function normalizeFolderPath(path: string): string {
  return path
    .split("/")
    .map((segment) => segment
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("es-MX"))
    .join("/");
}

// Una sola búsqueda (resources/search) por llamada: respeta el límite diario de la Admin API.
export async function fetchCloudinaryResources(): Promise<CloudinaryResource[]> {
  const privateCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const publicCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const cloudName = getCloudinaryCloudName();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  console.info("[Catalog API] Cloudinary configuration check.", {
    privateCloudNameConfigured: Boolean(privateCloudName),
    publicCloudNameConfigured: Boolean(publicCloudName),
    cloudNamesMatch: Boolean(privateCloudName && publicCloudName && privateCloudName === publicCloudName),
    cloudNameSource: privateCloudName ? "CLOUDINARY_CLOUD_NAME" : publicCloudName ? "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME" : "missing",
    apiKeyConfigured: Boolean(apiKey),
    apiSecretConfigured: Boolean(apiSecret),
  });

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary no está configurado para consultar las imágenes del catálogo.");
  }

  const resources: CloudinaryResource[] = [];
  let nextCursor: string | undefined;

  do {
    const body: Record<string, string> = {
      expression: "asset_folder=moonie-kawaii/products/* AND resource_type:image",
      max_results: "500",
    };
    if (nextCursor) body.next_cursor = nextCursor;

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/resources/search`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );
    const result = (await response.json()) as CloudinarySearchResponse;

    if (!response.ok) {
      throw new Error(result.error?.message ?? "Cloudinary no pudo devolver las imágenes.");
    }

    resources.push(...(result.resources ?? []));
    nextCursor = result.next_cursor;
  } while (nextCursor);

  return resources;
}
