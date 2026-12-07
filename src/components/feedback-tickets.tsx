"use client";

import { useEffect, useState } from "react";
import { notify } from "./portal-feedback";
import { PageHeader } from "@/components/ui";
import type { FeedbackTicket } from "@/lib/db";

async function fetchTickets(admin: boolean) {
  const res = await fetch(admin ? "/api/tickets?scope=admin" : "/api/tickets");
  const data = await res.json() as { tickets?: FeedbackTicket[]; demo?: boolean; error?: string };
  if (!res.ok && (admin || res.status !== 401)) throw new Error(data.error ?? "Бичлэг ачаалахад алдаа гарлаа.");
  return data;
}

export function FeedbackTickets({ admin = false }: { admin?: boolean }) {
  const [tickets, setTickets] = useState<FeedbackTicket[]>([]);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(!admin);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    let active = true;
    fetchTickets(admin).then((data) => {
      if (!active) return;
      setAllowed(true);
      setDemo(!!data.demo);
      setTickets(data.tickets ?? []);
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [admin]);

  async function save(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true); setError(""); setReference("");
    try {
      const res = await fetch("/api/tickets", { method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, id }) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      if (result.id) { form.reset(); setReference(result.id); }
      setTickets((await fetchTickets(admin)).tickets ?? []);
      notify(id ? "Хариу хадгалагдлаа." : "Хүсэлт бүртгэгдлээ.");
    } catch (err) { setError(err instanceof Error && err.message ? err.message : "Хадгалахад алдаа гарлаа."); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title={admin ? "Санал, гомдлын бүртгэл" : "Санал, гомдол"} />
      {error && <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {!admin && (
        <form className="portal-panel mb-4 max-w-2xl space-y-3 p-5" onSubmit={save}>
          <label className="portal-field">Төрөл
            <select className="portal-control" name="category"><option value="feedback">Санал</option><option value="grievance">Гомдол</option></select>
          </label>
          <label className="portal-field">Гарчиг <input name="subject" maxLength={120} required /></label>
          <label className="portal-field">Тайлбар <textarea className="portal-control" name="message" rows={4} maxLength={3000} required /></label>
          <input name="website" hidden tabIndex={-1} autoComplete="off" />
          <p className="text-xs text-(--muted)">Админ таны илгээсэн мэдээллийг харна. Хариу авах бол нэвтэрч илгээнэ үү.</p>
          {demo && <p className="rounded-md bg-(--pale-gold) p-2 text-xs">Туршилтын орчин. Зөвхөн жишээ мэдээлэл оруулна уу.</p>}
          <button className="portal-small-button" disabled={busy}>Илгээх</button>
          {reference && <p role="status" className="break-all text-sm">Хүлээн авлаа. Дугаар: {reference}</p>}
        </form>
      )}
      {allowed && (admin || tickets.length > 0) && (
        <section className="space-y-3">
          <h2 className="font-bold">{admin ? "Ирсэн бичлэгүүд" : "Миний илгээсэн бичлэгүүд"}</h2>
          {!tickets.length && <p className="text-sm text-(--muted)">Одоогоор бичлэг алга.</p>}
          {tickets.map((ticket) => (
            <article className="portal-panel space-y-2 p-4" key={ticket.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="min-w-0 break-words font-bold">{ticket.subject}</h3>
                <span className="text-xs text-(--muted)">{ticket.category === "feedback" ? "Санал" : "Гомдол"} · {ticket.status === "open" ? "Нээлттэй" : "Шийдвэрлэсэн"}</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm">{ticket.message}</p>
              {ticket.response && <p className="rounded-md bg-(--pale-blue) p-2 text-sm"><strong>Админ:</strong> {ticket.response}</p>}
              {admin && (
                <form className="space-y-2" onSubmit={(event) => save(event, ticket.id)}>
                  <label className="portal-field">Төлөв
                    <select className="portal-control" name="status" defaultValue={ticket.status}>
                      <option value="open">Нээлттэй</option><option value="resolved">Шийдвэрлэсэн</option>
                    </select>
                  </label>
                  <label className="portal-field">Хариу <textarea className="portal-control" name="response" maxLength={3000} defaultValue={ticket.response} /></label>
                  <button className="portal-small-button" disabled={busy}>Хадгалах</button>
                </form>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
