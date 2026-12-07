"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type Toast = { text: string; type: "ok" | "error" };
export function notify(text: string, type: Toast["type"] = "ok") {
  window.dispatchEvent(new CustomEvent<Toast>("ism:notice", { detail: { text, type } }));
}

export function PortalFeedback() {
  const [toast, setToast] = useState<Toast>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function show(event: Event) {
      setToast((event as CustomEvent<Toast>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setToast(undefined), 4200);
    }
    window.addEventListener("ism:notice", show);
    return () => { window.removeEventListener("ism:notice", show); clearTimeout(timer); };
  }, []);
  return <div className="portal-toast-region" aria-live="polite" aria-atomic="true">
    {toast && <div className="portal-toast" data-type={toast.type}>{toast.text}</div>}
  </div>;
}

export function PageMotion({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <div key={pathname} className="portal-route">{children}</div>;
}
