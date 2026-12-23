// Tiny hash router used only by the single-file (standalone HTML) build.
import { createContext, createElement, useContext, useEffect, useState } from "react";

export function parseHash() {
  const h = location.hash.startsWith("#/") ? location.hash.slice(1) : "/";
  const [path, query = ""] = h.split("?");
  return { path: path || "/", query };
}

export function toHash(href) {
  if (typeof href !== "string") return href;
  if (href.startsWith("#") || /^[a-z]+:/i.test(href)) return href;
  return "#" + (href.startsWith("/") ? href : "/" + href);
}

export const RouteContext = createContext(parseHash());

export function useRoute() {
  return useContext(RouteContext);
}

export function Router({ routes, titles }) {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => {
      // in-page anchors such as "#projects" scroll instead of changing the page
      if (location.hash && !location.hash.startsWith("#/")) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => {
    document.title = titles[route.path] ?? titles["/"];
  }, [route.path, titles]);
  const Page = routes[route.path] ?? routes["/"];
  return createElement(RouteContext.Provider, { value: route }, createElement(Page, { key: route.path + "?" + route.query }));
}
