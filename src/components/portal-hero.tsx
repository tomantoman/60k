import Image from "next/image";
import Link from "next/link";
import { Icon } from "./icon";

export function PortalHero({ title, label, summary, action, photo = "/study-library.jpg" }: {
  title: string;
  label?: string;
  summary?: string;
  action?: { href: string; label: string };
  photo?: string;
}) {
  return (
    <section className="portal-hero">
      <div className="portal-hero-art" aria-hidden="true">
        <Image src={photo} alt="" fill loading="eager" sizes="(max-width: 640px) 85vw, (max-width: 930px) 60vw, 55vw" />
      </div>
      <div className="portal-hero-content">
        {label && <span className="portal-hero-label">{label}</span>}
        <h1>{title}</h1>
        {summary && <p>{summary}</p>}
        {action && <Link className="portal-hero-action" href={action.href}>{action.label}<Icon name="arrow" /></Link>}
      </div>
    </section>
  );
}
