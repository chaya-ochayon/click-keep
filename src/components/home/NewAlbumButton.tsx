"use client";
import { useRouter } from "next/navigation";
import { Icon } from "../ui/Icon";

/** Starts from scratch: clears the photos and settings of the previous session, like "start over" in the wizard. */
export function NewAlbumButton({ large = false }: { large?: boolean } = {}) {
  const router = useRouter();
  return (
    <button
      className={large ? "btn-primary px-6 py-3 text-base" : "btn-primary px-4 py-2 text-sm"}
      onClick={async () => {
        const { useWizard } = await import("@/store/wizard");
        useWizard.getState().reset();
        router.push("/create");
      }}
    >
      <Icon name="plus" size={large ? 18 : 15} /> יצירה חדשה
    </button>
  );
}
