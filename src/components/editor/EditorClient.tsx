"use client";
import dynamic from "next/dynamic";

const Editor = dynamic(() => import("./Editor"), {
  ssr: false,
  loading: () => <p className="mt-32 text-center text-ink-3">טוען את העורך…</p>,
});

export default function EditorClient() {
  return <Editor />;
}
