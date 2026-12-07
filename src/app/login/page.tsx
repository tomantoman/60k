import { ProductionLoginPanel } from "@/components/production-login-panel";
import { PortalHero } from "@/components/portal-hero";

export default function LoginPage() {
  return (
    <div className="portal-landing portal-enter">
      <PortalHero title="ISM Portal" summary="Хичээл, Buddy, хамт суралцах боломж." />
      <ProductionLoginPanel />
    </div>
  );
}
