export const HEX = /^#[0-9a-fA-F]{6}$/;

function parse(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

/** Linear mix: t=0 → a, t=1 → b. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [parse(a), parse(b)];
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

/** Derived tones so a brand only needs three picked colors. */
export function deriveColors(primary: string, secondary: string, accent: string) {
  return {
    primary,
    secondary,
    accent,
    surface: mix(secondary, "#ffffff", 0.72),
    ink: mix(primary, "#0a0a0a", 0.72),
  };
}
