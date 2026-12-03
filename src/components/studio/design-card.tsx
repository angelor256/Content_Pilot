"use client";

import { Copy, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DocumentPreview } from "@/components/studio/document-preview";
import { useBrand } from "@/components/shell/brand-context";
import { relativeTime } from "@/lib/format";
import { deleteDesign, duplicateDesign } from "@/lib/studio/actions";
import { formatSpec } from "@/lib/studio/formats";
import type { DesignDTO } from "@/lib/studio/types";

export function DesignCard({ design, brandName }: { design: DesignDTO; brandName?: string }) {
  const router = useRouter();
  const { canEdit } = useBrand();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
      else router.refresh();
      setConfirming(false);
    });

  return (
    <li className="group">
      <Link href={`/content-studio/${design.id}`} className="block" aria-label={`Open ${design.title}`}>
        <div className="overflow-hidden rounded-[var(--radius-md)] shadow-soft ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
          <DocumentPreview doc={design.document} width={design.width} height={design.height} imageUrls={design.imageUrls} />
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-navy">{design.title}</p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {formatSpec(design.format).label}
            {brandName ? ` · ${brandName}` : ""} · <span suppressHydrationWarning>{relativeTime(design.updatedAt)}</span>
          </p>
        </div>
        {canEdit && (
          <div className="flex shrink-0 items-center">
            {pending ? (
              <Loader2 className="m-2 size-4 animate-spin text-ink-muted" aria-label="Working" />
            ) : confirming ? (
              <>
                <button type="button" onClick={() => run(() => deleteDesign(design.id))} className="rounded-full bg-navy px-2.5 py-1 text-xs font-medium text-canvas">Delete</button>
                <button type="button" onClick={() => setConfirming(false)} className="ml-1 rounded-full px-2 py-1 text-xs text-ink-muted hover:text-navy">Cancel</button>
              </>
            ) : (
              <>
                <button type="button" aria-label={`Duplicate ${design.title}`} title="Duplicate" onClick={() => run(() => duplicateDesign(design.id))} className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-sand-soft hover:text-navy"><Copy className="size-4" /></button>
                <button type="button" aria-label={`Delete ${design.title}`} title="Delete" onClick={() => setConfirming(true)} className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-coral/20 hover:text-navy"><Trash2 className="size-4" /></button>
              </>
            )}
          </div>
        )}
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-[#a3402f]">{error}</p>}
    </li>
  );
}
