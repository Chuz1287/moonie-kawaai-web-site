import PageEditor from "../../page-editor";

export default async function AdminPageEditorRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PageEditor id={id} />;
}
