import type { Metadata } from "next";
import { BrandStudio } from "@/components/brand-studio/brand-studio";

export const metadata: Metadata = { title: "Brand Studio" };

export default function BrandStudioPage() {
  return <BrandStudio />;
}
