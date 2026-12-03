import Link from "next/link";
import { PostPreview } from "@/components/art/post-preview";
import { Logo } from "@/components/ui/misc";
import { getBrand, getDashboardData } from "@/lib/data/repository";

/** Split-screen frame shared by login, signup and onboarding. Preview art is decorative sample imagery. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const data = getDashboardData(getBrand("aurea"));
  const picks = data.designs.slice(0, 3);
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <main className="flex flex-col px-6 py-8 sm:px-12 lg:px-20">
        <Link href="/" aria-label="ContentPilot"><Logo tone="dark" /></Link>
        <div className="my-auto w-full max-w-[400px] py-12 animate-[var(--animate-rise)]">
          <h1 className="font-display text-[2.6rem] font-medium leading-[1.02] text-navy">{title}</h1>
          <p className="mb-9 mt-3 text-base text-ink-soft">{subtitle}</p>
          {children}
        </div>
        <p className="text-xs text-ink-muted">Your brand. Your creativity. Powered by AI.</p>
      </main>
      <aside aria-hidden className="relative hidden overflow-hidden bg-navy lg:block">
        <div className="absolute -right-32 -top-32 size-[520px] rounded-full bg-coral/10" />
        <div className="absolute -left-20 bottom-10 size-72 rounded-full ring-1 ring-coral/25" />
        <div className="absolute left-[12%] top-[14%] w-[34%] -rotate-6 overflow-hidden rounded-[var(--radius-md)] shadow-lift">
          <PostPreview spec={picks[0].preview} brand={data.brand} format={picks[0].format} />
        </div>
        <div className="absolute right-[10%] top-[24%] w-[36%] rotate-3 overflow-hidden rounded-[var(--radius-md)] shadow-lift">
          <PostPreview spec={picks[1].preview} brand={data.brand} format={picks[1].format} />
        </div>
        <div className="absolute bottom-[8%] left-[28%] w-[38%] -rotate-2 overflow-hidden rounded-[var(--radius-md)] shadow-lift">
          <PostPreview spec={picks[2].preview} brand={data.brand} format={picks[2].format} />
        </div>
      </aside>
    </div>
  );
}
