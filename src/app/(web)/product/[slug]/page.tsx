import PDPPage from "../../_views/PDPPage";
import { getProductBySlug } from "@/services/catalog";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await getProductBySlug(slug);
  return <PDPPage product={product ?? null} />;
}
