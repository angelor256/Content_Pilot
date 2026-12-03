import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateBrandForm } from "@/components/brand-studio/create-brand-form";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New brand" };

export default async function NewBrandPage() {
  const session = await getSession();
  // Brands can only be created by a signed-in editor/admin/owner; demo and viewers go back.
  if (session.mode !== "live" || session.role === "viewer") redirect("/brand-studio");
  return (
    <div className="mx-auto max-w-[480px] py-6 animate-[var(--animate-rise)] lg:py-12">
      <p className="eyebrow mb-3">New brand</p>
      <h1 className="font-display text-[2.6rem] font-medium leading-[1.04] text-navy">Tell us about your brand.</h1>
      <p className="mb-9 mt-3 text-base text-ink-soft">Just the basics — you’ll add the rest next.</p>
      <CreateBrandForm />
    </div>
  );
}
