import { createElement, lazy, Suspense } from "react";

export default function dynamic(loader, opts = {}) {
  const Lazy = lazy(() =>
    loader().then((m) => ({ default: typeof m === "function" || (m && m.$$typeof) ? m : m.default })),
  );
  return function Dynamic(props) {
    return createElement(Suspense, { fallback: opts.loading ? createElement(opts.loading) : null }, createElement(Lazy, props));
  };
}
