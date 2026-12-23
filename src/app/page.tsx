import Link from "next/link";
import { Header } from "@/components/ui/Header";
import { Icon } from "@/components/ui/Icon";
import { ProjectsList, Showcase } from "@/components/home/HomeClient";
import { NewAlbumButton } from "@/components/home/NewAlbumButton";

const STEPS = [
  { n: "01", t: "מעלים תמונות", d: "גוררים תמונות מהמחשב. הקבצים המקוריים נשמרים כמו שהם." },
  { n: "02", t: "בוחרים מידות", d: "גודל מוכן או מותאם אישית, לאורך או לרוחב." },
  { n: "03", t: "מקבלים 6 הצעות", d: "מתוך מאות תבניות. לא מתאים? עוד 6 הצעות בלחיצה." },
  { n: "04", t: "עורכים ומורידים", d: "מזיזים, חותכים, משנים כיתובים – ומורידים PNG או PDF." },
];

export default function Home() {
  return (
    <>
      <Header>
        {/* continues the last session: the photos and settings are kept */}
        <Link href="/create" className="btn-primary px-4 py-2 text-sm">
          <Icon name="arrowLeft" size={15} /> ממשיכים – מהמקום שעצרתם
        </Link>
      </Header>
      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-14 md:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Click &amp; Keep · מאות תבניות ניתנות לעריכה מלאה
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.08] tracking-tight md:text-6xl">
              עמוד אלבום מעוצב,
              <br />
              <span className="text-accent">בכמה דקות.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">
              מעלים תמונות, בוחרים מידות, ומקבלים הצעות עיצוב שאפשר לשנות בהן הכול – מיקום, חיתוך, מסגרות וכיתובים. התוצאה יוצאת באיכות הדפסה.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <NewAlbumButton large />
              <a href="#projects" className="btn-ghost px-6 py-3 text-base">
                הפרויקטים שלי
              </a>
            </div>
          </div>
          <Showcase />
        </section>

        <section className="border-y border-line/70 bg-card/60">
          <ol className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-2 md:grid-cols-4">
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="font-display text-3xl font-bold text-accent/80">{s.n}</span>
                <h3 className="mt-2 text-lg font-bold">{s.t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="projects" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14">
          <h2 className="font-display text-3xl font-bold">הפרויקטים שלי</h2>
          <ProjectsList />
        </section>
      </main>
      <footer className="border-t border-line/70 py-6 text-center text-xs text-ink-3">Click &amp; Keep · צילמתם? עכשיו שומרים.</footer>
    </>
  );
}
