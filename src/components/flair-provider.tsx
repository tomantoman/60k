"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Flair } from "@/lib/flair-types";

const FlairContext = createContext<Record<string, Flair>>({});
export const useFlair = (name: string): Flair | undefined => useContext(FlairContext)[name];

/** Call after something that can change rewards (a vote, a match, a rating). */
export function refreshFlair() {
  window.dispatchEvent(new Event("ism:flair"));
}

export function FlairProvider({ children }: { children: ReactNode }) {
  const [flair, setFlair] = useState<Record<string, Flair>>({});
  useEffect(() => {
    let active = true;
    const load = () => fetch("/api/flair").then((res) => res.json())
      .then((data: { flair: Record<string, Flair> }) => { if (active) setFlair(data.flair); }).catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener("ism:flair", load);
    window.addEventListener("focus", load);
    return () => { active = false; clearInterval(timer); window.removeEventListener("ism:flair", load); window.removeEventListener("focus", load); };
  }, []);
  return <FlairContext.Provider value={flair}>{children}</FlairContext.Provider>;
}
