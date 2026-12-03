import type { Metadata } from "next";
import { ModulePreview } from "@/components/modules/module-preview";

export const metadata: Metadata = { title: "Content Calendar" };

export default function Page() {
  return <ModulePreview href="/calendar" />;
}
