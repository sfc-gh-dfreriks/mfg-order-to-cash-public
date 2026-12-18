import { useEffect, useMemo, useState } from "react";
import type { EntityImpact, FinEntity, IcLink } from "../lib/api";
import { money } from "../lib/severity";

/**
 * The five legal entities on a map, linked by their intercompany receivables.
 *
 * Hand-rolled equirectangular SVG (land outline from land.geo.json), framed on the
 * Americas and Europe where the entities sit. A hit entity is drawn by how hard it is hit; an intercompany arc turns
 * red when the shock holds up the cash it represents.
 */
const W = 1000, H = 460;
// the six plants run from Monterrey to Suzhou
const LON0 = -130, LON1 = 140, LAT0 = 72, LAT1 = -52;
const project = (lon: number, lat: number): [number, number] =>
  [((lon - LON0) / (LON1 - LON0)) * W, ((LAT0 - lat) / (LAT0 - LAT1)) * H];

function arc(x1: number, y1: number, x2: number, y2: number) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1, k = len * 0.2;
  return `M${x1},${y1} Q${mx - (dy / len) * k},${my + (dx / len) * k} ${x2},${y2}`;
}

/** Houston and Monterrey are 650 km apart, one marker width at this scale: draw them apart, labels on either side. */
const NUDGE: Record<string, { dx: number; dy: number; anchor: "start" | "end" | "middle" }> = {
  "1000": { dx: -16, dy: -12, anchor: "end" }, "1100": { dx: 16, dy: 14, anchor: "start" }, "1200": { dx: 16, dy: 14, anchor: "start" },
  "2000": { dx: -16, dy: -12, anchor: "end" }, "2100": { dx: 16, dy: 14, anchor: "start" },
};

/** A single number to colour a plant by: cash at risk against the plant's open backlog. */
export function hitScore(x: EntityImpact): number {
  return Math.min(1, x.cashAtRiskUsd / Math.max(x.backlogUsd * 0.5, 1));
}
export const hitColor = (t: number) => (t >= 0.6 ? "#dc2626" : t >= 0.3 ? "#f97316" : t > 0 ? "#facc15" : "#29B5E8");

export function EntityMap({ entities, links, impacts, selected, onSelect, height = 420 }: {
  entities: FinEntity[]; links: (IcLink & { atRiskUsd?: number })[]; impacts?: Map<string, EntityImpact>;
  selected?: string | null; onSelect?: (id: string | null) => void; height?: number;
}) {
  const [land, setLand] = useState<number[][][][] | null>(null);
  useEffect(() => {
    let dead = false;
    fetch(`${import.meta.env.BASE_URL}land.geo.json`).then((r) => (r.ok ? r.json() : null))
      .then((g) => { if (!dead && g) setLand(g.features?.[0]?.geometry?.coordinates ?? null); }).catch(() => {});
    return () => { dead = true; };
  }, []);
  const landPath = useMemo(() => {
    if (!land) return "";
    let d = "";
    for (const poly of land) for (const ring of poly) {
      d += ring.map(([lon, lat], i) => { const [x, y] = project(lon, lat); return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }).join("") + "Z";
    }
    return d;
  }, [land]);
  const byId = new Map(entities.map((e) => [e.node_id, e]));
  const at = (e: FinEntity): [number, number] => {
    const [x, y] = project(e.longitude, e.latitude);
    const n = NUDGE[e.node_id];
    return n ? [x + n.dx, y + n.dy] : [x, y];
  };
  const maxRecv = Math.max(1, ...links.map((l) => l.receivable_usd));

  return (
    <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#0f1b2a]" style={{ height }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" onClick={() => onSelect?.(null)}>
        {landPath && <path d={landPath} fill="#2c4058" stroke="#46617f" strokeWidth={0.6} />}
        {links.map((l) => {
          const s = byId.get(l.seller), b = byId.get(l.buyer);
          if (!s || !b) return null;
          const [x1, y1] = at(s), [x2, y2] = at(b);
          const hot = (l.atRiskUsd ?? 0) > 0;
          return (
            <g key={l.link_id}>
              <path d={arc(x1, y1, x2, y2)} fill="none" stroke={hot ? "#ef4444" : "#38bdf8"} strokeOpacity={hot ? 0.95 : 0.6}
                strokeWidth={1.5 + 5 * Math.sqrt(l.receivable_usd / maxRecv)} strokeDasharray={hot ? "6 4" : undefined}>
                <title>{`${l.seller} → ${l.buyer}: intercompany receivable ${money(l.receivable_usd)}${hot ? " (held up by the shock)" : ""}`}</title>
              </path>
            </g>
          );
        })}
        {entities.map((e) => {
          const [x, y] = at(e);
          const nd = NUDGE[e.node_id];
          const x0 = impacts?.get(e.node_id);
          const t = x0 ? hitScore(x0) : 0;
          const r = 9 + 14 * Math.sqrt(e.daily_ship_usd / Math.max(...entities.map((z) => z.daily_ship_usd)));
          const sel = selected === e.node_id;
          return (
            <g key={e.node_id} className="cursor-pointer" onClick={(ev) => { ev.stopPropagation(); onSelect?.(sel ? null : e.node_id); }}>
              {x0 && <circle cx={x} cy={y} r={r + 8} fill={hitColor(t)} opacity={0.25} />}
              <circle cx={x} cy={y} r={r} fill={x0 ? hitColor(t) : "#29B5E8"} stroke={sel ? "#fff" : "#0f1b2a"} strokeWidth={sel ? 3 : 2} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f1b2a">{e.node_id}</text>
              <text x={nd?.anchor === "start" ? x + r + 6 : nd?.anchor === "end" ? x - r - 6 : x} y={nd ? y + 4 : y + r + 15}
                textAnchor={nd?.anchor ?? "middle"} fontSize={12} fill="#cbd5e1">{e.node_name} · {e.currency}</text>
              <title>{`${e.node_name} (${e.company_code}, ${e.source_system})\nBacklog ${money(e.backlog_usd)} · ships ${money(e.daily_ship_usd)} a day · ${(e.on_time_rate * 100).toFixed(0)}% on time`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
