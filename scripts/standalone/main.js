// Entry of the single-file build: the three app pages behind a hash router.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import Home from "@/app/page";
import CreatePage from "@/app/create/page";
import EditorPage from "@/app/editor/page";
import { Router } from "./router";

const routes = { "/": Home, "/create": CreatePage, "/editor": EditorPage };
const titles = {
  "/": "Click & Keep · צילמתם? עכשיו שומרים.",
  "/create": "עיצוב אלבום חדש · Click & Keep",
  "/editor": "עורך העיצוב · Click & Keep",
};

createRoot(document.getElementById("root")).render(createElement(Router, { routes, titles }));
