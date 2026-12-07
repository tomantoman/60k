"use client";

import { useState, type FormEvent } from "react";
import { COLLABORATION, PROGRAMS, SKILLS, type BuddyProfileView } from "@/lib/buddy-types";
import type { BuddyCollaboration } from "@/lib/db";

export type BuddyFields = Omit<BuddyProfileView, "id" | "email" | "userId">;

export function BuddyForm({ profile, account, accounts, onSave, busy }: {
  profile?: BuddyProfileView | null; account?: { name: string; email: string; year?: number };
  accounts?: { id: string; name: string; email: string; year?: number }[];
  onSave: (fields: BuddyFields & { userId?: string }) => void; busy: boolean;
}) {
  const [accountId, setAccountId] = useState("");
  const [skills, setSkills] = useState(profile?.skills ?? []);
  const [skill, setSkill] = useState("");
  const [collaboration, setCollaboration] = useState<BuddyCollaboration[]>(profile?.collaboration ?? ["study"]);
  const [validation, setValidation] = useState("");
  const owner = account ?? accounts?.find((item) => item.id === accountId);
  const email = profile?.email ?? owner?.email;
  const skillOptions = [...new Set([...SKILLS, ...skills])];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!skills.length || !collaboration.length) { setValidation("Ур чадвар болон хамтрах төрлөө сонгоно уу."); return; }
    const fields = new FormData(event.currentTarget);
    setValidation("");
    onSave({ name: String(fields.get("name")), year: Number(fields.get("year")), group: String(fields.get("group")),
      interests: [...new Set(String(fields.get("interests")).split(",").map((item) => item.trim()).filter(Boolean))],
      bio: String(fields.get("bio")), goal: String(fields.get("goal")), skills, collaboration, userId: accountId || undefined });
  }

  return <form className="space-y-4" onSubmit={submit}>
    {accounts && !profile && <label className="portal-field">Оюутны бүртгэл
      <select className="portal-control" required value={accountId} onChange={(event) => setAccountId(event.target.value)}>
        <option value="">Сонгох</option>{accounts.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.email}</option>)}
      </select>
    </label>}
    <div key={accountId} className="grid gap-3 sm:grid-cols-2">
      <label className="portal-field">Бүтэн нэр <input name="name" required maxLength={100} defaultValue={profile?.name ?? owner?.name} /></label>
      <label className="portal-field">Имэйл <input readOnly value={email ?? ""} /></label>
      <label className="portal-field">Курс <input type="number" name="year" min={1} max={6} required defaultValue={profile?.year ?? owner?.year ?? 1} /></label>
      <label className="portal-field">Хөтөлбөр
        <select name="group" required className="portal-control" defaultValue={PROGRAMS.includes(profile?.group ?? "") ? profile?.group : ""}>
          <option value="" disabled>Сонгох</option>
          {PROGRAMS.map((program) => <option key={program}>{program}</option>)}
        </select>
      </label>
    </div>
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Ур чадвар</legend>
      <div className="flex flex-wrap gap-2">
        {skillOptions.map((item) => <button className="buddy-chip" key={item} type="button" aria-pressed={skills.includes(item)}
          disabled={busy || (!skills.includes(item) && skills.length >= 15)}
          onClick={() => setSkills((prev) => prev.includes(item) ? prev.filter((entry) => entry !== item) : [...prev, item])}>{item}</button>)}
      </div>
      <div className="mt-2 flex gap-2">
        <input className="portal-control" value={skill} maxLength={40} aria-label="Өөр ур чадвар" placeholder="Өөр ур чадвар" onChange={(event) => setSkill(event.target.value)} />
        <button type="button" className="portal-small-button" disabled={!skill.trim() || skills.length >= 15 || busy} onClick={() => {
          setSkills((prev) => [...new Set([...prev, skill.trim()])]); setSkill("");
        }}>Нэмэх</button>
      </div>
    </fieldset>
    <label className="portal-field">Сонирхол (таслалаар) <input name="interests" maxLength={420} defaultValue={profile?.interests.join(", ")} /></label>
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Хамтрах төрөл</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(COLLABORATION) as BuddyCollaboration[]).map((choice) => (
          <button className="buddy-chip" key={choice} type="button" aria-pressed={collaboration.includes(choice)} disabled={busy}
            onClick={() => setCollaboration((prev) => prev.includes(choice) ? prev.filter((item) => item !== choice) : [...prev, choice])}>{COLLABORATION[choice]}</button>
        ))}
      </div>
    </fieldset>
    <label className="portal-field">Товч танилцуулга <textarea className="portal-control" name="bio" rows={3} required maxLength={500} defaultValue={profile?.bio} /></label>
    <label className="portal-field">Хайж буй хамтын ажиллагаа <textarea className="portal-control" name="goal" rows={2} required maxLength={280} defaultValue={profile?.goal} /></label>
    {validation && <p role="alert" className="text-sm text-red-700">{validation}</p>}
    <button className="portal-primary-button" disabled={busy}>{busy ? "Хадгалж байна…" : "Хадгалах"}</button>
  </form>;
}
