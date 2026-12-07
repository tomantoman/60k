"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { BuddyForm, type BuddyFields } from "@/components/buddy-form";
import { Icon } from "@/components/icon";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader, Tag } from "@/components/ui";
import { COLLABORATION, type BuddyCard, type BuddyMatchView, type BuddyProfileView } from "@/lib/buddy-types";
import type { BuddyCollaboration } from "@/lib/db";

type Deck = { profiles: BuddyCard[]; own: BuddyProfileView | null; matches: BuddyMatchView[]; resettable: number; account: { name: string; year: number; email: string } };
type Filters = { year: string; group: string; skills: string[]; collaboration: string };
const EMPTY_FILTERS: Filters = { year: "", group: "", skills: [], collaboration: "" };
type Choice = "pass" | "like";

async function fetchDeck(): Promise<Deck | null> {
  const res = await fetch("/api/match");
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error("Профайл ачаалахад алдаа гарлаа.");
  return res.json();
}

async function mutate(method: "POST" | "DELETE", body: object): Promise<{ match?: BuddyMatchView }> {
  const res = await fetch("/api/match", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Өөрчлөлт хадгалагдсангүй.");
  return data;
}

function Avatar({ name }: { name: string }) {
  return <span className="buddy-avatar" aria-hidden="true">{name.trim().split(/[ .]+/).slice(0, 2).map((part) => part.charAt(0)).join("")}</span>;
}

function compatibility(a: BuddyCard, b: BuddyCard) {
  const tags = (profile: BuddyCard) => new Set([
    ...profile.skills.map((item) => "skill:" + item.toLowerCase()),
    ...profile.interests.map((item) => "interest:" + item.toLowerCase()),
    ...profile.collaboration.map((item) => "collaboration:" + item),
  ]);
  const left = tags(a);
  const right = tags(b);
  const common = [...left].filter((item) => right.has(item)).length;
  return Math.round(100 * common / new Set([...left, ...right]).size);
}

function CardDetails({ card, own }: { card: BuddyCard; own?: BuddyCard | null }) {
  const score = own && own.id !== card.id ? compatibility(own, card) : null;
  return <>
    <div className="flex items-center gap-3">
      <Avatar name={card.name} />
      <div className="min-w-0">
        <h2 className="break-words text-lg font-bold">{card.name}</h2>
        <p className="text-sm text-(--muted)">{card.year}-р курс · {card.group}</p>
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5">{card.collaboration.map((choice) => <Tag key={choice}>{COLLABORATION[choice]}</Tag>)}</div>
    <p className="whitespace-pre-line break-words text-sm">{card.bio}</p>
    <p className="whitespace-pre-line break-words text-sm text-(--muted)">{card.goal}</p>
    {card.skills.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Ур чадвар">
      {card.skills.map((skill) => <span className="buddy-chip" key={skill}>{skill}</span>)}
    </div>}
    {card.interests.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Сонирхол">
      {card.interests.map((interest) => <span className="buddy-chip buddy-interest" key={interest}>{interest}</span>)}
    </div>}
    {score !== null && <div title="Давхацсан ур чадвар, сонирхол, хамтрах төрлийг нийт давтагдаагүй утгаар хувааж тооцсон.">
      <div className="mb-1 flex justify-between gap-2 text-xs text-(--muted)"><span>Нийцэл</span><strong>{score}%</strong></div>
      <progress className="buddy-progress" aria-label="Нийцэл" value={score} max={100} />
    </div>}
  </>;
}

export default function MatchPage() {
  const [deck, setDeck] = useState<Deck | null>();
  const [tab, setTab] = useState<"discover" | "matches">("discover");
  const [profileOpen, setProfileOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [confirm, setConfirm] = useState<{ kind: "profile" } | { kind: "match"; id: string }>();
  const [celebration, setCelebration] = useState<BuddyMatchView>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [decision, setDecision] = useState<Choice>();
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const locked = useRef(false);
  const seenMatches = useRef<Set<string> | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => fetchDeck().then((next) => {
      if (!active || locked.current) return;
      if (next) {
        const seen = seenMatches.current;
        const newest = seen && next.matches.find((match) => !seen.has(match.id));
        if (newest) setCelebration(newest);
        seenMatches.current = new Set(next.matches.map((match) => match.id));
      }
      setDeck(next);
    }).catch((err) => { if (active && !locked.current) setError(err.message); });
    void load();
    const interval = window.setInterval(() => { if (!document.hidden) void load(); }, 8000);
    window.addEventListener("focus", load);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", load); };
  }, []);

  function failed(err: unknown) {
    const message = err instanceof Error ? err.message : "Алдаа гарлаа.";
    setError(message);
    notify(message, "error");
  }

  async function choose(choice: Choice, card: BuddyCard) {
    if (locked.current) return;
    locked.current = true;
    pointer.current = null;
    setDragging(false); setDecision(choice); setError("");
    try {
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, 230));
      const [result] = await Promise.all([mutate("POST", { action: choice, targetId: card.id }), motion]);
      const next = await fetchDeck();
      setDeck(next);
      if (result.match) {
        seenMatches.current?.add(result.match.id);
        setCelebration(result.match);
      }
      else if (choice === "like") notify("Сонголт хадгалагдлаа.");
    } catch (err) {
      failed(err);
      fetchDeck().then(setDeck).catch(() => {});
    } finally {
      locked.current = false;
      setDrag(0); setDecision(undefined);
    }
  }

  function startDrag(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || locked.current) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function endDrag(event: PointerEvent<HTMLElement>, card: BuddyCard) {
    const start = pointer.current;
    pointer.current = null;
    setDragging(false);
    if (start?.id === event.pointerId) {
      const delta = event.clientX - start.x;
      if (Math.abs(delta) >= 76 && Math.abs(delta) > Math.abs(event.clientY - start.y) * 1.25) {
        void choose(delta > 0 ? "like" : "pass", card);
        return;
      }
    }
    setDrag(0);
  }

  async function save(fields: BuddyFields) {
    if (locked.current) return;
    locked.current = true;
    setSaving(true); setError("");
    try {
      await mutate("POST", { action: "saveProfile", ...fields });
      setDeck(await fetchDeck());
      setProfileOpen(false);
      notify("Buddy профайл хадгалагдлаа.");
    } catch (err) { failed(err); }
    finally { locked.current = false; setSaving(false); }
  }

  async function resetDeck() {
    if (locked.current) return;
    locked.current = true;
    setSaving(true); setError("");
    try {
      await mutate("DELETE", { action: "resetDeck" });
      setDeck(await fetchDeck());
      notify("Профайлууд дахин харагдана.");
    } catch (err) { failed(err); }
    finally { locked.current = false; setSaving(false); }
  }

  async function remove() {
    if (!confirm || locked.current) return;
    locked.current = true;
    setSaving(true); setError("");
    try {
      await mutate("DELETE", confirm.kind === "profile" ? { action: "deleteProfile" } : { action: "unmatch", matchId: confirm.id });
      setDeck(await fetchDeck());
      if (confirm.kind === "profile") setProfileOpen(false);
      setConfirm(undefined);
      notify(confirm.kind === "profile" ? "Профайл устлаа." : "Холболт цуцлагдлаа.");
    } catch (err) { failed(err); }
    finally { locked.current = false; setSaving(false); }
  }

  const profiles = deck?.profiles ?? [];
  const card = profiles.find((profile) => (!filters.year || String(profile.year) === filters.year) &&
    (!filters.group || profile.group === filters.group) && (!filters.collaboration || profile.collaboration.includes(filters.collaboration as BuddyCollaboration)) &&
    filters.skills.every((skill) => profile.skills.includes(skill)));
  const groups = [...new Set([...profiles.map((profile) => profile.group), draft.group].filter(Boolean))].sort();
  const skills = [...new Set([...profiles.flatMap((profile) => profile.skills), ...draft.skills])].sort();
  const activeFilters = [filters.year && filters.year + "-р курс", filters.group,
    filters.collaboration && COLLABORATION[filters.collaboration as BuddyCollaboration], ...filters.skills].filter(Boolean);

  return <>
    <PageHeader title="Buddy" subtitle="Суралцах найз, төслийн баг эсвэл дипломын хамтрагч олох" />
    {error && !profileOpen && !confirm && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
    {deck === undefined && !error && <p role="status">Ачааллаж байна…</p>}
    {deck === null && <Link className="portal-primary-button" href="/login">Оюутны эрхээр нэвтрэх</Link>}
    {deck && <>
      <div className="buddy-toolbar">
        <div className="buddy-tabs" role="group" aria-label="Buddy хэсэг">
          <button type="button" aria-pressed={tab === "discover"} onClick={() => setTab("discover")}>Танилцах</button>
          <button type="button" aria-pressed={tab === "matches"} onClick={() => setTab("matches")}>Холболтууд {deck.matches.length > 0 && <span>{deck.matches.length}</span>}</button>
        </div>
        <button className="portal-small-button" type="button" onClick={() => { setError(""); setProfileOpen(true); }}>
          {deck.own ? "Миний профайл" : "Профайл үүсгэх"}
        </button>
      </div>

      {tab === "discover" ? <>
        <section className="portal-panel buddy-filter">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">{activeFilters.length ? activeFilters.map((item, index) => <Tag key={index}>{item}</Tag>) : <span className="text-sm text-(--muted)">Бүх профайл</span>}</div>
            <button className="portal-small-button" type="button" aria-controls="buddy-filters" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
              <Icon name="filter" className="size-4" />Шүүлтүүр<Icon name="chevron" className="size-4 portal-chevron" />
            </button>
          </div>
          <div className="portal-expand" id="buddy-filters" data-open={filterOpen} inert={!filterOpen}>
            <div><form className="space-y-3 pt-4" onSubmit={(event) => { event.preventDefault(); setFilters(draft); setFilterOpen(false); }}>
              <div className="grid gap-2 sm:grid-cols-3">
                <label className="portal-field">Курс<select className="portal-control" value={draft.year} onChange={(event) => setDraft({ ...draft, year: event.target.value })}>
                  <option value="">Бүгд</option>{[1, 2, 3, 4, 5, 6].map((year) => <option key={year}>{year}</option>)}
                </select></label>
                <label className="portal-field">Бүлэг<select className="portal-control" value={draft.group} onChange={(event) => setDraft({ ...draft, group: event.target.value })}>
                  <option value="">Бүгд</option>{groups.map((group) => <option key={group}>{group}</option>)}
                </select></label>
                <label className="portal-field">Хамтрах төрөл<select className="portal-control" value={draft.collaboration} onChange={(event) => setDraft({ ...draft, collaboration: event.target.value })}>
                  <option value="">Бүгд</option>{Object.entries(COLLABORATION).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
              </div>
              {!!skills.length && <fieldset><legend className="mb-2 text-sm font-semibold">Ур чадвар</legend>
                <div className="flex flex-wrap gap-2">{skills.map((skill) => <button key={skill} className="buddy-chip" type="button" aria-pressed={draft.skills.includes(skill)}
                  onClick={() => setDraft({ ...draft, skills: draft.skills.includes(skill) ? draft.skills.filter((item) => item !== skill) : [...draft.skills, skill] })}>{skill}</button>)}</div>
              </fieldset>}
              <div className="flex flex-wrap gap-2">
                <button className="portal-primary-button">Шүүлтүүр ашиглах</button>
                <button className="portal-small-button" type="button" onClick={() => { setDraft(EMPTY_FILTERS); setFilters(EMPTY_FILTERS); }}>Цэвэрлэх</button>
              </div>
            </form></div>
          </div>
        </section>
        {!deck.own && <p className="portal-panel p-4 text-sm">Сонголт хийхийн тулд Buddy профайл үүсгэнэ үү.</p>}
        {card ? <div className="study-deck buddy-deck" aria-busy={!!decision}>
          <article key={card.id} className="portal-panel buddy-card"
            data-dragging={dragging} data-decision={decision}
            style={{ "--drag": drag + "px", "--tilt": Math.max(-13, Math.min(13, drag / 14)) + "deg" } as React.CSSProperties}
            onPointerDown={deck.own ? startDrag : undefined}
            onPointerMove={(event) => { if (pointer.current?.id === event.pointerId) setDrag(event.clientX - pointer.current.x); }}
            onPointerCancel={() => { pointer.current = null; setDragging(false); setDrag(0); }}
            onPointerUp={(event) => endDrag(event, card)}>
            <CardDetails card={card} own={deck.own} />
            {(decision || Math.abs(drag) > 8) && <span className="buddy-swipe-indicator" aria-hidden="true"
              data-choice={decision ?? (drag > 0 ? "like" : "pass")} style={{ opacity: decision ? 1 : Math.min(1, Math.abs(drag) / 86) }}>
              {decision === "like" || (!decision && drag > 0) ? "СОНИРХСОН" : "АЛГАСАХ"}
            </span>}
          </article>
          {deck.own && <div className="study-actions">
            <button type="button" disabled={!!decision} onClick={() => choose("pass", card)} aria-label="Алгасах"><Icon name="close" />Алгасах</button>
            <button type="button" disabled={!!decision} onClick={() => choose("like", card)} aria-label="Сонирхсон"><Icon name="heart" />Сонирхсон</button>
          </div>}
        </div> : <div className="portal-panel space-y-3 p-5 text-sm text-(--muted)">
          <p>{activeFilters.length ? "Шүүлтүүрт тохирох шинэ профайл алга." : "Үзэх шинэ профайл алга."}</p>
          {deck.own && deck.resettable > 0 && <>
            <p>Өмнө алгассан болон хариу ирээгүй {deck.resettable} профайлыг дахин үзэх боломжтой.</p>
            <button className="portal-primary-button" type="button" disabled={saving} onClick={resetDeck}>Дахин эхлүүлэх</button>
          </>}
        </div>}
      </> : <section className="buddy-match-grid">
        {!deck.matches.length && <p className="portal-panel p-5 text-sm text-(--muted)">Харилцан сонирхсон профайл энд харагдана.</p>}
        {deck.matches.map((match) => <article className="portal-panel buddy-card" key={match.id}>
          <CardDetails card={match.profile} own={deck.own} />
          <a href={`mailto:${match.email}`} className="break-all text-sm font-semibold text-(--ufe-blue)">{match.email}</a>
          <div className="flex flex-wrap gap-2">
            {match.chatId && <Link className="portal-primary-button" href={`/chat?peer=${encodeURIComponent(match.chatId)}`}><Icon name="chat" className="size-4" />Чат</Link>}
            <button className="portal-small-button" type="button" onClick={() => { setError(""); setConfirm({ kind: "match", id: match.id }); }}>Холболт цуцлах</button>
          </div>
        </article>)}
      </section>}

      <PortalDialog open={profileOpen} title={deck.own ? "Миний Buddy профайл" : "Buddy профайл үүсгэх"} onClose={() => { if (!saving) setProfileOpen(false); }}>
        {profileOpen && <>
          {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
          <BuddyForm profile={deck.own} account={deck.account} busy={saving} onSave={save} />
          {deck.own && <button className="portal-small-button mt-4" type="button" disabled={saving} onClick={() => { setError(""); setProfileOpen(false); setConfirm({ kind: "profile" }); }}>Профайл устгах</button>}
        </>}
      </PortalDialog>
      <PortalDialog open={!!confirm} title={confirm?.kind === "profile" ? "Профайл устгах уу?" : "Холболт цуцлах уу?"} onClose={() => { if (!saving) setConfirm(undefined); }}>
        <p className="mb-4 text-sm">{confirm?.kind === "profile" ? "Профайл, сонголт болон холболтууд устна." : "Имэйл холболтын жагсаалтаас хасагдана."}</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2">
          <button className="portal-small-button" type="button" disabled={saving} onClick={() => setConfirm(undefined)}>Буцах</button>
          <button className="portal-danger-button" type="button" disabled={saving} onClick={remove}>{confirm?.kind === "profile" ? "Устгах" : "Цуцлах"}</button>
        </div>
      </PortalDialog>
      <PortalDialog open={!!celebration} title="Шинэ холболт!" onClose={() => setCelebration(undefined)}>
        {celebration && deck.own && <div className="space-y-4">
          <div className="buddy-celebration">
            {[deck.own, celebration.profile].map((person) => <div key={person.id}><Avatar name={person.name} /><strong>{person.name}</strong><small>{person.year}-р курс · {person.group}</small></div>)}
          </div>
          <p className="text-sm text-(--muted)">Та хоёр бие биеэ сонголоо.</p>
          <div className="flex flex-wrap gap-2">
            <button className="portal-primary-button" type="button" onClick={() => { setCelebration(undefined); setTab("matches"); }}>Холболт харах</button>
            <button className="portal-small-button" type="button" onClick={() => setCelebration(undefined)}>Үргэлжлүүлэх</button>
          </div>
        </div>}
      </PortalDialog>
    </>}
  </>;
}
