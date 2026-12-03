import { cn } from "@/lib/cn";
import type { Brand } from "@/lib/types";

export function BrandAvatar({ brand, size = "md", className }: { brand: Brand; size?: "sm" | "md" | "lg"; className?: string }) {
  const dims = { sm: "size-6 text-[9px]", md: "size-9 text-[11px]", lg: "size-12 text-sm" }[size];
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-[var(--radius-md)] font-semibold tracking-wide", dims, className)}
      style={{ background: brand.colors.primary, color: brand.colors.surface }}
    >
      {brand.initials}
      <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-navy" style={{ background: brand.colors.secondary }} />
    </span>
  );
}
