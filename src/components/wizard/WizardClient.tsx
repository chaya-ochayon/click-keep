"use client";
import dynamic from "next/dynamic";

const Wizard = dynamic(() => import("./Wizard"), {
  ssr: false,
  loading: () => <p className="mt-24 text-center text-ink-3">טוען…</p>,
});

export default function WizardClient() {
  return <Wizard />;
}
