import Link from "next/link";
import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-3xl text-navy">Design not found</h1>
      <p className="mt-2 text-sm text-ink-muted">It may have been deleted, or it belongs to another workspace. Demo mode doesn’t store designs.</p>
      <LinkButton href="/content-studio" className="mt-6">Back to Content Studio</LinkButton>
      <Link href="/" className="mt-3 text-sm text-ink-muted underline-offset-4 hover:underline">Overview</Link>
    </div>
  );
}
