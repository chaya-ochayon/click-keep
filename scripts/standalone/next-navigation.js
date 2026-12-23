import { useMemo } from "react";
import { toHash, useRoute } from "./router";

export function useRouter() {
  return useMemo(
    () => ({
      push: (href) => { location.hash = toHash(href); },
      replace: (href) => { location.replace(toHash(href)); },
      back: () => history.back(),
      forward: () => history.forward(),
      refresh: () => {},
      prefetch: () => {},
    }),
    [],
  );
}

export function useSearchParams() {
  const { query } = useRoute();
  return useMemo(() => new URLSearchParams(query), [query]);
}

export function usePathname() {
  return useRoute().path;
}
