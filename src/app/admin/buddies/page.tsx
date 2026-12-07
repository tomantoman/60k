"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BuddyForm, type BuddyFields } from "@/components/buddy-form";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader, Tag } from "@/components/ui";
import { COLLABORATION, type BuddyProfileView } from "@/lib/buddy-types";

type AdminData = { profiles: BuddyProfileView[]; accounts: { id: string; name: string; email: string; year?: number; existing: boolean }[] };

async function load(): Promise<AdminData> {
  const response = await fetch("/api/admin/buddies");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Бүртгэл ачаалахад алдаа гарлаа.");
  return data;
}

export default function AdminBuddies() {
  const [data, setData] = useState<AdminData>();
  const [selected, setSelected] = useState<BuddyProfileView | null>();
  const [remove, setRemove] = useState<BuddyProfileView>();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    load().then((next) => { if (active) setData(next); }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  async function change(fields?: BuddyFields & { userId?: string }) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/buddies", { method: fields ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields ? { ...fields, id: selected?.id } : { id: remove?.id }) });
      if (!response.ok) throw new Error((await response.json()).error);
      setData(await load());
      setSelected(undefined); setRemove(undefined);
      notify(fields ? "Buddy профайл хадгалагдлаа." : "Buddy профайл устлаа.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Өөрчлөлт хадгалагдсангүй.";
      setError(message); notify(message, "error");
    } finally { setBusy(false); }
  }

  const choices = data?.accounts.filter((account) => !account.existing) ?? [];
  const matches = data?.profiles.filter((profile) => [profile.name, profile.group, profile.email, ...profile.skills]
    .some((value) => value.toLowerCase().includes(query.trim().toLowerCase()))) ?? [];

  return <>
    <Link href="/admin" className="portal-text-link mb-3">← Админ самбар</Link>
    <PageHeader title="Buddy профайл" />
    {error && selected === undefined && !remove && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
    {!data && !error && <p role="status">Ачааллаж байна…</p>}
    {data && <section className="portal-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <input className="portal-control max-w-sm" type="search" placeholder="Нэр, бүлэг, ур чадвар" aria-label="Профайл хайх"
          value={query} onChange={(event) => setQuery(event.target.value)} />
        <button className="portal-primary-button" type="button" disabled={!choices.length} onClick={() => { setError(""); setSelected(null); }}>+ Профайл нэмэх</button>
      </div>
      {!choices.length && <p className="px-4 pb-3 text-sm text-(--muted)">Профайлгүй оюутны бүртгэл алга.</p>}
      <div className="portal-table-scroll" tabIndex={0} role="region" aria-label="Buddy профайлын хүснэгт">
        <table className="portal-table">
          <thead><tr><th scope="col">Оюутан</th><th scope="col">Курс, бүлэг</th><th scope="col">Ур чадвар</th><th scope="col">Хамтрах төрөл</th><th scope="col">Үйлдэл</th></tr></thead>
          <tbody>
            {matches.map((profile) => <tr key={profile.id}>
              <td><strong>{profile.name}</strong><small>{profile.email}</small></td>
              <td>{profile.year}-р курс · {profile.group}</td>
              <td><div className="flex flex-wrap gap-1.5">{profile.skills.map((skill) => <Tag key={skill}>{skill}</Tag>)}</div></td>
              <td>{profile.collaboration.map((type) => COLLABORATION[type]).join(", ")}</td>
              <td><div className="flex gap-1.5">
                <button className="portal-small-button" type="button" onClick={() => { setError(""); setSelected(profile); }}>Засах</button>
                <button className="portal-small-button" type="button" onClick={() => { setError(""); setRemove(profile); }}>Устгах</button>
              </div></td>
            </tr>)}
            {!matches.length && <tr><td colSpan={5} className="text-(--muted)">Тохирох профайл олдсонгүй.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>}
    <PortalDialog open={selected !== undefined} title={selected ? "Профайл засах" : "Профайл нэмэх"} onClose={() => { if (!busy) setSelected(undefined); }}>
      {selected !== undefined && <>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <BuddyForm key={selected?.id ?? "new"} profile={selected} accounts={choices} busy={busy} onSave={change} />
      </>}
    </PortalDialog>
    <PortalDialog open={!!remove} title="Buddy профайл устгах уу?" onClose={() => { if (!busy) setRemove(undefined); }}>
      <p className="mb-4 text-sm">{remove?.name} · Профайл, сонголт, холболтууд устна.</p>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button className="portal-small-button" type="button" onClick={() => setRemove(undefined)} disabled={busy}>Буцах</button>
        <button className="portal-danger-button" type="button" onClick={() => change()} disabled={busy}>Устгах</button>
      </div>
    </PortalDialog>
  </>;
}
