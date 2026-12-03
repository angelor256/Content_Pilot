import type { Metadata } from "next";
import { TemplatesGallery } from "@/components/studio/templates-gallery";

export const metadata: Metadata = { title: "Templates" };

export default function Page() {
  return <TemplatesGallery />;
}
