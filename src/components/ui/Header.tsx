import Link from "next/link";
import { BRAND, LogoMark, Wordmark } from "./Brand";

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label={`${BRAND.name} – ${BRAND.tagline}`}>
      <LogoMark size={small ? 30 : 36} className="shrink-0 transition group-hover:-rotate-6" />
      <span className="flex flex-col leading-none">
        <Wordmark className={small ? "text-lg" : "text-xl"} />
        {!small && <span className="mt-1 text-[11px] text-ink-3">{BRAND.slogan}</span>}
      </span>
    </Link>
  );
}

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-2">{children}</nav>
      </div>
    </header>
  );
}

export function fitBox(aspect: number, maxW: number, maxH: number) {
  let w = maxW, h = maxW / aspect;
  if (h > maxH) {
    h = maxH;
    w = maxH * aspect;
  }
  return { w: Math.floor(w), h: Math.floor(h) };
}
