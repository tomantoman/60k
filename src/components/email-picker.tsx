"use client";

import { useEffect, useId, useState } from "react";

export type PickedUser = { id: string; name: string; email: string };

/** Type the start of an email; suggestions appear after 3 characters (max 5). */
export function EmailPicker({ label, onPick, exclude = [], disabled }: {
  label: string; onPick: (user: PickedUser) => void; exclude?: string[]; disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedUser[]>([]);
  const [active, setActive] = useState(0);
  const listId = useId();
  const q = query.trim();

  useEffect(() => {
    if (q.length < 3) return;
    let live = true;
    const timer = setTimeout(async () => {
      const res = await fetch("/api/users/lookup?q=" + encodeURIComponent(q)).catch(() => null);
      if (!live || !res?.ok) return;
      const data = (await res.json()) as { users: PickedUser[] };
      if (live) { setResults(data.users); setActive(0); }
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);

  const shown = q.length < 3 ? [] : results.filter((user) => !exclude.includes(user.id));

  function pick(user: PickedUser) {
    onPick(user);
    setQuery(""); setResults([]);
  }

  return (
    <div className="relative">
      <label className="portal-field">{label}
        <input type="email" inputMode="email" autoComplete="off" placeholder="ж: b25fa…@ufe.edu.mn" value={query} disabled={disabled}
          role="combobox" aria-expanded={shown.length > 0} aria-controls={listId} aria-autocomplete="list"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (!shown.length) return;
            if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => (i + 1) % shown.length); }
            if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => (i - 1 + shown.length) % shown.length); }
            if (event.key === "Enter") { event.preventDefault(); pick(shown[active]); }
          }} />
      </label>
      {q.length > 0 && q.length < 3 && <p className="mt-1 text-xs text-(--muted)">Имэйлийн эхний 3+ тэмдэгтийг бичнэ үү.</p>}
      {q.length >= 3 && !shown.length && <p className="mt-1 text-xs text-(--muted)">Тохирох хэрэглэгч олдсонгүй.</p>}
      {shown.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-(--line) bg-(--surface,white) shadow-lg dark:bg-zinc-900">
          {shown.map((user, i) => (
            <li key={user.id} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => pick(user)}
                className={"block w-full px-3 py-2 text-left text-sm " + (i === active ? "bg-black/[.06] dark:bg-white/10" : "")}>
                <span className="font-semibold">{user.name}</span>
                <span className="block break-all text-xs text-(--muted)">{user.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
