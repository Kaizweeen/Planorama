"use client";

import { useState } from "react";
import { Icon } from "./ui";
import { MON, DOWS, monthCells, toISO, today } from "@/lib/dates";

interface Props {
  weekStart: number;
  selected: string[]; // ISO dates highlighted as "mine"
  onToggle: (iso: string) => void; // parent decides multi- vs single-select
  counts?: Record<string, number>; // iso -> members available (heat shading)
  total?: number; // group size, to scale the heat
  disablePast?: boolean; // default true — you can't be free in the past
  initial?: { y: number; m: number };
}

// A compact month calendar. Tap a day to toggle it; optional heat shading shows
// how many group members are free on each date.
export default function MiniMonth({
  weekStart, selected, onToggle, counts, total, disablePast = true, initial,
}: Props) {
  const t = today();
  const [ym, setYm] = useState(initial ?? { y: t.y, m: t.m });
  const cells = monthCells(ym.y, ym.m, weekStart);
  const shift = (n: number) => setYm(({ y, m }) => { const nm = m + n; return { y: y + Math.floor(nm / 12), m: ((nm % 12) + 12) % 12 }; });

  const sel = new Set(selected);
  const todayIso = toISO(t.y, t.m, t.d);
  const rows: (typeof cells)[] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <div className="avmonth">
      <div className="mini-head">
        <span className="m">{MON[ym.m]} {ym.y}</span>
        <span className="mini-nav">
          <button type="button" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="chevron-left" size={15} strokeWidth={2.4} /></button>
          <button type="button" aria-label="Next month" onClick={() => shift(1)}><Icon name="chevron-right" size={15} strokeWidth={2.4} /></button>
        </span>
      </div>
      <table className="mini-cal" aria-label="Availability calendar">
        <thead><tr>{[...Array(7)].map((_, i) => <th key={i} scope="col">{DOWS[(i + weekStart) % 7]}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((c, ci) => {
                const iso = toISO(c.y, c.m, c.d);
                const past = disablePast && iso < todayIso;
                const isSel = sel.has(iso);
                const cnt = counts?.[iso] ?? 0;
                const heat = total && cnt > 0 ? Math.min(3, Math.ceil((cnt / total) * 3)) : 0;
                const cls = ["mini-day", "av", !c.inMonth ? "out" : "", past ? "disabled" : "", isSel ? "sel" : "", heat ? `heat-${heat}` : ""].filter(Boolean).join(" ");
                return (
                  <td key={ci}>
                    <button
                      type="button" className={cls} disabled={past} aria-pressed={isSel}
                      aria-label={`${MON[c.m]} ${c.d}${cnt ? `, ${cnt} available` : ""}`}
                      title={cnt ? `${cnt} available` : undefined}
                      onClick={() => !past && onToggle(iso)}
                    >
                      {c.d}
                      {counts && cnt > 0 && <span className="cnt">{cnt}</span>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
