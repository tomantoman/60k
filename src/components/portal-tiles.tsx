import Link from "next/link";
import { Icon, type IconName } from "./icon";

export interface PortalTile {
  label: string;
  icon: IconName;
  value?: number | string;
  href?: string;
}

const TONES = ["blue", "gold", "green"];

export function PortalTiles({ items }: { items: PortalTile[] }) {
  return (
    <div className="portal-kpi-grid">
      {items.map(({ label, icon, value, href }, index) => {
        const content = (
          <>
            <div className="flex items-start justify-between gap-2">
              <span className="portal-glyph" data-tone={TONES[index % TONES.length]}><Icon name={icon} /></span>
              {href && <Icon className="size-4 text-(--muted)" name="arrow" />}
            </div>
            {value === undefined
              ? <span className="mt-3 block text-sm font-bold">{label}</span>
              : <><span className="portal-kpi-value">{value}</span><span className="portal-kpi-label">{label}</span></>}
          </>
        );
        return href
          ? <Link key={label} href={href} className="portal-panel portal-tile">{content}</Link>
          : <div key={label} className="portal-panel portal-tile">{content}</div>;
      })}
    </div>
  );
}

export function PortalSectionHeading({ title, href, linkLabel = "Бүгдийг үзэх" }: { title: string; href: string; linkLabel?: string }) {
  return (
    <div className="portal-section-heading">
      <h2>{title}</h2>
      <Link href={href} className="portal-text-link" aria-label={`${title} · ${linkLabel}`}>{linkLabel}<Icon name="arrow" /></Link>
    </div>
  );
}
