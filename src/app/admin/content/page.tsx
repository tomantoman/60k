"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PortalDialog } from "@/components/portal-dialog";
import { notify } from "@/components/portal-feedback";
import { PageHeader } from "@/components/ui";
import type { InternshipListing, StudentProject } from "@/lib/db";
import type { Course, Software, Support } from "@/lib/types";

type ProjectFields = Pick<StudentProject, "id" | "title" | "summary" | "repoUrl" | "authorName" | "courseCode">;
type InternshipFields = Omit<InternshipListing, "applicants">;
type Catalog = { courses: Course[]; projects: ProjectFields[]; internships: InternshipFields[]; professors: { id: string; name: string }[] };
type Kind = "courses" | "projects" | "internships";
const KINDS: Record<Kind, string> = { courses: "Хичээл", projects: "Төсөл", internships: "Дадлага" };
const SUPPORT: Record<Support, string> = { native: "Дэмжинэ", partial: "Хэсэгчлэн", none: "Дэмжихгүй" };

async function fetchCatalog(): Promise<Catalog> {
  const res = await fetch("/api/admin/content");
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data as Catalog;
}

function field(name: string, label: string, value: string | number | undefined, options?: { type?: string; required?: boolean; min?: number; max?: number; step?: number }) {
  return <label className="portal-field">{label}<input name={name} defaultValue={value} required={options?.required ?? true} type={options?.type}
    min={options?.min} max={options?.max} step={options?.step} /></label>;
}

function area(name: string, label: string, value: string | undefined, required = false) {
  return <label className="portal-field">{label}<textarea className="portal-control" name={name} defaultValue={value} rows={3} required={required} /></label>;
}

function lines(value: FormDataEntryValue | null) {
  return String(value ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
}

function Editor({ kind, item, professors, busy, onSave, onClose }: {
  kind: Kind; item?: Course | ProjectFields | InternshipFields; professors: Catalog["professors"]; busy: boolean;
  onSave: (fields: Record<string, unknown>) => void; onClose: () => void;
}) {
  const course = item && "software" in item ? item : undefined;
  const project = item && "title" in item ? item : undefined;
  const internship = item && "company" in item ? item : undefined;
  const [software, setSoftware] = useState((course?.software ?? []).map((entry, id) => ({ ...entry, key: id })));
  const [nextKey, setNextKey] = useState(software.length);

  function updateSoftware(key: number, values: Partial<Software>) {
    setSoftware((items) => items.map((entry) => entry.key === key ? { ...entry, ...values } : entry));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form);
    if (kind === "courses") {
      onSave({ ...values, credits: Number(values.credits), topics: lines(form.get("topics")),
        professorIds: form.getAll("professorIds"), software });
    } else if (kind === "internships") {
      onSave({ ...values, minRating: Number(values.minRating), skills: lines(form.get("skills")), paid: form.has("paid") });
    } else onSave(values);
  }

  return (
    <form className="portal-panel space-y-3 p-5" onSubmit={submit}>
      <h2 className="text-lg font-bold">{item ? "Бичлэг засах" : "Шинэ бичлэг"}</h2>
      {kind === "courses" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("code", "Хичээлийн код", course?.code)}
            {field("name", "Хичээлийн нэр", course?.name)}
            {field("department", "Тэнхим", course?.department ?? "ISM")}
            {field("credits", "Кредит", course?.credits ?? 3, { type: "number", min: 0, max: 20, step: 0.5 })}
          </div>
          <label className="portal-field">Улирал
            <select className="portal-control" name="semester" defaultValue={course?.semester ?? "Both"}>
              <option value="Fall">Намар</option><option value="Spring">Хавар</option><option value="Both">Намар, хавар</option>
            </select>
          </label>
          {area("description", "Тайлбар", course?.description, true)}
          {area("topics", "Сэдвүүд (мөр тус бүрт)", course?.topics.join("\n"))}
          <label className="portal-field">Багш нар
            <select className="portal-control" name="professorIds" multiple size={4} defaultValue={course?.professorIds ?? []}>
              {professors.map((professor) => <option key={professor.id} value={professor.id}>{professor.name}</option>)}
            </select>
          </label>
          <div className="space-y-2">
            <h3 className="font-semibold">Программ хангамж</h3>
            {software.map((entry) => (
              <fieldset key={entry.key} className="space-y-2 rounded-xl border border-(--line) p-3">
                <label className="portal-field">Нэр <input value={entry.name} required onChange={(event) => updateSoftware(entry.key, { name: event.target.value })} /></label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(["windows", "mac", "linux"] as const).map((os) => (
                    <label key={os} className="portal-field">{os === "mac" ? "macOS" : os === "windows" ? "Windows" : "Linux"}
                      <select className="portal-control" value={entry[os]} onChange={(event) => updateSoftware(entry.key, { [os]: event.target.value as Support })}>
                        {Object.entries(SUPPORT).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <label className="portal-field">Тэмдэглэл <input value={entry.notes ?? ""} onChange={(event) => updateSoftware(entry.key, { notes: event.target.value })} /></label>
                <label className="portal-field">Орлуулах программ <input value={entry.alternative ?? ""} onChange={(event) => updateSoftware(entry.key, { alternative: event.target.value })} /></label>
                <button type="button" className="portal-small-button" onClick={() => setSoftware((items) => items.filter((item) => item.key !== entry.key))}>Хасах</button>
              </fieldset>
            ))}
            <button type="button" className="portal-small-button" onClick={() => {
              setSoftware((items) => [...items, { key: nextKey, name: "", windows: "native", mac: "native", linux: "native" }]);
              setNextKey((value) => value + 1);
            }}>+ Программ нэмэх</button>
          </div>
        </>
      )}
      {kind === "projects" && (
        <>
          {field("title", "Төслийн нэр", project?.title)}
          {field("courseCode", "Хичээлийн код", project?.courseCode)}
          {field("authorName", "Зохиогч", project?.authorName)}
          {area("summary", "Тайлбар", project?.summary, true)}
          {field("repoUrl", "Холбоос", project?.repoUrl, { type: "url", required: false })}
        </>
      )}
      {kind === "internships" && (
        <>
          {field("company", "Байгууллага", internship?.company)}
          {field("role", "Ажлын байр", internship?.role)}
          {field("location", "Байршил", internship?.location)}
          {field("minRating", "Доод үнэлгээ", internship?.minRating ?? 4, { type: "number", min: 0, max: 5, step: 0.1 })}
          {area("skills", "Ур чадвар (мөр тус бүрт)", internship?.skills.join("\n"))}
          <label className="flex items-center gap-2 text-sm"><input name="paid" type="checkbox" defaultChecked={internship?.paid} />Цалинтай</label>
        </>
      )}
      <div className="flex gap-2">
        <button className="portal-small-button" disabled={busy}>Хадгалах</button>
        <button type="button" className="portal-small-button" disabled={busy} onClick={onClose}>Цуцлах</button>
      </div>
    </form>
  );
}

export default function AdminContent() {
  const [kind, setKind] = useState<Kind>("courses");
  const [catalog, setCatalog] = useState<Catalog>();
  const [deleteId, setDeleteId] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchCatalog().then((data) => { if (active) setCatalog(data); })
      .catch((err) => { if (active) setError(err.message || "Ачаалахад алдаа гарлаа."); });
    return () => { active = false; };
  }, []);

  async function change(remove: boolean, item?: Record<string, unknown>, id?: string) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/content", { method: remove ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, id, item }) });
      if (!res.ok) throw new Error((await res.json()).error);
      setCatalog(await fetchCatalog()); setSelected(undefined); setDeleteId(undefined);
      notify(remove ? "Бичлэг устлаа." : "Өөрчлөлт хадгалагдлаа.");
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Хадгалахад алдаа гарлаа."); }
    finally { setBusy(false); }
  }

  const items = catalog?.[kind] ?? [];
  const current = items.find((item) => item.id === selected);
  const label = (item: Course | ProjectFields | InternshipFields) => "code" in item ? item.code + " · " + item.name : "title" in item ? item.title : item.company + " · " + item.role;
  return (
    <>
      <Link className="portal-text-link mb-3" href="/admin">← Админ самбар</Link>
      <PageHeader title="Агуулга удирдах" />
      {error && <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {!catalog && !error && <p role="status">Ачааллаж байна…</p>}
      {catalog && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {(Object.keys(KINDS) as Kind[]).map((key) => <button key={key} className="portal-small-button" type="button" aria-pressed={kind === key}
              disabled={busy} onClick={() => { setKind(key); setSelected(undefined); setSearch(""); setError(""); }}>{KINDS[key]}</button>)}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="portal-panel self-start p-4">
              <div className="mb-3 flex gap-2">
                <input className="portal-control flex-1" type="search" aria-label="Бичлэг хайх" placeholder="Хайх" value={search} onChange={(event) => setSearch(event.target.value)} />
                <button type="button" className="portal-small-button" disabled={busy} onClick={() => setSelected("")}>+ Нэмэх</button>
              </div>
              <ul className="divide-y divide-(--line)">
                {items.filter((item) => label(item).toLowerCase().includes(search.trim().toLowerCase())).map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 break-words text-sm font-semibold">{label(item)}</span>
                    <div className="flex gap-1">
                      <button className="portal-small-button" type="button" disabled={busy} onClick={() => setSelected(item.id)}>Засах</button>
                      <button className="portal-small-button" type="button" disabled={busy} onClick={() => { setError(""); setDeleteId(item.id); }}>Устгах</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            {selected !== undefined && <Editor key={kind + ":" + selected} kind={kind} item={current}
              professors={catalog.professors} busy={busy} onSave={(fields) => change(false, fields, current?.id)} onClose={() => setSelected(undefined)} />}
          </div>
        </>
      )}
      <PortalDialog open={!!deleteId} title="Бичлэг устгах уу?" onClose={() => { if (!busy) setDeleteId(undefined); }}>
        <p className="mb-4 text-sm">Устгасан бичлэгийг буцааж сэргээх боломжгүй.</p>
        {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-2"><button className="portal-small-button" disabled={busy} onClick={() => setDeleteId(undefined)}>Буцах</button>
          <button className="portal-danger-button" disabled={busy} onClick={() => change(true, undefined, deleteId)}>Устгах</button></div>
      </PortalDialog>
    </>
  );
}
