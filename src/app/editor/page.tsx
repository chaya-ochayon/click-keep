import { Suspense } from "react";
import EditorClient from "@/components/editor/EditorClient";

export const metadata = { title: "עורך העיצוב · Click & Keep" };

export default function EditorPage() {
  return (
    <Suspense fallback={<p className="mt-32 text-center text-ink-3">טוען את העורך…</p>}>
      <EditorClient />
    </Suspense>
  );
}
