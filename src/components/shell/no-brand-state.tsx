import { Palette } from "lucide-react";
import { LinkButton } from "@/components/ui/button";

/** Shown instead of module pages when a real workspace has no brand yet. */
export function NoBrandState({ canCreate }: { canCreate: boolean }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-20 text-center animate-[var(--animate-rise)]">
      <span className="mb-6 inline-flex size-14 items-center justify-center rounded-full bg-navy text-coral"><Palette className="size-6" aria-hidden /></span>
      <p className="eyebrow mb-3">Step one</p>
      <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] text-navy">Let’s set up your first brand.</h1>
      <p className="mb-8 mt-4 text-base leading-relaxed text-ink-soft">
        Your brand is the memory behind everything ContentPilot creates — colors, voice, logo and audience. It only takes a minute, and you can finish the details later.
      </p>
      {canCreate ? (
        <LinkButton href="/brand-studio/new" size="lg" variant="coral">Create your brand</LinkButton>
      ) : (
        <p className="rounded-[var(--radius-md)] bg-sand-soft px-4 py-3 text-sm text-ink-soft">Ask a workspace owner or editor to create the first brand.</p>
      )}
    </div>
  );
}
