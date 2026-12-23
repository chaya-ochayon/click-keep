import { createElement } from "react";
import { toHash } from "./router";

const NEXT_ONLY = ["prefetch", "replace", "scroll", "shallow", "passHref", "legacyBehavior"];

export default function Link({ href, ...rest }) {
  const props = Object.fromEntries(Object.entries(rest).filter(([k]) => !NEXT_ONLY.includes(k)));
  return createElement("a", { ...props, href: toHash(href) });
}
