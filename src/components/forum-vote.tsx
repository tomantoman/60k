"use client";

import { useState } from "react";
import { refreshFlair } from "./flair-provider";

/** Up/down vote arrows with score. Clicking your current vote again removes it. */
export function ForumVote({ postId, commentId, score, myVote, signedIn, horizontal }: {
  postId: string; commentId?: string; score: number; myVote: number; signedIn: boolean; horizontal?: boolean;
}) {
  const [state, setState] = useState({ score, myVote });
  const [busy, setBusy] = useState(false);

  async function vote(value: 1 | -1) {
    if (!signedIn || busy) return;
    const next = state.myVote === value ? 0 : value;
    setBusy(true);
    setState({ score: state.score - state.myVote + next, myVote: next }); // optimistic
    try {
      const res = await fetch("/api/forum", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "vote", postId, commentId, value: next }) });
      if (res.ok) { setState(await res.json()); refreshFlair(); }
    } finally { setBusy(false); }
  }

  const arrow = (value: 1 | -1, label: string) => (
    <button type="button" onClick={() => vote(value)} disabled={!signedIn} aria-label={label} aria-pressed={state.myVote === value}
      title={signedIn ? label : "Санал өгөхийн тулд нэвтэрнэ үү"}
      className={"rounded p-0.5 transition-colors disabled:cursor-not-allowed " + (state.myVote === value
        ? value === 1 ? "text-orange-600" : "text-indigo-600"
        : "text-(--muted) hover:bg-black/5 dark:hover:bg-white/10")}>
      <svg viewBox="0 0 24 24" className="size-5" fill={state.myVote === value ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d={value === 1 ? "M12 4 4 13h5v7h6v-7h5L12 4Z" : "M12 20l8-9h-5V4H9v7H4l8 9Z"} />
      </svg>
    </button>
  );

  return (
    <div className={"flex items-center " + (horizontal ? "gap-1" : "flex-col")}>
      {arrow(1, "Дэмжих")}
      <span className={"min-w-6 text-center text-sm font-bold tabular-nums " + (state.myVote === 1 ? "text-orange-600" : state.myVote === -1 ? "text-indigo-600" : "")}>
        {state.score}
      </span>
      {arrow(-1, "Дэмжихгүй")}
    </div>
  );
}
