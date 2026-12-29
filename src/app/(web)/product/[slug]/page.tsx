import PDPPage from "../../_views/PDPPage";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return <PDPPage slug={slug} />;
}
