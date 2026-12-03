import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <p className="eyebrow mb-3">404</p>
      <h1 className="font-display text-5xl text-navy">This page wandered off.</h1>
      <p className="mx-auto mb-8 mt-4 max-w-md text-ink-soft">The page you’re looking for doesn’t exist or has moved.</p>
      <LinkButton href="/" size="lg">Back to Overview</LinkButton>
    </div>
  );
}
