import type { Metadata } from "next";
import "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Click & Keep · צילמתם? עכשיו שומרים.",
  description: "Click & Keep – מעלים תמונות, בוחרים עיצוב, עורכים ומורידים אלבום מעוצב באיכות הדפסה.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
