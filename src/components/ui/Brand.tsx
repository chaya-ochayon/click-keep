// Click & Keep – the brand: name, slogan and the logo mark.
export const BRAND = {
  name: "Click & Keep",
  /** how the name is said in Hebrew */
  nameHe: "קליק אנד קיפ",
  slogan: "צילמתם? עכשיו שומרים.",
  tagline: "עיצוב אלבומי תמונות",
};

/**
 * Logo mark: an open album whose clasp is a camera lens –
 * you click (the lens) and keep (the album).
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      {/* album: two pages and the fold */}
      <path d="M3 8.5c4-1.6 8.2-1.6 13 0.6c4.8-2.2 9-2.2 13-0.6v17c-4-1.6-8.2-1.6-13 0.6c-4.8-2.2-9-2.2-13-0.6z" fill="var(--color-card, #fffdf9)" stroke="var(--color-ink, #231f1b)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 9.1v17" stroke="var(--color-ink, #231f1b)" strokeWidth="1.2" strokeDasharray="1.6 1.6" />
      {/* photo corners on the right page */}
      <path d="M19 12.2l2.2-0.3M19 12.2l0.3 2" stroke="var(--color-gold, #b08d57)" strokeWidth="1.2" strokeLinecap="round" />
      {/* the lens = the album's clasp */}
      <circle cx="26.5" cy="17.2" r="4.6" fill="var(--color-accent, #b8553a)" stroke="var(--color-ink, #231f1b)" strokeWidth="1.4" />
      <circle cx="26.5" cy="17.2" r="2" fill="none" stroke="#fffdf9" strokeWidth="1.2" />
      <circle cx="27.4" cy="16.3" r="0.6" fill="#fffdf9" />
    </svg>
  );
}

/** Name in two weights with the ampersand in the brand colour. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold tracking-tight ${className}`} dir="ltr" lang="en">
      Click <span className="font-normal italic text-accent">&amp;</span> Keep
    </span>
  );
}
