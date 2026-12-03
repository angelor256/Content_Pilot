"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createBrand } from "@/lib/brand/actions";
import { INDUSTRIES } from "@/lib/brand/constants";
import { Button } from "@/components/ui/button";
import { useBrand } from "@/components/shell/brand-context";
import { SelectInput, TextArea, TextInput } from "./inputs";

export function CreateBrandForm() {
  const router = useRouter();
  const { setActive } = useBrand();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setMessage(null);
    start(async () => {
      const res = await createBrand({ name, industry, description });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        return setMessage(res.error);
      }
      setActive(res.brandId);
      router.push("/brand-studio");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {message && <p role="alert" className="rounded-[var(--radius-md)] bg-coral-tint px-3.5 py-2.5 text-sm text-coral-deep">{message}</p>}
      <TextInput label="Brand name" value={name} onChange={setName} maxLength={80} autoComplete="organization" error={errors.name} />
      <SelectInput label="Industry" value={industry} onChange={setIndustry} options={INDUSTRIES} placeholder="Choose your industry" error={errors.industry} hint="Tailors templates and ideas to your business." />
      <TextArea label="What do you do? (optional)" value={description} onChange={setDescription} maxLength={1000} rows={3} placeholder="One or two sentences are plenty — you can add more later." error={errors.description} />
      <Button type="submit" size="lg" disabled={pending} className="w-full">{pending ? "Creating…" : "Create brand"}</Button>
      <p className="text-center text-xs text-ink-muted">Next you’ll add colors, voice and your logo. All of it can wait.</p>
    </form>
  );
}
