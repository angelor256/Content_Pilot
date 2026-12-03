import { LinkButton } from "@/components/ui/button";

export function NotConfigured() {
  return (
    <div className="rounded-[var(--radius-lg)] bg-sand-soft p-6 ring-1 ring-line">
      <p className="mb-1 font-display text-xl text-navy">Running in demo mode</p>
      <p className="mb-5 text-sm leading-relaxed text-ink-soft">
        This deployment has no Supabase project connected, so accounts are switched off and you’re seeing sample data.
        See the README to connect one.
      </p>
      <LinkButton href="/">Open the demo</LinkButton>
    </div>
  );
}
