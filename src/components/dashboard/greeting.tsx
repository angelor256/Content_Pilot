"use client";

import { useEffect, useState } from "react";

function partOfDay(h: number) {
  return h < 12 ? "Good morning" : h < 19 ? "Good afternoon" : "Good evening";
}

/** Time-aware greeting, resolved on the client so it uses the visitor's local time. */
export function Greeting({ firstName }: { firstName: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  return (
    <>
      <p className="eyebrow mb-4 min-h-[11px]">
        {now?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      </p>
      <h1 className="font-display text-[clamp(2.4rem,5.2vw,4rem)] font-medium leading-[0.98] text-navy">
        {now ? partOfDay(now.getHours()) : "Welcome back"},
        <br />
        <span className="italic text-coral-deep">{firstName}.</span>
      </h1>
    </>
  );
}
