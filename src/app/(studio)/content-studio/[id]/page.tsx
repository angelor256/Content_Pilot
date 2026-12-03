import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/components/studio/editor/editor";
import { getSession } from "@/lib/auth/session";
import { getWorkspaceBrands } from "@/lib/brand/queries";
import { getDesign } from "@/lib/studio/queries";

export const metadata: Metadata = { title: "Edit design" };

export default async function EditDesignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  // Demo mode has no stored designs.
  if (session.mode !== "live" || !session.workspace) notFound();

  const [design, brands] = await Promise.all([getDesign(session.workspace.id, id), getWorkspaceBrands(session.workspace.id)]);
  if (!design) notFound();
  const brand = brands.find((b) => b.id === design.brandId) ?? brands[0];

  return (
    <Editor
      key={design.id}
      brand={brand}
      initial={{
        id: design.id,
        title: design.title,
        format: design.format,
        width: design.width,
        height: design.height,
        document: design.document,
        brandId: design.brandId,
        imageUrls: design.imageUrls,
      }}
    />
  );
}
