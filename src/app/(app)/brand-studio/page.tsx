import type { Metadata } from "next";
import { ModulePreview } from "@/components/modules/module-preview";

export const metadata: Metadata = { title: "Brand Studio" };

export default function Page() {
  return <ModulePreview href="/brand-studio" />;
}
