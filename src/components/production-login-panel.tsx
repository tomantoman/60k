import { connection } from "next/server";
import { Suspense } from "react";
import { isDemoLoginEnabled } from "@/lib/demo-mode";
import { LoginPanel } from "./login-panel";

async function ConfiguredLoginPanel() {
  await connection();
  return <LoginPanel embedded showDemo={isDemoLoginEnabled()} />;
}

export function ProductionLoginPanel() {
  return (
    <Suspense fallback={<p className="portal-panel portal-auth" role="status">Ачааллаж байна…</p>}>
      <ConfiguredLoginPanel />
    </Suspense>
  );
}
