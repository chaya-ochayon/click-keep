"use client";
import dynamic from "next/dynamic";

export const Showcase = dynamic(() => import("./HomeLive").then((m) => m.Showcase), { ssr: false, loading: () => <div className="h-[380px]" /> });
export const ProjectsList = dynamic(() => import("./HomeLive").then((m) => m.ProjectsList), { ssr: false });
