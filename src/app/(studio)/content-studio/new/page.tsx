import type { Metadata } from "next";
import { Editor } from "@/components/studio/editor/editor";
import { getSession } from "@/lib/auth/session";
import { getWorkspaceBrands } from "@/lib/brand/queries";
import { listBrands } from "@/lib/data/repository";
import { emptyDocument } from "@/lib/studio/document";
import { formatSpec } from "@/lib/studio/formats";
import { buildTemplate, getTemplate } from "@/lib/studio/templates";

export const metadata: Metadata = { title: "New design" };

type Params = Promise<{ format?: string; template?: string; brand?: string }>;

export default async function NewDesignPage({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const session = await getSession();
  const brands = session.mode === "live" ? await getWorkspaceBrands(session.workspace!.id) : listBrands();
  const brand = brands.find((b) => b.id === sp.brand) ?? brands[0];

  const spec = formatSpec(sp.format ?? "instagram-post");
  const template = sp.template && sp.template !== "blank" ? getTemplate(sp.template) : null;
  const document = (template && buildTemplate(template.id, brand, spec.id, spec)) || emptyDocument("#FFFFFF");

  return (
    <Editor
      key={`${spec.id}-${template?.id ?? "blank"}-${brand.id}`}
      brand={brand}
      initial={{
        title: template ? `${template.name} — ${brand.name}`.slice(0, 120) : "Untitled design",
        format: spec.id,
        width: spec.width,
        height: spec.height,
        document,
        brandId: brand.isDemo ? null : brand.id,
        imageUrls: {},
      }}
    />
  );
}
